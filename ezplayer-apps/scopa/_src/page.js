  // The visitors' page of Scopa: the table (how many, the computer or friends), the cards on the table, this phone's
  // hand (read back from the status with its own key: cardsui.mjs) and the takes it can make, the points of each round.
  //@include cards.mjs
  //@include rules.mjs
  //@include cardsui.mjs
  // a seat that is yours but played by the computer: you timed out twice (away); any valid move takes it back
  const awayMe = (s, me) => me >= 0 && !!((s.seats || [])[me] || {}).cpu;
  let picked = -1;
  const pts = (n) => n + ' point' + (n === 1 ? '' : 's');
  draw = () => {
    const s = status, me = drawTable((i) => {
      const hc = (s.hc || [])[i], esc = (s.esc || [])[i];
      return pts((s.totals || [])[i] || 0) + (s.phase === 'playing' ? ' · ' + (hc || 0) + ' in hand' + (esc ? ' · ' + esc + ' scopa' + (esc > 1 ? 's' : '') : '') : '');
    });
    const playing = s.phase === 'playing', mine = myTurn(), hand = playing && me >= 0 ? myHand() || [] : [];
    if (!hand.includes(picked)) picked = -1;
    const scores = (s.sub === 'scores' || s.phase === 'finished') && s.scores;
    el('tableP').classList.toggle('hidden', !playing || s.sub === 'scores');
    const table = s.table || [], caps = picked >= 0 ? captures(picked, table) : [];
    el('tableLabel').textContent = 'On the table' + (s.deck ? ' · ' + s.deck + ' cards left in the deck' : ' · the deck is over') + (s.round ? ' · round ' + s.round : '');
    el('tableCards').replaceChildren(...(table.length ? table.map((c) => cardEl(c, { pick: caps.some((t) => t.includes(c)) && caps.length === 1 })) : [Object.assign(document.createElement('div'), { className: 'news', textContent: 'The table is empty.' })]));
    el('news').textContent = s.news || '';
    el('handP').classList.toggle('hidden', !(playing && me >= 0) || s.sub === 'scores');
    el('handLabel').textContent = mine ? 'Your turn: tap a card' : 'Your hand';
    el('hand').replaceChildren(...hand.map((c) => cardEl(c, { pick: c === picked, on: mine ? () => { picked = picked === c ? -1 : c; render(); } : null })));
    // what the card picked can do: each take, or put it down
    const opts = [];
    if (mine && picked >= 0) {
      for (const t of caps) {
        const sweep = t.length === table.length;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
        b.textContent = (sweep ? '🧹 SCOPA! Take all: ' : 'Take ') + t.map(cardText).join(' + ');
        b.onclick = () => { sendMove({ card: picked, take: t }); picked = -1; };
        opts.push(b);
      }
      if (!caps.length || !s.mustCapture) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost';
        b.textContent = caps.length ? 'Put it down without taking' : 'Put it down on the table (nothing adds up to 15)';
        b.onclick = () => { sendMove({ card: picked, take: [] }); picked = -1; };
        opts.push(b);
      }
    }
    el('opts').replaceChildren(...opts);
    // the points
    el('scoreP').classList.toggle('hidden', !scores);
    if (scores) {
      el('scoreLabel').textContent = s.phase === 'finished' ? 'The last round' : 'The points of round ' + s.round + (s.points ? ' (the game is to ' + s.points + ')' : '');
      const head = ['', 'Cards', '♦', '7♦', 'Setenta', 'Scopas', 'Round', 'Total'];
      const rows = [head].concat((s.seats || []).map((p, i) => { const r = scores[i] || {};
        return [p.name, r.nCards + (r.cards ? ' ★' : ''), r.nCoins + (r.coins ? ' ★' : ''), r.seven ? '★' : '', (r.setenta > 0 ? r.setenta : '–') + (r.prime ? ' ★' : ''), r.escopas || '', '+' + (r.total || 0), (s.totals || [])[i] || 0]; }));
      el('score').replaceChildren(...rows.map((r, k) => { const tr = document.createElement('tr'); r.forEach((v) => { const td = document.createElement(k ? 'td' : 'th'); td.textContent = v; tr.append(td); }); return tr; }));
    }
    let t = s.message || '';
    if (s.phase === 'waiting') t = me >= 0 ? 'Waiting for friends: they open this page and tap Sit down. Or tap Start now.' : 'A table is open: sit down and play!';
    else if (playing && me >= 0) t = s.sub === 'scores' ? 'The round is over: the points!' : awayMe(s, me) ? (s.turn === me ? 'You were away: play a card now to take your seat back.' : 'You were away: the computer plays for you. Play a card on your turn to take your seat back.') : mine ? (picked >= 0 ? 'Now pick what to do with the ' + cardName(picked) + '.' : 'Your turn! Tap a card of your hand.') : pend ? 'Sent…' : (s.seats[s.turn] || {}).cpu ? (s.seats[s.turn] || {}).name + ' (the computer) is thinking…' : 'Waiting for ' + ((s.seats[s.turn] || {}).name || 'the others') + '…';
    else if (s.phase === 'finished' && me >= 0) t = (s.winners || []).includes(me) ? '🎉 You win! Watch the lights!' : '😅 ' + s.message;
    say(t);
  };
