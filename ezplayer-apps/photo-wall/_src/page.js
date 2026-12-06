  let img = null, px = null, size = 48, look = 'natural', sent = false;
  // the framing: z = zoom (1: the photo fills the square; less: the whole photo, the sides a blurred copy), cx / cy = the
  // middle of the square in the photo's own pixels
  let z = 1, cx = 0, cy = 0;
  el('namePanel').classList.add('hidden');
  el('cam').addEventListener('click', () => el('fileCam').click());
  el('pick').addEventListener('click', () => el('filePick').click());
  for (const id of ['fileCam', 'filePick']) el(id).addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (err) {
      img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); }).catch(() => null);
    }
    if (!img) { el('note').textContent = 'That photo could not be opened.'; return; }
    el('mirror').checked = id === 'fileCam';
    el('zoom').min = String(zMin());
    fill();
    sent = false; shrink(); render();
  });
  const zMin = () => Math.min(img.width, img.height) / Math.max(img.width, img.height);   // the whole photo fits
  const side = () => Math.min(img.width, img.height) / z;
  /** the square kept inside the photo when it fills it; centred on the axis where the photo is smaller than the square */
  function clampView() {
    const iw = img.width, ih = img.height, sd = side();
    cx = sd <= iw ? Math.max(sd / 2, Math.min(iw - sd / 2, cx)) : iw / 2;
    cy = sd <= ih ? Math.max(sd / 2, Math.min(ih - sd / 2, cy)) : ih / 2;
    el('zoom').value = String(z);
  }
  /** the photo fills the square: the middle, a little above on a photo taken upright (where the face is) */
  function fill() { z = 1; const sd = side(); cx = img.width / 2; cy = sd / 2 + Math.max(0, (img.height - sd) / 2.4); clampView(); }
  /** the whole photo: nothing cut, the sides filled with a blurred copy of it */
  function whole() { z = zMin(); cx = img.width / 2; cy = img.height / 2; clampView(); }
  el('fillBtn').addEventListener('click', () => { if (!img) return; fill(); shrink(); render(); });
  el('wholeBtn').addEventListener('click', () => { if (!img) return; whole(); shrink(); render(); });
  el('zoom').addEventListener('input', () => { if (!img) return; z = +el('zoom').value; clampView(); shrink(); render(); });
  el('mirror').addEventListener('change', () => { shrink(); render(); });
  el('agree').addEventListener('change', () => render());
  // drag the photo with a finger (or the mouse) to move it; two fingers pinch to zoom
  const pts = new Map();
  let pinch = 0;
  const cv = el('canvas');
  cv.addEventListener('pointerdown', (e) => { if (!img) return; try { cv.setPointerCapture(e.pointerId); } catch (err) {} pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  cv.addEventListener('pointermove', (e) => {
    if (!img || !pts.has(e.pointerId)) return;
    const [ox, oy] = pts.get(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) z = Math.max(zMin(), Math.min(4, z * d / pinch));
      pinch = d;
    } else {
      const k = side() / cv.getBoundingClientRect().width;     // photo pixels for one screen pixel
      cx -= (e.clientX - ox) * k * (el('mirror').checked ? -1 : 1);
      cy -= (e.clientY - oy) * k;
    }
    clampView(); shrink(); render();
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // the look, as the wall will show it (the same as the app's)
  function looked(r, g, b) {
    if (look === 'bw') { const v = Math.round(0.3 * r + 0.59 * g + 0.11 * b); return [v, v, v]; }
    if (look === 'warm') { const v = 0.3 * r + 0.59 * g + 0.11 * b; return [Math.min(255, v * 1.15 + 20), Math.min(255, v * 0.95 + 8), Math.max(0, v * 0.7)]; }
    const k = look === 'vivid' ? 1.6 : 1.25, m = (r + g + b) / 3;
    return [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round((m + (v - m) * k) * 1.1))));
  }
  /** the square framed by the visitor, made size x size squares (the matrix's own size); where the photo does not reach
   * (the whole photo), a blurred, darker copy of it fills the sides */
  function shrink() {
    if (!img) return;
    const iw = img.width, ih = img.height, sd = side(), k = size / sd;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (el('mirror').checked) { g.translate(size, 0); g.scale(-1, 1); }
    if (sd > iw || sd > ih) {
      const m = Math.min(iw, ih), t = document.createElement('canvas'); t.width = t.height = 10;   // a tiny copy, blown up: blurred
      t.getContext('2d').drawImage(img, (iw - m) / 2, (ih - m) / 2, m, m, 0, 0, 10, 10);
      g.drawImage(t, 0, 0, size, size);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, size, size);
    }
    g.drawImage(img, -(cx - sd / 2) * k, -(cy - sd / 2) * k, iw * k, ih * k);
    px = g.getImageData(0, 0, size, size).data;
  }
  function drawPreview() {
    const c = el('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'), d = g.createImageData(size, size);
    for (let i = 0; i < size * size; i++) { const [r, gg, b] = looked(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); d.data[i * 4] = r; d.data[i * 4 + 1] = gg; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0);
  }
  draw = () => {
    const s = status;
    if (s.size && s.size[0] !== size) { size = s.size[0]; shrink(); }
    el('privacy').textContent = 'Only a small picture (' + size + ' x ' + size + ' squares) leaves your phone. It is kept on the show\'s computer and shown on the wall until the end of the season, or until the host deletes it.';
    if (s.look) look = s.look;
    const n = s.count || 0;
    el('count').textContent = s.closed ? '' : n ? '🖼️ ' + n + ' photo' + (n === 1 ? '' : 's') + ' on the wall' + (s.waiting ? ' (' + s.waiting + ' waiting for the host)' : '') : '🖼️ Be the first on the wall!';
    el('pv').classList.toggle('hidden', !px); el('tools').classList.toggle('hidden', !px);
    if (px) drawPreview();
    el('send').disabled = !app || !px || sent || !el('agree').checked || s.phase === 'unconfigured' || s.closed || s.full;
    let t = s.message || '';
    if (s.closed) t = 'The photo wall is closed for this season. Thank you!';
    else if (s.full) t = 'The wall is full: thank you!';
    else if (!px) t = 'Take a selfie or pick a photo for the wall.';
    else if (!el('agree').checked && !sent) t = 'Tick the box to agree, then put it on the wall.';
    say(t);
  };
  /** the bytes squeezed with deflate, when the phone's browser can (they are read back on the show's computer) */
  async function squeeze(u8) {
    if (typeof CompressionStream !== 'function') return null;
    try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
  }
  const b64 = (u8) => { let bin = ''; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(bin); };
  el('send').addEventListener('click', async () => {
    if (!px || !el('agree').checked || sent) return;
    sent = true; el('send').disabled = true; say('Sending…');
    const n = size, rgb = new Uint8Array(n * n * 3);
    for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
    const zz = await squeeze(rgb), data = b64(zz && zz.length < rgb.length ? zz : rgb), z1 = !!(zz && zz.length < rgb.length);
    // a big photo goes in parts: an event is at most 64 KB
    const per = (status.part || 45000), parts = Math.ceil(data.length / per), id = Math.random().toString(36).slice(2, 10);
    for (let p = 0; p < parts; p++) {
      const o = { type: 'photo', n, px: data.slice(p * per, (p + 1) * per) };
      if (z1) o.z = 1;
      if (parts > 1) Object.assign(o, { part: p, parts, id });
      await send(o);
      if (p < parts - 1) await new Promise((r) => setTimeout(r, 250));
    }
    setTimeout(() => { sent = false; render(); }, 5000);
  });
