//@include cards.mjs
  cardsCss();
  const CHIPS = [[5, '#d22'], [10, '#1f6fd8'], [25, '#16983c'], [50, '#c08a00'], [100, '#222'], [500, '#8a2be2']];
  const RES = { win: 'You win!', bj: 'Blackjack!', bonus: 'Bonus 21!', push: 'Push', lose: 'Dealer wins', bust: 'Bust', sur: 'Surrendered' };
  const ACTS = [['h', 'hit', 'Hit'], ['t', 'stand', 'Stand'], ['d', 'double', 'Double'], ['p', 'split', 'Split'], ['r', 'surrender', 'Surrender']];
  let pending = 0, lastGame = 0, sent = null;   // sent: { v, at } an action waiting for the app's answer
  const VAL = { A: 1, T: 10, J: 10, Q: 10, K: 10 };
  function total(cards) {
    let t = 0, a = 0;
    for (const c of cards) { t += VAL[c[0]] || +c[0]; if (c[0] === 'A') a++; }
    return a && t + 10 <= 21 ? { t: t + 10, soft: true } : { t, soft: false };
  }
  const split2 = (s) => (s || '').match(/../g) || [];
  el('chipBtns').replaceChildren(...CHIPS.map(([v, c]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.style.background = c; b.textContent = v; b.dataset.v = v;
    b.addEventListener('click', () => { const m = me(); if (!m) return; pending = Math.min(pending + v, m.chips, status.maxBet || 1e9); render(); });
    return b;
  }));
  el('acts').replaceChildren(...ACTS.map(([k, a, t]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = a; b.textContent = t; b.dataset.k = k;
    b.addEventListener('click', () => {
      const m = me(); if (!m || sent) return;
      sent = { v: m.v, at: Date.now() };
      send({ type: 'act', a, h: m.cur, game: status.game, v: m.v });
      render();
    });
    return b;
  }));
  el('clear').addEventListener('click', () => { pending = 0; render(); });
  el('same').addEventListener('click', () => { const m = me(); if (m && m.last) { pending = Math.min(m.last, m.chips); render(); } });
  el('betGo').addEventListener('click', () => {
    const m = me(); if (!m) return;
    if (pending && pending < (status.minBet || 1)) { say('The smallest bet is ' + status.minBet + '.'); return; }
    send({ type: 'bet', amount: pending });
  });
  el('joinBtn').addEventListener('click', () => { el('joinBtn').disabled = true; send({ type: 'join', name: myName() }); say('Joining…'); setTimeout(render, 1500); });
  el('leave').addEventListener('click', () => { if (confirm('Leave the table?')) send({ type: 'quit' }); });
  onStatus = (o, s) => {
    if (sent) { const m = me(); const refused = app && s.notices && s.notices[app.clientId]; if (!m || m.v !== sent.v || refused || Date.now() - sent.at > 4000 || s.phase !== 'playing') sent = null; }
    if (s.game !== lastGame) { lastGame = s.game; pending = 0; }
    if (o.phase !== 'betting' && s.phase === 'betting') { const m = me(); pending = m && m.last ? Math.min(m.last, m.chips) : 0; }
    const m = me();
    if (o.phase !== 'results' && s.phase === 'results' && m && m.hands && m.hands.some((h) => h.pay > h.bet)) { try { navigator.vibrate && navigator.vibrate([100, 60, 160]); } catch (e) {} }
  };
  draw = () => {
    const s = status, m = me(), ph = s.phase;
    const live = ph && ph !== 'idle' && ph !== 'unconfigured';
    el('rules').textContent = (s.variant === 'spanish21' ? 'Spanish 21: no tens in the deck, your 21 always wins, bonuses for 5+ cards and 6-7-8 / 7-7-7. ' : 'Blackjack pays 3 to 2; the dealer ' + 'draws to 17. ')
      + (s.startChips ? 'Everyone starts with ' + s.startChips + ' chips; most chips after ' + (s.rounds || 5) + ' rounds wins.' : '');
    el('joinBox').classList.toggle('hidden', !!m);
    el('joinBtn').disabled = !app || ph === 'unconfigured' || ph === 'finished';
    el('joinBtn').textContent = live ? '🃏 Join the table (' + (s.count || 0) + ' playing)' : '🃏 Open the table';
    el('leave').classList.toggle('hidden', !m || ph === 'finished');
    // the dealer
    const showDealer = live && ['playing', 'dealer', 'results'].includes(ph);
    el('dealerBox').classList.toggle('hidden', !showDealer);
    if (showDealer) {
      el('dealer').innerHTML = handHtml(s.dealer || [], { fan: (s.dealer || []).length > 4 });
      el('dealerTot').textContent = (s.dealer || []).includes('??') ? 'shows ' + s.dealerTotal : s.dealerTotal > 21 ? s.dealerTotal + ' — bust!' : String(s.dealerTotal || '');
    }
    // betting
    const betting = ph === 'betting' && m;
    el('betBox').classList.toggle('hidden', !betting);
    if (m) {
      el('chips').textContent = m.chips;
      el('betNow').textContent = m.bet ? m.bet + ' ✓' : pending;
      el('chipBtns').querySelectorAll('.chip').forEach((b) => { b.disabled = pending + +b.dataset.v > Math.min(m.chips, s.maxBet || 1e9); });
      el('betGo').textContent = m.bet && m.bet === pending ? 'Bet placed ✓ (change it, or wait)' : pending ? 'Bet ' + pending : 'Sit this round out';
      el('same').disabled = !m.last;
    }
    // my hands
    const hands = (m && m.hands) || [];
    el('handBox').classList.toggle('hidden', !hands.length || !['playing', 'dealer', 'results'].includes(ph));
    el('hands').innerHTML = hands.map((h, i) => {
      const cards = split2(h.c), tt = total(cards);
      const label = h.res ? '<div class="res ' + h.res + '">' + RES[h.res] + (h.res !== 'push' && h.pay ? ' +' + (h.pay - h.bet) : h.res === 'lose' || h.res === 'bust' ? ' −' + h.bet : '') + '</div>' : '';
      return '<div class="hand' + (ph === 'playing' && h.st === 'play' && i === m.cur ? ' cur' : '') + '">' + (hands.length > 1 ? '<small>Hand ' + (i + 1) + '</small>' : '')
        + handHtml(cards, { fan: cards.length > 4 }) + '<div class="tot">' + (tt.t > 21 ? tt.t + ' — bust' : (tt.soft ? 'soft ' : '') + tt.t) + ' · bet ' + h.bet + (h.d ? ' (doubled)' : '') + '</div>' + label + '</div>';
    }).join('');
    const can = (m && ph === 'playing' && !sent && m.can) || '';
    el('acts').classList.toggle('hidden', ph !== 'playing' || !can);
    el('acts').querySelectorAll('button').forEach((b) => { b.disabled = !can.includes(b.dataset.k); b.hidden = (b.dataset.k === 'r' && !s.surrender) || (b.dataset.k === 'p' && !can.includes('p')) || (b.dataset.k === 'r' && !can.includes('r')); });
    // the others
    const ps = s.players || [];
    el('tableBox').classList.toggle('hidden', !live || !ps.length);
    el('tableLabel').textContent = 'At the table (' + (s.count || ps.length) + ')';
    el('others').innerHTML = ps.slice(0, 60).map((p) => {
      const h = (p.hands || [])[Math.min(p.cur || 0, (p.hands || []).length - 1)];
      const right = ph === 'betting' ? (p.bet ? 'bet ' + p.bet : '…') : h ? (h.res ? RES[h.res] : total(split2(h.c)).t) : '—';
      return '<div' + (m && p.id === m.id ? ' class="me"' : '') + '><span>' + esc(p.name) + (p.left ? ' (away)' : '') + '</span><span>🪙 ' + p.chips + ' · ' + right + '</span></div>';
    }).join('');
    // the words
    let t = s.message || '';
    if (m && ph === 'betting') t = m.bet ? 'Bet placed: ' + m.bet + '. The cards come when the time is up.' : 'Place your bet!';
    if (m && ph === 'playing') t = can ? (hands.length > 1 ? 'Hand ' + (m.cur + 1) + ': hit or stand?' : 'Hit or stand?') : hands.length ? 'Waiting for the others…' : 'You sit this round out. Bet in the next one!';
    if (ph === 'finished') t = s.winner && m && s.winner === m.name ? '🏆 You win with the most chips! Watch the lights!' : '🏁 ' + (s.result || 'The game is over.');
    say(t);
  };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  tickGame = () => (status.phase === 'betting' || status.phase === 'playing') && status.until ? secsLeft(status.until) + ' s left' + (status.phase === 'betting' ? ' to bet' : ' to play') : status.round ? 'Round ' + status.round + ' of ' + status.rounds : '';
