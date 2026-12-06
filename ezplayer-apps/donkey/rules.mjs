// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The rules of Donkey, the Portuguese card game for children, with nothing about the lights or the phones.
 * Everyone gets the same number of cards and the rest is the deck. The first player plays any card; the others must
 * follow its suit, and whoever cannot draws from the deck until a card of that suit comes. When everyone has played,
 * the highest card of the suit wins the trick: those cards leave the game and the winner starts the next trick. Whoever
 * runs out of cards is out (and safe); the last one still holding cards is the donkey (the donkey).
 * The variants (settings): 52 or 40 cards, the ace high or low, and what happens when the deck is over and a player
 * cannot follow: play any card (it cannot win), pass, or take the cards on the table into the hand.
 */
import { suitOf, rankOf } from './cards.mjs';

/** how strong a card is in its suit */
export const power = (c, aceHigh = true) => { const r = rankOf(c); return r === 1 ? (aceHigh ? 14 : 1) : r; };

/** the cards of the hand that may be played now: any card to lead; else the cards of the suit led (none: []) */
export function playable(hand, trick) {
    if (!trick.length) return [...hand];
    const suit = suitOf(trick[0].card);
    return hand.filter((c) => suitOf(c) === suit);
}

/** who wins the trick: the highest card of the suit led (the seat) */
export function trickWinner(trick, aceHigh = true) {
    const suit = suitOf(trick[0].card);
    let best = trick[0];
    for (const t of trick) if (suitOf(t.card) === suit && power(t.card, aceHigh) > power(best.card, aceHigh)) best = t;
    return best.seat;
}

/**
 * The computer's card. Leading: the lowest card of its longest suit (the others may have to draw). Following: the
 * highest card of the suit when it cannot win anyway or when it wins, to get rid of the big ones. easy: any card that may be played.
 */
export function cpuCard(hand, trick, level = 'normal', aceHigh = true) {
    const ok = playable(hand, trick);
    if (!ok.length) return -1;
    if (level === 'easy' && Math.random() < 0.6) return ok[Math.floor(Math.random() * ok.length)];
    const pw = (c) => power(c, aceHigh);
    if (!trick.length) {
        const bySuit = [0, 1, 2, 3].map((s) => hand.filter((c) => suitOf(c) === s));
        const longest = bySuit.filter((l) => l.length).sort((a, b) => b.length - a.length || pw(a[0]) - pw(b[0]))[0];
        return longest.sort((a, b) => pw(a) - pw(b))[0];
    }
    const sorted = [...ok].sort((a, b) => pw(b) - pw(a));
    if (level === 'hard') {
        // wins the trick only with its biggest card; if it cannot win, it throws its biggest card too
        return sorted[0];
    }
    return Math.random() < 0.8 ? sorted[0] : sorted[sorted.length - 1];
}
