  // The visitors' page of Poker (Texas Hold'em with chips only): the table (how many, the computer or friends), the
  // shared cards and the pot, this phone's two cards (read back from the status with its own key: cardsui.mjs), its
  // chips and its buttons on its turn: fold, check or call, raise (with quick amounts and a slider), all in.
  //@include cards.mjs
  //@include cardsui.mjs
  const STREET = ['Before the flop', 'The flop', 'The turn', 'The river', 'The end of the hand'];
  let raiseTo = 0, raiseFor = '';
  // a seat that is yours but played by the computer: you timed out twice (away); any valid move takes it back
  const awayMe = (s, me) => me >= 0 && !!((s.seats || [])[me] || {}).cpu;
  draw = () => {
    const s = status, me = drawTable((i) => {
      const st = (s.stacks || [])[i] || 0, b = (s.bets || [])[i] || 0, marks = [];
      if ((s.broke || [])[i] && !(s.dealt || [])[i]) return 'out of chips';
      if (s.phase === 'finished') return st + ' chips';
      if (i === s.button) marks.push('🔘'); if (i === s.sbSeat) marks.push('small blind'); if (i === s.bbSeat) marks.push('big blind');
      return (marks.length ? marks.join(' ') + ' · ' : '') + st + ' chips' + (b ? ' · in: ' + b : '') + ((s.folded || [])[i] && (s.dealt || [])[i] ? ' · folded' : '') + ((s.allIn || [])[i] ? ' · ALL IN' : '');
    });
    const playing = s.phase === 'playing', mine = myTurn(), r = s.result, hand = playing && me >= 0 ? myHand() || [] : [];
    el('tableP').classList.toggle('hidden', !playing);
    el('tableLabel').textContent = 'Hand ' + (s.handNo || 0) + (s.maxHands ? ' of ' + s.maxHands : '') + ' · ' + (STREET[s.street] || '') + ' · blinds ' + s.sb + ' / ' + s.bb;
    const board = s.board || [], best = (r && r.best) || [];
    el('tableCards').replaceChildren(...board.map((c) => cardEl(c, { pick: best.includes(c) })), ...Array.from({ length: 5 - board.length }, () => backEl()));
    el('pot').textContent = r ? r.pots.map((p, k) => (k ? 'Side pot ' : r.pots.length > 1 ? 'Main pot ' : 'Pot ') + p.amount + ': ' + p.winners.map((i) => (s.seats[i] || {}).name).join(' & ')).join(' · ') : '🪙 Pot: ' + (s.pot || 0) + ' chips';
    el('news').textContent = s.news || '';
    // the cards shown at the end of a hand
    const shown = r && r.shown ? Object.keys(r.shown).map(Number) : [];
    el('shownP').classList.toggle('hidden', !(playing && shown.length));
    el('shown').replaceChildren(...shown.map((i) => { const d = document.createElement('div'); d.className = (r.winners || []).includes(i) ? 'won' : ''; d.style.borderLeftColor = seatColour(i);
      const n = document.createElement('span'); n.textContent = (s.seats[i] || {}).name + ': ' + (r.names[i] || '') + ((r.winners || []).includes(i) ? ' 🏆' : '');
      d.append(...r.shown[i].map((c) => cardEl(c, { small: true, pick: best.includes(c) })), n); return d; }));
    // my cards, my chips, my buttons
    const inHand = playing && me >= 0 && (s.dealt || [])[me];
    el('handP').classList.toggle('hidden', !inHand);
    const stack = (s.stacks || [])[me] || 0, bet = (s.bets || [])[me] || 0, toCall = Math.max(0, (s.curBet || 0) - bet), maxTo = bet + stack;
    el('handLabel').textContent = mine ? 'Your turn!' : (s.folded || [])[me] ? 'You folded this hand' : 'Your cards';
    el('hand').replaceChildren(...hand.map((c) => cardEl(c, { dim: (s.folded || [])[me] })));
    el('mine').textContent = '🪙 ' + stack + ' chips' + (bet ? ' · ' + bet + ' in this round' : '') + (mine && toCall ? ' · ' + Math.min(toCall, stack) + ' to call' : '');
    el('acts').classList.toggle('hidden', !mine);
    el('call').textContent = toCall ? (toCall >= stack ? 'Call: all in (' + stack + ')' : 'Call ' + toCall) : 'Check';
    const canRaise = mine && maxTo > (s.curBet || 0) && !(s.acted || [])[me];   // after an all-in short of a full raise, a seat that already acted may only call or fold
    el('raiseBox').classList.toggle('hidden', !canRaise);
    if (canRaise) {
      const lo = Math.min(maxTo, s.minTo || (s.curBet + s.bb)), key = s.game + ':' + s.n;
      const slider = el('raiseTo'); slider.min = lo; slider.max = maxTo;
      if (raiseFor !== key) { raiseFor = key; raiseTo = lo; }
      raiseTo = Math.max(lo, Math.min(maxTo, raiseTo)); slider.value = raiseTo;
      const pot = s.pot || 0, q = [['Least', lo], ['½ pot', s.curBet + toCall + Math.round(pot / 2)], ['Pot', s.curBet + toCall + pot], ['All in', maxTo]];
      el('quick').replaceChildren(...q.map(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { raiseTo = Math.max(lo, Math.min(maxTo, v)); render(); }; return b; }));
      el('raise').textContent = raiseTo >= maxTo ? '🔥 All in (' + maxTo + ')' : (s.curBet ? 'Raise to ' : 'Raise: put in ') + raiseTo;
    }
    let t = s.message || '';
    if (s.phase === 'waiting') t = me >= 0 ? 'Waiting for friends: they open this page and tap Sit down. Or tap Start now.' : 'A table is open: sit down and play!';
    else if (playing && me >= 0) t = (s.broke || [])[me] && !(s.dealt || [])[me] ? 'You are out of chips: watch the others!' : s.street === 4 ? (r && r.winners.includes(me) ? '🎉 You win the pot!' : 'The hand is over.') : s.runout ? 'Everyone is all in: watch the cards on the lights!' : awayMe(s, me) ? (s.turn === me ? 'You were away: make a move now to take your seat back.' : 'You were away: the computer plays for you. Make a move on your turn to take your seat back.') : mine ? (toCall ? 'Your turn: fold, call ' + Math.min(toCall, stack) + (canRaise ? ' or raise.' : '.') : 'Your turn: check' + (canRaise ? ' or raise.' : '.')) : pend ? 'Sent…' : (s.seats[s.turn] || {}).cpu ? (s.seats[s.turn] || {}).name + ' (the computer) is thinking…' : 'Waiting for ' + ((s.seats[s.turn] || {}).name || 'the others') + '…';
    else if (s.phase === 'finished' && me >= 0) t = (s.winners || []).includes(me) ? '🎉 You have the most chips! Watch the lights!' : '😅 ' + s.message;
    say(t);
  };
  el('raiseTo').addEventListener('input', (e) => { raiseTo = Number(e.target.value); el('raise').textContent = raiseTo >= Number(e.target.max) ? '🔥 All in (' + raiseTo + ')' : 'Raise to ' + raiseTo; });
  el('fold').addEventListener('click', () => { const s = status, me = mySeat(); if ((s.curBet || 0) <= ((s.bets || [])[me] || 0) && !confirm('Fold? You could check for free.')) return; sendMove({ act: 'fold' }); });
  el('call').addEventListener('click', () => sendMove({ act: 'call' }));
  el('raise').addEventListener('click', () => { const s = status, me = mySeat(), maxTo = ((s.bets || [])[me] || 0) + ((s.stacks || [])[me] || 0); sendMove(raiseTo >= maxTo ? { act: 'allin' } : { act: 'raise', to: raiseTo }); });
