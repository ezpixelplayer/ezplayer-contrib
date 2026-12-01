// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The letters of a message, in the font and style the visitor picked, for a matrix (Text in lights.mjs) and along the
 * house (layoutText in ribbon.mjs): one list of columns, each { bits (row r lit when bits & 1 << r, row 0 at the top),
 * li (which letter, for its colour; -1 between words) }, h rows high, to be scaled sc times both ways.
 *
 * Fonts: classic (as before: the 8 x 16 font on a matrix 16 rows or more, else the 5 x 8 one), blocky (the 5 x 8 font
 * as big as the lights allow), small (3 x 5 capitals), wide (the classic letters twice as wide), tall (twice as tall).
 * Styles: normal, bold (one column thicker), italic (slanted), outline (hollow letters: only the edge of each one, for
 * letters 14 rows or more, i.e. a matrix of 16 rows or more; smaller ones are bold instead), underline.
 * When the letters do not fit the height (a short matrix, short icicle drops), the next smaller font is used (down to
 * the 3-row "dots" for 3 or 4 drops), and an outline that has no room becomes bold: a message always shows.
 */
import { FONT8, FONT16 } from './lights.mjs';

export const FONTS = [['classic', 'Classic'], ['blocky', 'Blocky'], ['small', 'Small'], ['wide', 'Wide'], ['tall', 'Tall']];
export const STYLES = [['normal', 'Normal'], ['bold', 'Bold'], ['italic', 'Italic'], ['outline', 'Outline'], ['underline', 'Underline']];
export const fontOf = (v) => (FONTS.some(([k]) => k === v) ? v : 'classic');
export const styleOf = (v) => (STYLES.some(([k]) => k === v) ? v : 'normal');

// 3 x 5 (M, N, W are 4 wide); lower case letters use the capitals
export const F5 = {
    A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##', D: '##.|#.#|#.#|#.#|##.', E: '###|#..|##.|#..|###',
    F: '###|#..|##.|#..|#..', G: '.##|#..|#.#|#.#|.##', H: '#.#|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###', J: '..#|..#|..#|#.#|.#.',
    K: '#.#|#.#|##.|#.#|#.#', L: '#..|#..|#..|#..|###', M: '#..#|####|####|#..#|#..#', N: '#..#|##.#|#.##|#..#|#..#', O: '.#.|#.#|#.#|#.#|.#.',
    P: '##.|#.#|##.|#..|#..', Q: '.#.|#.#|#.#|##.|.##', R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.',
    U: '#.#|#.#|#.#|#.#|###', V: '#.#|#.#|#.#|#.#|.#.', W: '#..#|#..#|####|####|#..#', X: '#.#|#.#|.#.|#.#|#.#', Y: '#.#|#.#|.#.|.#.|.#.',
    Z: '###|..#|.#.|#..|###', 0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '##.|..#|.#.|#..|###', 3: '##.|..#|.#.|..#|##.',
    4: '#.#|#.#|###|..#|..#', 5: '###|#..|##.|..#|##.', 6: '.##|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.', 8: '###|#.#|###|#.#|###',
    9: '###|#.#|###|..#|##.', '!': '#|#|#|.|#', '?': '##.|..#|.#.|...|.#.', '.': '.|.|.|.|#', ',': '.|.|.|#|#', "'": '#|#|.|.|.',
    '-': '...|...|###|...|...', ':': '.|#|.|#|.', '+': '...|.#.|###|.#.|...', '(': '.#|#.|#.|#.|.#', ')': '#.|.#|.#|.#|#.',
    '/': '..#|..#|.#.|#..|#..', '=': '...|###|...|###|...', '"': '#.#|#.#|...|...|...', '<': '..#|.#.|#..|.#.|..#', '>': '#..|.#.|..#|.#.|#..',
};
// 3 rows, "dots": for drops of 3 or 4 pixels; hard to read, but a word still goes by
export const F3 = {
    A: '.#.|###|#.#', B: '#..|###|###', C: '###|#..|###', D: '##.|#.#|##.', E: '###|##.|###', F: '###|##.|#..', G: '##.|#.#|###',
    H: '#.#|###|#.#', I: '###|.#.|###', J: '..#|..#|##.', K: '#.#|##.|#.#', L: '#..|#..|###', M: '###|###|#.#', N: '##.|#.#|#.#',
    O: '###|#.#|###', P: '###|###|#..', Q: '###|###|..#', R: '###|##.|#.#', S: '.##|.#.|##.', T: '###|.#.|.#.', U: '#.#|#.#|###',
    V: '#.#|#.#|.#.', W: '#.#|###|###', X: '#.#|.#.|#.#', Y: '#.#|.#.|.#.', Z: '##.|.#.|.##', 0: '###|#.#|###', 1: '##.|.#.|###',
    2: '##.|.#.|.##', 3: '###|.##|###', 4: '#.#|###|..#', 5: '.##|.#.|##.', 6: '#..|###|###', 7: '###|..#|..#', 8: '###|###|###',
    9: '###|###|..#', '!': '#|#|.', '?': '##|.#|..', '.': '.|.|#', ',': '.|.|#', "'": '#|.|.', '-': '..|##|..', ':': '.|#|.', '+': '.#.|###|.#.',
};

// the sources: the bitmap fonts of lights.mjs (their empty top rows left out: 7 and 14 rows) and the small ones
const SRC = {
    f8: { h: 7, glyph: (ch) => bitmap(FONT8, 8, 5, 1, ch), gap: 0, space: 5 },
    f16: { h: 14, glyph: (ch) => bitmap(FONT16, 16, 8, 2, ch), gap: 0, space: 8 },
    f5: { h: 5, glyph: (ch) => small(F5, 5, ch), gap: 1, space: 2 },
    f3: { h: 3, glyph: (ch) => small(F3, 3, ch), gap: 1, space: 2 },
};
function bitmap(buf, fh, fw, top, ch) {
    const c = ch.charCodeAt(0), g = (c >= 32 && c < 127 ? c - 32 : 31) * fh, cols = [];
    for (let x = 0; x < fw; x++) { let bits = 0; for (let r = top; r < fh; r++) if (buf[g + r] & (0x80 >> x)) bits |= 1 << (r - top); cols.push(bits); }
    return cols;
}
function small(font, fh, ch) {
    const f = font[ch.toUpperCase()];
    if (!f) return null;   // not in this font: shown as a space
    const g = f.split('|'), cols = [];
    for (let x = 0; x < g[0].length; x++) { let bits = 0; for (let r = 0; r < fh; r++) if (g[r][x] === '#') bits |= 1 << r; cols.push(bits); }
    return cols;
}
const stretch = (bits, h, sy) => { if (sy === 1) return bits; let o = 0; for (let r = 0; r < h; r++) if (bits & (1 << r)) for (let k = 0; k < sy; k++) o |= 1 << (r * sy + k); return o; };

/** the columns of a text in one source, before the style's text-wide part (italic, outline, underline) */
function build(text, src, sx, sy, style) {
    const S = SRC[src], h = S.h * sy, cols = [], pad = style === 'outline' ? 1 : 0;
    let li = -1;
    for (const ch of String(text)) {
        let g = ch === ' ' ? null : S.glyph(ch);
        if (!g) { if (cols.length || S.gap === 0) for (let k = 0; k < S.space * sx; k++) cols.push({ bits: 0, li: -1 }); continue; }   // (as before: the small fonts skip a leading space)
        li++;
        g = g.flatMap((b) => Array(sx).fill(stretch(b, S.h, sy)));
        if (style === 'bold') g = [...g.map((b, i) => b | (i ? g[i - 1] : 0)), g[g.length - 1]];   // one column thicker
        for (let k = 0; k < pad; k++) cols.push({ bits: 0, li });
        for (const b of g) cols.push({ bits: b, li });
        for (let k = 0; k < pad + S.gap; k++) cols.push({ bits: 0, li: S.gap && !pad ? -1 : li });
    }
    return { cols, h, blank: (src === 'f8' ? 1 : src === 'f16' ? 2 : 0) * sy };   // blank: the font's empty top rows, left out
}
function italic(t) {   // the top leans right: row r moves (h - 1 - r) / step columns
    const step = Math.max(2, Math.round(t.h / 3)), sh = (r) => Math.floor((t.h - 1 - r) / step), extra = sh(0);
    const out = Array.from({ length: t.cols.length + extra }, (_, i) => ({ bits: 0, li: t.cols[Math.min(i, t.cols.length - 1)]?.li ?? -1 }));
    t.cols.forEach((c, i) => { for (let r = 0; r < t.h; r++) if (c.bits & (1 << r)) { const o = out[i + sh(r)]; o.bits |= 1 << r; if (c.li >= 0) o.li = c.li; } });
    return { cols: out, h: t.h, blank: t.blank };
}
function outline(t) {   // the pixels around each letter (one row more above and below), not the letter itself
    const h = t.h + 2, W = t.cols.length + 2, src = [{ bits: 0, li: -1 }, ...t.cols.map((c) => ({ bits: c.bits << 1, li: c.li })), { bits: 0, li: -1 }];
    const out = src.map((c, i) => {
        let d = 0;
        for (let k = -1; k <= 1; k++) { const b = src[i + k]?.bits ?? 0; d |= b | (b << 1) | (b >> 1); }
        return { bits: d & ~c.bits & ((1 << h) - 1), li: c.li >= 0 ? c.li : (src[i - 1]?.li >= 0 ? src[i - 1].li : src[i + 1]?.li ?? -1) };
    });
    return { cols: out.slice(0, W), h, blank: t.blank };
}
function underline(t, maxH) {   // a line under the letters (on the bottom row when there is no room for one more)
    const room = t.h + 1 <= maxH, row = room ? t.h : t.h - 1;
    let a = t.cols.findIndex((c) => c.bits), b = t.cols.length - 1;
    while (b >= 0 && !t.cols[b].bits) b--;
    const cols = t.cols.map((c, i) => ({ bits: i >= a && i <= b && a >= 0 ? c.bits | (1 << row) : c.bits, li: c.li }));
    return { cols, h: room ? t.h + 1 : t.h, blank: t.blank };
}

/**
 * text -> { cols: [{ bits, li }], h, sc, lead (empty rows to count above the letters when centring them) } for maxH rows; o = { font, style, house (along the house: the classic letters at
 * most twice their size, as before) }. The letters are h * sc rows high, each column sc wide.
 */
export function textBitmap(text, maxH, o = {}) {
    const font = fontOf(o.font), style = styleOf(o.style), house = !!o.house;
    const big = !house && maxH >= 16;   // classic and wide on a big matrix: the 8 x 16 font, as before
    const chains = {
        classic: [...(big ? [['f16', 1, 1]] : []), ['f8', 1, 1], ['f5', 1, 1], ['f3', 1, 1]],
        blocky: [['f8', 1, 1], ['f5', 1, 1], ['f3', 1, 1]],
        small: [['f5', 1, 1], ['f3', 1, 1]],
        wide: [...(big ? [['f16', 2, 1]] : []), ['f8', 2, 1], ['f5', 2, 1], ['f3', 2, 1]],
        tall: [['f8', 1, 2], ['f5', 1, 2], ['f8', 1, 1], ['f5', 1, 1], ['f3', 1, 1]],
    }[font];
    const make = (st) => {
        for (const [src, sx, sy] of chains) {
            if (st === 'outline' && SRC[src].h * sy < 14) continue;   // hollow letters read only when they are big
            let t = build(text, src, sx, sy, st);
            if (st === 'italic') t = italic(t);
            if (st === 'outline') t = outline(t);
            const cut = !house && sy === 1 && (src === 'f8' || src === 'f16') ? 1 : 0;   // on a matrix the descenders' row may be cut (as before: capitals whole on 6 rows)
            if (t.h - cut > maxH && chains[chains.length - 1][0] !== src) continue;
            if (st === 'underline') t = underline(t, Math.max(maxH, t.h));
            return t;
        }
        return null;
    };
    let t = make(style);
    if (style === 'outline' && (!t || t.h > maxH)) t = make('bold');   // no room for big hollow letters: bold ones
    // classic on a matrix: scaled as before, counting the font's empty top rows (a 5 x 8 letter doubles from 16 rows)
    // where the letters sit: classic on a matrix centred with the font's empty top rows, as before (when they fit)
    const lead = !house && font === 'classic' && t.h + t.blank <= maxH ? t.blank : 0;
    const sc = Math.max(1, Math.floor(maxH / (t.h + lead))), cap = house && font === 'classic' ? 2 : Infinity;
    return { cols: t.cols, h: t.h, sc: Math.min(sc, cap), lead };
}
