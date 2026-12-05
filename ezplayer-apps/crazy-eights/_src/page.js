//@include cards.mjs
  cardsCss();
  const NAMES = { eights: '🎱 Crazy Eights', maumau: '🃏 Mau-Mau', splash: '🌈 Splash' };
  const HOW = {
    eights: 'Crazy Eights (Oito Louco): put down a card of the same suit or rank as the top of the pile; an 8 goes on anything and you pick the suit. Can\'t play? Draw. First with no cards wins.',
    maumau: 'Mau-Mau (32 cards): same suit or rank. A 7: the next player draws 2 (or plays a 7 and passes on +2 more). An 8: the next player misses a turn. A jack goes on anything (not on a jack) and picks the suit. Say MAU with your last card!',
    splash: 'Splash, ShowPlay\'s own coloured cards: same colour or symbol. ⊘ jump: the next player misses a turn. ⇄ swap: the direction changes. +2: the next player draws 2. ✱ splash picks the colour; +4 splash too, and the next player draws 4. Say LAST CARD!',
  };
  const SUITS = { S: '♠', H: '♥', D: '♦', C: '♣' }, COLS = { m: ['#ff1eaa', 'magenta'], o: ['#ff7800', 'orange'], c: ['#00bee6', 'cyan'], l: ['#6ee100', 'lime'] };
  const SEATC = ['#ff3030', '#2b8cff', '#39d353', '#ffd23f', '#ff4fd8', '#35e0e0'];
  const choice = { variant: 'eights', seats: 4 };
  let secret = ''; try { secret = sessionStorage.getItem('c8secret') || ''; } catch (e) {}
  if (!secret) { secret = newSecret(); try { sessionStorage.setItem('c8secret', secret); } catch (e) {} }
  let hand = [], calling = false, wildCard = '', pend = null;
  const isWild = (v, c) => (v === 'eights' ? c[0] === '8' : v === 'maumau' ? c[0] === 'J' : c[1] === 'w');
  function canPlay(v, c, top, suit, pending) {
    if (pending > 0) return v === 'maumau' ? c[0] === '7' : false;
    if (v === 'maumau' && c[0] === 'J') return top[0] !== 'J';
    if (isWild(v, c)) return true;
    return c[1] === suit || c[0] === top[0];
  }
  const mySeat = () => (app ? (status.seats || []).findIndex((s) => s.id && s.id === app.clientId) : -1);
  const myTurn = () => { const i = mySeat(); return !pend && i >= 0 && status.phase === 'playing' && status.turn === i; };
  function playable() {
    const s = status;
    if (!myTurn()) return [];
    if (s.drew) { const k = hand.length - 1; return k >= 0 && canPlay(s.variant, hand[k], s.top, s.suit, s.pending) ? [k] : []; }
    return hand.map((c, k) => (canPlay(s.variant, c, s.top, s.suit, s.pending) ? k : -1)).filter((k) => k >= 0);
  }
  function act(o) {
    pend = { n: status.n, at: Date.now() };
    send(Object.assign({ game: status.game, n: status.n }, o));
    render();
  }
  function play(card, suit) {
    act({ type: 'play', card, suit: suit || '', call: calling });
    calling = false; wildCard = '';
  }
  el('hand').addEventListener('click', (e) => {
    const b = e.target.closest('.pc'); if (!b || b.classList.contains('off')) return;
    const k = +b.dataset.i, c = hand[k];
    if (!c || !playable().includes(k)) return;
    if (isWild(status.variant, c)) { wildCard = c; render(); return; }
    play(c, '');
  });
  el('draw').addEventListener('click', () => { if (myTurn() && !status.drew) act({ type: 'draw' }); });
  el('pass').addEventListener('click', () => { if (myTurn() && status.drew) act({ type: 'pass' }); });
  el('call').addEventListener('click', () => { calling = !calling; render(); });
  el('go').addEventListener('click', () => { el('go').disabled = true; send({ type: 'new', variant: choice.variant, seats: choice.seats, name: myName(), secret }); say('Opening…'); setTimeout(render, 1500); });
  el('join').addEventListener('click', () => { send({ type: 'join', name: myName(), secret }); say('Joining…'); });
  el('start').addEventListener('click', () => send({ type: 'start' }));
  el('quit').addEventListener('click', () => { if (confirm('Leave the game? The computer plays your cards.')) send({ type: 'quit' }); });
  const settle = (s) => { if (!pend) return; const refused = app && s.notices && s.notices[app.clientId]; if (refused || s.n !== pend.n || s.phase !== 'playing' || Date.now() - pend.at > 4000) pend = null; };
  let cheered = 0, rejoined = 0;
  onStatus = (o, s) => {
    settle(s);
    const i = mySeat();
    hand = i >= 0 && s.hands && s.hands[i] ? openHand(s.hands[i], secret, s.game) : [];
    // a phone that reloaded keeps its seat but lost its secret: it tells the app its new one
    if (i >= 0 && s.hands && s.phase === 'playing' && !s.hands[i] && rejoined !== s.game) { rejoined = s.game; send({ type: 'join', name: myName(), secret }); }
    if (i >= 0 && s.hands && s.hands[i] && !hand.length && (s.seats[i] || {}).cards && rejoined !== s.game) { rejoined = s.game; send({ type: 'join', name: myName(), secret }); }
    if (s.phase === 'finished' && i >= 0 && s.winner === i && cheered !== s.game) { cheered = s.game; try { navigator.vibrate && navigator.vibrate([120, 80, 120, 80, 300]); } catch (e) {} }
    if (o.turn !== s.turn && myTurn()) { try { navigator.vibrate && navigator.vibrate(80); } catch (e) {} }
  };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  draw = () => {
    if (status.back) { document.documentElement.style.setProperty('--back1', '#' + status.back[0]); document.documentElement.style.setProperty('--back2', '#' + status.back[1]); }
    const s = status, i = mySeat(), ph = s.phase;
    const vs = (s.variants && s.variants.length ? s.variants : ['eights', 'maumau', 'splash']);
    if (!vs.includes(choice.variant)) choice.variant = vs[0];
    seg(el('variants'), vs.map((v) => [v, NAMES[v]]), choice.variant, (v) => { choice.variant = v; });
    el('how').textContent = HOW[ph === 'lobby' || ph === 'playing' ? s.variant : choice.variant] || '';
    if (!choice.touched && s.seatsDefault) choice.seats = s.seatsDefault;
    seg(el('seatsSeg'), [2, 3, 4, 5, 6].map((n) => [n, String(n)]), choice.seats, (v) => { choice.seats = v; choice.touched = true; });
    const busy = ph === 'lobby' || ph === 'playing';
    el('setup').classList.toggle('hidden', i >= 0 && busy);
    el('variants').parentElement.querySelectorAll('#variants, #seatsSeg').forEach((x) => x.classList.toggle('hidden', busy));
    el('setup').querySelectorAll('label').forEach((x) => x.classList.toggle('hidden', busy));
    el('go').classList.toggle('hidden', busy);
    el('go').disabled = !app || ph === 'unconfigured';
    el('go').textContent = ph === 'finished' ? 'Play again' : 'Open a table';
    el('join').classList.toggle('hidden', !(ph === 'lobby' && i < 0));
    el('join').textContent = 'Join the table (' + ((s.seats || []).length) + ' of ' + s.want + ')';
    // the lobby
    el('lobby').classList.toggle('hidden', !(ph === 'lobby' && i >= 0));
    const seats = s.seats || [];
    el('lobbySeats').innerHTML = [...Array(s.want || 0)].map((_, k) => '<span style="color:' + SEATC[k] + '">' + (seats[k] ? esc(seats[k].name) : '🤖 computer') + '</span>').join('');
    el('start').classList.toggle('hidden', i !== 0);
    el('start').textContent = seats.length < s.want ? 'Start now (the computer takes ' + (s.want - seats.length) + ' seat' + (s.want - seats.length > 1 ? 's' : '') + ')' : 'Start';
    // the table
    const playing = ph === 'playing' || ph === 'finished';
    el('tableBox').classList.toggle('hidden', !playing);
    if (playing) {
      el('seats').innerHTML = seats.map((p, k) => '<span class="' + (k === s.turn && ph === 'playing' ? 'turn' : '') + (k === i ? ' me' : '') + '" style="color:' + SEATC[k % 6] + '">'
        + (p.cpu ? '🤖 ' : p.away ? '💤 ' : '') + esc(p.name) + ' · ' + p.cards + (p.called ? ' 📣' : '') + '</span>').join('') + (seats.length > 2 ? '<span>' + (s.dir > 0 ? '↻' : '↺') + '</span>' : '');
      el('top').innerHTML = cardHtml(s.top || '');
      const wild = s.top && isWild(s.variant, s.top);
      el('asked').innerHTML = (wild ? (s.variant === 'splash' ? '<span class="dot" style="background:' + COLS[s.suit][0] + '"></span>' + COLS[s.suit][1] : '<span style="font-size:34px;color:' + ('HD'.includes(s.suit) ? '#ff4040' : '#fff') + '">' + SUITS[s.suit] + '</span>') : '')
        + (s.pending ? '<div>+' + s.pending + ' to draw</div>' : '') + '<div style="font-size:12px;color:var(--dim)">' + (s.deck || 0) + ' in the deck</div>';
      el('log').textContent = (s.log || []).slice(-2).join(' · ');
    }
    // my hand
    const mine = playing && i >= 0;
    el('mine').classList.toggle('hidden', !mine);
    const turn = myTurn(), can = playable();
    if (mine) {
      el('hand').innerHTML = handHtml(hand, { can: turn ? can : [], fan: hand.length > 9 });
      el('draw').disabled = !turn || s.drew;
      el('draw').textContent = s.pending ? 'Draw ' + s.pending : 'Draw a card';
      el('pass').disabled = !turn || !s.drew;
      el('call').classList.toggle('hidden', !s.callRule);
      el('call').textContent = s.variant === 'maumau' ? '📣 Say MAU!' : '📣 Say LAST CARD!';
      el('call').setAttribute('aria-pressed', String(calling));
      el('call').classList.toggle('need', turn && hand.length === 2 && !calling);
      el('suitPick').classList.toggle('hidden', !wildCard);
      if (wildCard) {
        const opts = s.variant === 'splash' ? Object.entries(COLS).map(([k, [c]]) => '<button type="button" data-s="' + k + '" style="background:' + c + '" aria-label="' + COLS[k][1] + '"></button>')
          : Object.entries(SUITS).map(([k, sym]) => '<button type="button" data-s="' + k + '" style="color:' + ('HD'.includes(k) ? '#d40000' : '#111') + '">' + sym + '</button>');
        el('suitPick').innerHTML = opts.join('');
        el('suitPick').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => play(wildCard, b.dataset.s)));
      }
    }
    el('quit').classList.toggle('hidden', !(i >= 0 && busy));
    // the words
    let t = s.message || '';
    if (ph === 'playing' && i >= 0) {
      const cur = seats[s.turn] || {};
      t = wildCard ? (s.variant === 'splash' ? 'Pick the colour:' : 'Pick the suit:') : turn ? (s.pending && !can.length ? 'Draw ' + s.pending + '!' : s.drew ? (can.length ? 'Play the card you drew, or pass.' : 'Pass.') : can.length ? 'Your turn! Tap a card to play it.' : 'Your turn: no card fits, draw one.')
        : cur.cpu ? cur.name + ' (computer) is thinking…' : 'Waiting for ' + (cur.name || '…') + '…';
    }
    if (ph === 'lobby' && i >= 0) t = i === 0 ? 'Friends can join from their phones. Start when you are ready.' : 'Waiting for ' + ((seats[0] || {}).name || 'the host') + ' to start…';
    if (ph === 'finished') t = s.winner === i && i >= 0 ? '🎉 You win! Watch the lights!' : '🏁 ' + (s.message || '');
    say(t);
  };
  tickGame = () => status.phase === 'playing' && myTurn() && status.turnEndsAt ? secsLeft(status.turnEndsAt) + ' s left for your turn'
    : status.phase === 'lobby' && status.lobbyEndsAt ? 'The game starts in ' + secsLeft(status.lobbyEndsAt) + ' s' : '';
