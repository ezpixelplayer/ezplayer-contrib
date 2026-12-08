// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The part of Hit the Lights that talks to EZPlayer: player.mjs (the games' clock, phones, ending, statistics) joined
 * with the way multi.mjs lights props. It reads the settings and the show's groups (written to the private "groups"
 * document for the settings page's model picker), finds where the props' models are (models.mjs), polls the phones'
 * events, runs the game and, while a game is on, holds an overlay lease on every model of the game's props (each lit in
 * one colour from game.propColours(now), black between targets) and, when the host picked one, on a matrix for the
 * score (game.render). All leases are closed between games, so the props and the matrix go back to the show.
 * The matrix is optional: a missing or too small matrix is only logged, the game is played on the props.
 *
 * The game (game.mjs) is a player.mjs game plus: parseProps(text, groups) -> [{ n, e, col, models }],
 * game.groups, game.setAvailable([bool per prop]) and game.propColours(now) -> [{ models, rgb }], and optionally
 * game.sense(now), called every frame just before game.step(now) (the body sensor: it polls it and follows the player).
 *
 * Environment (set by the player): EZP_API_URL, EZP_APP_INSTANCE, EZP_APP_TOKEN, EZP_SHOW_FOLDER.
 */

import { accessOk } from './access.mjs';
import { retire } from './retired.mjs';
import { Ending } from './ending.mjs';
import { machinesOff } from './machine.mjs';
import { statsReporter } from './stats.mjs';
import { withDisplay, gridMax } from './screen.mjs';
import { geomsFor, groupsOf, showXml } from './models.mjs';

const MAX_GRID_PIXELS = 40000;
const NOTICE_MS = 5000;
const IDLE_MS = 250;
const MIN_PROPS = 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (ms) => AbortSignal.timeout(ms);

export async function run({ name, Game, cleanSettings, minSize, parseProps }) {
    const base = (process.env.EZP_API_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
    const instance = process.env.EZP_APP_INSTANCE;
    const token = process.env.EZP_APP_TOKEN;
    if (!instance || !token) {
        console.error('EZP_APP_INSTANCE and EZP_APP_TOKEN must be set (this program is started by the player)');
        process.exit(1);
    }
    const authHeaders = { 'x-ezp-app-token': token };
    const jsonHeaders = { ...authHeaders, 'content-type': 'application/json' };
    const appUrl = (p) => `${base}/api/ezp/apps/${encodeURIComponent(instance)}${p}`;

    // ---- the settings, the show's groups, where the props' pixels are, the optional matrix
    let groups = {}, groupsJson = '';
    let geomOf = new Map(), geomKey = '', geomAt = 0, geomMissing = false, propOk = [];
    let matrixWarned = '';
    async function findTarget(model) {
        const res = await fetch(`${base}/api/ezp/overlays/targets?model=${encodeURIComponent(model)}&detail=submodels`, { signal: within(5000) });
        if (!res.ok) throw new Error(`targets: HTTP ${res.status}`);
        const { targets = [] } = await res.json();
        return targets.find((t) => (t.target ?? t.model) === model) ?? null;
    }
    async function matrixOf(model) {
        const warn = (why) => { if (matrixWarned !== why) { matrixWarned = why; console.log(`matrix: ${why} (the game is played on the props only)`); } return null; };
        if (!model) return null;
        let t;
        try { t = await findTarget(model); } catch (e) { return warn(`could not read "${model}": ${e.message}`); }
        if (!t) return warn(`"${model}" is not in the show`);
        const format = t.width ? 'grid' : t.buffer ? 'buffer' : 'grid';
        let w = t.width ?? t.buffer?.width, h = t.height ?? t.buffer?.height;
        if (!(w >= minSize.w && h >= minSize.h)) return warn(`"${model}" is smaller than ${minSize.w} x ${minSize.h}`);
        const gmax = gridMax(model, MAX_GRID_PIXELS);
        if (w * h > gmax) { const k = Math.sqrt(gmax / (w * h)); w = Math.max(minSize.w, Math.round(w * k)); h = Math.max(minSize.h, Math.round(h * k)); }
        matrixWarned = '';
        return { name: t.target ?? t.model, width: w, height: h, format };
    }
    async function loadConfig(now) {
        const xml = showXml();
        if (xml) {
            const g = groupsOf(xml), j = JSON.stringify(g);
            if (j !== groupsJson) {
                groupsJson = j; groups = g;
                await fetch(appUrl('/data/private/groups'), { method: 'PUT', headers: jsonHeaders, body: j, signal: within(5000) }).catch(() => undefined);
            }
        }
        const res = await fetch(appUrl('/data/private/settings'), { headers: authHeaders, signal: within(5000) });
        if (res.status === 404) return { error: 'Not configured yet: open the app settings and pick 3 to 12 props.' };
        if (!res.ok) throw new Error(`settings: HTTP ${res.status}`);
        const settings = cleanSettings(withDisplay(retire(await res.json().catch(() => null))));
        const props = parseProps(settings.props, groups);
        if (props.length < MIN_PROPS) return { error: 'Not configured yet: the host must pick 3 to 12 props in the app settings.' };
        // the pixels are read again when the props' models change, and every minute while one was missing
        const key = JSON.stringify(props.map((p) => p.models));
        if (key !== geomKey || (geomMissing && now - geomAt > 60000)) {
            const map = new Map(), ok = [], problems = [];
            for (const p of props) {
                const r = await geomsFor(base, p.models.filter((m) => !map.has(m)), false);
                for (const g of r.geoms) map.set(g.model, g);
                problems.push(...r.problems.map((x) => `${p.n}: ${x}`));
                ok.push(p.models.some((m) => map.has(m)));
            }
            geomOf = map; geomKey = key; geomAt = now; geomMissing = problems.length > 0; propOk = ok;
            if (problems.length) console.log('problems:', problems.join('; '));
        }
        if (propOk.filter(Boolean).length < MIN_PROPS) return { error: 'Fewer than 3 of the props have models in the show: check the app settings.' };
        return { settings, matrix: await matrixOf(settings.target) };
    }

    // ---- the leases: the matrix (one) and the props (one per model)
    async function openLease(body, ttlMs) {
        const res = await fetch(`${base}/api/ezp/overlays`, { method: 'POST', headers: jsonHeaders,
            body: JSON.stringify({ ...body, mode: 'exclusive', blend: 'replace', ttlMs }), signal: within(5000) });
        const o = await res.json().catch(() => ({}));
        if (!o.ok || !o.lease) throw new Error(o.error ?? `HTTP ${res.status}`);
        return o.lease;
    }
    const closeLease = async (l) => {
        if (l) await fetch(`${base}/api/ezp/overlays/${l.id}?token=${l.token}`, { method: 'DELETE', signal: within(3000) }).catch(() => undefined);
    };
    const putFrame = (l, bytes) => fetch(`${base}/api/ezp/overlays/${l.id}/frame?token=${l.token}&seq=${l.seq++}`, {
        method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: bytes, signal: within(3000) }).then((r) => r, () => null);

    const leases = new Map();   // model -> { id, token, frameBytes, seq, fails, idleSince }
    const failed = new Map();   // model -> when its lease last failed to open
    async function sendProps(list, k) {
        const now = Date.now(), seen = new Set(), jobs = [];
        for (const { models, rgb } of list) for (const m of models) {
            const g = geomOf.get(m);
            if (!g || seen.has(m)) continue;
            seen.add(m); jobs.push([g, rgb]);
        }
        await Promise.all(jobs.map(async ([g, rgb]) => {
            let l = leases.get(g.model);
            if (!l) {
                if (now - (failed.get(g.model) ?? 0) < 5000) return;
                try {
                    const body = g.fmt === 'grid' ? { model: g.model, format: 'grid', width: g.w, height: g.h } : { model: g.model, format: 'nodes' };
                    const o = await openLease({ ...body, name: `${name}: ${g.model}` }, 8000);
                    l = { id: o.id, token: o.token, frameBytes: o.frameBytes, seq: 1, fails: 0, idleSince: 0 };
                    leases.set(g.model, l);
                    console.log(`Lease ${l.id} on ${g.model}`);
                } catch (e) { failed.set(g.model, now); console.log(`Could not light ${g.model}: ${e.message}`); return; }
            }
            l.idleSince = 0;
            const out = new Uint8Array(l.frameBytes), r0 = rgb[0] * k, g0 = rgb[1] * k, b0 = rgb[2] * k;
            for (let i = 0; i + 2 < out.length; i += 3) { out[i] = r0; out[i + 1] = g0; out[i + 2] = b0; }
            const r = await putFrame(l, out);
            if (r && r.ok) l.fails = 0;
            else if ((r && r.status >= 400 && r.status < 500) || ++l.fails >= 3) {
                leases.delete(g.model); console.log(`Lease on ${g.model} lost (${r ? 'HTTP ' + r.status : 'no answer'}); opening it again`);
                if (r) failed.set(g.model, now); else void closeLease(l);
            }
        }));
        for (const [m, l] of leases) {   // a model the game no longer lights goes back to the show
            if (seen.has(m)) continue;
            if (!l.idleSince) l.idleSince = now;
            if (now - l.idleSince > 400 || !list.length) { leases.delete(m); await closeLease(l); }
        }
    }
    const closeAll = async () => { for (const [m, l] of leases) { leases.delete(m); await closeLease(l); } };

    // ---- the phones
    let quit = false;
    const poll = new AbortController();
    const stop = () => { quit = true; poll.abort(); };
    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);

    let config = null, configError = 'Starting up', lastConfigCheck = -Infinity;
    let game = new Game(cleanSettings(null));
    const ending = new Ending();
    game.ending = ending;
    let endPhase = game.phase;
    let matrix = null;   // the matrix lease while a game is on: { id, token, width, height, payload, seq }
    const notices = new Map();
    const note = (client, text) => { if (client && text) notices.set(client, { text, at: Date.now() }); };
    const startedAt = Date.now();
    const stats = statsReporter();
    const usesSeen = {};

    const AWAY_MS = 30000;   // a duel waiting for its second phone: the first phone, gone quiet, leaves (as player.mjs)
    const heard = new Map();
    const awayCheck = (now) => {
        if (!Game.heartbeat || !['waiting', 'lobby'].includes(game.phase) || !Array.isArray(game.players)) return;
        for (const p of [...game.players]) {
            const id = p && typeof p === 'object' ? p.id : null;
            if (typeof id !== 'string') continue;
            if (!heard.has(id)) { heard.set(id, now); continue; }
            if (now - heard.get(id) > AWAY_MS) {
                heard.delete(id);
                try { note(id, game.handle(id, { type: 'quit' }, now) || 'You were away, so you left the game.'); } catch (e) { console.log(`away: ${e.message}`); }
            }
        }
        if (heard.size > 5000) for (const [k, t] of heard) if (now - t > 600000) heard.delete(k);
    };
    const handleEvent = (ev) => {
        const d = ev?.data;
        if (!d || typeof d !== 'object') return;
        const client = typeof ev.client === 'string' && ev.client ? ev.client : null;
        if (!client) return;
        heard.set(client, Date.now());
        if (d.type === 'here') return;
        if ((Game.startTypes ?? ['new']).includes(d.type) && !config) return note(client, configError);
        note(client, game.handle(client, d, Date.now()));
    };
    void (async () => {
        let since = 0;
        while (!quit) {
            try {
                const res = await fetch(appUrl(`/events?since=${since}&wait=30`), { headers: authHeaders, signal: poll.signal });
                if (!res.ok) throw new Error(`events: HTTP ${res.status}`);
                const { events = [] } = await res.json();
                for (const ev of events) {
                    since = Math.max(since, ev.id);
                    if (ev.ts >= startedAt - 2000 && accessOk(ev)) handleEvent(ev);
                }
            } catch (e) {
                if (quit) return;
                console.log(`events: ${e.message}`);
                await sleep(2000);
            }
        }
    })();
    const publishStatus = (status) =>
        fetch(appUrl('/status'), { method: 'PUT', headers: jsonHeaders, body: JSON.stringify(status), signal: within(3000) }).catch(() => undefined);

    let lastJson = '', lastAt = 0, lastPhase = '', matrixFailedAt = 0, frameFails = 0;
    while (!quit) {
      try {
        const now = Date.now();
        if (game.phase === 'idle' && now - lastConfigCheck > 5000) {   // settings are re-read between games
            lastConfigCheck = now;
            try {
                const c = await loadConfig(now);
                config = c.settings ? c : null;
                configError = c.error ?? '';
                if (config) {
                    game.s = config.settings; game.groups = groups; game.setAvailable(propOk);
                    if (config.matrix) game.size?.(config.matrix.width, config.matrix.height);
                }
            } catch (e) { config = null; configError = `Player not reachable: ${e.message}`; }
        }

        const active = game.phase !== 'idle';
        const lightsOff = (t) => (game.lights?.(t) ?? 1) <= 0 && !(matrix && ending.busy());
        // the matrix, when there is one: opened while a game is on (a refusal only leaves the game without it)
        if (active && !lightsOff(now) && !matrix && config?.matrix && now - matrixFailedAt > 10000) {
            try {
                const t = config.matrix;
                const o = await openLease({ model: t.name, format: t.format, width: t.width, height: t.height, name }, 10000);
                matrix = { ...o, payload: new Uint8Array(o.frameBytes), seq: 1 };
                frameFails = 0;
                console.log(`Lease ${matrix.id} on ${t.name} (${matrix.width} x ${matrix.height})`);
                game.size?.(matrix.width, matrix.height);
            } catch (e) { matrixFailedAt = now; console.log(`Could not open the matrix: ${e.message}`); }
        }

        game.sense?.(Date.now());   // the body sensor (sensor.mjs): polled with the game's clock, fast only while a body game is on
        game.step(Date.now());
        awayCheck(Date.now());
        for (const [w, n] of Object.entries(game.usesBy ?? {})) { const add = n - (usesSeen[w] ?? 0); if (add > 0) { stats.use(add, w === '_' ? '' : w); usesSeen[w] = n; } }
        if (game.phase !== endPhase) {
            endPhase = game.phase;
            if (endPhase === 'over') {
                try { stats.game(game.statResult()); } catch (e) { console.log('stats:', e.message); }
                try { const o = game.outcome(); if (o) ending.fire(game.s, o.kind, o.vars); } catch (e) { console.log('ending:', e.message); }
            }
        }
        if (!matrix) ending.banner = null;   // the words are written on the matrix only

        const t1 = Date.now(), off = game.phase === 'idle' || lightsOff(t1);
        const fade = (game.s.brightness ?? 100) / 100 * (matrix && ending.busy() ? 1 : Math.max(0, Math.min(1, game.lights?.(t1) ?? 1)));
        await sendProps(off ? [] : game.propColours(t1), fade);
        if (matrix) {
            if (off) {
                const l = matrix;
                matrix = null; ending.banner = null;
                await closeLease(l);
            } else {
                matrix.payload.fill(0);
                game.render(matrix.payload, matrix.width, matrix.height, t1);
                ending.draw(matrix.payload, matrix.width, matrix.height, t1);
                if (fade < 1) for (let i = 0; i < matrix.payload.length; i++) matrix.payload[i] = matrix.payload[i] * fade;
                const r = await putFrame(matrix, matrix.payload);
                if (r && r.ok) frameFails = 0;
                else if (++frameFails >= 3) {
                    console.log('Matrix frames refused: opening the lease again');
                    const l = matrix;
                    matrix = null; matrixFailedAt = Date.now() - 7000;   // tried again in 3 s
                    await closeLease(l);
                }
            }
        }

        for (const [c, n] of notices) if (now - n.at > NOTICE_MS) notices.delete(c);
        const status = {
            ...game.status(),
            phase: config || game.phase !== 'idle' ? game.phase : 'unconfigured',
            message: !config && game.phase === 'idle' ? configError : game.message(),
            notices: Object.fromEntries([...notices].map(([c, n]) => [c, n.text])),
        };
        const json = JSON.stringify(status);
        if ((json !== lastJson && (now - lastAt >= (game.statusMs ?? 0) || status.phase !== lastPhase)) || now - lastAt > 2000) {
            lastJson = json; lastAt = now; lastPhase = status.phase;
            await publishStatus(status);
        }
        await sleep(active || leases.size || matrix ? Math.max(5, 1000 / (game.s.fps || 20) - (Date.now() - now)) : IDLE_MS);
      } catch (e) {
        console.log(`error: ${e?.stack ?? e}`);
        try { game.reset(); } catch { /* nothing more to do */ }
        await closeAll();
        if (matrix) { const l = matrix; matrix = null; await closeLease(l); }
        await sleep(1000);
      }
    }

    await machinesOff();
    await closeAll();
    await closeLease(matrix);
    await publishStatus({ phase: 'idle', players: [], message: 'App stopped', notices: {} });
}
