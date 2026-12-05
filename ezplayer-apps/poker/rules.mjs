// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The rules of Texas Hold'em that need care, with nothing about the lights or the phones: the ranking of hands (the
 * best five of seven cards), the pots when someone is all in (a main pot and side pots, each won only by those who put
 * chips in it), sharing a pot between equal hands, and how strong a hand is for the computer (by playing it out many
 * times against random cards). Chips only: there is no money anywhere in this game.
 */
import { suitOf, rankOf, deck } from './cards.mjs';

export const HAND_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Royal flush'];
const hi = (c) => (rankOf(c) === 1 ? 14 : rankOf(c));   // the ace is high (and low in A-2-3-4-5)

/** five cards -> { cat 0..8, score (bigger wins), name } */
export function eval5(cards) {
    const r = cards.map(hi).sort((a, b) => b - a);
    const flush = cards.every((c) => suitOf(c) === suitOf(cards[0]));
    const uniq = [...new Set(r)];
    let straightHigh = 0;
    if (uniq.length === 5) {
        if (r[0] - r[4] === 4) straightHigh = r[0];
        else if (r[0] === 14 && r[1] === 5 && r[4] === 2) straightHigh = 5;   // the wheel: A-2-3-4-5
    }
    const counts = new Map();
    for (const x of r) counts.set(x, (counts.get(x) ?? 0) + 1);
    const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);   // [rank, count], biggest groups first
    const shape = groups.map((g) => g[1]).join('');
    const kick = groups.map((g) => g[0]);
    let cat, tb;
    if (straightHigh && flush) { cat = 8; tb = [straightHigh]; }
    else if (shape === '41') { cat = 7; tb = kick; }
    else if (shape === '32') { cat = 6; tb = kick; }
    else if (flush) { cat = 5; tb = r; }
    else if (straightHigh) { cat = 4; tb = [straightHigh]; }
    else if (shape === '311') { cat = 3; tb = kick; }
    else if (shape === '221') { cat = 2; tb = kick; }
    else if (shape === '2111') { cat = 1; tb = kick; }
    else { cat = 0; tb = r; }
    let score = cat;
    for (let i = 0; i < 5; i++) score = score * 15 + (tb[i] ?? 0);
    const name = cat === 8 && straightHigh === 14 ? HAND_NAMES[9] : HAND_NAMES[cat];
    return { cat, score, name };
}

const COMBOS = (() => {   // the 21 ways to pick 5 of 7
    const out = [];
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) out.push([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== a && i !== b));
    return out;
})();

/** the best hand of 5 to 7 cards: { cat, score, name, best: the five cards } */
export function bestHand(cards) {
    if (cards.length <= 5) return { ...eval5(cards), best: [...cards] };
    let top = null;
    const combos = cards.length === 7 ? COMBOS : pick5(cards.length);
    for (const idx of combos) {
        const five = idx.map((i) => cards[i]);
        const e = eval5(five);
        if (!top || e.score > top.score) top = { ...e, best: five };
    }
    return top;
}
function pick5(n) {
    const out = [];
    const rec = (start, acc) => { if (acc.length === 5) { out.push([...acc]); return; } for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); } };
    rec(0, []);
    return out;
}

/**
 * The same score as bestHand(cards).score, quickly (no 21 fives): for the computer, which plays hands out many times.
 */
const CNT = new Int8Array(15), SUITN = new Int8Array(4), SUITM = new Int32Array(4);
const scoreOf = (cat, a, b = 0, c = 0, d = 0, e = 0) => (((((cat * 15 + a) * 15 + b) * 15 + c) * 15 + d) * 15 + e);
function topStraight(mask) {
    for (let hi = 14; hi >= 6; hi--) if (((mask >> (hi - 4)) & 31) === 31) return hi;
    return (mask & 0x403c) === 0x403c ? 5 : 0;   // A-2-3-4-5 (bits 14, 2..5)
}
export function fastScore(cards) {
    CNT.fill(0); SUITN.fill(0); SUITM.fill(0);
    let mask = 0, flushScore;
    for (const c of cards) { const r = rankOf(c) === 1 ? 14 : rankOf(c), s = suitOf(c); CNT[r]++; SUITN[s]++; SUITM[s] |= 1 << r; mask |= 1 << r; }
    for (let s = 0; s < 4; s++) if (SUITN[s] >= 5) {
        const sf = topStraight(SUITM[s]);
        if (sf) return scoreOf(8, sf);
        const t = []; for (let r = 14; r >= 2 && t.length < 5; r--) if (SUITM[s] & (1 << r)) t.push(r);
        // a flush; four of a kind or a full house still beat it (checked below)
        flushScore = scoreOf(5, t[0], t[1], t[2], t[3], t[4]);
    }
    let quad = 0, trips = 0, trips2 = 0, pair = 0, pair2 = 0;
    for (let r = 14; r >= 2; r--) {
        const n = CNT[r];
        if (n === 4 && !quad) quad = r;
        else if (n === 3) { if (!trips) trips = r; else if (!trips2) trips2 = r; }
        else if (n === 2) { if (!pair) pair = r; else if (!pair2) pair2 = r; }
    }
    const kick = (skip, k) => { const out = []; for (let r = 14; r >= 2 && out.length < k; r--) if (CNT[r] && !skip.includes(r)) out.push(r); return out; };
    if (quad) return scoreOf(7, quad, kick([quad], 1)[0] ?? 0);
    if (trips && (trips2 || pair)) return scoreOf(6, trips, Math.max(trips2, pair));
    if (flushScore !== undefined) return flushScore;
    const st = topStraight(mask);
    if (st) return scoreOf(4, st);
    if (trips) { const k = kick([trips], 2); return scoreOf(3, trips, k[0] ?? 0, k[1] ?? 0); }
    if (pair && pair2) return scoreOf(2, pair, pair2, kick([pair, pair2], 1)[0] ?? 0);
    if (pair) { const k = kick([pair], 3); return scoreOf(1, pair, k[0] ?? 0, k[1] ?? 0, k[2] ?? 0); }
    const k = kick([], 5);
    return scoreOf(0, k[0] ?? 0, k[1] ?? 0, k[2] ?? 0, k[3] ?? 0, k[4] ?? 0);
}

/**
 * The pots: put[i] the chips seat i put in this hand, folded[i] whether it folded. Each level of chips makes a pot that
 * only the seats who put at least that much (and did not fold) can win; folded chips stay in the pots.
 * -> [{ amount, eligible: [seats] }], the main pot first.
 */
export function makePots(put, folded) {
    const levels = [...new Set(put.filter((p, i) => p > 0 && !folded[i]))].sort((a, b) => a - b);
    const pots = [];
    let prev = 0;
    for (const lv of levels) {
        let amount = 0;
        for (let i = 0; i < put.length; i++) amount += Math.max(0, Math.min(put[i], lv) - prev);
        const eligible = put.map((p, i) => i).filter((i) => !folded[i] && put[i] >= lv);
        if (amount > 0) {
            if (pots.length && eligible.length === pots[pots.length - 1].eligible.length && eligible.every((e) => pots[pots.length - 1].eligible.includes(e))) pots[pots.length - 1].amount += amount;
            else pots.push({ amount, eligible });
        }
        prev = lv;
    }
    // chips put above the highest level of a seat still in (a folded seat that put more than everyone left): to the last pot
    const counted = pots.reduce((t, p) => t + p.amount, 0), total = put.reduce((t, p) => t + p, 0);
    if (total > counted && pots.length) pots[pots.length - 1].amount += total - counted;
    return pots;
}

/**
 * Shares the pots: score[i] each seat's hand (bigger wins; folded seats are not eligible anyway); order: the seats from
 * the left of the button, who gets an odd chip first. -> { won: chips per seat, pots: [{ amount, winners }] }
 */
export function sharePots(pots, score, order) {
    const won = score.map(() => 0), out = [];
    for (const p of pots) {
        const top = Math.max(...p.eligible.map((i) => score[i]));
        const winners = p.eligible.filter((i) => score[i] === top).sort((a, b) => order.indexOf(a) - order.indexOf(b));
        const each = Math.floor(p.amount / winners.length);
        let odd = p.amount - each * winners.length;
        for (const w of winners) { won[w] += each + (odd > 0 ? 1 : 0); odd--; }
        out.push({ amount: p.amount, winners });
    }
    return { won, pots: out };
}

/** how often these two cards win (ties count half) against `opponents` random hands with this board, by playing it out */
export function equity(hole, board, opponents, sims = 300, rnd = Math.random) {
    if (opponents <= 0) return 1;
    const used = new Set([...hole, ...board]);
    const rest = deck(52).filter((c) => !used.has(c));
    let wins = 0;
    for (let s = 0; s < sims; s++) {
        // a partial shuffle: just the cards needed
        const need = 5 - board.length + 2 * opponents;
        for (let i = 0; i < need; i++) { const j = i + Math.floor(rnd() * (rest.length - i)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
        const full = [...board, ...rest.slice(0, 5 - board.length)];
        const mine = fastScore([...hole, ...full]);
        let best = 0, tie = 0;
        for (let o = 0; o < opponents; o++) {
            const k = 5 - board.length + 2 * o;
            const sc = fastScore([rest[k], rest[k + 1], ...full]);
            if (sc > best) { best = sc; tie = 0; }
            if (sc === best) tie++;
        }
        if (mine > best) wins += 1;
        else if (mine === best) wins += 1 / (tie + 1);
    }
    return wins / sims;
}

/**
 * The computer's choice: { act: 'fold' | 'check' | 'call' | 'raise', to } (to: the whole bet to raise to).
 * eq its equity, toCall the chips to call, pot, stack its chips, bet what it already put in this round, minTo the
 * smallest raise allowed, bigBlind, level easy / normal / hard, opponents still in.
 */
export function cpuChoice({ eq, toCall, pot, stack, bet, minTo, bigBlind, level = 'normal', opponents = 1, rnd = Math.random }) {
    const maxTo = bet + stack;
    const fair = 1 / (opponents + 1);
    const odds = toCall > 0 ? toCall / (pot + toCall) : 0;
    const noise = level === 'easy' ? 0.18 : level === 'hard' ? 0.03 : 0.08;
    const e = eq + (rnd() - 0.5) * 2 * noise;
    const raiseTo = (k) => Math.min(maxTo, Math.max(minTo, bet + toCall + Math.round((pot * k) / bigBlind) * bigBlind));
    const strong = Math.max(0.55, fair * 1.9), good = Math.max(0.42, fair * 1.35);
    const bluff = (level === 'easy' ? 0.03 : level === 'hard' ? 0.07 : 0.05) > rnd();
    if (minTo <= maxTo && (e > strong || (bluff && toCall <= bigBlind * 2))) {
        const to = raiseTo(e > strong + 0.15 ? 1 : 0.6);
        if (to >= maxTo * 0.75 && e < 0.7 && toCall < stack) return toCall ? { act: 'call' } : { act: 'check' };   // not all in without a strong hand
        return { act: 'raise', to };
    }
    if (toCall === 0) return (minTo <= maxTo && e > good && rnd() < 0.35) ? { act: 'raise', to: raiseTo(0.5) } : { act: 'check' };
    const big = toCall > stack * 0.5;
    if (e >= odds * (level === 'easy' ? 0.9 : 1.15) && (!big || e > 0.6 || e > fair * 1.6)) return { act: 'call' };
    if (level === 'easy' && toCall <= bigBlind && rnd() < 0.5) return { act: 'call' };
    return { act: 'fold' };
}
