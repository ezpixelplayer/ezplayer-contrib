// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The rules of Escopa (Escoba de 15, the cousin of the Italian Scopa), with nothing about the lights or the phones.
 * 40 cards: ace to 7, and jack, queen, king worth 8, 9 and 10. A card played takes cards of the table that add up to 15
 * with it; taking every card on the table is an escopa. At the end of a round: 1 point for the most cards, 1 for the
 * most coins (♦ diamonds), 1 for the 7 of coins, 1 for the best setenta (the "prime": the best card of each suit,
 * 7 = 21, 6 = 18, ace = 16, 5 = 15, 4 = 14, 3 = 13, 2 = 12, faces = 10), and 1 for each escopa. A tie gives nobody the point.
 */
import { suitOf, rankOf, card } from './cards.mjs';

export const COINS = 2;                       // ♦
export const SEVEN_OF_COINS = card(COINS, 7);
export const value = (c) => { const r = rankOf(c); return r <= 7 ? r : r - 3; };   // J 8, Q 9, K 10
export const PRIME = [0, 16, 12, 13, 14, 15, 18, 21, 0, 0, 0, 10, 10, 10];
export const sum = (cards) => cards.reduce((t, c) => t + value(c), 0);

/** every set of table cards the card can take (each a list of cards), the biggest first */
export function captures(c, table) {
    const need = 15 - value(c), out = [], n = table.length;
    if (need <= 0) return out;
    for (let m = 1; m < 1 << n; m++) {
        let t = 0;
        for (let i = 0; i < n; i++) if (m & (1 << i)) t += value(table[i]);
        if (t === need) out.push(table.filter((_, i) => m & (1 << i)));
    }
    return out.sort((a, b) => b.length - a.length);
}

/** a take is right when its cards are on the table, none twice, and they add up to 15 with the card played */
export function validTake(c, take, table) {
    if (!Array.isArray(take) || !take.length) return false;
    if (new Set(take).size !== take.length || !take.every((x) => table.includes(x))) return false;
    return sum(take) + value(c) === 15;
}

/** the setenta of a pile: the best card of each suit added up, or -1 when a suit is missing */
export function prime(pile) {
    let t = 0;
    for (let s = 0; s < 4; s++) {
        const best = Math.max(0, ...pile.filter((c) => suitOf(c) === s).map((c) => PRIME[rankOf(c)]));
        if (!best) return -1;
        t += best;
    }
    return t;
}

/** the points of a round: piles[i] the cards seat i took, escopas[i] their escopas; each point to the only best */
export function roundScore(piles, escopas) {
    const only = (vals) => { const top = Math.max(...vals); return vals.filter((v) => v === top).length === 1 && top > 0 ? vals.indexOf(top) : -1; };
    const cards = only(piles.map((p) => p.length));
    const coins = only(piles.map((p) => p.filter((c) => suitOf(c) === COINS).length));
    const seven = piles.findIndex((p) => p.includes(SEVEN_OF_COINS));
    const pr = only(piles.map((p) => prime(p)));
    return piles.map((p, i) => {
        const r = { cards: cards === i ? 1 : 0, coins: coins === i ? 1 : 0, seven: seven === i ? 1 : 0, prime: pr === i ? 1 : 0, escopas: escopas[i] || 0,
            nCards: p.length, nCoins: p.filter((c) => suitOf(c) === COINS).length, setenta: prime(p) };
        r.total = r.cards + r.coins + r.seven + r.prime + r.escopas;
        return r;
    });
}

// ---- the computer
const keen = (c) => (c === SEVEN_OF_COINS ? 6 : 0) + (rankOf(c) === 7 ? 1.6 : 0) + (rankOf(c) === 6 ? 0.6 : 0) + (rankOf(c) === 1 ? 0.4 : 0) + (suitOf(c) === COINS ? 0.7 : 0) + 1;

/**
 * The computer's move: { card, take } (take empty: the card is put on the table). level easy / normal / hard; last: this
 * is the round's very last card (an escopa does not count then); unseen: the cards it has not seen (for hard: can the
 * next player sweep the table?).
 */
export function cpuMove(hand, table, level = 'normal', { last = false, unseen = null, mustCapture = false } = {}) {
    const moves = [];
    for (const c of hand) {
        const caps = captures(c, table);
        for (const take of caps) {
            const sweep = take.length === table.length && !last;
            moves.push({ card: c, take, score: keen(c) + take.reduce((t, x) => t + keen(x), 0) + (sweep ? 14 : 0) });
        }
        if (!caps.length || !mustCapture) {
            const after = sum(table) + value(c);
            let risk = 0;
            if (after >= 5 && after <= 14) risk = 5;                 // a single card could take the whole table
            if (level === 'hard' && unseen) risk = unseen.some((u) => value(u) + after === 15) ? 6 : after > 14 ? 0 : 1;
            moves.push({ card: c, take: [], score: -keen(c) - risk - (caps.length ? 3 : 0) + value(c) * 0.05 });
        }
    }
    if (!moves.length) return { card: hand[0], take: [] };
    if (level === 'easy' && Math.random() < 0.45) { const m = moves[Math.floor(Math.random() * moves.length)]; return { card: m.card, take: m.take }; }
    const jitter = level === 'hard' ? 0.01 : 1.2;
    moves.forEach((m) => { m.score += Math.random() * jitter; });
    moves.sort((a, b) => b.score - a.score);
    return { card: moves[0].card, take: moves[0].take };
}
