  let cat = 'any', askedAt = 0;
  draw = () => {
    const s = status, cats = s.cats || [];
    el('catPanel').classList.toggle('hidden', !cats.length);
    if (cat !== 'any' && !cats.some(([k]) => k === cat)) cat = 'any';
    seg(el('cats'), [['any', '🎲 Any'], ...cats], cat, (v) => { cat = v; });
    const names = s.names || { N: 'Narrator', A: 'A', B: 'B' }, cols = s.cols || {};
    const lines = (s.now && s.now.lines) || [];
    el('talk').replaceChildren(...(lines.length ? lines.map((x) => {
      const d = document.createElement('div'), b = document.createElement('b'); d.className = x.w;
      b.style.color = '#' + (cols[x.w] || 'ffffff'); b.textContent = x.laugh ? '😂 ' + names[x.w] : names[x.w]; d.append(b, x.t); return d;
    }) : [Object.assign(document.createElement('div'), { className: 'empty', textContent: 'The jokes appear here while the lights tell them.' })]));
    el('src').textContent = s.source ? 'Some jokes come from ' + s.source + '.' : '';
    const wait = Math.max(0, Math.ceil((askedAt + (s.waitSecs || 0) * 1000 - Date.now()) / 1000));
    el('ask').disabled = !app || s.phase === 'unconfigured' || wait > 0;
    el('ask').textContent = wait > 0 ? '⏳ Next joke in ' + wait + ' s' : '😂 Tell me a joke!';
    const mine = (s.queue || []).indexOf(app ? app.clientId : null);
    let t = s.message || '';
    if (s.now && app && s.now.id === app.clientId) t = '✨ Your joke is on the lights now!';
    else if (mine >= 0) t = mine === 0 ? 'Your joke is next!' : 'Your joke is number ' + (mine + 1) + ' in line.';
    say(t);
  };
  tickGame = () => { if (askedAt && Date.now() - askedAt < ((status.waitSecs || 0) + 1) * 1000) draw(); return ''; };
  el('ask').addEventListener('click', () => {
    send({ type: 'joke', cat, name: myName() });
    askedAt = Date.now(); el('ask').disabled = true; say('Asking…'); setTimeout(render, 1200);
  });
  onStatus = (old, s) => { const n = app && s.notices && s.notices[app.clientId]; if (n && /already|Lots of|not set up|Not set up|cannot/i.test(n)) askedAt = 0; };
