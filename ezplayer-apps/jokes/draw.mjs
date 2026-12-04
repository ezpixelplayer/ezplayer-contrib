// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * Drawing the jokes: the mouth shapes a line of text makes, the characters drawn on a matrix (each one looks like its
 * kind of voice: a woman, a man, a girl, a boy, Santa, an elf or a robot, dressed in the character's colour), where they
 * stand on the matrix, and a line of text shown still (in one or more rows, when it fits) or scrolling once.
 * No dependencies; nothing here talks to the player.
 */

import { Text } from './lights.mjs';

// ---- mouths: xLights' Preston Blair shapes
export const MOUTHS = ['rest', 'E', 'AI', 'O', 'U', 'etc', 'MBP', 'FV', 'L', 'WQ'];
const OPEN = { rest: 0, MBP: 0, E: 0.5, etc: 0.5, FV: 0.35, L: 0.55, AI: 1, O: 0.8, U: 0.4, WQ: 0.4 };
export const openOf = (shape) => OPEN[shape] ?? 0;

function letterShape(c) {
    c = c.toLowerCase();
    if ('ai'.includes(c)) return 'AI';
    if (c === 'o') return 'O';
    if (c === 'e' || c === 'y') return 'E';
    if (c === 'u') return 'U';
    if (c === 'w' || c === 'q') return 'WQ';
    if ('mbp'.includes(c)) return 'MBP';
    if (c === 'f' || c === 'v') return 'FV';
    if (c === 'l') return 'L';
    if (/[a-z0-9]/.test(c)) return 'etc';
    return 'rest';
}

/** the mouth shapes of a line said in `secs` seconds: shapeAt(t) for t in seconds since the line began */
export function speech(text, secs) {
    const shapes = [];
    for (const c of String(text)) { const sh = letterShape(c); if (sh !== 'rest' || shapes[shapes.length - 1] !== 'rest') shapes.push(sh); }
    // a mouth cannot move faster than about 9 shapes a second: letters are merged to fit
    const talk = Math.max(0.3, secs * 0.85), n = Math.max(1, Math.min(shapes.length, Math.round(talk * 9))), step = shapes.length / n;
    const track = [];
    for (let i = 0; i < n; i++) { const part = shapes.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step))); track.push(part.find((x) => x !== 'rest' && x !== 'etc') ?? part[0] ?? 'rest'); }
    return (t) => (t < 0 || t >= talk ? 'rest' : track[Math.min(track.length - 1, Math.floor(t / talk * track.length))]);
}

/** laughing: the mouth opens and closes quickly */
export const laughShape = (t) => (Math.floor(t * 7) % 2 ? 'E' : 'AI');

// ---- a drawn character: the look follows its kind of voice (a woman, a man, a girl, a boy, Santa, an elf, a robot)
const WHITE = [255, 255, 255], RED = [230, 25, 25], GREEN = [30, 190, 60], GOLD = [255, 190, 30], DARK = [0, 0, 0];
const SKIN = [175, 95, 50], SKIN_IN = [240, 165, 115], CHEEK = [255, 80, 110], LIPS = [255, 50, 70], LIPSTICK = [255, 30, 140], MOUTH_IN = [110, 0, 10];
const HAIR = { woman: [255, 215, 0], man: [150, 70, 15], girl: [190, 80, 20], boy: [200, 110, 20], elf: [255, 120, 20] }, METAL = [150, 175, 200], METAL_IN = [35, 45, 60], LED = [0, 220, 255];
const k3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const LOOKS = ['woman', 'man', 'girl', 'boy', 'santa', 'elf', 'robot'];

/**
 * one character: put(x, y, rgb), the middle of its head (cx, cy), head radius r, its look ('woman', 'man', 'girl', 'boy',
 * 'santa', 'elf', 'robot'), its colour (the clothes), mouth shape, eyes shut, brightness k (the ones not speaking are
 * dimmer). It needs about 0.9 r above the head (hair, a hat) and 0.5 r below the chin (the shoulders), 1.5 r each side.
 */
export function drawCharacter(put, cx, cy, r, look, col, shape, blink = false, k = 1) {
    if (look === 'child') look = 'girl';
    if (!LOOKS.includes(look)) look = 'woman';
    const kid = look === 'girl' || look === 'boy';
    const p = (x, y, c) => put(Math.round(x), Math.round(y), k3(c, k));
    const R = Math.max(2, r), small = R < 6, o = openOf(shape);
    const box = (x0, y0, x1, y1, f) => { for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) { const c = f(x, y); if (c) p(x, y, c); } };
    const ell = (ex, ey, rx, ry, c, keep = () => true) => box(ex - rx - 1, ey - ry - 1, ex + rx + 1, ey + ry + 1, (x, y) => (((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 <= 1 && keep(x, y) ? c : null));
    const line = (x0, y0, x1, y1, c, th = 1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let d = 0; d < th; d++) p(x, y + d, c); } };
    const tri = (ax, ay, bx, by, qx, qy, c) => box(Math.min(ax, bx, qx), Math.min(ay, by, qy), Math.max(ax, bx, qx), Math.max(ay, by, qy), (x, y) => {
        const s1 = (x - bx) * (ay - by) - (ax - bx) * (y - by), s2 = (x - qx) * (by - qy) - (bx - qx) * (y - qy), s3 = (x - ax) * (qy - ay) - (qx - ax) * (y - ay);
        return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0) ? c : null;
    });
    const robot = look === 'robot', HR = kid ? R * 0.9 : R;   // a child's head is a little smaller
    const chin = cy + HR, shoulders = cy + R * 1.5;

    // the shoulders, in the character's colour (Santa: red with a white trim; a robot: a box)
    if (robot) { box(cx - R * 0.8, chin + 1, cx + R * 0.8, shoulders, (x, y) => (Math.abs(x - cx) > R * 0.8 - 1 || y > shoulders - 1 ? col : k3(col, 0.45))); }
    else ell(cx, cy + R * 2.15, R * 1.15, R * 1.25, look === 'santa' ? RED : col, (x, y) => y <= shoulders && y > chin - 1);
    if (look === 'santa') line(cx - R * 0.95, shoulders, cx + R * 0.95, shoulders, WHITE, Math.max(1, Math.round(R * 0.08)));

    // long hair behind the head
    if (look === 'woman') ell(cx, cy + R * 0.25, R * 1.12, R * 1.2, HAIR.woman, (x, y) => y <= cy + R * 1.25);
    // ears: an elf's are pointed
    if (look === 'elf' && !small) for (const s of [-1, 1]) tri(cx + s * HR * 0.85, cy - R * 0.15, cx + s * HR * 0.85, cy + R * 0.25, cx + s * HR * 1.5, cy - R * 0.55, SKIN);

    // the head
    if (robot) {
        box(cx - R * 0.95, cy - R * 0.9, cx + R * 0.95, cy + R * 0.85, (x, y) => (Math.abs(x - cx) >= R * 0.95 - 1 || y <= cy - R * 0.9 + 1 || y >= cy + R * 0.85 - 1 ? METAL : METAL_IN));
        if (!small) for (const s of [-1, 1]) box(cx + s * R * 1.05 - 1, cy - R * 0.15, cx + s * R * 1.05, cy + R * 0.15, () => METAL);   // bolts
        line(cx, cy - R * 0.9, cx, cy - R * 1.45, METAL);
        ell(cx, cy - R * 1.55, Math.max(0.7, R * 0.12), Math.max(0.7, R * 0.12), Math.floor(Date.now() / 400) % 2 ? RED : col);
    } else {
        const edge = Math.max(0.8, HR * 0.1);
        box(cx - HR - 1, cy - HR - 1, cx + HR + 1, cy + HR + 1, (x, y) => { const d = Math.hypot((x - cx) / 0.92, y - cy); return d <= HR ? (d >= HR - edge ? SKIN : SKIN_IN) : null; });
    }

    // hair and hats on top of the head
    const top = cy - HR;
    if (look === 'woman') { ell(cx - R * 0.2, cy - R * 0.62, R * 0.85, R * 0.5, HAIR.woman, (x, y) => y <= cy - R * 0.5 + (x - cx) * 0.25); ell(cx + R * 0.35, cy - R * 0.7, R * 0.6, R * 0.35, HAIR.woman); p(cx + R * 1.1, cy + R * 0.35, col); p(cx - R * 1.1, cy + R * 0.35, col); }
    if (look === 'man') {
        ell(cx, cy - R * 0.62, R * 0.95, R * 0.5, HAIR.man, (x, y) => y <= cy - R * 0.55);
        for (const s of [-1, 1]) box(cx + s * R * 0.92 - (s > 0 ? R * 0.12 : 0), cy - R * 0.6, cx + s * R * 0.92 + (s < 0 ? R * 0.12 : 0), cy - R * 0.05, () => HAIR.man);   // sideburns
    }
    if (look === 'girl') {   // a fringe and two bunches with bows in the character's colour
        for (const s of [-1, 1]) { ell(cx + s * HR * 1.08, cy - R * 0.05, R * 0.3, R * 0.45, HAIR.girl); if (!small) ell(cx + s * HR * 0.92, cy - R * 0.5, R * 0.16, R * 0.12, col); }
        ell(cx, cy - HR * 0.58, HR * 0.95, HR * 0.5, HAIR.girl, (x, y) => y <= cy - HR * 0.45 - (Math.abs(x - cx) % (R * 0.4) < R * 0.2 ? 0 : R * 0.06));
    }
    if (look === 'boy') {   // a cap in the character's colour, its peak to the side
        ell(cx, cy - HR * 0.5, HR * 0.95, HR * 0.6, col, (x, y) => y <= cy - HR * 0.42);
        line(cx, cy - HR * 0.42, cx + HR * 1.35, cy - HR * 0.42, k3(col, 0.7), Math.max(1, Math.round(R * 0.12)));
        if (!small) p(cx, cy - HR * 1.08, WHITE);
    }
    if (look === 'santa' || look === 'elf') {   // a pointed hat: Santa's red with a white brim and bobble; an elf's green, leaning, with a bell
        const elf = look === 'elf', hw = HR * 0.98, hh = R * 0.95, lean = elf ? R * 0.45 : R * 0.25;
        tri(cx - hw, top + R * 0.25, cx + hw, top + R * 0.25, cx + lean, top - hh, elf ? GREEN : RED);
        line(cx - hw, top + R * 0.2, cx + hw, top + R * 0.2, elf ? k3(GREEN, 0.6) : WHITE, Math.max(1, Math.round(R * 0.15)));
        ell(cx + lean, top - hh, Math.max(0.7, R * 0.13), Math.max(0.7, R * 0.13), elf ? GOLD : WHITE);
        if (elf && !small) box(cx - HR * 0.6, top + R * 0.3, cx + HR * 0.6, top + R * 0.42, (x) => (Math.abs(x - cx) % 3 < 1.5 ? HAIR.elf : null));   // a fringe
    }

    // the eyes
    const ey = cy - R * (robot ? 0.25 : 0.08), ex = R * (kid ? 0.36 : 0.38);
    for (const s of [-1, 1]) {
        const x = cx + s * ex;
        if (robot) {
            if (blink) line(x - R * 0.22, ey, x + R * 0.22, ey, LED);
            else box(x - R * 0.22, ey - R * 0.13, x + R * 0.22, ey + R * 0.13, () => LED);
            continue;
        }
        if (blink) { line(x - R * 0.15, ey, x + R * 0.15, ey, DARK.map(() => 60)); continue; }
        if (small) { p(x, ey, WHITE); continue; }
        const big = kid ? 1.3 : 1;
        ell(x, ey, R * 0.17 * big, R * 0.13 * big, WHITE);
        ell(x + s * R * 0.03, ey + R * 0.02, Math.max(0.6, R * 0.07 * big), Math.max(0.6, R * 0.07 * big), DARK);   // the pupils, looking a little outwards
        if (look === 'woman' || look === 'girl') { p(x + s * R * 0.2, ey - R * 0.14, DARK.map(() => 40)); p(x + s * R * 0.12, ey - R * 0.19, [40, 20, 10]); }   // lashes
    }
    // eyebrows
    if (!robot && !small) {
        const bc = look === 'santa' ? WHITE : HAIR[look] ?? HAIR.man, th = look === 'man' || look === 'santa' ? Math.max(1, Math.round(R * 0.1)) : 1;
        for (const s of [-1, 1]) line(cx + s * (ex - R * 0.17), ey - R * 0.27, cx + s * (ex + R * 0.17), ey - R * (look === 'woman' ? 0.33 : 0.25), bc, th);
    }
    // the nose and the cheeks
    if (!robot && !small) {
        p(cx, cy + R * 0.18, look === 'santa' ? CHEEK : SKIN); p(cx + 1, cy + R * 0.18, look === 'santa' ? CHEEK : SKIN);
        if (look !== 'man') for (const s of [-1, 1]) ell(cx + s * R * 0.55, cy + R * 0.32, R * 0.12, R * 0.08, k3(CHEEK, 0.7));
        if (look === 'boy' && R >= 9) for (const s of [-1, 1]) for (const [dx, dy] of [[0, 0], [0.12, 0.08], [-0.1, 0.1]]) p(cx + s * (R * 0.55 + dx * R), cy + R * (0.18 + dy), [200, 90, 30]);   // freckles
    }
    // Santa's beard (the mouth is drawn on it)
    if (look === 'santa') ell(cx, cy + R * 0.75, R * 0.95, R * 0.85, WHITE, (x, y) => y >= cy + R * 0.3);

    // the mouth
    const my = cy + R * (robot ? 0.45 : 0.5);
    if (robot) {   // a grille whose bars light with the voice
        const gw = R * 0.5, gh = Math.max(1.5, R * 0.16);
        box(cx - gw, my - gh, cx + gw, my + gh, (x, y) => (Math.abs(x - cx) >= gw - 0.5 || Math.abs(y - my) >= gh - 0.5 ? METAL : (Math.round(x) % 2 === 0 && Math.abs(x - cx) <= gw * o ? LED : null)));
    } else {
        const lips = look === 'woman' ? LIPSTICK : look === 'girl' ? [255, 80, 120] : look === 'santa' ? [200, 60, 60] : LIPS;
        if (look === 'man' && !small) line(cx - R * 0.33, cy + R * 0.33, cx + R * 0.33, cy + R * 0.33, HAIR.man, Math.max(1, Math.round(R * 0.1)));   // a moustache
        if (look === 'santa' && !small) { ell(cx - R * 0.2, cy + R * 0.36, R * 0.24, R * 0.1, WHITE); ell(cx + R * 0.2, cy + R * 0.36, R * 0.24, R * 0.1, WHITE); }
        if (shape === 'O' || shape === 'U' || shape === 'WQ') {   // round
            const mr = Math.max(0.8, R * (shape === 'O' ? 0.18 : 0.12));
            ell(cx, my, mr, mr * 1.15, MOUTH_IN); for (let a = 0; a < 28; a++) p(cx + Math.cos(a / 28 * 6.2832) * mr, my + Math.sin(a / 28 * 6.2832) * mr * 1.15, lips);
        } else {
            const mw = R * (shape === 'E' || shape === 'etc' ? 0.36 : shape === 'MBP' || shape === 'rest' ? 0.26 : 0.3), mh = Math.max(o ? 1 : 0, o * R * 0.32);
            if (!mh) {   // closed: a smile
                for (let x = -mw; x <= mw; x += 0.5) p(cx + x, my - (shape === 'MBP' ? 0 : (1 - (x / mw) ** 2) * R * 0.06) + R * 0.04, lips);
            } else {
                ell(cx, my + mh / 2, mw, mh / 2 + 0.5, MOUTH_IN);
                for (let a = 0; a < 36; a++) p(cx + Math.cos(a / 36 * 6.2832) * mw, my + mh / 2 + Math.sin(a / 36 * 6.2832) * (mh / 2 + 0.5), lips);
                if (!small && mh >= 3) line(cx - mw * 0.6, my + 0.5, cx + mw * 0.6, my + 0.5, WHITE);   // teeth
                if (!small && o >= 0.8 && mh >= 4) ell(cx, my + mh * 0.8, mw * 0.45, Math.max(0.6, mh * 0.18), [255, 90, 110]);   // the tongue
            }
        }
    }
}

/**
 * where things go on a w x h matrix: `drawn` are the roles drawn on it (the ones with no prop of their own), in the
 * order left to right. Returns { text: {x, y, w, h}, faces: { role: {cx, cy, r} }, solo } where solo = only the
 * speaker is drawn, in a square on the left (a matrix too low for three characters and a line of text).
 * A character takes about 3 r across and 3.4 r up and down (hair or a hat above, the shoulders below).
 */
export function layout(w, h, drawn) {
    if (!drawn.length) return { text: { x: 0, y: 0, w, h }, faces: {}, solo: false };
    if (h >= 20) {
        const th = h >= 80 && w >= 96 ? 32 : h >= 40 && w >= 48 ? 16 : 8, fh = h - th - 1, n = drawn.length;   // a big matrix: two rows of big letters
        const slot = w / n, r = Math.min(slot / 3.05, (fh - 2) / 3.45);   // side by side
        const tall = fh / n, rc = Math.min(w / 3.05, (tall - 2) / 3.45);   // a tall, narrow matrix: one above the other
        if (Math.max(r, rc) >= 2.5) {
            const faces = {};
            if (r >= rc) drawn.forEach((role, i) => { faces[role] = { cx: slot * (i + 0.5) - 0.5, cy: fh - 1 - r * 1.5, r }; });
            else drawn.forEach((role, i) => { faces[role] = { cx: (w - 1) / 2, cy: tall * (i + 1) - 1 - rc * 1.5, r: rc }; });
            return { text: { x: 0, y: h - th, w, h: th }, faces, solo: false };
        }
    }
    // too low: the speaker alone, on the left, the text next to it
    if (w - h - 1 >= 16 && h >= 8) {
        const r = Math.max(2, Math.min(h / 3.05, (h - 2) / 3.45));
        const f = { cx: h / 2 - 0.5, cy: h - 1 - r * 1.5, r };
        return { text: { x: h + 1, y: 0, w: w - h - 1, h }, faces: Object.fromEntries(drawn.map((x) => [x, f])), solo: true };
    }
    return { text: { x: 0, y: 0, w, h }, faces: {}, solo: false };
}

// ---- a line of text in a part of the matrix
/** the text broken into rows that fit the box, with the biggest letters that fit (up to 4 rows), or null */
function wrapFit(text, box, col) {
    for (let n = 1; n <= 4; n++) {
        const rowH = Math.floor(box.h / n);
        if (rowH < 8) break;
        const cw = new Text(box.w, rowH, 'M', col).tw, per = Math.floor(box.w / cw), rows = [];
        if (per < 4) continue;
        let cur = '', ok = true;
        for (const word of text.split(' ').filter(Boolean)) {
            if (word.length > per) { ok = false; break; }
            if (!cur) cur = word; else if (cur.length + 1 + word.length <= per) cur += ' ' + word; else { rows.push(cur); cur = word; }
        }
        if (cur) rows.push(cur);
        if (!ok || rows.length > n) continue;
        const y0 = box.y + Math.floor((box.h - rows.length * rowH) / 2);
        return rows.map((t, i) => ({ t: new Text(box.w, rowH, t, col), y: y0 + i * rowH, h: rowH }));
    }
    return null;
}

export class Line {
    /**
     * text in colour col, in a box {x, y, w, h}: still, in one or more rows, when it fits; else scrolling once.
     * pxPerSec = scrolling speed (for the small font); voiceSecs = how long the voice takes to say it (0: no voice):
     * a long line then scrolls quicker, so the text and the voice end together (never faster than about 70 pixels a second).
     */
    constructor(text, col, box, pxPerSec = 22, voiceSecs = 0) {
        this.box = box; this.text = text;
        this.rows = wrapFit(text, box, col);
        if (this.rows) {
            this.secs = voiceSecs ? Math.max(1.2, voiceSecs + 0.5) : Math.max(1.6, 0.9 + text.length * 0.075) * (22 / pxPerSec);
            return;
        }
        this.t = new Text(box.w, Math.min(box.h, 64), text, col);
        const dist = this.t.tw + box.w, slow = pxPerSec * this.t.sc;
        this.t.speed = voiceSecs ? Math.min(70 * this.t.sc, Math.max(slow, dist / (voiceSecs + 0.8))) : slow;
        this.secs = dist / this.t.speed;
    }
    /** draws the line t seconds after it began */
    draw(put, t) {
        const b = this.box;
        const cols = (T, off, top) => {
            for (let x = 0; x < b.w; x++) {
                const ci = x + off;
                if (ci < 0 || ci >= T.tw) continue;
                for (const r of T.cols[ci]) for (let k = 0; k < T.sc; k++) put(b.x + x, top + r * T.sc + k, T.color);
            }
        };
        if (this.rows) { for (const row of this.rows) cols(row.t, -Math.floor((b.w - row.t.tw) / 2), row.y + Math.floor((row.h - row.t.fh * row.t.sc) / 2)); return; }
        const T = this.t;
        cols(T, Math.floor(t * T.speed) - b.w, b.y + Math.floor((b.h - T.fh * T.sc) / 2));
    }
}
