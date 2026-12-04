  //@include sprites.mjs
  //@include owner.mjs
  // Decorate the tree 3.0: the visitor page of EZPlayer's built-in "Decorate the Tree" (commit 5584e32), on the app SDK.
  // Tap the tree (or drag the tile onto it) and the decoration hangs at once; tap one of yours to change it, drag it to
  // move it, ✕ to take it off. Others' decorations are drawn but cannot be touched.
  el('namePanel').classList.add('hidden');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(at || {})) e.setAttribute(a, v); return e; };

  // ---- the shapes, in the unit space (-1..1, y down) the lights use too
  const pts = (l) => l.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ');
  const STAR = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1; STAR.push([r * Math.cos(a), r * Math.sin(a)]); }
  const HEART = []; for (let j = 0; j < 60; j++) { const t = (j / 60) * Math.PI * 2; HEART.push([(16 * Math.sin(t) ** 3) / 16 * 0.95, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.1]); }
  const bellHalf = (v) => (v < -0.2 ? 0.55 * Math.sqrt(Math.max(0, 1 - ((v + 0.2) / 0.7) ** 2)) : 0.55 + 0.4 * ((v + 0.2) / 0.75) ** 2);
  const BELL = (() => { const vs = []; for (let k = 0; k < 24; k++) vs.push(-0.9 + (k * 1.45) / 23); return vs.map((v) => [bellHalf(v), v]).concat(vs.slice().reverse().map((v) => [-bellHalf(v), v])); })();
  let CANE = 'M-0.4 0.95 L-0.4 -0.35 ';
  for (let m = 0; m < 13; m++) { const a = Math.PI - (m * Math.PI) / 12; CANE += 'L' + (0.4 * Math.cos(a)).toFixed(3) + ' ' + (-0.35 - 0.4 * Math.sin(a)).toFixed(3) + ' '; }
  CANE += 'L0.4 -0.1';
  const ribbonOf = (c) => (c === 'ffc83c' || c === 'ff8c1a' ? '#ffffff' : '#ffc83c');
  const BUILTIN = ['bauble', 'cane', 'star', 'bell', 'present', 'flake', 'heart'];
  /** a decoration of kind k in colour hex (no #), radius 1 at (0, 0) */
  function shapeEls(k, hex) {
    const c = '#' + hex;
    if (typeof SPRITES !== 'undefined' && SPRITES[k] && (status.themed || !BUILTIN.includes(k))) {   // a theme pack's picture (the same one the lights show)
      const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), cs = 2.2 / 8, out = [];
      for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 8; gx++) { const cc = spriteCell(k, gx, gy, rgb); if (cc) out.push(mk('rect', { x: (-1.1 + gx * cs).toFixed(3), y: (-1.1 + gy * cs).toFixed(3), width: (cs + 0.01).toFixed(3), height: (cs + 0.01).toFixed(3), fill: `rgb(${cc.join(',')})` })); }
      return out;
    }
    switch (k) {
      case 'star': return [mk('polygon', { points: pts(STAR), fill: c })];
      case 'heart': return [mk('polygon', { points: pts(HEART), fill: c })];
      case 'bell': return [mk('polygon', { points: pts(BELL), fill: c }), mk('circle', { cx: 0, cy: 0.78, r: 0.2, fill: '#fff' })];
      case 'present': { const rb = ribbonOf(hex); return [mk('rect', { x: -0.8, y: -0.45, width: 1.6, height: 1.3, fill: c }), mk('rect', { x: -0.14, y: -0.45, width: 0.28, height: 1.3, fill: rb }),
        mk('rect', { x: -0.8, y: 0.06, width: 1.6, height: 0.28, fill: rb }), mk('circle', { cx: -0.3, cy: -0.65, r: 0.3, fill: rb }), mk('circle', { cx: 0.3, cy: -0.65, r: 0.3, fill: rb })]; }
      case 'flake': return [mk('path', { d: 'M0 -0.95V0.95M-0.82 -0.475L0.82 0.475M-0.82 0.475L0.82 -0.475', stroke: c, 'stroke-width': 0.3, 'stroke-linecap': 'round', fill: 'none' })];
      case 'cane': return [mk('path', { d: CANE, pathLength: 7, fill: 'none', stroke: '#fff', 'stroke-width': 0.38 }), mk('path', { d: CANE, pathLength: 7, fill: 'none', stroke: c, 'stroke-width': 0.38, 'stroke-dasharray': '1 1' })];
    }
    return [mk('circle', { r: 1, fill: c }), mk('circle', { cx: -0.35, cy: -0.35, r: 0.22, fill: '#fff', opacity: 0.35 })];
  }
  /** a decoration drawn at (x, y) of the tree, radius r; glow: its effects (a soft glow on the phone when it shines) */
  function decoAt(k, hex, x, y, r, fxKeys) {
    const g = mk('g', { transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` }), body = mk('g', { transform: `scale(${r.toFixed(3)})` });
    body.append(...shapeEls(k, hex));
    if (fxKeys && fxKeys.some((f) => f !== 'steady')) { body.style.filter = `drop-shadow(0 0 1.5px #${hex})`; if (fxKeys.some((f) => f === 'twinkle' || f === 'blink' || f === 'pulse')) body.setAttribute('class', 'tw'); }
    g.append(body);
    return g;
  }

  // ---- what the visitor picked: kind, colour (0..7), effects, size (0..2)
  let kind = '', col = 0, fx = [], size = 1;
  try { kind = localStorage.getItem('tree3Kind') || ''; col = +(localStorage.getItem('tree3Col') || 0) || 0; fx = JSON.parse(localStorage.getItem('tree3Fx') || '[]'); size = +(localStorage.getItem('tree3Size') || 1); } catch (e) {}
  const keep = () => { try { localStorage.setItem('tree3Kind', kind); localStorage.setItem('tree3Col', String(col)); localStorage.setItem('tree3Fx', JSON.stringify(fx)); localStorage.setItem('tree3Size', String(size)); } catch (e) {} };
  const toggle = (list, k, max) => { if (list.includes(k)) return list.length > 1 ? list.filter((x) => x !== k) : list;
    if (k === 'steady' || max < 2) return [k]; const l = list.filter((x) => x !== 'steady').concat(k); return l.slice(-max); };
  // sel: the id of my decoration being changed (null: none); pop: 'tree' / 'star' while their colours show
  let sel = null, pop = null, tcol = 0, scol = 0, sfx = null, myO = '', nextAt = 0, starNext = 0, treeNext = 0, sentAt = 0;
  const gone = {}, moved = {};   // my decorations taken off / moved here and not yet in the status (so a late status does not bring them back)
  const fxKeysOf = (m) => (status.allFx || []).filter((_, b) => m & (1 << b));

  // ---- the drawing: a triangle 100 x 120, at v (0 top, 1 bottom) this wide; fx across it 0..1
  const PW = (v) => 12 + 76 * v;
  const P = (x, v) => [50 + (x - 0.5) * PW(v), 12 + v * 96];
  const wrapT = (x) => ((x % 1) + 1.5) % 1 - 0.5;
  let va = 0, lookTimer = 0;
  const SIDES = ['Front', 'Front right', 'Right side', 'Back right', 'Back', 'Back left', 'Left side', 'Front left'];
  const fxOf = (u) => { if (!status.round) return u; const r = wrapT(u - va); return Math.abs(r) <= 0.26 ? 0.5 + 2 * r : null; };
  const uOfFx = (x) => (status.round ? Math.round(wrapT((x - 0.5) / 2 + va) * 1000) / 1000 : Math.round(x * 1000) / 1000);
  const rOf = (s) => Math.max(2.2, Math.min(11, (status.rPhone || 4) * ((status.sizeMul || [0.7, 1, 1.5])[s] || 1)));
  const turnBy = (k) => { va = ((Math.round(va * 8) + k) % 8 + 8) % 8 / 8; clearTimeout(lookTimer); if (status.lookGuide) lookTimer = setTimeout(() => send({ type: 'look', a: va }), 300); render(); };
  el('turnL').addEventListener('click', () => turnBy(-1));
  el('turnR').addEventListener('click', () => turnBy(1));
  const svgPoint = (cx, cy) => { const m = el('svg').getScreenCTM(); if (!m) return null; const p = el('svg').createSVGPoint(); p.x = cx; p.y = cy; return p.matrixTransform(m.inverse()); };
  function pointOf(cx, cy) {   // a point of the screen -> where it is on the tree: {u, v, on}
    const p = svgPoint(cx, cy);
    if (!p) return { on: false };
    const v = (p.y - 12) / 96, x = 0.5 + (p.x - 50) / PW(Math.max(0, Math.min(1, v)));
    return { on: v >= -0.01 && v <= 1.01 && x >= -0.03 && x <= 1.03, u: uOfFx(Math.max(0, Math.min(1, x))), v: Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000 };
  }
  const waitOf = (s) => (myO && s.waits && s.waits[myO] ? s.waits[myO] - skew : 0);
  const decosOf = (s) => (s.decos || []).filter((d) => !gone[d[6]]).map((d) => { const m = moved[d[6]]; return m && Date.now() - m.at < 3000 ? [m.u, m.v, ...d.slice(2)] : d; });
  const myDecos = () => decosOf(status).filter((d) => d[7] === myO);
  const item = () => ({ k: kind, c: col + 1, f: [...fx], s: size });

  // ---- the live preview while dragging (at most 5 a second, the last place always sent)
  let prevAt = 0, prevTimer = 0, prevPending = null;
  function flushPreview() { clearTimeout(prevTimer); prevTimer = 0; if (!prevPending || !app) return; prevAt = Date.now(); send({ type: 'preview', ...prevPending }); prevPending = null; }
  function preview(p) { prevPending = p; const wait = 200 - (Date.now() - prevAt); if (wait <= 0) flushPreview(); else if (!prevTimer) prevTimer = setTimeout(flushPreview, wait); }

  // ---- hanging, changing, moving, taking off
  function canAdd() {
    if (status.party) return '🎉 Party time! Wait a moment.';
    const left = Math.ceil((nextAt - Date.now()) / 1000);
    if (left > 0) return `You can hang another decoration in ${left} s.`;
    const n = myDecos().length, max = status.perPhone || 1;
    if (n >= max) return max > 1 ? `You have ${n} on the tree: change, move or take one off (✕).` : 'Yours is on the tree: tap it to change it, drag it, or ✕ to take it off.';
    if (status.full) return 'The tree is full.';
    return '';
  }
  function add(at) {
    const why = canAdd();
    if (why) { note(why); return; }
    if (!at.on) { note('Drop it on the tree 🎄'); return; }
    sentAt = Date.now();
    send({ type: 'add', u: at.u, v: at.v, ...item() });
    say('Hanging it… watch the lights ✨');
  }
  function edit(patch) { if (sel === null) return; send({ type: 'edit', id: sel, ...patch }); }
  function removeMine(id) { gone[id] = Date.now(); if (sel === id) sel = null; send({ type: 'remove', id }); render(); }

  // ---- dragging: the tile (a new one) or one of mine (move it); a tap on mine selects it
  let drag = null;   // { id (null: the tile), pid, sx, sy, moved, touch, at, k, c, f, s }
  function startDrag(e, d) {
    if (e.button > 0 || drag || status.party || status.phase === 'unconfigured') return;
    if (!d) { const why = canAdd(); if (why) { note(why); return; } }
    e.preventDefault(); e.stopPropagation();
    const it = d ? { k: (status.allKinds || [])[d[2]] || 'bauble', c: d[3], f: fxKeysOf(d[4]), s: d[5] } : item();
    drag = { id: d ? d[6] : null, pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, touch: e.pointerType !== 'mouse', at: null, ...it };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {}
    el('drag').replaceChildren(...shapeEls(it.k, (status.colors || [])[it.c - 1] || 'ff2a2a'));
  }
  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    e.preventDefault();
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) { drag.moved = true; el('svg').classList.add('dragging'); document.body.classList.add('dragging'); }
    if (!drag.moved) return;
    const y = e.clientY - (drag.touch ? 44 : 0);   // a finger hides what it drags: shown (and placed) a little above it
    const g = el('drag'); g.classList.remove('hidden'); g.style.transform = `translate(${e.clientX}px, ${y}px)`;
    drag.at = pointOf(e.clientX, y);
    g.classList.toggle('off', !drag.at.on);
    if (drag.at.on) preview({ u: drag.at.u, v: drag.at.v, k: drag.k, c: drag.c, f: drag.f, s: drag.s, ...(drag.id !== null ? { id: drag.id } : {}) });
  }
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.pid) return;
    const g = drag; drag = null;
    el('drag').classList.add('hidden'); el('svg').classList.remove('dragging'); document.body.classList.remove('dragging');
    if (!g.moved) {
      if (cancel) return;
      if (g.id === null) { note('Tap the tree where it should hang, or drag this onto it.'); return; }
      if (sel === g.id) sel = null;   // a tap on mine: change it (a second tap: done)
      else { sel = g.id; pop = null; kind = g.k; col = g.c - 1; fx = [...g.f]; size = g.s; }
      render(); return;
    }
    clearTimeout(prevTimer); prevTimer = 0; prevPending = null;
    const at = g.at || { on: false };
    if (cancel || !at.on) { if (!cancel) note(g.id === null ? 'Not on the tree: drop it on the tree.' : 'Not on the tree: it stays where it was.'); render(); return; }
    if (g.id === null) add(at);
    else { moved[g.id] = { u: at.u, v: at.v, at: Date.now() }; send({ type: 'move', id: g.id, u: at.u, v: at.v }); }
    render();
  }
  el('tile').addEventListener('pointerdown', (e) => startDrag(e, null));
  window.addEventListener('pointermove', moveDrag, { passive: false });
  window.addEventListener('pointerup', (e) => endDrag(e, false));
  window.addEventListener('pointercancel', (e) => endDrag(e, true));
  document.addEventListener('touchmove', (e) => { if (drag && drag.moved) e.preventDefault(); }, { passive: false });
  // a tap on the tree (not on one of mine): done changing, or hang the picked decoration there
  let downAt = null;
  el('svg').addEventListener('pointerdown', (e) => { downAt = drag ? null : { x: e.clientX, y: e.clientY }; });
  el('svg').addEventListener('pointerup', (e) => {
    const d = downAt; downAt = null;
    if (!d || drag || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    if (pop) { pop = null; render(); return; }
    if (sel !== null) { sel = null; render(); return; }
    add(pointOf(e.clientX, e.clientY));
  });
  const note = (t) => { el('note').textContent = t; lastNoteAt = Date.now(); };

  // ---- the controls
  el('treeBtn').addEventListener('click', () => { pop = pop === 'tree' ? null : 'tree'; sel = null; render(); });
  el('starBtn').addEventListener('click', () => { pop = pop === 'star' ? null : 'star'; sel = null; sfx = null; render(); });
  el('doneBtn').addEventListener('click', () => { sel = null; render(); });
  el('rmBtn').addEventListener('click', () => { if (sel !== null) removeMine(sel); });
  el('popGo').addEventListener('click', () => {
    if (pop === 'tree') { send({ type: 'tree', c: tcol + 1 }); say('Colouring the tree… watch the lights 🎄'); }
    if (pop === 'star') { send({ type: 'star', c: scol + 1, ...(sfx && sfx.length ? { f: sfx } : {}) }); say('Colouring the star… watch the lights ✨'); }
    sentAt = Date.now(); el('popGo').disabled = true;
  });

  draw = () => {
    if (drag && drag.moved) return;   // the drawing stays as it is while something is dragged
    if (!Array.isArray(status.colors)) return;
    if (app && !myO) myO = ownerOf(app.clientId);
    const s = status, svg = el('svg'), all = s.allKinds || ['bauble'], decos = decosOf(s);
    if (waitOf(s) > nextAt) nextAt = waitOf(s);   // the app's own count (also after reloading the page)
    const kl = s.kindList || [['bauble', 'Bauble', '🔴']], sizes = s.sizes || [];
    if (!kl.some(([k]) => k === kind)) kind = kl[0][0];
    if (!sizes.length) size = 1; else if (!sizes.some(([i]) => i === size)) size = sizes.some(([i]) => i === 1) ? 1 : sizes[0][0];
    if (col < 0 || col >= s.colors.length) col = 0;
    if (sel !== null && !decos.some((d) => d[6] === sel && d[7] === myO)) sel = null;
    if ((pop === 'star' && !s.starPick) || (pop === 'tree' && !s.treePick)) pop = null;
    if (!s.turn) va = 0;
    el('turn').classList.toggle('hidden', !s.turn);
    el('turnLabel').textContent = SIDES[Math.round(va * 8) % 8];
    document.body.classList.toggle('off', s.phase === 'unconfigured');

    // the tree, the star, the decorations (mine can be dragged, ✕ takes them off), the others placing (blinking rings)
    svg.replaceChildren();
    const tc = pop === 'tree' ? (s.treeCols || [])[tcol] || '1e9e3c' : s.treeCol || '1e9e3c';
    const dk = (h, k) => '#' + [0, 2, 4].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
    svg.append(mk('polygon', { points: '50,6 94,108 6,108', fill: dk(tc, 0.55), stroke: '#ffc83c', 'stroke-opacity': '0.5', 'stroke-width': '0.5' }), mk('rect', { x: 44, y: 108, width: 12, height: 9, fill: '#603818' }));
    if (s.round && s.topV > 0.02) {   // a round tree: above topV it is too narrow for decorations (the star's place)
      const yv = 12 + s.topV * 96, hw = PW(s.topV) / 2;
      const shade = mk('polygon', { points: `50,6 ${(50 + hw).toFixed(2)},${yv.toFixed(2)} ${(50 - hw).toFixed(2)},${yv.toFixed(2)}`, fill: '#000a', stroke: '#ffffff55', 'stroke-width': '0.4', 'stroke-dasharray': '1.2 1' });
      shade.style.pointerEvents = 'none'; svg.append(shade);
    }
    const star = decoAt('star', pop === 'star' ? s.colors[scol] : s.starCol || 'ffbe28', 50, 7, 6.2, ['glow']);
    if (s.starPick) { star.style.cursor = 'pointer'; star.addEventListener('pointerdown', (e) => e.stopPropagation()); star.addEventListener('click', (e) => { e.stopPropagation(); pop = pop === 'star' ? null : 'star'; sel = null; sfx = null; render(); }); }
    svg.append(star);
    const movingIds = new Set((s.ghosts || []).filter((g) => g.mid && g.by !== myO).map((g) => g.mid));
    for (const d of decos) {
      const [u, v, k, c, f, sz, id, o] = d, x = fxOf(u);
      if (x === null || movingIds.has(id)) continue;
      const [px, py] = P(x, v), r = rOf(sz), isMine = o === myO;
      const g = decoAt(all[k] || 'bauble', s.colors[c - 1] || 'ffffff', px, py, r, fxKeysOf(f));
      if (!isMine) { g.setAttribute('class', 'others'); svg.append(g); continue; }
      g.setAttribute('class', 'mine');
      const ring = mk('circle', { r: r * 1.18, class: 'ring' });
      if (id === sel) { ring.style.strokeDasharray = 'none'; ring.style.strokeWidth = '0.7'; ring.style.stroke = '#ffc83c'; }   // the one being changed: solid gold
      g.append(ring);
      g.addEventListener('pointerdown', (e) => startDrag(e, d));
      const xb = mk('g', { class: 'xbtn', transform: `translate(${(px + r * 0.9).toFixed(2)} ${(py - r * 0.9).toFixed(2)})` });
      xb.append(mk('circle', { r: 2.7, fill: '#d62839', stroke: '#fff', 'stroke-width': '0.4' }), mk('path', { d: 'M-1.1 -1.1 L1.1 1.1 M1.1 -1.1 L-1.1 1.1', stroke: '#fff', 'stroke-width': '0.6', 'stroke-linecap': 'round' }));
      xb.setAttribute('aria-label', 'Take it off');
      xb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); downAt = null; removeMine(id); });
      svg.append(g, xb);
    }
    for (const g of s.ghosts || []) {
      if (g.by === myO) continue;
      const x = fxOf(g.u); if (x === null) continue;
      const [px, py] = P(x, g.v);
      svg.append(mk('circle', { cx: px, cy: py, r: rOf(g.s) + 1, fill: 'none', stroke: '#' + s.colors[g.c - 1], 'stroke-width': '0.8', 'stroke-dasharray': '1.5 1', class: 'ghost' }));
    }

    // the dock: the decoration's colours, shapes, sizes, effects; the tree's / the star's colours in the pop-up
    const editing = sel !== null;
    el('dock').classList.toggle('editing', editing);
    el('rmBtn').classList.toggle('hidden', !editing);
    el('doneBtn').classList.toggle('hidden', !editing);
    el('treeBtn').classList.toggle('hidden', editing || !s.treePick);
    el('starBtn').classList.toggle('hidden', editing || !s.starPick);
    el('treeBtn').setAttribute('aria-pressed', String(pop === 'tree'));
    el('starBtn').setAttribute('aria-pressed', String(pop === 'star'));
    const why = canAdd();
    el('tile').classList.toggle('off', !editing && !!why);
    el('tileSvg').replaceChildren(...shapeEls(kind, s.colors[col]));
    const sw = (box, list, cur, set, label) => box.replaceChildren(...list.map((h, k) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = '#' + h; b.setAttribute('aria-label', label + ' ' + (k + 1)); b.setAttribute('aria-pressed', String(k === cur)); b.onclick = () => { set(k); render(); }; return b; }));
    sw(el('cols'), s.colors, col, (k) => { col = k; keep(); edit({ c: k + 1 }); }, 'Colour');
    el('shapes').replaceChildren(...kl.map(([k, n, e]) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(k === kind));
      const em = document.createElement('b'); em.textContent = e; b.append(em, n.replace('Candy cane', 'Cane').replace('Snowflake', 'Snow'));
      b.onclick = () => { kind = k; keep(); edit({ k }); render(); }; return b; }));
    el('shapes').classList.toggle('hidden', kl.length < 2);
    seg(el('sizes'), sizes.map(([i, n]) => [i, n]), size, (i) => { size = i; keep(); edit({ s: i }); });
    el('sizes').classList.toggle('hidden', sizes.length < 2);
    const fl = s.fxList || [], okKeys = fl.map(([k]) => k), max = s.maxFx || 3;
    fx = fx.filter((k) => okKeys.includes(k)).slice(-max); if (!fx.length && okKeys.length) fx = [okKeys[0]];
    el('fxs').replaceChildren(...fl.map(([k, n, e]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e + ' ' + n; b.setAttribute('aria-pressed', String(fx.includes(k)));
      b.onclick = () => { fx = toggle(fx, k, max); keep(); edit({ f: fx }); render(); }; return b; }));
    el('fxs').classList.toggle('hidden', fl.length < 2);
    el('pop').classList.toggle('hidden', !pop);
    for (const id of ['cols', 'tile']) el(id).classList.toggle('hidden', !!pop);   // the tree's / the star's colours alone while they show
    if (pop) for (const id of ['shapes', 'sizes', 'fxs']) el(id).classList.add('hidden');
    if (pop) {
      const pickStar = pop === 'star', sfl = s.starFxList || [], sok = sfl.map(([k]) => k);
      if (pickStar) { if (!sfx) sfx = (s.starFx || []).filter((k) => sok.includes(k)); sfx = sfx.filter((k) => sok.includes(k)).slice(-max); if (!sfx.length && sok.length) sfx = [sok[0]]; }
      el('popTitle').textContent = pickStar ? '⭐ The star: its colour and effects' : '🎄 The tree’s colour';
      if (pickStar) sw(el('popCols'), s.colors, scol, (k) => { scol = k; }, 'Star colour'); else sw(el('popCols'), s.treeCols || [], tcol, (k) => { tcol = k; }, 'Tree colour');
      el('popFx').classList.toggle('hidden', !pickStar || sfl.length < 2);
      el('popFx').replaceChildren(...(pickStar ? sfl : []).map(([k, n, e]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e + ' ' + n; b.setAttribute('aria-pressed', String(sfx.includes(k))); b.onclick = () => { sfx = toggle(sfx, k, max); render(); }; return b; }));
      const left = Math.ceil(((pickStar ? starNext : treeNext) - Date.now()) / 1000);
      el('popGo').textContent = left > 0 ? `⏳ Again in ${left} s` : pickStar ? 'Colour the star!' : 'Colour the tree!';
      el('popGo').disabled = !app || left > 0 || s.party || Date.now() - sentAt < 2000;
    }

    // what to do now
    const b = el('banner'), n = decos.length, of = ` (${n} of ${s.maxOn || n})`;
    b.className = 'banner';
    if (s.phase === 'unconfigured') { b.textContent = s.message || 'Not set up yet.'; b.classList.add('alert'); }
    else if (s.party) b.textContent = '🎉 The tree is full! Party on the lights!';
    else if (editing) { b.textContent = 'Changing yours: pick a colour, shape, size or effect below, or drag it.'; b.classList.add('edit'); }
    else if (pop) b.textContent = pop === 'star' ? 'Pick the star’s colour and effects.' : 'Pick a colour for the tree.';
    else if (why) { b.textContent = why + (myDecos().length ? ' Tap yours to change it.' : ''); b.classList.add('alert'); }
    else b.textContent = (myDecos().length ? 'Tap the tree to hang another, or tap yours to change it.' : 'Tap the tree to hang your decoration! 🎄') + of;
    say(s.phase === 'unconfigured' ? '' : s.round ? (s.turn ? 'Turn the tree with ◀ ▶ to decorate it all the way round.' : 'This is the front of the tree, as you see it.') : '');
  };
  tickGame = () => { if (Math.max(nextAt, starNext, treeNext) > Date.now() - 1000) draw(); return ''; };
  onStatus = (o, s) => {
    if (app && !myO) myO = ownerOf(app.clientId);
    // the notices come under my owner hash (the status never shows client ids): the shared page looks them up by client id
    if (app && s.notices && myO && s.notices[myO] !== undefined) s.notices[app.clientId] = s.notices[myO];
    for (const id in gone) if (!(s.decos || []).some((d) => String(d[6]) === id) || Date.now() - gone[id] > 5000) delete gone[id];
    for (const id in moved) { const d = (s.decos || []).find((x) => String(x[6]) === id); if (!d || (d[0] === moved[id].u && d[1] === moved[id].v)) delete moved[id]; }
    if (app && !waitOf(s) && s.hung === o.hung && nextAt > Date.now() && o.waits && o.waits[myO]) nextAt = 0;   // the owner emptied the tree: no wait any more
    if (s.lastBy && s.lastBy === myO && s.hung !== o.hung) { nextAt = waitOf(s) || Date.now() + (s.every || 0) * 1000; sentAt = 0; }
    if (o.starLastBy === myO && !s.starLastBy) starNext = 0;
    if (o.treeLastBy === myO && !s.treeLastBy) treeNext = 0;
    if (s.starLastBy && s.starLastBy === myO && s.starAt !== o.starAt) { starNext = s.starAt - skew + (s.starEvery || 0) * 1000; if (o.starAt !== undefined) { sentAt = 0; pop = null; } }
    if (s.treeLastBy && s.treeLastBy === myO && s.treeAt !== o.treeAt) { treeNext = s.treeAt - skew + (s.starEvery || 0) * 1000; if (o.treeAt !== undefined) { sentAt = 0; pop = null; } }
    if (s.party && !o.party) { sel = null; pop = null; }
    if (app && s.notices && s.notices[app.clientId]) sentAt = 0;
  };
