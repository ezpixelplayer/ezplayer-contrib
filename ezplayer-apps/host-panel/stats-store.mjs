// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The host panel's statistics: what the apps report (stats.mjs in every app) kept night by night, in the panel's private
 * document "stats". A night ends at a set hour (06:00 by default), so a show that goes past midnight is one night.
 *
 * stats = { v: 1, since, nights: { 'YYYY-MM-DD': { apps: { <appId>: Night } } }, best: { <appId>: Best }, recent: [...] }
 * Night = { games, players, uses, usesBy: { what: n }, wins, cpuWins, top: { score, name, at } | null, hours: [24] }
 */

export const MAX_NIGHTS = 400, MAX_RECENT = 300;
const pad = (n) => String(n).padStart(2, '0');

export function emptyStats(now = Date.now()) { return { v: 1, since: now, nights: {}, best: {}, recent: [] }; }

/** the night a moment belongs to (local time of this computer): before nightEnds o'clock it is still the night before */
export function nightOf(at, nightEnds = 6) {
    const d = new Date(at);
    if (d.getHours() < nightEnds) d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** a stats document read back: anything broken is dropped, so a bad document never stops the panel */
export function cleanStats(o, now = Date.now()) {
    if (!o || typeof o !== 'object' || o.v !== 1 || !o.nights || typeof o.nights !== 'object') return emptyStats(now);
    // every night, app entry and record checked: a damaged one is dropped (it made every later report throw)
    const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0), nights = {}, best = {};
    const keys = Object.keys(o.nights).filter((k) => /^\d{4}-\d\d-\d\d$/.test(k)).sort().slice(-400);   // at most 400 nights, the newest
    for (const k of keys) {
        const nt = o.nights[k];
        if (!nt || typeof nt !== 'object' || !nt.apps || typeof nt.apps !== 'object') continue;
        const apps = {};
        for (const [id, a] of Object.entries(nt.apps)) {
            if (!appOk(id) || !a || typeof a !== 'object') continue;
            const usesBy = {};
            if (a.usesBy && typeof a.usesBy === 'object') for (const [w, n] of Object.entries(a.usesBy)) if (typeof w === 'string' && w.length <= 30 && w !== '__proto__') usesBy[w] = num(n);
            const top = a.top && typeof a.top === 'object' && Number.isFinite(a.top.score) ? { score: a.top.score, name: cleanName(a.top.name) } : null;
            const hours = Array.isArray(a.hours) && a.hours.length === 24 ? a.hours.map(num) : Array(24).fill(0);
            apps[id] = { games: num(a.games), players: num(a.players), uses: num(a.uses), usesBy, wins: num(a.wins), cpuWins: num(a.cpuWins), top, hours };
        }
        nights[k] = { ...nt, apps };
    }
    if (o.best && typeof o.best === 'object') for (const [id, b] of Object.entries(o.best))
        if (appOk(id) && b && typeof b === 'object' && Number.isFinite(b.score)) best[id] = { ...b, name: cleanName(b.name) };
    return { v: 1, since: Number.isFinite(o.since) ? o.since : now, nights, best, recent: Array.isArray(o.recent) ? o.recent.filter((r) => r && typeof r === 'object').slice(-MAX_RECENT) : [] };
}

const appOk = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s);
// own keys only: an app id or a "what" like "constructor" or "toString" must not find what every object inherits
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);

/**
 * adds one event an app sent ({ type:'stat', app, kind:'game'|'use', at, players, winner, cpuWon, n, what }).
 * opts: { nightEnds, keepNames }. Returns true when something was counted.
 */
export function addEvent(stats, d, opts = {}, receivedAt = Date.now()) {
    if (!d || d.type !== 'stat' || !appOk(d.app) || (d.kind !== 'game' && d.kind !== 'use')) return false;
    // the time is the panel's own, unless the report waited in the app while the panel was stopped: then when it happened
    // (the app's "at", taken only within the last 12 hours and not in the future, as the clocks are the same computer's)
    const sent = Number(d.at), at = Number.isFinite(sent) && sent <= receivedAt + 60_000 && sent >= receivedAt - 12 * 3600_000 ? Math.min(sent, receivedAt) : receivedAt, night = nightOf(at, opts.nightEnds ?? 6), hour = new Date(at).getHours();
    if (!stats.nights[night]) {   // a new night: only the latest nights are kept (a season is far shorter than this)
        const keys = Object.keys(stats.nights).sort();
        for (const k of keys.slice(0, Math.max(0, keys.length - MAX_NIGHTS + 1))) delete stats.nights[k];
    }
    const nt = own(stats.nights, night) ?? (stats.nights[night] = { apps: {} });
    const a = own(nt.apps, d.app) ?? (nt.apps[d.app] = { games: 0, players: 0, uses: 0, usesBy: {}, wins: 0, cpuWins: 0, top: null, hours: Array(24).fill(0) });
    const named = (s) => (opts.keepNames === false ? '' : cleanName(s));
    if (d.kind === 'use') {
        const n = Math.max(1, Math.min(1000, Math.round(Number(d.n) || 1)));
        a.uses += n; a.hours[hour] += n;
        const w = typeof d.what === 'string' && /^[\w -]{1,24}$/.test(d.what) && d.what !== '__proto__' ? d.what : '';
        if (w) a.usesBy[w] = (own(a.usesBy, w) ?? 0) + n;
        return true;
    }
    const people = (Array.isArray(d.players) ? d.players : []).slice(0, 12);
    a.games += 1; a.players += people.length; a.hours[hour] += 1;
    if (d.cpuWon) a.cpuWins += 1; else if (d.winner) a.wins += 1;
    let best = null;
    for (const p of people) if (Number.isFinite(p?.score) && (!best || p.score > best.score)) best = { score: Math.round(p.score), name: named(p.name), at };
    if (best) {
        if (!a.top || best.score > a.top.score) a.top = best;
        const b = own(stats.best, d.app);
        if (!b || best.score > b.score) stats.best[d.app] = { ...best, night };
    }
    stats.recent.push({ at, app: d.app, players: people.length, winner: named(d.winner), cpuWon: !!d.cpuWon, ...(best ? { top: best.score } : {}) });
    if (stats.recent.length > MAX_RECENT) stats.recent.splice(0, stats.recent.length - MAX_RECENT);
    // only the latest nights are kept (a season is far shorter than this)
    const keys = Object.keys(stats.nights).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_NIGHTS))) delete stats.nights[k];
    return true;
}

/** the season's totals per app: games, players, uses, and the best score ever (for the page) */
export function seasonOf(stats) {
    const out = {};
    for (const nt of Object.values(stats.nights)) for (const [app, a] of Object.entries(nt.apps)) {
        const s = own(out, app) ?? (out[app] = { games: 0, players: 0, uses: 0, nights: 0 });
        s.games += a.games; s.players += a.players; s.uses += a.uses; s.nights += 1;
    }
    for (const [app, b] of Object.entries(stats.best)) if (own(out, app)) out[app].best = b;
    return out;
}
