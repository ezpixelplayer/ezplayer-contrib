  let img = null, px = null, size = 48, look = 'natural', sent = false;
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
    sent = false; shrink(); render();
  });
  el('zoom').addEventListener('input', () => { shrink(); render(); });
  el('mirror').addEventListener('change', () => { shrink(); render(); });
  el('agree').addEventListener('change', () => render());
  // the look, as the wall will show it (the same as the app's)
  function looked(r, g, b) {
    if (look === 'bw') { const v = Math.round(0.3 * r + 0.59 * g + 0.11 * b); return [v, v, v]; }
    if (look === 'warm') { const v = 0.3 * r + 0.59 * g + 0.11 * b; return [Math.min(255, v * 1.15 + 20), Math.min(255, v * 0.95 + 8), Math.max(0, v * 0.7)]; }
    const k = look === 'vivid' ? 1.6 : 1.25, m = (r + g + b) / 3;
    return [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round((m + (v - m) * k) * 1.1))));
  }
  /** the middle of the photo (a little above, where faces are), zoomed in, made a square of size x size squares */
  function shrink() {
    if (!img) return;
    const z = +el('zoom').value, iw = img.width, ih = img.height;
    const side = Math.min(iw, ih) / z, sx = (iw - side) / 2, sy = Math.max(0, (ih - side) / 2.4);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (el('mirror').checked) { g.translate(size, 0); g.scale(-1, 1); }
    g.drawImage(img, sx, sy, side, side, 0, 0, size, size);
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
    el('privacy').textContent = 'Only a tiny picture (' + size + ' x ' + size + ' squares) leaves your phone. It is kept on the show\'s computer and shown on the wall until the end of the season, or until the host deletes it.';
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
  el('send').addEventListener('click', () => {
    if (!px || !el('agree').checked) return;
    const rgb = new Uint8Array(size * size * 3);
    for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
    let bin = ''; for (let i = 0; i < rgb.length; i++) bin += String.fromCharCode(rgb[i]);
    send({ type: 'photo', px: btoa(bin) });
    sent = true; el('send').disabled = true; say('Sending…'); setTimeout(() => { sent = false; render(); }, 5000);
  });
