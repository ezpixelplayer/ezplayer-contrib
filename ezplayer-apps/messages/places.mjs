// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * A matrix place of Messages on the lights, the part that talks to EZPlayer: it finds the model (its size), and keeps one
 * overlay lease on it (grid, exclusive, blend replace, with the app token, as PR #21 made them) only while the place
 * shows something, closed as soon as its queue is empty so the model goes back to the show. Each matrix place runs on
 * its own clock, next to the house places (house.mjs) and to player.mjs (events, status, settings, statistics), so a
 * slow or refused model never holds up the others.
 *
 * The same rules as player.mjs: no request may hang (time limits), a lease that fails to open is tried again after 3 s,
 * frames refused 3 times in a row open the lease again (the player restarted, or the lease expired while it stalled).
 *
 * The game gives: showing() -> bool, render(out, w, h, now), size(w, h), problem(text) when the model is missing or too
 * small ('' when found again), refused(why) when the lease is refused, and brightness() / fps(). Without EZP_APP_TOKEN
 * (the tests) nothing is started.
 */

import { gridMax } from './screen.mjs';

const MAX_GRID_PIXELS = 40000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (ms) => AbortSignal.timeout(ms);

export class MatrixLights {
    constructor(model, minSize, hooks) {
        this.model = model; this.minSize = minSize; this.hk = hooks;
        this.state = 'loading';   // 'loading' (not looked for yet), 'ok', 'problem' (missing, too small, player not reachable)
        this.problem = ''; this.lease = null; this.quit = false; this.started = false;
    }

    start(name) {
        if (this.started || !process.env.EZP_APP_TOKEN) return;
        this.started = true; this.name = name;
        const stop = () => { this.quit = true; };
        process.on('SIGTERM', stop);
        process.on('SIGINT', stop);
        void this.loop().finally(() => { process.off('SIGTERM', stop); process.off('SIGINT', stop); });
    }
    stop() { this.quit = true; }

    setProblem(state, text) { this.state = state; if (text !== this.problem) { this.problem = text; this.hk.problem(text); } }

    /** the model's size (scaled down when it has more pixels than a frame may carry) */
    async find(base) {
        const m = this.model, { w: mw, h: mh } = this.minSize;
        try {
            const res = await fetch(`${base}/api/ezp/overlays/targets?model=${encodeURIComponent(m)}&detail=submodels`, { signal: within(5000) });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const t = ((await res.json()).targets ?? []).find((x) => (x.target ?? x.model) === m);
            if (!t) return this.setProblem('problem', `"${m}" is not in the show any more; check the app settings.`);
            // a custom model drawn as a grid (a garage door, a panel) has only a render buffer: its frames go through it
            this.format = t.width ? 'grid' : t.buffer ? 'buffer' : 'grid';
            let w = t.width ?? t.buffer?.width, h = t.height ?? t.buffer?.height;
            if (!(w >= mw && h >= mh)) return this.setProblem('problem', `"${m}" is too small (it needs at least ${mw} x ${mh} pixels).`);
            const gmax = gridMax(m, MAX_GRID_PIXELS);   // more pixels on a projector or a screen (screen.mjs)
            if (w * h > gmax) {
                const k = Math.sqrt(gmax / (w * h));
                w = Math.max(mw, Math.round(w * k)); h = Math.max(mh, Math.round(h * k));
            }
            this.gw = w; this.gh = h; this.hk.size(w, h);
            this.setProblem('ok', '');
        } catch (e) { this.setProblem('problem', `Player not reachable for "${m}": ${e.message}`); }
    }

    async loop() {
        const base = (process.env.EZP_API_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
        const json = { 'x-ezp-app-token': process.env.EZP_APP_TOKEN, 'content-type': 'application/json' };
        const close = async (l) => { if (l) await fetch(`${base}/api/ezp/overlays/${l.id}?token=${l.token}`, { method: 'DELETE', signal: within(3000) }).catch(() => undefined); };
        let foundAt = -Infinity, failedAt = -Infinity, fails = 0;
        while (!this.quit) {
            const now = Date.now();
            try {   // one bad frame must not stop the place: the lease is opened again
                // the model is looked for at the start, again every 10 s while it is missing, and every 30 s while idle (the layout may change)
                if (!this.lease && now - foundAt > (this.state === 'ok' ? 30000 : 10000)) { foundAt = now; await this.find(base); }
                const on = this.state === 'ok' && this.hk.showing();
                if (on && !this.lease && now - failedAt > 3000) {
                    try {
                        const r = await fetch(`${base}/api/ezp/overlays`, { method: 'POST', headers: json, signal: within(5000),
                            body: JSON.stringify({ model: this.model, format: this.format ?? 'grid', width: this.gw, height: this.gh, name: `${this.name}: ${this.model}`, mode: 'exclusive', blend: 'replace', ttlMs: 10_000 }) });
                        const o = await r.json().catch(() => ({}));
                        if (!o.ok || !o.lease) throw new Error(o.error ?? `HTTP ${r.status}`);
                        this.lease = { ...o.lease, payload: new Uint8Array(o.lease.frameBytes), seq: 1 };
                        fails = 0;
                        console.log(`Lease ${o.lease.id} on ${this.model} (${o.lease.width} x ${o.lease.height})`);
                        if (o.lease.width && o.lease.height) this.hk.size(o.lease.width, o.lease.height);
                    } catch (e) {
                        failedAt = now;
                        console.log(`Could not light ${this.model}: ${e.message}`);
                        this.hk.refused(e.message);   // the place's requests are dropped (their phones are told), like player.mjs
                    }
                }
                const l = this.lease;
                if (l && !on) { this.lease = null; await close(l); }
                else if (l) {
                    l.payload.fill(0);
                    this.hk.render(l.payload, l.width, l.height, Date.now());
                    const k = this.hk.brightness();
                    if (k < 1) for (let i = 0; i < l.payload.length; i++) l.payload[i] = l.payload[i] * k;
                    const ok = await fetch(`${base}/api/ezp/overlays/${l.id}/frame?token=${l.token}&seq=${l.seq++}`, { method: 'PUT',
                        headers: { 'content-type': 'application/octet-stream' }, body: l.payload, signal: within(3000) }).then((r) => r.ok, () => false);
                    if (ok) fails = 0;
                    else if (++fails >= 3) {   // the lease is gone: opened again in 3 s
                        console.log(`Frames refused on ${this.model}: opening the lease again`);
                        this.lease = null; failedAt = Date.now();
                        await close(l);
                    }
                }
            } catch (e) {
                console.log(`${this.model}: ${e?.stack ?? e}`);
                const l = this.lease; this.lease = null; await close(l);
                await sleep(1000);
            }
            await sleep(this.lease ? Math.max(5, 1000 / (this.hk.fps() || 20) - (Date.now() - now)) : 150);
        }
        const l = this.lease; this.lease = null; await close(l);
    }
}
