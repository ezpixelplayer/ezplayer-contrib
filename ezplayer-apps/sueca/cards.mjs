// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The trick-taking engine of the card games (sueca, bisca, hearts): the decks, dealing, the rules of each game (which
 * cards may be played, who takes a trick, the points of a hand), the computer's play and a small seal that keeps each
 * hand readable only by its own phone. The same file in every card app and on their phones (page.js includes it), and
 * the same rules, move for move, in ShowPlay's bridge. Nothing here is random by itself: the shuffle takes a function
 * that gives random integers (crypto on the app, a seeded one in the tests), and the computer always picks the same
 * card in the same position.
 *
 * A card is a number: suit * 13 + rank, suits 0 ♠ 1 ♥ 2 ♣ 3 ♦ (black, red, black, red, for a hand that alternates
 * colours) and ranks 0..12 for 2, 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A. On the wire a card is one letter (A..Z a..z).
 * The Portuguese deck of 40 cards has no 8, 9 or 10.
 */

export const SUIT_CH = ['♠', '♥', '♣', '♦'];
export const SUIT_NAME = ['spades', 'hearts', 'clubs', 'diamonds'];
export const RANK_CH = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SPADES = 0, HEARTS = 1, CLUBS = 2, DIAMONDS = 3;
export const suitOf = (c) => Math.floor(c / 13);
export const rankOf = (c) => c % 13;
export const cardName = (c) => RANK_CH[rankOf(c)] + SUIT_CH[suitOf(c)];
export const QS = SPADES * 13 + 10, TWO_CLUBS = CLUBS * 13 + 0;

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const enc = (cards) => cards.map((c) => ALPHA[c]).join('');
export const dec = (s) => [...String(s || '')].map((ch) => ALPHA.indexOf(ch)).filter((c) => c >= 0);

// ---- the seal: a hand in the public status, readable only with the key its phone made (a game at a party, not a bank:
// it stops a curious neighbour reading the other hands, nothing more). The same keystream in the bridge (Python).
export function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) & 0xff; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
}
function keystream(seed) {
    let x = fnv(seed) || 1;
    return () => { x = (x ^ (x << 13)) >>> 0; x = (x ^ (x >>> 17)) >>> 0; x = (x ^ (x << 5)) >>> 0; return x; };
}
export function seal(s, key, nonce) {
    const r = keystream(key + '|' + nonce);
    return [...s].map((ch) => ALPHA[(ALPHA.indexOf(ch) + (r() % 52)) % 52]).join('');
}
export function unseal(s, key, nonce) {
    const r = keystream(key + '|' + nonce);
    return [...String(s || '')].map((ch) => ALPHA[(ALPHA.indexOf(ch) - (r() % 52) + 52) % 52]).join('');
}
/** a seeded random integer function for the tests (and the bridge's own tests): the same numbers in JS and Python */
export function seeded(seed) { const r = keystream('seed|' + seed); return (n) => r() % n; }

// ---- the games ----
const R40 = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12];               // 2-7, J, Q, K, A
// strength in a suit: sueca and bisca 2 < 3 < 4 < 5 < 6 < Q < J < K < 7 < A; hearts 2 < … < A
const STR40 = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 10: 5, 9: 6, 11: 7, 5: 8, 12: 9 };
const PTS40 = { 12: 11, 5: 10, 11: 4, 9: 3, 10: 2 };
export const GAMES = {
    sueca: { deck: 40, players: [4], hand: [10], trump: 'dealer', follow: 'always' },
    bisca: { deck: 40, players: [2, 4], hand: [3, 9], trump: 'stock', follow: 'stock' },
    hearts: { deck: 52, players: [4], hand: [13], trump: 'none', follow: 'hearts' },
};
export function deck(game) {
    const out = [];
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) if (GAMES[game].deck === 52 || R40.includes(r)) out.push(s * 13 + r);
    return out;
}
export const strength = (game, c) => (GAMES[game].deck === 40 ? STR40[rankOf(c)] : rankOf(c));
/** the points a card is worth: sueca and bisca A 11, 7 10, K 4, J 3, Q 2 (120 in all); hearts each heart 1, the queen of spades 13 */
export function points(game, c) {
    if (game === 'hearts') return suitOf(c) === HEARTS ? 1 : c === QS ? 13 : 0;
    return PTS40[rankOf(c)] ?? 0;
}
export const teamOf = (H, seat) => (H.n === 4 && H.game !== 'hearts' ? seat % 2 : seat);
export const partnerOf = (H, seat) => (H.n === 4 && H.game !== 'hearts' ? (seat + 2) % 4 : -1);

/** shuffles in place with rand(n) -> 0..n-1 (Fisher-Yates, the numbers taken in a fixed order) */
export function shuffle(list, rand) {
    for (let i = list.length - 1; i > 0; i--) { const j = rand(i + 1); const t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
}
/** a hand sorted for the eye: by suit (♠ ♥ ♣ ♦), the strongest first */
export function sortHand(game, cards) {
    return [...cards].sort((a, b) => suitOf(a) - suitOf(b) || strength(game, b) - strength(game, a));
}

/**
 * A new deal. o: { game, n, dealer, hand (cards each), rand, pass (hearts: 0 none, 1 left, 2 right, 3 across) }.
 * Sueca: 10 cards each, the trump is the dealer's last card, shown to everyone until it is played.
 * Bisca: 3 (or 9) cards each, the next card turned up under the stock is the trump, drawn last.
 * Hearts: 13 each; passing first (unless 0); the 2 of clubs leads.
 */
export function newHand(o) {
    const { game, n, dealer } = o;
    const size = o.hand ?? GAMES[game].hand[0];
    const d = shuffle(deck(game), o.rand);
    const H = { game, n, dealer, hands: Array.from({ length: n }, () => []), trump: -1, trumpCard: -1, trumpShown: false, stock: [],
        trick: [], leader: (dealer + 1) % n, turn: (dealer + 1) % n, taken: Array.from({ length: n }, () => []), tricks: 0,
        broken: false, last: null, done: false, pass: game === 'hearts' ? (o.pass ?? 0) : 0, passed: Array(n).fill(null), moves: 0 };
    let k = 0;
    for (let r = 0; r < size; r++) for (let i = 1; i <= n; i++) H.hands[(dealer + i) % n].push(d[k++]);
    if (game === 'sueca') { H.trumpCard = H.hands[dealer][size - 1]; H.trump = suitOf(H.trumpCard); H.trumpShown = true; }
    else if (game === 'bisca') { H.trumpCard = d[k++]; H.trump = suitOf(H.trumpCard); H.trumpShown = true; H.stock = d.slice(k).concat([H.trumpCard]); }
    if (game === 'hearts') {
        if (H.pass) H.turn = -1; else heartsLead(H);
    }
    return H;
}
function heartsLead(H) {
    const s = H.hands.findIndex((h) => h.includes(TWO_CLUBS));
    H.leader = H.turn = s < 0 ? 0 : s;
}
/** hearts: where each seat passes its 3 cards (1 left = the next seat, 2 right, 3 across) */
export const passTo = (H, seat) => (seat + [0, 1, H.n - 1, 2][H.pass]) % H.n;
export function passCards(H, seat, cards) {
    if (H.game !== 'hearts' || !H.pass || H.turn !== -1) return 'No passing now.';
    if (H.passed[seat]) return 'Your cards are passed already.';
    if (!Array.isArray(cards) || cards.length !== 3 || new Set(cards).size !== 3 || !cards.every((c) => H.hands[seat].includes(c))) return 'Pick 3 of your cards.';
    H.passed[seat] = [...cards];
    if (H.passed.every(Boolean)) {
        for (let s = 0; s < H.n; s++) H.hands[s] = H.hands[s].filter((c) => !H.passed[s].includes(c));
        for (let s = 0; s < H.n; s++) H.hands[passTo(H, s)].push(...H.passed[s]);
        heartsLead(H);
    }
    return '';
}

const mustFollow = (H) => GAMES[H.game].follow !== 'stock' || H.stock.length === 0;
/** the cards a seat may play now (empty when it is not its turn) */
export function legal(H, seat) {
    if (H.done || H.turn !== seat || H.trick.length >= H.n) return [];
    const hand = H.hands[seat];
    if (H.game === 'hearts') {
        if (H.tricks === 0 && H.trick.length === 0) return hand.includes(TWO_CLUBS) ? [TWO_CLUBS] : [...hand];
        if (H.trick.length === 0) {
            const ok = hand.filter((c) => suitOf(c) !== HEARTS);
            return H.broken || !ok.length ? [...hand] : ok;
        }
        const lead = suitOf(H.trick[0].c), same = hand.filter((c) => suitOf(c) === lead);
        if (same.length) return same;
        if (H.tricks === 0) { const ok = hand.filter((c) => suitOf(c) !== HEARTS && c !== QS); if (ok.length) return ok; }
        return [...hand];
    }
    if (!H.trick.length || !mustFollow(H)) return [...hand];
    const lead = suitOf(H.trick[0].c), same = hand.filter((c) => suitOf(c) === lead);
    return same.length ? same : [...hand];
}
/** card a beats card b (b is winning the trick so far, lead the suit led) */
export function beats(H, a, b) {
    if (suitOf(a) === suitOf(b)) return strength(H.game, a) > strength(H.game, b);
    return H.trump >= 0 && suitOf(a) === H.trump;
}
export function winningPlay(H, trick = H.trick) {
    let best = trick[0];
    for (const t of trick.slice(1)) if (beats(H, t.c, best.c)) best = t;
    return best;
}
/** a seat plays a card: '' or why not. When the trick is full, H.turn is -1 until collect(H). */
export function play(H, seat, c) {
    if (H.done) return 'This hand is over.';
    if (H.turn !== seat) return 'It is not your turn.';
    if (!H.hands[seat].includes(c)) return 'That card is not in your hand.';
    if (!legal(H, seat).includes(c)) return H.game === 'hearts' && !H.trick.length && suitOf(c) === HEARTS ? 'Hearts are not broken yet.'
        : H.game === 'hearts' && H.tricks === 0 && !H.trick.length ? 'The 2 of clubs leads the first trick.'
        : H.game === 'hearts' && H.tricks === 0 ? 'No points on the first trick.' : 'You must follow suit.';
    H.hands[seat] = H.hands[seat].filter((x) => x !== c);
    if (c === H.trumpCard && H.game === 'sueca') H.trumpShown = false;
    if (H.game === 'hearts' && suitOf(c) === HEARTS) H.broken = true;
    H.trick.push({ s: seat, c });
    H.moves += 1;
    H.turn = H.trick.length >= H.n ? -1 : (seat + 1) % H.n;
    return '';
}
export const trickFull = (H) => H.trick.length >= H.n;
/** the full trick goes to its winner, who leads the next; bisca: everyone draws from the stock, the winner first */
export function collect(H) {
    if (!trickFull(H)) return -1;
    const w = winningPlay(H).s;
    H.taken[w].push(...H.trick.map((t) => t.c));
    H.last = { trick: H.trick, winner: w };
    H.trick = [];
    H.tricks += 1;
    if (H.game === 'bisca' && H.stock.length) {
        for (let i = 0; i < H.n; i++) if (H.stock.length) {
            const c = H.stock.shift();
            H.hands[(w + i) % H.n].push(c);
            if (c === H.trumpCard) H.trumpShown = false;
        }
    }
    H.leader = H.turn = w;
    if (H.hands.every((h) => !h.length)) { H.done = true; H.turn = -1; }
    return w;
}
export function takenPoints(H) { return H.taken.map((t) => t.reduce((a, c) => a + points(H.game, c), 0)); }

/**
 * The result of a finished hand.
 * Sueca and bisca: the points of each side (a pair at 4, a player at 2); more than 60 wins the hand: 61 to 90 one game,
 * 91 to 119 two, all 120 four; 60 each is a draw. { pts: [a, b], win: side or -1, games }
 * Hearts: { pts: [per seat], moon: the seat that took all 26 (or -1), add: [what each seat adds] }
 */
export function handResult(H, moonRule = true) {
    const t = takenPoints(H);
    if (H.game === 'hearts') {
        const moon = moonRule ? t.findIndex((p) => p === 26) : -1;
        return { pts: t, moon, add: moon >= 0 ? t.map((_, i) => (i === moon ? 0 : 26)) : t };
    }
    const pts = H.n === 4 ? [t[0] + t[2], t[1] + t[3]] : [t[0], t[1]];
    const win = pts[0] > 60 ? 0 : pts[1] > 60 ? 1 : -1;
    const p = win < 0 ? 0 : pts[win];
    return { pts, win, games: win < 0 ? 0 : p === 120 ? 4 : p >= 91 ? 2 : 1 };
}

// ---- the computer ----
// It knows only what a player at the table knows: its own hand, the cards played, the trump card while it shows.
function unseen(H, seat) {
    const gone = new Set(H.hands[seat]);
    for (const t of H.taken) for (const c of t) gone.add(c);
    for (const t of H.trick) gone.add(t.c);
    return deck(H.game).filter((c) => !gone.has(c));
}
/** no card still out (in another hand or the stock) of the same suit beats c */
function isMaster(H, seat, c, out = unseen(H, seat)) {
    return !out.some((x) => suitOf(x) === suitOf(c) && strength(H.game, x) > strength(H.game, c));
}
/** the smallest by a list of keys (ties: the lower card number), so the computer always picks the same card */
function least(cards, key) {
    let best = null, bk = null;
    for (const c of cards) {
        const k = key(c).concat([c]);
        if (bk === null || cmp(k, bk) < 0) { best = c; bk = k; }
    }
    return best;
}
function cmp(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0; }

/** the card the computer plays for a seat */
export function cpuPlay(H, seat) {
    const L = legal(H, seat);
    if (L.length <= 1) return L[0] ?? -1;
    return H.game === 'hearts' ? heartsCpu(H, seat, L) : trumpCpu(H, seat, L);
}

function trumpCpu(H, seat, L) {
    const g = H.game, T = H.trump, out = unseen(H, seat);
    const pts = (c) => points(g, c), str = (c) => strength(g, c), isT = (c) => (suitOf(c) === T ? 1 : 0);
    const cheapest = (cards) => least(cards, (c) => [pts(c), isT(c), str(c)]);
    if (!H.trick.length) {
        // lead an ace (or a seven when the ace is gone) that nobody can beat in its suit: its points come home
        const sure = L.filter((c) => !isT(c) && pts(c) >= 10 && isMaster(H, seat, c, out));
        if (sure.length) return least(sure, (c) => [-pts(c), suitOf(c)]);
        // many trumps: draw the others' trumps with a master trump
        const trumps = L.filter((c) => isT(c));
        if (trumps.length >= 4) { const m = trumps.filter((c) => isMaster(H, seat, c, out)); if (m.length) return least(m, (c) => [-str(c)]); }
        return least(L, (c) => [isT(c), pts(c), str(c)]);
    }
    const best = winningPlay(H), partner = partnerOf(H, seat);
    const last = H.trick.length === H.n - 1;
    const trickPts = H.trick.reduce((a, t) => a + pts(t.c), 0);
    if (partner >= 0 && best.s === partner) {
        // the partner is taking it: give it points when it is safe (the last to play, or the partner's card cannot be beaten)
        const safe = last || (isMaster(H, seat, best.c, out) && (suitOf(best.c) === T || !out.some((x) => suitOf(x) === T)));
        if (safe) { const plain = L.filter((c) => !isT(c)); return least(plain.length ? plain : L, (c) => [-pts(c), str(c)]); }
        return cheapest(L);
    }
    const winners = L.filter((c) => beats(H, c, best.c));
    if (winners.length) {
        const sure = last ? winners : winners.filter((c) => isMaster(H, seat, c, out) && (isT(c) || !out.some((x) => suitOf(x) === T)));
        const leadT = suitOf(H.trick[0].c) === T;
        const worth = (c) => trickPts + pts(c) > 0 && (isT(c) === 0 || leadT || trickPts >= 3 || (last && trickPts > 0));
        let cand = sure.filter(worth);
        if (!cand.length && trickPts >= 10) cand = winners.filter((c) => isT(c) || !leadT);   // many points on the table: take the risk
        if (cand.length) return least(cand, (c) => [leadT ? 0 : isT(c), pts(c), str(c)]);
    }
    return cheapest(L);
}

/** hearts: the 3 cards the computer passes (the queen of spades, high spades when short of spades, high hearts, a short suit) */
export function cpuPass(H, seat) {
    const hand = H.hands[seat], count = (s) => hand.filter((c) => suitOf(c) === s).length;
    const danger = (c) => {
        const s = suitOf(c), r = rankOf(c);
        if (c === QS) return 100;
        if (s === SPADES && r >= 11) return count(SPADES) <= 3 ? 90 : 20;
        if (s === HEARTS) return 30 + r * 3;
        return r * 2 + (count(s) <= 2 ? 15 : 0);
    };
    return [...hand].sort((a, b) => danger(b) - danger(a) || b - a).slice(0, 3);
}
function heartsCpu(H, seat, L) {
    const hand = H.hands[seat], out = unseen(H, seat), r = rankOf;
    const qsOut = out.includes(QS);
    if (!H.trick.length) {
        const haveHighS = hand.includes(QS) || hand.some((c) => suitOf(c) === SPADES && r(c) >= 11);
        const pen = (c) => (suitOf(c) === HEARTS ? 3 : suitOf(c) === SPADES ? (haveHighS ? 2 : 0) : 1);
        return least(L, (c) => [pen(c), r(c)]);
    }
    const best = winningPlay(H), lead = suitOf(H.trick[0].c), last = H.trick.length === H.n - 1;
    const trickPts = H.trick.reduce((a, t) => a + points('hearts', t.c), 0);
    if (suitOf(L[0]) === lead && L.every((c) => suitOf(c) === lead)) {
        if (L.includes(QS) && suitOf(best.c) === SPADES && r(best.c) > r(QS)) return QS;
        const below = L.filter((c) => r(c) < r(best.c));
        if (below.length) return least(below, (c) => [-r(c)]);
        const noQ = L.filter((c) => c !== QS);
        const pool = noQ.length ? noQ : L;
        return last && trickPts === 0 ? least(pool, (c) => [-r(c)]) : least(pool, (c) => [r(c)]);
    }
    if (L.includes(QS)) return QS;
    const hearts = L.filter((c) => suitOf(c) === HEARTS);
    if (hearts.length) return least(hearts, (c) => [-r(c)]);
    if (qsOut) { const hi = L.filter((c) => suitOf(c) === SPADES && r(c) >= 11); if (hi.length) return least(hi, (c) => [-r(c)]); }
    const cnt = (s) => hand.filter((c) => suitOf(c) === s).length;
    return least(L, (c) => [-r(c), cnt(suitOf(c))]);
}
