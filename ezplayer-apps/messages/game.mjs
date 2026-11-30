// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * Messages on the lights: visitors send a message (their own words or one of the show's), an effect of the season, or
 * a drawing, and each is shown on the matrix in turn. A word filter, a wait between requests per phone and a queue.
 * Messages can also go along the house: they scroll along the icicle models, following the roofline, over snow
 * (house.mjs keeps the house's leases, ribbon.mjs finds the drops and draws them).
 */

import { num, hex, hsv } from './player.mjs';
import fs from 'node:fs';
import { Text, Fx, Anim, FX_LIST, FX_NAMES, PAL, hexRgb, plain, isBad, setBadExtra } from './lights.mjs';
import { readGif } from './gif.mjs';
import { THEME } from './theme.mjs';
import { House, namesOf } from './house.mjs';
import { layoutText, letterColours } from './ribbon.mjs';

/** the pictures: the GIFs of the ShowPlay page, in page/gifs (served with the phones' page) */
const GIF_DIR = new URL('./page/gifs/', import.meta.url);
const GIF_THEMES = { Halloween: 'hw', Christmas: 'xm', Celebrations: 'ev' };
let PACK = [];
try { PACK = JSON.parse(fs.readFileSync(new URL('pack.json', GIF_DIR), 'utf8')).filter((g) => /^[\w-]+\.gif$/.test(g.f) && fs.existsSync(new URL(g.f, GIF_DIR))); }
catch (e) { console.log('pictures:', e.message); }
const gifCache = new Map();
function gifOf(f) {
    if (!gifCache.has(f)) { if (gifCache.size > 40) gifCache.clear(); gifCache.set(f, readGif(fs.readFileSync(new URL(f, GIF_DIR)))); }
    return gifCache.get(f);
}

export const minSize = { w: 8, h: 5 };
const DEFAULTS = { target: '', fps: 25, brightness: 100, theme: THEME.fx ?? 'xm', free: true, presets: THEME.presets ?? 'Merry Christmas!\nHappy holidays!\nHo ho ho!\nLet it snow!', badWords: '',
    textSecs: 15, fxSecs: 15, drawSecs: 15, gifSecs: 10, waitSecs: 20, queueMax: 10, text: true, fx: true, draw: true, gif: true, gifAll: false };
// along the house: where messages show, the icicle and outline models, and how they look there
const HOUSE = { where: 'matrix', house: '', outlines: '', houseOrder: 'list', reverse: false, letterRows: 'common', letters: 'alt',
    col1: THEME.cols?.[0] ?? 'ff2a2a', col2: THEME.cols?.[1] ?? '39d353', houseBg: 'snow', bgColor: 'ffd9a0', bgDim: 35, between: 'show', houseSpeed: 8, houseTimes: 1 };
const ONE_OF = { where: ['matrix', 'house', 'both'], houseOrder: ['list', 'pos'], letters: ['alt', 'one', 'rainbow'], houseBg: ['snow', 'twinkle', 'rainbow', 'steady', 'none'], between: ['show', 'bg', 'rainbow'] };

/** the house's settings (also those of the settings page's test, which are not saved) */
export function cleanHouse(raw, d = HOUSE) {
    const s = {};
    for (const k of Object.keys(HOUSE)) s[k] = d[k];
    if (!raw || typeof raw !== 'object') return s;
    for (const [k, list] of Object.entries(ONE_OF)) if (list.includes(raw[k])) s[k] = raw[k];
    for (const k of ['house', 'outlines']) if (typeof raw[k] === 'string') s[k] = namesOf(raw[k]).join(', ');
    if (typeof raw.reverse === 'boolean') s.reverse = raw.reverse;
    const lr = String(raw.letterRows ?? '');
    if (lr === 'common' || lr === 'shortest') s.letterRows = lr; else if (/^\d+$/.test(lr) && +lr >= 3 && +lr <= 12) s.letterRows = +lr;
    for (const k of ['col1', 'col2', 'bgColor']) s[k] = hex(raw[k], s[k]);
    s.bgDim = num(raw.bgDim, 0, 100, s.bgDim);
    s.houseSpeed = num(raw.houseSpeed, 2, 30, s.houseSpeed);
    s.houseTimes = num(raw.houseTimes, 1, 5, s.houseTimes);
    return s;
}

export function cleanSettings(raw) {
    const s = { ...DEFAULTS, ...cleanHouse(raw) };
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.target === 'string') s.target = raw.target.trim();
    s.fps = num(raw.fps, 5, 30, s.fps);
    s.brightness = num(raw.brightness, 10, 100, s.brightness);
    if (FX_LIST[raw.theme]) s.theme = raw.theme;
    for (const k of ['free', 'text', 'fx', 'draw', 'gif', 'gifAll']) if (typeof raw[k] === 'boolean') s[k] = raw[k];
    if (typeof raw.presets === 'string') s.presets = raw.presets.slice(0, 2000);
    if (typeof raw.badWords === 'string') s.badWords = raw.badWords.slice(0, 3000);
    setBadExtra(s.badWords);   // the show's own blocked words, on top of the built-in Portuguese and English list
    for (const [k, lo, hi] of [['textSecs', 5, 120], ['fxSecs', 5, 120], ['drawSecs', 5, 120], ['gifSecs', 3, 120], ['waitSecs', 0, 600], ['queueMax', 1, 50]]) s[k] = num(raw[k], lo, hi, s[k]);
    if (s.where === 'house') { s.target = ''; s.noMatrix = true; }   // player.mjs then needs no matrix
    return s;
}

/** the pictures visitors can pick: the ones of the theme, or all of them */
export const gifsOf = (s) => PACK.filter((g) => s.gifAll || GIF_THEMES[g.t] === s.theme);

/** an animated picture, as big as fits on the matrix (keeping its shape), in the middle, looping */
class GifAnim extends Anim {
    constructor(w, h, gif) {
        super(w, h);
        this.g = gif; this.total = gif.frames.reduce((a, f) => a + f.ms, 0);
        const k = Math.min(w / gif.w, h / gif.h);
        this.dw = Math.max(1, Math.floor(gif.w * k)); this.dh = Math.max(1, Math.floor(gif.h * k));
        this.ox = Math.floor((w - this.dw) / 2); this.oy = Math.floor((h - this.dh) / 2);
    }
    frame(t) {
        let ms = (t * 1000) % this.total, f = this.g.frames[0];
        for (const x of this.g.frames) { if (ms < x.ms) { f = x; break; } ms -= x.ms; }
        const { w, dw, dh, ox, oy, g } = this;
        this.buf.fill(0);
        for (let y = 0; y < dh; y++) {
            const sy = Math.floor(y * g.h / dh);
            for (let x = 0; x < dw; x++) {
                const si = (sy * g.w + Math.floor(x * g.w / dw)) * 3, o = ((oy + y) * w + ox + x) * 3;
                this.buf[o] = f.rgb[si]; this.buf[o + 1] = f.rgb[si + 1]; this.buf[o + 2] = f.rgb[si + 2];
            }
        }
        return this.buf;
    }
}

export const presetsOf = (s) => s.presets.split('\n').map((x) => plain(x).trim().slice(0, 40)).filter((x) => x && !isBad(x)).slice(0, 20);

/** a drawing made on the phone (colour indexes of PAL), stretched to the matrix */
class Drawing extends Anim {
    constructor(w, h, dw, dh, px) {
        super(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = +px[Math.floor(y * dh / h) * dw + Math.floor(x * dw / w)];
            if (v) this.px(x, y, hexRgb(PAL[v]));
        }
    }
}

export class Game {
    static startTypes = ['text', 'fx', 'draw', 'gif'];
    live = 'houseTest';   // the settings page's "Show a test on the house" (read twice a second by player.mjs)

    constructor(s) {
        this.s = s; this.w = 32; this.h = 16; this.reset(); this.byPhone = new Map(); this.n = 0; this.usesBy = {};
        this.test = null; this.testN = null; this.sweep0 = Date.now();
        this.house = new House(this);
        this.house.start('messages');   // only when run by the player (not in the tests)
    }
    get onHouse() { return this.s.where !== 'matrix'; }

    size(w, h) { this.w = w; this.h = h; }
    drawSize() {      // the phone draws at most 32 squares a side, keeping the matrix's shape
        const k = Math.min(1, 32 / Math.max(this.w, this.h));
        return [Math.max(4, Math.round(this.w * k)), Math.max(4, Math.round(this.h * k))];
    }

    reset() { this.phase = 'idle'; this.queue = []; this.cur = null; this.players = []; }

    handle(client, d, now) {
        const kind = d.type;
        if (!['text', 'fx', 'draw', 'gif'].includes(kind)) return '';
        if (!this.s[kind] || (this.s.where === 'house' && kind !== 'text')) return 'That is switched off right now.';
        if (this.s.where === 'house' && !this.house.ready) return 'The lights along the house are not ready yet. Try again in a moment.';
        const last = this.byPhone.get(client) ?? 0;
        const left = Math.ceil((last + this.s.waitSecs * 1000 - now) / 1000);
        if (left > 0) return `You can send another in ${left} s.`;
        if (this.queue.length >= this.s.queueMax) return 'The lights are busy. Try again in a moment.';
        let item;
        if (kind === 'text') {
            const t = plain(String(d.text ?? '')).replace(/\s+/g, ' ').trim().slice(0, 40);
            if (!t) return 'Write a message first.';
            if (!this.s.free && !presetsOf(this.s).includes(t)) return 'Pick one of the messages.';
            if (isBad(t)) return 'That message cannot be shown.';
            const c = Number.isInteger(d.color) && d.color >= 1 && d.color < PAL.length ? d.color : 1;
            item = { kind, label: t, text: t, color: PAL[c] };
        } else if (kind === 'fx') {
            if (!FX_LIST[this.s.theme].some(([k]) => k === d.fx)) return 'Pick one of the effects.';
            item = { kind, label: FX_NAMES[d.fx], fx: d.fx };
        } else if (kind === 'gif') {
            const g = gifsOf(this.s).find((x) => x.f === d.f);
            if (!g) return 'Pick one of the pictures.';
            try { gifOf(g.f); } catch (e) { return 'That picture cannot be shown.'; }
            item = { kind, label: g.n, f: g.f };
        } else {
            const [dw, dh] = this.drawSize();
            const px = String(d.px ?? '');
            if (d.w !== dw || d.h !== dh || px.length !== dw * dh || !/^[0-8]+$/.test(px)) return 'The drawing did not arrive right. Try again.';
            if (!/[1-8]/.test(px)) return 'Draw something first.';
            item = { kind, label: 'a drawing', dw, dh, px };
        }
        item.client = client; item.n = ++this.n;
        this.queue.push(item);
        const what = { text: 'message', fx: 'effect', gif: 'picture', draw: 'drawing' }[kind];   // for the statistics
        this.usesBy[what] = (this.usesBy[what] ?? 0) + 1;
        this.byPhone.set(client, now);
        if (this.byPhone.size > 2000) for (const [k, v] of this.byPhone) if (now - v > 3600000) this.byPhone.delete(k);
        return '';
    }

    next(now) {
        const it = this.queue.shift();
        if (!it) { this.cur = null; this.phase = 'idle'; return; }
        it.anim = this.make(it);
        let secs = it.kind === 'text' ? Math.max(this.s.textSecs, it.anim.seconds()) : it.kind === 'fx' ? this.s.fxSecs : it.kind === 'gif' ? this.s.gifSecs : this.s.drawSecs;
        it.house = it.kind === 'text' && this.onHouse ? this.houseText(it.text, this.s) : null;
        // along the house a message goes from one end to the other (N times); with the matrix too, whichever is longer
        if (it.house) secs = this.s.where === 'house' ? it.house.secs : Math.max(secs, it.house.secs);
        it.t0 = now; it.until = now + secs * 1000;
        this.cur = it; this.phase = 'showing';
    }

    make(it) {
        const { w, h } = this;
        return it.kind === 'text' ? new Text(w, h, it.text, hexRgb(it.color)) : it.kind === 'fx' ? new Fx(w, h, it.fx) : it.kind === 'gif' ? new GifAnim(w, h, gifOf(it.f)) : new Drawing(w, h, it.dw, it.dh, it.px);
    }

    step(now) {
        if (this.onHouse) this.house.ribbonFor(this.s);   // the house's pixels are read before the first message
        if (this.cur && now < this.cur.until) return;
        if (this.cur || this.queue.length) this.next(now);
    }

    render(out, w, h, now) {
        if (!this.cur) return;
        if (this.cur.anim.w !== w || this.cur.anim.h !== h) { this.size(w, h); this.cur.anim = this.make(this.cur); }
        out.set(this.cur.anim.frame((now - this.cur.t0) / 1000));
    }

    // ---- along the house
    /** a text laid out for the house: its columns, where its rows start, one pass and the whole time */
    houseText(text, s) {
        const rib = this.house.ribbonFor(s);
        if (!rib || !rib.W) return null;
        const lay = layoutText(text, rib.rows), pass = rib.W + lay.cols.length;
        return { lay, top: Math.max(0, Math.floor((rib.rows - lay.h) / 2)), pass, secs: pass / s.houseSpeed * s.houseTimes };
    }

    /** what the house shows now: null = nothing (its models go back to the show) */
    housePlan(now) {
        if (this.test && now >= this.test.until) this.test = null;
        if (this.test) { const T = this.test; return { s: T.s, draw: (sc, n) => this.drawTest(sc, T, n) }; }
        const s = this.s, cur = this.cur;
        if (!this.onHouse || !namesOf(s.house).length) return null;
        if (cur?.house && now < cur.t0 + cur.house.secs * 1000) return { s, draw: (sc, n) => this.drawText(s, cur.house, (n - cur.t0) / 1000, cur.color, n) };
        if (s.between === 'show') return null;
        return { s, draw: (sc, n) => this.drawBg(s, n) };
    }

    drawBg(s, now) {
        const ph = ((now - this.sweep0) / 1000) % 12;   // "rainbow": a sweep along the house every 12 seconds, 4 seconds long
        return { t: now / 1000, bg: s.houseBg, bgColor: hexRgb(s.bgColor), dim: 1, sweep: s.between === 'rainbow' && ph < 4 ? ph / 4 : null };
    }

    drawText(s, h, t, color, now) {
        const pos = (t * s.houseSpeed) % h.pass;   // from the right end to the left end, again for each pass
        return { t: now / 1000, bg: s.houseBg, bgColor: hexRgb(s.bgColor), dim: s.bgDim / 100,
            text: { lay: h.lay, top: h.top, pos, colour: letterColours(s.letters, hexRgb(s.col1), hexRgb(s.col2), hexRgb(color ?? s.col1)) } };
    }

    /** the settings page's test: each model in its own colour with its number for 4 s (the order, and that all are there), then a sample text */
    drawTest(scene, T, now) {
        const t = (now - T.t0) / 1000, rib = scene.rib;
        if (t < 4) {
            const flash = rib.maps.map((m, i) => hsv(i / Math.max(3, rib.maps.length) * 0.85, 1, 1));
            const digits = rib.order.map((name, i) => {
                const lay = layoutText(String(i + 1), rib.rows), idx = rib.cols.map((c, k) => (c.model === name ? k : -1)).filter((k) => k >= 0);
                return { lay, top: Math.max(0, Math.floor((rib.rows - lay.h) / 2)), at: Math.round((idx[0] + idx[idx.length - 1]) / 2 - lay.cols.length / 2), colour: [255, 255, 255] };
            });
            return { t: now / 1000, bg: 'none', bgColor: [0, 0, 0], dim: 0, flash, digits };
        }
        if (!T.h || T.rows !== rib.rows || T.W !== rib.W) { T.h = this.houseText(T.text, T.s); T.rows = rib.rows; T.W = rib.W; T.at = t; }
        if (!T.h) return { t: now / 1000, bg: 'none', bgColor: [0, 0, 0], dim: 0 };
        return this.drawText(T.s, T.h, t - T.at, T.s.col1, now);
    }

    /** the live document of the settings page: { n, secs, settings } (n changes at each press; secs 0 stops). A document
     *  left from before the app started is not shown again: the first read is only remembered (404 counts as a read). */
    onLive(o, now) {
        const n = o && typeof o === 'object' ? o.n : 'none';
        if (n === this.testN) return;
        const first = this.testN === null;
        this.testN = n;
        if (first || n === 'none') return;
        const secs = Math.max(0, Math.min(300, +o.secs || 0));
        const s = { ...this.s, ...cleanHouse(o.settings, this.s) };
        this.test = secs ? { t0: now, until: now + secs * 1000, s, text: 'TEST 1 2 3  ' + (presetsOf(this.s)[0] ?? '') } : null;
    }

    message() {
        if (!this.cur) return 'Send a message, a picture, an effect or a drawing to the lights!';
        return `On the lights now: ${this.cur.label}`;
    }

    status() {
        const s = this.s;
        return { theme: s.theme, fx: FX_LIST[s.theme], free: s.free, presets: presetsOf(s), colors: PAL, waitSecs: s.waitSecs, drawSize: this.drawSize(),
            allow: s.where === 'house' ? { text: s.text, fx: false, draw: false, gif: false } : { text: s.text, fx: s.fx, draw: s.draw, gif: s.gif && gifsOf(s).length > 0 },
            gifs: s.gif && s.where !== 'house' ? gifsOf(s).map((g) => [g.f, g.n]) : [], players: [],
            house: this.onHouse, houseInfo: this.onHouse || this.test ? this.house.info : '', houseTest: this.test ? Math.max(0, Math.ceil((this.test.until - Date.now()) / 1000)) : 0,
            now: this.cur ? { kind: this.cur.kind, label: this.cur.kind === 'draw' ? 'a drawing' : this.cur.label, id: this.cur.client, until: this.cur.until } : null,
            queue: this.queue.map((q) => ({ id: q.client, kind: q.kind })) };
    }
}
