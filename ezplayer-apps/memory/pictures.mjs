// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The memory game's pictures: little 8 x 8 drawings for the lights (with the emoji the phones show for them), and the
 * sets of pictures of each season and theme. A picture in a set is a name, or a name and a colour ("bauble:2b8cff"
 * is a blue bauble): two colours of one drawing are two different pictures. Nothing here talks to the player, so the
 * phone page can include this file too.
 */

// each drawing: 8 rows of 8 characters; '.' is empty, every other character is a colour of the palette below
// (the colour "A" can be changed per picture: the "name:rrggbb" in a set)
export const PAL = {
    A: 'ff2a2a', a: '7a0000', W: 'ffffff', w: 'b0b8c8', K: '202020', G: '20b040', g: '0a5a1e', Y: 'ffd23f', y: 'b07a00',
    O: 'ff8a1a', B: '2b6bff', b: '0a2a80', P: 'ff6fd8', p: 'a0207a', R: 'ff2a2a', N: '8b5a2b', n: '4a2a10', C: '35e0e0', V: '9b5cff', L: '9be05a',
    S: 'ffc8a0',
};
export const DRAWINGS = {
    tree: ['...G....', '..GGG...', '..GAG...', '.GGGGG..', '.GYGGA..', 'GGGGGGG.', '...N....', '...N....'],
    star: ['...Y....', '...Y....', 'YYYYYYY.', '.YYYYY..', '..YYY...', '.YY.YY..', 'YY...YY.', '........'],
    bell: ['...Y....', '..YYY...', '.YYYYY..', '.YYYYY..', '.YYYYY..', 'YYYYYYY.', '...A....', '........'],
    gift: ['..A.A...', '...A....', 'GGGAGGG.', 'GGGAGGG.', 'AAAAAAA.', 'GGGAGGG.', 'GGGAGGG.', '........'],
    cane: ['..WAW...', '.A...W..', '.W...A..', '.....W..', '.....A..', '.....W..', '.....A..', '........'],
    snowman: ['...KK...', '..KKKK..', '..WWWW..', '..WKWK..', '..WWWW..', '.WWWWWW.', '.WWAWWW.', '..WWWW..'],
    stocking: ['..WWWW..', '..AAAA..', '..AAAA..', '..AAAA..', '..AAAA..', '.AAAAA..', 'AAAAA...', 'AAA.....'],
    bauble: ['...Y....', '..yyy...', '.AAAAA..', 'AAWAAAA.', 'AWAAAAA.', 'AAAAAAA.', '.AAAAA..', '..AAA...'],
    flake: ['...C....', '.C.C.C..', '..CCC...', 'CCCWCCC.', '..CCC...', '.C.C.C..', '...C....', '........'],
    santahat: ['.....W..', '....AA..', '...AAA..', '..AAAA..', '.AAAAA..', 'WWWWWWW.', 'WWWWWWW.', '........'],
    holly: ['........', '.G...G..', 'GGG.GGG.', '.GGAGG..', '..AAA...', '..GAG...', '.GG.GG..', '........'],
    candle: ['...Y....', '..YOY...', '...O....', '..AAA...', '..AWA...', '..AAA...', '..AAA...', '.yyyyy..'],
    gingerbread: ['..NNN...', '..NWN...', 'NNNNNNN.', '..NWN...', '..NNN...', '..NAN...', '.NN.NN..', '.N...N..'],
    mitten: ['..AA....', '.AAAA...', '.AAAA.A.', '.AAAAAA.', '.AAAAAA.', '.AAAAA..', '.WWWWW..', '.WWWWW..'],
    reindeer: ['N.N.N...', '.NNN....', '..NNN...', '..NKN...', '..NNN...', '...A....', '........', '........'],
    heart: ['........', '.AA.AA..', 'AAAAAAA.', 'AAAAAAA.', '.AAAAA..', '..AAA...', '...A....', '........'],
    ring: ['...C....', '..CWC...', '...C....', '..YYY...', '.Y...Y..', '.Y...Y..', '..YYY...', '........'],
    dove: ['........', '.WW.....', 'WKWW....', '..WWW.W.', '..WWWWW.', '...WWW..', '....w...', '........'],
    flower: ['..A.A...', '.AAAAA..', '..AYA...', '.AAAAA..', '..A.A...', '...G....', '..GG....', '...G....'],
    cake: ['..Y.Y...', '..A.A...', '.PPPPP..', '.WWWWW..', '.PPPPP..', '.WWWWW..', 'yyyyyyy.', '........'],
    balloon: ['..AAA...', '.AAAAA..', '.AWAAA..', '.AAAAA..', '..AAA...', '...A....', '...W....', '....W...'],
    pumpkin: ['...g....', '..OOOO..', '.OOOOOO.', '.OKOOKO.', '.OOOOOO.', '.OKKKKO.', '..OOOO..', '........'],
    ghost: ['..WWW...', '.WWWWW..', '.WKWKW..', '.WWWWW..', '.WWKWW..', '.WWWWW..', '.W.W.W..', '........'],
    bat: ['........', 'V..V..V.', 'VV.VV.VV', 'VVVVVVVV', '.VVVVVV.', '..V..V..', '........', '........'],
    spider: ['K......K', '.K.KK.K.', '..KKKK..', 'KKKAAKKK', '..KKKK..', '.K.KK.K.', 'K......K', '........'],
    moon: ['..YYY...', '.YY.....', 'YY......', 'YY......', 'YY......', '.YY.....', '..YYY...', '........'],
    witchhat: ['....V...', '...VV...', '...VV...', '..VVV...', '..VVVV..', '.AAAAA..', 'VVVVVVVV', '........'],
    egg: ['...A....', '..AAA...', '.AWAWA..', '.AAAAA..', '.WAWAW..', '.AAAAA..', '..AAA...', '........'],
    bunny: ['.W.W....', '.W.W....', '.WWW....', 'WKWKW...', 'WWPWW...', '.WWW....', 'WWWWW...', '.W.W....'],
    chick: ['...YY...', '..YKYO..', '..YYYY..', '.YYYYY..', 'YYYYYY..', '.YYYY...', '..O.O...', '........'],
    tulip: ['.A.A.A..', '.AAAAA..', '.AAAAA..', '..AAA...', '...G....', '.G.G....', '..GG....', '...G....'],
    leaf: ['....OO..', '...OOO..', '..OOOO..', '.OOOO...', '.OOO....', 'NN......', 'N.......', '........'],
    turkey: ['.OAY.YA.', 'OAYNNYAO', '.ANNNNA.', '..NNWN..', '..NNNA..', '...NN...', '...YY...', '........'],
    pie: ['........', '..yyyy..', '.yOOOOy.', 'yOOOOOOy', 'yyyyyyyy', '.yyyyyy.', '........', '........'],
    acorn: ['...n....', '.NNNNN..', 'NNNNNNN.', '.yyyyy..', '.yyyyy..', '..yyy...', '...y....', '........'],
    mask: ['........', 'AAA.AAA.', 'AKAAAKA.', 'AAAAAAA.', '.AAAAA..', '..A.A...', '........', '........'],
    confetti: ['A...Y...', '..B...P.', '.G..A...', 'Y...B..G', '..P...Y.', 'B..G....', '...Y..A.', '.A...B..'],
    drum: ['W.....W.', '.W...W..', 'YYYYYYY.', 'AAAAAAA.', 'AYAYAYA.', 'AAAAAAA.', 'YYYYYYY.', '........'],
    firework: ['...Y....', '.Y.Y.Y..', '..YAY...', 'YYAWAYY.', '..YAY...', '.Y.Y.Y..', '...Y....', '........'],
    glass: ['.Y...Y..', '.YYYYY..', '..YYY...', '...W....', '...W....', '...W....', '.WWWWW..', '........'],
    clock: ['..WWW...', '.W.K.W..', 'W..K..W.', 'W..KK.W.', 'W.....W.', '.W...W..', '..WWW...', '........'],
    flag: ['BBBAAAA.', 'BWBWWWW.', 'BBBAAAA.', 'WWWWWWW.', 'AAAAAAA.', 'WWWWWWW.', 'K.......', 'K.......'],
    sun: ['Y..Y..Y.', '.Y.Y.Y..', '..YYY...', 'YYYYYYY.', '..YYY...', '.Y.Y.Y..', 'Y..Y..Y.', '........'],
    crown: ['........', 'Y..Y..Y.', 'YY.Y.YY.', 'YYYYYYY.', 'YAYBYAY.', 'YYYYYYY.', '........', '........'],
    rocket: ['...W....', '..WWW...', '..WBW...', '..WWW...', '..WWW...', '.AWWWA..', '.A.O.A..', '...Y....'],
    cupcake: ['...A....', '..PPP...', '.PPPPP..', 'PPPPPPP.', '.NNNNN..', '.NnNnN..', '..NNN...', '........'],
    teddy: ['N.....N.', 'NNNNNNN.', '.NKNKN..', '.NNSNN..', '..NNN...', '.NNNNN..', 'NN...NN.', '........'],
    kite: ['...A....', '..AAB...', '.AAABB..', 'AAAABBB.', '.YYGG...', '..YG....', '...Y....', '....Y...'],
    ball: ['..AAA...', '.AWWWA..', 'AWWWWWA.', 'BBBBBBB.', 'AWWWWWA.', '.AWWWA..', '..AAA...', '........'],
    angel: ['..YYY...', '...S....', 'W.SSS.W.', 'WWWWWWW.', '.WWWWW..', '.WWWWW..', 'WWWWWWW.', '........'],
    cross: ['...Y....', '...Y....', '.YYYYY..', '...Y....', '...Y....', '...Y....', '...Y....', '........'],
    bottle: ['...B....', '...B....', '..BBB...', '..WWW...', '..BBB...', '..BBB...', '..BBB...', '........'],
    shape_circle: ['..AAA...', '.AAAAA..', 'AAAAAAA.', 'AAAAAAA.', 'AAAAAAA.', '.AAAAA..', '..AAA...', '........'],
    shape_square: ['........', '.AAAAAA.', '.AAAAAA.', '.AAAAAA.', '.AAAAAA.', '.AAAAAA.', '.AAAAAA.', '........'],
    shape_triangle: ['...A....', '...A....', '..AAA...', '..AAA...', '.AAAAA..', '.AAAAA..', 'AAAAAAA.', '........'],
    shape_diamond: ['...A....', '..AAA...', '.AAAAA..', 'AAAAAAA.', '.AAAAA..', '..AAA...', '...A....', '........'],
};
export const EMOJI = {
    tree: '🎄', star: '⭐', bell: '🔔', gift: '🎁', cane: '🍭', snowman: '⛄', stocking: '🧦', bauble: '🔴', flake: '❄️', santahat: '🎅',
    holly: '🌿', candle: '🕯️', gingerbread: '🍪', mitten: '🧤', reindeer: '🦌', heart: '❤️', ring: '💍', dove: '🕊️', flower: '🌸', cake: '🎂',
    balloon: '🎈', pumpkin: '🎃', ghost: '👻', bat: '🦇', spider: '🕷️', moon: '🌙', witchhat: '🧙', egg: '🥚', bunny: '🐰', chick: '🐥',
    tulip: '🌷', leaf: '🍂', turkey: '🦃', pie: '🥧', acorn: '🌰', mask: '🎭', confetti: '🎊', drum: '🥁', firework: '🎆', glass: '🥂',
    clock: '🕛', flag: '🇺🇸', sun: '☀️', crown: '👑', rocket: '🚀', cupcake: '🧁', teddy: '🧸', kite: '🪁', ball: '⚽', angel: '👼',
    cross: '✝️', bottle: '🍼', shape_circle: '⚫', shape_square: '⬛', shape_triangle: '🔺', shape_diamond: '🔷',
};
// the colour names the phones add to a picture of another colour ("blue bauble")
export const COLOUR_WORD = { '2b6bff': '🔵', '39d353': '🟢', ffd23f: '🟡', ff2a2a: '🔴', '9b5cff': '🟣', ff8a1a: '🟠', ff6fd8: '🩷', ffffff: '⚪', '35e0e0': '🩵' };

export const SETS = {
    christmas: ['tree', 'star', 'bell', 'gift', 'cane', 'snowman', 'stocking', 'bauble', 'flake', 'santahat', 'holly', 'candle', 'gingerbread', 'mitten', 'reindeer', 'angel', 'bauble:2b6bff', 'bauble:ffd23f', 'mitten:2b6bff', 'gift:2b6bff'],
    newyear: ['firework', 'glass', 'clock', 'star', 'confetti', 'balloon', 'balloon:ffd23f', 'balloon:2b6bff', 'crown', 'moon', 'bell', 'drum', 'firework:2b6bff', 'firework:39d353', 'heart:ffd23f', 'mask:ffd23f', 'sun', 'rocket'],
    wedding: ['ring', 'heart', 'dove', 'flower', 'cake', 'glass', 'bell', 'crown', 'heart:ff6fd8', 'flower:ffffff', 'flower:ff6fd8', 'tulip', 'star', 'balloon:ff6fd8', 'balloon:ffffff', 'confetti', 'candle:ffffff', 'moon'],
    baptism: ['dove', 'angel', 'cross', 'bottle', 'teddy', 'star', 'moon', 'heart:2b6bff', 'heart:ff6fd8', 'balloon:2b6bff', 'balloon:ff6fd8', 'flower:ffffff', 'candle:ffffff', 'chick', 'bunny', 'sun', 'bell', 'cake'],
    easter: ['egg', 'bunny', 'chick', 'tulip', 'flower', 'egg:2b6bff', 'egg:39d353', 'egg:9b5cff', 'egg:ffd23f', 'sun', 'tulip:ffd23f', 'flower:9b5cff', 'cross', 'dove', 'heart', 'kite', 'leaf:39d353', 'cake'],
    halloween: ['pumpkin', 'ghost', 'bat', 'spider', 'moon', 'witchhat', 'candle', 'leaf', 'star', 'pumpkin:39d353', 'bat:ff8a1a', 'ghost:39d353', 'witchhat:39d353', 'spider:9b5cff', 'heart:9b5cff', 'bauble:ff8a1a', 'cupcake', 'clock'],
    thanksgiving: ['turkey', 'pie', 'leaf', 'acorn', 'pumpkin', 'sun', 'leaf:ff2a2a', 'leaf:ffd23f', 'flower:ff8a1a', 'cake', 'candle', 'heart:ff8a1a', 'star', 'bell', 'moon', 'balloon:ff8a1a', 'gift:ff8a1a', 'cupcake'],
    carnival: ['mask', 'confetti', 'drum', 'balloon', 'star', 'firework', 'mask:2b6bff', 'mask:39d353', 'mask:ffd23f', 'balloon:39d353', 'balloon:9b5cff', 'crown', 'heart', 'flower', 'sun', 'glass', 'kite', 'ball'],
    valentines: ['heart', 'ring', 'flower', 'dove', 'cake', 'heart:ff6fd8', 'heart:ffffff', 'heart:9b5cff', 'balloon', 'balloon:ff6fd8', 'tulip', 'tulip:ff6fd8', 'glass', 'crown', 'star', 'cupcake', 'teddy', 'moon'],
    birthday: ['cake', 'balloon', 'gift', 'cupcake', 'confetti', 'crown', 'star', 'balloon:2b6bff', 'balloon:39d353', 'balloon:ffd23f', 'gift:9b5cff', 'gift:ff6fd8', 'candle', 'teddy', 'kite', 'ball', 'firework', 'glass'],
    childrensday: ['teddy', 'kite', 'ball', 'balloon', 'rocket', 'star', 'sun', 'cupcake', 'chick', 'bunny', 'balloon:2b6bff', 'balloon:39d353', 'kite:9b5cff', 'ball:2b6bff', 'crown', 'flower', 'heart', 'cake'],
    july4: ['flag', 'firework', 'star', 'star:2b6bff', 'star:ff2a2a', 'firework:2b6bff', 'firework:ffffff', 'balloon', 'balloon:2b6bff', 'balloon:ffffff', 'drum', 'sun', 'heart', 'heart:2b6bff', 'rocket', 'cupcake', 'pie', 'glass'],
    shapes: ['shape_circle', 'shape_square', 'shape_triangle', 'shape_diamond', 'shape_circle:2b6bff', 'shape_square:2b6bff', 'shape_triangle:2b6bff', 'shape_diamond:2b6bff',
        'shape_circle:39d353', 'shape_square:39d353', 'shape_triangle:39d353', 'shape_diamond:39d353', 'shape_circle:ffd23f', 'shape_square:ffd23f', 'shape_triangle:ffd23f', 'shape_diamond:ffd23f',
        'shape_circle:9b5cff', 'shape_square:9b5cff', 'shape_triangle:9b5cff', 'shape_diamond:9b5cff'],
};
export const SET_NAMES = {
    christmas: 'Christmas', newyear: 'New Year', wedding: 'Wedding', baptism: 'Baptism', easter: 'Easter', halloween: 'Halloween',
    thanksgiving: 'Thanksgiving', carnival: 'Carnival', valentines: "Valentine's Day", birthday: 'Birthday', childrensday: "Children's Day",
    july4: '4th of July', shapes: 'Shapes and colours',
};
export const MAX_PAIRS = 18;

/** the set for today's date (the season): 'christmas' in December, 'halloween' in October… */
export function seasonSet(date = new Date()) {
    const m = date.getMonth() + 1, d = date.getDate();
    if (m === 12 || (m === 1 && d <= 6)) return m === 12 && d === 31 || (m === 1 && d === 1) ? 'newyear' : 'christmas';
    if (m === 2 && d <= 16) return 'valentines';
    if (m === 2 || (m === 3 && d <= 5)) return 'carnival';
    if (m === 3 || m === 4) return 'easter';
    if (m === 6 && d === 1) return 'childrensday';
    if (m === 7 && d <= 7) return 'july4';
    if (m === 10) return 'halloween';
    if (m === 11) return 'thanksgiving';
    return 'shapes';
}

/** count pictures from a set (filled with shapes when the set is short), each { key, name, emoji, rows, col } */
export function picturesFor(set, count) {
    const names = [...(Object.hasOwn(SETS, set) ? SETS[set] : SETS.christmas)];   // only a set of our own (not "constructor", "__proto__"…)
    for (const x of SETS.shapes) if (names.length < count && !names.includes(x)) names.push(x);
    return names.slice(0, count).map((key) => picture(key));
}
export function picture(key) {
    const [name, col] = String(key).split(':');
    const rows = DRAWINGS[name] ?? DRAWINGS.shape_circle;
    return { key, name, emoji: (EMOJI[name] ?? '❓') + (col && COLOUR_WORD[col] && !name.startsWith('shape') ? COLOUR_WORD[col] : col && name.startsWith('shape') ? COLOUR_WORD[col] ?? '' : ''), rows, col: col ?? null };
}
const rgbOf = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
/** the picture's main colour (what a tile too small for the drawing is filled with) */
export function mainColour(p) {
    const n = {};
    for (const r of p.rows) for (const ch of r) if (ch !== '.') n[ch] = (n[ch] ?? 0) + 1;
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'W';
    return rgbOf(top === 'A' && p.col ? p.col : PAL[top] ?? 'ffffff');
}
/** draws the picture in the box x, y, size x size (scaled by whole pixels, centred); k: brightness, sx: 0..1 width (a card turning) */
export function drawPicture(set, p, x, y, size, k = 1, sx = 1) {
    if (size < 8) {          // too small for the drawing: its main colour in a block
        const c = mainColour(p), m = Math.max(1, Math.round(size * sx));
        for (let yy = 1; yy < size - 1; yy++) for (let xx = 0; xx < m; xx++) set(x + Math.floor((size - m) / 2) + xx, y + yy, c, k);
        return;
    }
    const s = Math.max(1, Math.floor(size / 8)), off = Math.floor((size - 8 * s) / 2);
    const w8 = 8 * s, ww = Math.max(1, Math.round(w8 * sx)), ox = Math.floor((w8 - ww) / 2);
    for (let yy = 0; yy < w8; yy++) for (let xx = 0; xx < ww; xx++) {
        const ch = p.rows[Math.floor(yy / s)][Math.floor(((xx + 0.5) / ww) * 8)];
        if (ch === '.' || ch === undefined) continue;
        set(x + off + ox + xx, y + off + yy, rgbOf(ch === 'A' && p.col ? p.col : PAL[ch]), k);
    }
}
