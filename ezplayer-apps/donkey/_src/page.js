  // The visitors' page of Donkey: the table (how many, the computer or friends), the cards of the trick, this phone's
  // hand (read back from the status with its own key: cardsui.mjs) with the cards it may play lit, and Draw / Pass / Take.
  //@include cards.mjs
  //@include rules.mjs
  //@include cardsui.mjs
  // a seat that is yours but played by the computer: you timed out twice (away); any valid move takes it back
  const awayMe = (s, me) => me >= 0 && !!((s.seats || [])[me] || {}).cpu;
  const SUIT_WORD = ['spade', 'heart', 'diamond', 'club'];
  draw = () => {
    const s = status, out = s.out || [], seats = s.seats || [];
    const me = drawTable((i) => {
      if (out.includes(i)) return (out.indexOf(i) === 0 ? '🏆 ' : '') + 'out, safe!';
      if (s.phase === 'finished' && s.donkey === i) return '🫏 the donkey!';
      const n = (s.hc || [])[i] || 0; return n + ' card' + (n === 1 ? '' : 's');
    });
    const playing = s.phase === 'playing', got = playing && me >= 0 ? myHand() : [], hand = got || [], mine = myTurn() && got !== null;   // null: the hand is not readable yet (the key is being sent again)
    const trick = (s.trick || []).map(([seat, card]) => ({ seat, card })), lead = trick.length ? SUIT_WORD[suitOf(trick[0].card)] : 'card';
    const shown = trick.length ? trick : s.lastTrick ? s.lastTrick.cards.map(([seat, card]) => ({ seat, card })) : [];
    el('tableP').classList.toggle('hidden', !playing);
    el('tableLabel').textContent = (trick.length ? 'This trick' : s.lastTrick ? 'The last trick' : 'A new trick') + ' · ' + (s.stock ? s.stock + ' cards in the deck' : 'the deck is over');
    el('tableCards').replaceChildren(...(shown.length ? shown.map((t) => { const e = cardEl(t.card, { pick: !trick.length && s.lastTrick && t.seat === s.lastTrick.winner }); e.style.borderColor = seatColour(t.seat); return e; })
      : [Object.assign(document.createElement('div'), { className: 'news', textContent: (seats[s.turn] || {}).name ? (s.turn === me ? 'You start: play any card.' : (seats[s.turn] || {}).name + ' starts the trick.') : '' })]));
    el('news').textContent = s.news || '';
    const ok = mine ? playable(hand, trick) : [], stuck = mine && !ok.length && !s.stock;
    const anyOk = stuck && s.noStock === 'any';
    el('handP').classList.toggle('hidden', !(playing && me >= 0 && hand.length));
    el('handLabel').textContent = mine ? (ok.length ? (trick.length ? 'Your turn: play a ' + lead : 'Your turn: play any card') : s.stock ? 'No ' + lead + 's: draw!' : anyOk ? 'No card of the suit: play any card' : 'No card of the suit') : 'Your hand (' + hand.length + ')';
    const sorted = [...hand].sort((a, b) => suitOf(a) - suitOf(b) || power(a, s.aceHigh) - power(b, s.aceHigh));
    el('hand').replaceChildren(...sorted.map((c) => { const can = mine && (ok.includes(c) || anyOk);
      return cardEl(c, { on: mine ? () => { if (can) sendMove({ card: c }); } : null, dim: mine && !can }); }));
    const opts = [];
    const b = (t, o, cls) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ' + (cls || ''); x.textContent = t; x.onclick = () => sendMove(o); opts.push(x); };
    if (mine && !ok.length && s.stock) b(s.autoDraw ? '🂠 Draw until a ' + lead + ' comes' : '🂠 Draw a card', { draw: true });
    if (stuck && s.noStock === 'pass') b('Pass', { pass: true }, 'ghost');
    if (stuck && s.noStock === 'take' && trick.length) b('Take the cards on the table', { take: true }, 'ghost');
    el('opts').replaceChildren(...opts);
    let t = s.message || '';
    if (s.phase === 'waiting') t = me >= 0 ? 'Waiting for friends: they open this page and tap Sit down. Or tap Start now.' : 'A table is open: sit down and play!';
    else if (playing && me >= 0) t = out.includes(me) ? '🎉 No cards left: you are safe! Watch who is the donkey…' : awayMe(s, me) ? (s.turn === me ? 'You were away: play now to take your seat back.' : 'You were away: the computer plays for you. Play on your turn to take your seat back.') : mine ? 'Your turn!' : pend ? 'Sent…' : s.turn < 0 ? 'The trick is over.' : (seats[s.turn] || {}).cpu ? (seats[s.turn] || {}).name + ' (the computer) is thinking…' : 'Waiting for ' + ((seats[s.turn] || {}).name || 'the others') + '…';
    else if (s.phase === 'finished' && me >= 0) t = s.donkey === me ? '🫏 You are the donkey! Next time…' : (s.winners || []).includes(me) ? '🎉 You win! Watch the lights!' : '😅 ' + s.message;
    say(t);
  };
