  const COL = (k) => '#' + ((status.colours || [])[k % 8] || 'ffffff');
  const choice = { team: -1, level: '' };
  const LEVEL_NAMES = { easy: '😊 Easy', normal: '🙂 Normal', hard: '😈 Hard' };
  let pend = null;
  const mySeat = () => (app ? (status.seats || []).findIndex((s) => s.id && s.id === app.clientId) : -1);
  const myTurn = () => { const i = mySeat(); return !pend && i >= 0 && status.phase === 'playing' && status.turn === i && (status.up || []).length < 2 && status.matched === undefined; };
  const colourOf = (seat) => { const s = (status.seats || [])[seat]; return s ? COL(status.teams ? s.team : seat) : '#fff'; };
  el('grid').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !myTurn()) return;
    const k = +b.dataset.k;
    if ((status.faces || '')[k] !== '.') return;
    pend = { n: status.n, at: Date.now() };
    send({ type: 'pick', tile: k, game: status.game, n: status.n });
    render();
  });
  el('go').addEventListener('click', () => { el('go').disabled = true; send({ type: 'new', name: myName(), team: choice.team }); say('Opening…'); setTimeout(render, 1500); });
  el('cpu').addEventListener('click', () => { el('cpu').disabled = true; send({ type: 'new', name: myName(), cpu: true, level: choice.level || status.level }); say('Dealing…'); setTimeout(render, 1500); });
  el('addCpu').addEventListener('click', () => send({ type: 'cpu', level: choice.level || status.level }));
  el('solo').addEventListener('click', () => { el('solo').disabled = true; send({ type: 'new', name: myName(), solo: true }); say('Dealing…'); setTimeout(render, 1500); });
  el('join').addEventListener('click', () => { send({ type: 'join', name: myName(), team: choice.team }); say('Joining…'); });
  el('start').addEventListener('click', () => send({ type: 'start' }));
  el('quit').addEventListener('click', () => { if (confirm('Leave the game?')) send({ type: 'quit' }); });
  const settle = (s) => { if (!pend) return; const refused = app && s.notices && s.notices[app.clientId]; if (refused || s.n !== pend.n || s.phase !== 'playing' || Date.now() - pend.at > 4000) pend = null; };
  let cheered = 0;
  onStatus = (o, s) => {
    settle(s);
    if (o.turn !== s.turn && myTurn()) { try { navigator.vibrate && navigator.vibrate(80); } catch (e) {} }
    const i = mySeat();
    if (s.phase === 'finished' && i >= 0 && cheered !== s.game) {
      const me = (s.seats || [])[i] || {}, won = (s.winners || []).includes(s.teams ? (s.teamNames || [])[me.team] : me.name);
      if (won) { cheered = s.game; try { navigator.vibrate && navigator.vibrate([120, 80, 120, 80, 300]); } catch (e) {} }
    }
  };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  draw = () => {
    if (status.back) { document.documentElement.style.setProperty('--back1', '#' + status.back[0]); document.documentElement.style.setProperty('--back2', '#' + status.back[1]); }
    const s = status, i = mySeat(), ph = s.phase, seats = s.seats || [];
    const busy = ph === 'lobby' || ph === 'playing';
    const teams = ph === 'lobby' || ph === 'playing' ? (s.teams || s.setTeams || 0) : s.setTeams || 0;
    el('teamBox').classList.toggle('hidden', !teams || (i >= 0 && ph === 'playing'));
    if (teams) seg(el('teamSeg'), [[-1, '🎲 Any']].concat((s.teamNames && s.teamNames.length ? s.teamNames : ['Red', 'Blue', 'Green', 'Yellow'].slice(0, teams)).map((n, k) => [k, n])), choice.team, (v) => {
      choice.team = v; if (i >= 0 && ph === 'lobby') send({ type: 'join', name: myName(), team: v });
    });
    el('setup').classList.toggle('hidden', i >= 0 && ph === 'playing');
    el('go').classList.toggle('hidden', busy); el('solo').classList.toggle('hidden', busy || !!teams);
    el('go').disabled = el('solo').disabled = el('cpu').disabled = !app || ph === 'unconfigured';
    // against the computer: how hard (the settings' level at first)
    if (!choice.level && s.level) choice.level = s.level;
    const hasCpu = seats.some((p) => p.cpu);
    el('cpu').classList.toggle('hidden', busy);
    el('levelBox').classList.toggle('hidden', busy ? !(ph === 'lobby' && i === 0 && s.cpuSeat && !hasCpu) : false);
    seg(el('levels'), ['easy', 'normal', 'hard'].map((l) => [l, LEVEL_NAMES[l]]), choice.level || 'normal', (v) => { choice.level = v; });
    el('join').classList.toggle('hidden', !(busy && i < 0));
    el('join').textContent = ph === 'playing' ? 'Join the game (you play from the next turn)' : 'Join the game';
    // the lobby
    el('lobby').classList.toggle('hidden', !(ph === 'lobby' && i >= 0));
    el('lobbyWho').innerHTML = seats.map((p, k) => '<span style="color:' + (teams ? COL(p.team) : COL(k)) + '">' + (p.cpu ? '🤖 ' : '') + esc(p.name) + (p.cpu ? ' · ' + esc(LEVEL_NAMES[p.level] || '') : '') + (teams ? ' · ' + esc((s.teamNames || [])[p.team] || '') : '') + '</span>').join('');
    el('start').classList.toggle('hidden', i !== 0);
    el('addCpu').classList.toggle('hidden', !(ph === 'lobby' && i === 0 && s.cpuSeat));
    el('addCpu').textContent = hasCpu ? '🤖 Take the computer out' : '🤖 Add the computer';
    // the game
    const playing = ph === 'playing' || ph === 'finished';
    el('play').classList.toggle('hidden', !playing);
    if (playing) {
      const sc = s.scores || [], curTeam = (seats[s.turn] || {}).team;
      el('scores').innerHTML = s.teams ? sc.map((x) => '<span class="' + (ph === 'playing' && x.team === curTeam ? 'turn' : '') + '" style="color:' + COL(x.team) + '">' + esc(x.name) + ' · ' + x.score + '</span>').join('')
        : seats.map((p, k) => '<span class="' + (ph === 'playing' && k === s.turn ? 'turn' : '') + '" style="color:' + COL(k) + '">' + (p.cpu ? '🤖 ' : p.away ? '💤 ' : '') + esc(p.name) + ' · ' + p.score + '</span>').join('');
      const faces = s.faces || '', owners = s.owners || '', up = s.up || [], pics = s.pics || [];
      const g = el('grid');
      g.style.gridTemplateColumns = 'repeat(' + (s.cols || 6) + ', minmax(0, 1fr))';
      if (g.children.length !== faces.length) g.replaceChildren(...[...faces].map((_, k) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; return b; }));
      const mine = myTurn();
      g.classList.toggle('off', !mine);
      [...g.children].forEach((b, k) => {
        const f = faces[k], o = owners[k];
        const open = f !== '.';
        b.textContent = open ? pics[parseInt(f, 36)] || '?' : '';
        b.className = (open ? (o !== '.' && !up.includes(k) ? 'done' : 'up') : '') + (up.includes(k) && s.matched ? ' pair' : '');
        b.style.borderColor = o !== '.' ? colourOf(parseInt(o, 36)) : '';
        b.setAttribute('aria-label', open ? 'Card ' + (k + 1) + ': ' + b.textContent : 'Card ' + (k + 1) + ', face down');
      });
    }
    el('quit').classList.toggle('hidden', !(i >= 0 && busy));
    // the words
    let t = s.message || '';
    if (ph === 'lobby' && i >= 0) t = i === 0 ? 'Friends can join from their phones. Start when you are ready.' : 'Waiting for ' + ((seats[0] || {}).name || 'the host') + ' to start…';
    if (ph === 'playing' && i >= 0) {
      const cur = seats[s.turn] || {};
      t = s.matched === true ? (s.turn === i ? '🎉 A pair! Go again.' : '🎉 ' + cur.name + ' found a pair!') : s.matched === false ? 'Not a pair…' : myTurn() ? ((s.up || []).length ? 'Now the second card!' : 'Your turn! Tap a card on your phone.') : cur.cpu ? '🤖 ' + cur.name + ' is thinking… watch the lights!' : 'Watch the lights: ' + (cur.name || '…') + '\'s turn.';
    }
    if (ph === 'finished' && i >= 0) {
      const me = seats[i] || {}, won = (s.winners || []).includes(s.teams ? (s.teamNames || [])[me.team] : me.name);
      const cpuWon = !won && seats.some((p) => p.cpu) && (s.winners || []).every((n) => seats.some((p) => p.cpu && p.name === n));
      t = (won ? '🏆 ' : cpuWon ? '🤖 ' : '🏁 ') + (s.message || '');
    }
    say(t);
  };
  tickGame = () => status.phase === 'playing' && myTurn() && status.turnEndsAt ? secsLeft(status.turnEndsAt) + ' s left for your turn'
    : status.phase === 'lobby' && status.lobbyEndsAt ? 'The game starts in ' + secsLeft(status.lobbyEndsAt) + ' s' : status.phase === 'playing' ? (status.turns || 0) + ' turns' : '';
