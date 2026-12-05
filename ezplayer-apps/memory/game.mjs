// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * Memory: the cards lie face down on the matrix, and the phones take turns to turn two over. A pair stays up and its
 * finder plays again; two different pictures turn back. Alone (fewest turns), each for themselves, or in teams. The
 * pictures follow the season or the theme (pictures.mjs). Nothing here talks to the player (that is player.mjs); the
 * seats and the turns are cards.mjs.
 */

import { cleanEnd } from './ending.mjs';
import { hexRgb, hsv, painter, cleanName, num } from './player.mjs';
import { shuffle, drawBack, drawText, drawTextCentred, textWidth, Table } from './cards.mjs';
import { SETS, MAX_PAIRS, seasonSet, picturesFor, drawPicture } from './pictures.mjs';
import { Text, plain } from './lights.mjs';
import { THEME } from './theme.mjs';

export const minSize = { w: 16, h: 16 };
export const COLOURS = ['ff3030', '2b8cff', '39d353', 'ffd23f', 'ff4fd8', '35e0e0', 'ff8a1a', '9b5cff'];
export const TEAM_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];
const DEFAULTS = {
    target: '', fps: 20, brightness: 100, pairs: 0, pictures: 'theme', teams: 0, maxPlayers: 20, turnSecs: 20, lobbySecs: 45,
    awayAfter: 2, showSecs: 2, partySecs: 10,
};

function cleanGame(raw) {
    const s = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.target === 'string') s.target = raw.target.trim();
    s.fps = num(raw.fps, 5, 30, s.fps);
    s.brightness = num(raw.brightness, 10, 100, s.brightness);
    s.pairs = raw.pairs === 0 ? 0 : num(raw.pairs, 3, MAX_PAIRS, s.pairs);   // 0: as many as the matrix shows as pictures
    if (raw.pictures === 'theme' || raw.pictures === 'season' || SETS[raw.pictures]) s.pictures = raw.pictures;
    if ([0, 2, 3, 4].includes(Number(raw.teams)) && raw.teams !== '' && raw.teams !== null) s.teams = Number(raw.teams);   // the settings page saves '2'
    s.maxPlayers = num(raw.maxPlayers, 1, 100, s.maxPlayers);
    s.turnSecs = num(raw.turnSecs, 8, 120, s.turnSecs);
    s.lobbySecs = num(raw.lobbySecs, 10, 300, s.lobbySecs);
    s.awayAfter = num(raw.awayAfter, 1, 5, s.awayAfter);
    s.showSecs = num(raw.showSecs, 1, 5, s.showSecs);
    s.partySecs = num(raw.partySecs, 3, 30, s.partySecs);
    return s;
}

export const END_TEXTS = { endWinText: '{winner} wins with {score} pairs!', endLoseText: 'Out of time!' };
export function cleanSettings(raw) { return cleanEnd(raw, cleanGame(raw), END_TEXTS); }

/** the grid of n tiles that fits w x h with the biggest square tiles: { cols, rows, size, gap } */
export function gridFor(n, w, h) {
    let best = { cols: n, rows: 1, size: 0, gap: 0 };
    for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        // a pixel between the cards keeps them apart, unless the cards would be smaller than 4 pixels
        let gap = 1, size = Math.min(Math.floor((w + 1) / cols) - 1, Math.floor((h + 1) / rows) - 1);
        if (size < 4) { gap = 0; size = Math.min(Math.floor(w / cols), Math.floor(h / rows)); }
        if (size > best.size) best = { cols, rows, size, gap };
    }
    return best;
}
/** pairs 0 (by itself): the most pairs whose cards are big enough for the drawings (8 pixels), at least 6 */
export function autoPairs(w, h) {
    let p = MAX_PAIRS;
    while (p > 6 && gridFor(2 * p, w - 2, h - 2).size < 8) p--;
    return Math.min(p, maxPairsFor(w, h));
}
/** the most pairs a w x h matrix shows with tiles of at least 3 pixels */
export function maxPairsFor(w, h) {
    let p = MAX_PAIRS;
    while (p > 3 && gridFor(2 * p, w - 2, h - 2).size < 3) p--;
    return p;
}

export class Game {
    constructor(s) { this.s = s; this.id = 0; this.w = 64; this.h = 32; this.reset(); }

    size(w, h) { this.w = w; this.h = h; }

    reset() {
        this.phase = 'idle';            // idle, lobby, playing, finished
        this.table = new Table({ max: 100 });
        this.players = this.table.seats;
        this.teams = 0; this.set = 'christmas'; this.pics = [];
        this.tiles = [];                // the picture index of each tile
        this.owner = [];                // who found each tile's pair (seat index), -1 face down
        this.up = [];                   // the tiles turned this turn (one or two)
        this.flipAt = []; this.backAt = 0; this.n = 0; this.turns = 0;
        this.lobbyEndsAt = 0; this.finishedAt = 0; this.startedAt = 0; this.winners = []; this.reason = '';
        this.nextMember = [0, 0, 0, 0]; this.lastTeam = -1; this.nameText = null;
    }

    pictureSet() {
        const p = this.s.pictures;
        if (p === 'season') return seasonSet();
        if (p === 'theme') return THEME.pictures ?? 'christmas';
        return p;
    }

    handle(client, d, now) {
        const i = this.table.seatOf(client);
        if (d.type === 'new') {
            if (this.phase === 'lobby' || this.phase === 'playing') return 'A game is already on. Join it, or wait for it to end.';
            this.reset();
            this.id += 1;
            this.teams = this.s.teams;
            this.table = new Table({ max: this.s.maxPlayers, turnSecs: this.s.turnSecs, awayAfter: this.s.awayAfter, cpuMs: [0, 0], awayMs: 600 });
            this.players = this.table.seats;
            this.table.add(client, cleanName(d.name, 'Player 1'), { team: this.pickTeam(d.team), score: 0, moves: 0 });
            this.phase = 'lobby'; this.n++;
            this.lobbyEndsAt = now + this.s.lobbySecs * 1000;
            if (d.solo === true) this.start(now);
            return '';
        }
        if (d.type === 'join') {
            if (i >= 0) { if (this.phase === 'lobby' && this.teams && Number.isInteger(d.team)) { this.seat(i).team = this.pickTeam(d.team, i); this.n++; } this.table.acted(i); return ''; }
            if (this.phase === 'finished' || this.phase === 'idle') return 'There is no game to join: start one.';
            const name = this.unique(cleanName(d.name, 'Player ' + (this.table.size + 1)));
            if (!this.table.add(client, name, { team: this.pickTeam(d.team), score: 0, moves: 0 })) return 'The game is full.';
            this.n++;
            return '';
        }
        if (i < 0) return d.type === 'quit' ? '' : 'You are watching this game.';
        if (d.type === 'start') {
            if (this.phase !== 'lobby') return '';
            if (i !== 0) return 'The one who opened the game starts it.';
            this.start(now);
            return '';
        }
        if (d.type === 'quit') {
            if (this.phase === 'lobby') { this.table.seats.splice(i, 1); if (!this.table.size) this.reset(); else this.n++; return ''; }
            if (this.phase === 'playing') {
                this.table.leave(client);
                this.n++;
                if (!this.table.seats.some((s) => !s.left)) { this.reason = 'Everyone left.'; this.finish(now, true); }
                else if (i === this.table.turn && !this.up.length) this.nextTurn(now);
            }
            return '';
        }
        if (d.type === 'pick') {
            if (this.phase !== 'playing' || d.game !== this.id) return 'This game is over.';
            if (i !== this.table.turn) return 'It is not your turn.';
            if (Number.isInteger(d.n) && d.n !== this.n) return '';            // a tap for an older grid (late or sent twice)
            const k = d.tile;
            if (!Number.isInteger(k) || k < 0 || k >= this.tiles.length) return 'Pick a card.';
            if (this.owner[k] >= 0 || this.up.includes(k)) return 'That card is already turned over.';
            if (this.up.length >= 2) return 'Wait for the cards to turn back.';
            this.table.acted(i);
            this.flip(i, k, now);
            return '';
        }
        return '';
    }

    seat(i) { return this.table.seats[i]; }
    unique(name) { let n = name, k = 2; while (this.table.seats.some((s) => s.name === n)) n = `${name.slice(0, 13)} ${k++}`; return n; }
    /** the team asked for, or the smallest one */
    pickTeam(t, self = -1) {
        if (!this.teams) return -1;
        if (Number.isInteger(t) && t >= 0 && t < this.teams) return t;
        const count = [...Array(this.teams)].map((_, k) => this.table.seats.filter((s, j) => j !== self && s.team === k).length);
        return count.indexOf(Math.min(...count));
    }

    start(now) {
        if (this.phase !== 'lobby' && this.phase !== 'idle') return;
        const pairs = this.s.pairs ? Math.min(this.s.pairs, maxPairsFor(this.w, this.h)) : autoPairs(this.w, this.h);
        this.set = this.pictureSet();
        this.pics = picturesFor(this.set, pairs);
        this.tiles = shuffle([...Array(pairs).keys(), ...Array(pairs).keys()]);
        this.owner = this.tiles.map(() => -1);
        this.flipAt = this.tiles.map(() => 0);
        this.up = []; this.turns = 0;
        // a team that nobody joined does not play
        if (this.teams) {
            const used = [...new Set(this.table.seats.map((s) => s.team))].sort();
            if (used.length < 2) this.teams = 0;
        }
        this.phase = 'playing'; this.startedAt = now; this.n++;
        this.table.begin(this.firstSeat(), now);
    }

    firstSeat() {
        if (!this.teams) return 0;
        const team = Math.min(...this.table.seats.map((s) => s.team));
        this.lastTeam = team;
        return this.table.seats.findIndex((s) => s.team === team);
    }

    /** whose turn is next: the next player; in teams, the next team's next player (each team takes its players in turn) */
    nextSeat() {
        const seats = this.table.seats, n = seats.length, here = (j) => !seats[j].left;
        if (!this.teams) {
            for (let k = 1; k <= n; k++) { const j = (this.table.turn + k) % n; if (here(j)) return j; }
            return this.table.turn;
        }
        for (let k = 1; k <= this.teams; k++) {
            const team = (this.lastTeam + k) % this.teams;
            const members = seats.map((s, j) => (s.team === team && here(j) ? j : -1)).filter((j) => j >= 0);
            if (!members.length) continue;
            const m = members[this.nextMember[team] % members.length];
            this.nextMember[team]++;
            this.lastTeam = team;
            return m;
        }
        return this.table.turn;
    }

    nextTurn(now) {
        this.up = []; this.n++;
        this.table.goTo(this.nextSeat(), now);
    }

    flip(i, k, now) {
        this.up.push(k); this.flipAt[k] = now; this.n++;
        if (this.up.length < 2) { this.table.arm(now); return; }
        const s = this.seat(i);
        s.moves++; this.turns++;
        this.table.turnEndsAt = null; this.table.cpuAt = 0;
        const [a, b] = this.up;
        if (this.tiles[a] === this.tiles[b]) {
            this.owner[a] = this.owner[b] = i;
            s.score++;
            this.matchAt = now;
            this.backAt = now + 900;      // a short look at the pair, then the same player goes again
            this.matched = true;
        } else { this.backAt = now + this.s.showSecs * 1000; this.matched = false; }
    }

    afterPair(now) {
        this.backAt = 0;
        const again = this.matched;
        if (again) {
            this.up = []; this.n++;
            if (this.owner.every((o) => o >= 0)) return this.finish(now, false);
            this.table.arm(now);      // the same player again, with a fresh time
            if (this.table.auto(this.table.turn)) this.nextTurn(now);   // unless they are away
        } else {
            for (const k of this.up) this.flipAt[k] = now;
            this.nextTurn(now);
        }
    }

    scores() {
        if (this.teams) return [...Array(this.teams)].map((_, t) => ({ team: t, name: TEAM_NAMES[t], score: this.table.seats.filter((s) => s.team === t).reduce((a, s) => a + s.score, 0) }));
        return this.table.seats.map((s, j) => ({ seat: j, name: s.name, score: s.score }));
    }

    finish(now, abandoned) {
        this.phase = 'finished'; this.finishedAt = now; this.n++;
        this.table.turnEndsAt = null; this.table.cpuAt = 0; this.up = [];
        if (abandoned) { this.winners = []; return; }
        const sc = this.scores(), top = Math.max(...sc.map((x) => x.score));
        this.winners = sc.filter((x) => x.score === top).map((x) => x.name);
        this.topScore = top;
    }

    lights(now) {
        if (this.phase !== 'finished') return 1;
        if (!this.winners.length) return 0;
        return Math.max(0, Math.min(1, (this.finishedAt + this.s.partySecs * 1000 - now) / 1000));
    }

    outcome() {
        if (!this.winners.length) return null;
        const solo = this.table.size === 1 && !this.teams;
        const who = this.teams ? this.winners.map((n) => `Team ${n}`).join(' and ') : this.winners.join(' and ');
        return { kind: 'win', vars: { winner: who, colour: this.teams ? this.winners[0] : '', score: solo ? this.turns : this.topScore } };
    }

    statResult() {
        if (!this.winners.length) return null;
        return { players: this.table.seats.map((s) => ({ name: s.name, score: s.score })), winner: this.winners.join(' and '), cpuWon: false,
            what: this.teams ? `${this.teams} teams` : this.table.size === 1 ? 'solo' : 'players' };
    }

    step(now) {
        if (this.phase === 'lobby' && now >= this.lobbyEndsAt) this.start(now);
        else if (this.phase === 'playing') {
            if (this.backAt) { if (now >= this.backAt) this.afterPair(now); return; }
            const due = this.table.due(now);
            if (due === 'cpu') {           // a player away: their turn is skipped
                for (const k of this.up) this.flipAt[k] = now;
                this.nextTurn(now);
            } else if (due === 'timeout') {
                this.table.missed();
                for (const k of this.up) this.flipAt[k] = now;
                this.nextTurn(now);
                if (this.table.seats.every((s) => s.away)) { this.reason = 'Nobody is playing any more.'; this.finish(now, true); }
            }
        } else if (this.phase === 'finished' && now - this.finishedAt > this.s.partySecs * 1000) this.reset();
    }

    message() {
        if (this.phase === 'idle') return 'Start a game of memory!';
        if (this.phase === 'lobby') return `${this.table.size} player${this.table.size === 1 ? '' : 's'} ready. Join!`;
        if (this.phase === 'playing') {
            const c = this.table.current();
            return c ? `${c.name}'s turn${this.teams ? ` (team ${TEAM_NAMES[c.team]})` : ''}` : '';
        }
        if (!this.winners.length) return this.reason || 'The game is over.';
        if (this.table.size === 1 && !this.teams) return `All pairs found in ${this.turns} turns!`;
        return `${this.teams ? 'Team ' : ''}${this.winners.join(' and ')} win${this.winners.length > 1 || this.teams ? '' : 's'} with ${this.topScore} pairs!`;
    }

    status() {
        const t = this.table;
        const faces = this.tiles.map((p, k) => (this.owner[k] >= 0 || this.up.includes(k) ? p.toString(36) : '.')).join('');
        const owners = this.owner.map((o) => (o >= 0 ? o.toString(36) : '.')).join('');
        const g = this.phase === 'playing' || this.phase === 'finished' ? gridFor(this.tiles.length, this.w - 2, this.h - 2) : null;
        return {
            game: this.id, n: this.n, teams: this.teams, teamNames: TEAM_NAMES.slice(0, this.teams || this.s.teams), setTeams: this.s.teams,
            seats: t.public((s) => ({ team: s.team, score: s.score, moves: s.moves, left: s.left || undefined })),
            players: t.seats.map((s) => ({ id: s.id, name: s.name })),
            turn: t.turn, turnEndsAt: this.phase === 'playing' && !this.backAt ? t.turnEndsAt : null, up: this.up, matched: this.backAt ? this.matched : undefined,
            faces, owners, cols: g ? g.cols : 0, pics: this.pics.map((p) => p.emoji), set: this.set, turns: this.turns,
            lobbyEndsAt: this.phase === 'lobby' ? this.lobbyEndsAt : null, winners: this.winners, scores: this.phase === 'playing' || this.phase === 'finished' ? this.scores() : [],
            colours: COLOURS, back: THEME.back ?? ['c00018', 'ffffff'],
        };
    }

    colourOf(seatIndex) {
        const s = this.seat(seatIndex);
        if (!s) return [255, 255, 255];
        return hexRgb(COLOURS[(this.teams ? s.team : seatIndex) % COLOURS.length]);
    }

    // -------------------------------------------------------------------------------------------- drawing ----
    render(out, w, h, now) {
        const set = painter(out, w, h);
        const t = now / 1000;
        const backCols = (THEME.back ?? ['c00018', 'ffffff']).map(hexRgb);
        const accent = hexRgb(THEME.accent ?? 'ffc83c');
        if (this.phase === 'finished') return this.party(set, w, h, now, accent);
        if (this.phase === 'lobby') return this.lobby(set, w, h, now, backCols, accent);
        const tc = this.colourOf(this.table.turn), pulse = 0.55 + 0.45 * Math.sin(t * 5);
        for (let x = 0; x < w; x++) { set(x, 0, tc, pulse); set(x, h - 1, tc, pulse); }
        for (let y = 0; y < h; y++) { set(0, y, tc, pulse); set(w - 1, y, tc, pulse); }
        const g = gridFor(this.tiles.length, w - 2, h - 2);
        const gw = g.cols * (g.size + g.gap) - g.gap, gh = g.rows * (g.size + g.gap) - g.gap;
        const room = w - 2 - gw;
        const side = room >= 24 && h >= 16 ? room : 0;
        const x0 = 1 + (side ? Math.min(Math.floor(room * 0.25), 4) : Math.floor((w - 2 - gw) / 2)), y0 = 1 + Math.floor((h - 2 - gh) / 2);
        for (let k = 0; k < this.tiles.length; k++) {
            const x = x0 + (k % g.cols) * (g.size + g.gap), y = y0 + Math.floor(k / g.cols) * (g.size + g.gap);
            const open = this.owner[k] >= 0 || this.up.includes(k);
            // a card turning: it narrows to nothing and widens again showing its other side (0.3 s)
            const since = now - this.flipAt[k], turning = since < 300;
            const sx = turning ? Math.abs(Math.cos((since / 300) * Math.PI)) : 1;
            const showFace = turning ? (since < 150 ? !open : open) : open;
            if (!showFace) {
                const m = Math.max(1, Math.round(g.size * sx)), bx = x + Math.floor((g.size - m) / 2);
                if (g.size >= 8) drawBack(set, bx, y, m, g.size, backCols, 0.9);
                else for (let yy = 0; yy < g.size; yy++) for (let xx = 0; xx < m; xx++)   // small: a dim checkerboard, never like a picture
                    set(bx + xx, y + yy, (xx + yy) % 2 ? backCols[1] : backCols[0], (xx + yy) % 2 ? 0.18 : 0.45);
                continue;
            }
            const mine = this.owner[k];
            const pairNow = this.backAt && this.matched && this.up.includes(k);
            for (let yy = 0; yy < g.size; yy++) for (let xx = 0; xx < g.size; xx++) set(x + xx, y + yy, mine >= 0 && !pairNow ? [12, 12, 18] : [40, 40, 52]);
            if (pairNow || (mine >= 0 && g.size >= 6)) {      // the finder's colour round the pair (flashing while it is new)
                const c = this.colourOf(mine), kk = pairNow ? (Math.floor(t * 8) % 2 ? 1 : 0.4) : 0.6;
                for (let q = 0; q < g.size; q++) { set(x + q, y, c, kk); set(x + q, y + g.size - 1, c, kk); set(x, y + q, c, kk); set(x + g.size - 1, y + q, c, kk); }
            }
            const inner = g.size >= 10 ? g.size - 2 : g.size;
            drawPicture(set, this.pics[this.tiles[k]], x + Math.floor((g.size - inner) / 2), y + Math.floor((g.size - inner) / 2), inner, mine >= 0 && !pairNow ? 0.55 : 1, sx);
        }
        if (side) this.sidePanel(set, w - side, 1, side - 1, h - 2, now, accent);
    }

    sidePanel(set, x0, y0, w, h, now, accent) {
        const sc = this.scores().map((x, k) => ({ ...x, col: hexRgb(COLOURS[(this.teams ? x.team : k) % COLOURS.length]), on: this.teams ? this.seat(this.table.turn)?.team === x.team : k === this.table.turn }));
        if (!this.teams) sc.sort((a, b) => b.score - a.score || (b.on ? 1 : 0) - (a.on ? 1 : 0));
        const lh = 7, n = Math.floor(h / lh);
        sc.slice(0, n).forEach((x, i) => {
            const y = y0 + 1 + i * lh, cnt = String(x.score);
            if (x.on) for (let yy = -1; yy < 6; yy++) for (let xx = 0; xx < w; xx++) set(x0 + xx, y + yy, x.col, 0.22 + 0.12 * Math.sin(now / 150));
            const maxName = Math.max(1, Math.floor((w - textWidth(cnt) - 4) / 4));
            drawText(set, plain(x.name).toUpperCase().slice(0, maxName), x0 + 1, y, x.col);
            drawText(set, cnt, x0 + w - textWidth(cnt) - 1, y, x.on ? [255, 255, 255] : [210, 210, 210]);
        });
        void accent;
    }

    lobby(set, w, h, now, backCols, accent) {
        const t = now / 1000;
        // a few cards turning over by themselves, the word MEMORY and how many are in
        const pics = picturesFor(this.pictureSet(), 6);
        const word = w >= 28 ? 'MEMORY' : 'MEM';
        const sc = Math.max(1, Math.min(Math.floor((w - 2) / textWidth(word)), Math.floor(h / 3 / 5)));
        drawTextCentred(set, word, w / 2, 1, accent, sc);
        const size = Math.max(4, Math.min(Math.floor((h - 5 * sc - 4) * 0.9), Math.floor((w - 2) / 4) - 1));
        const n = Math.max(1, Math.min(6, Math.floor((w - 2) / (size + 2))));
        const x0 = Math.floor((w - n * (size + 2) + 2) / 2), y = Math.min(h - size - 1, 5 * sc + 3);
        for (let i = 0; i < n; i++) {
            const ph = (t * 0.6 + i * 0.37) % 2, open = ph > 1, sx = Math.abs(Math.cos(Math.min(1, (ph % 1) * 4) * Math.PI));
            const x = x0 + i * (size + 2);
            if (open) drawPicture(set, pics[i % pics.length], x, y, size, 1, (ph % 1) < 0.25 ? sx : 1);
            else { const m = Math.max(1, Math.round(size * ((ph % 1) < 0.25 ? sx : 1))); drawBack(set, x + Math.floor((size - m) / 2), y, m, size, backCols); }
        }
        if (h >= 32) drawTextCentred(set, `${this.table.size} IN`, w / 2, h - 6, [255, 255, 255]);
    }

    party(set, w, h, now, accent) {
        const t = now / 1000;
        // the pictures rain down, the winner's name scrolls
        const pics = this.pics.length ? this.pics : picturesFor(this.set, 6);
        const size = Math.max(8, Math.min(16, Math.floor(h / 3)));
        for (let i = 0; i < Math.max(3, Math.floor(w / (size + 4))); i++) {
            const x = Math.floor(i * (size + 4) + (Math.sin(i * 7.1) * 0.5 + 0.5) * 3);
            const y = ((t * (8 + (i % 4) * 3) + i * 13) % (h + size)) - size;
            drawPicture(set, pics[i % pics.length], x, Math.floor(y), size, 0.45);
        }
        if (!this.winners.length) return;
        const long = this.table.size === 1 && !this.teams ? 'DONE!' : 'WINNER';
        const word = textWidth(long) <= w - 2 ? long : ({ WINNER: 'WIN!', 'MAU-MAU': 'MAU', DEALER: 'LOST', 'DONE!': 'DONE' })[long] ?? long;   // a short word on a narrow matrix
        const sc = Math.max(1, Math.min(Math.floor((w - 2) / textWidth(word)), Math.floor(h / 2.5 / 5)));
        drawTextCentred(set, word, w / 2, Math.max(1, Math.floor(h * 0.08)), Math.floor(t * 4) % 2 ? accent : [255, 255, 255], sc);
        const band = h - (Math.floor(h * 0.08) + 5 * sc + 2);
        if (band < 8) return;
        const words = this.table.size === 1 && !this.teams ? `${this.turns} turns` : (this.teams ? 'Team ' : '') + this.winners.join(' & ');
        const col = this.teams ? hexRgb(COLOURS[TEAM_NAMES.indexOf(this.winners[0])] ?? 'ffffff') : [255, 255, 255];
        const key = words + '|' + w + '|' + band;
        if (!this.nameText || this.nameText.key !== key) this.nameText = { key, anim: new Text(w, band, plain(words), col) };
        const T = this.nameText.anim, f = T.frame(((now - this.finishedAt) / 1000) % T.seconds());
        for (let y = 0; y < band; y++) for (let x = 0; x < w; x++) {
            const k = (y * w + x) * 3;
            if (f[k] || f[k + 1] || f[k + 2]) set(x, h - band + y, [f[k], f[k + 1], f[k + 2]]);
        }
        void hsv;
    }
}
