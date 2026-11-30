// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * Adds "🏠 Show a test on the house" and "⏹ Stop" to the built settings page (config/index.html) of Messages on the
 * lights, with what the app found on the house (drops, letter height, the models' order). The shared settings page has
 * no field for buttons, so this runs after the page is built (build.mjs "afterBuild", also on each pack's copy):
 *
 *   node _tools/build.mjs ezplayer-apps/messages     (runs this too)
 *
 * The buttons write the private document "houseTest" ({ n, secs, settings }: the settings on the page, saved or not);
 * the app reads it twice a second (player.mjs, game.live) and acts on each new n: for secs seconds each icicle model is
 * lit in its own colour with its number, then a sample text goes along the house. Running this twice changes nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MARK = '// the test on the house (messages)';

const CSS = `  .hostBtns { display: flex; flex-wrap: wrap; gap: 10px; }
  .hostBtns button { margin-top: 8px; }
  .hostBtns button.ghost { color: var(--text); background: #2a2140; border: 1px solid var(--line); }
  #ht_info { margin-top: 8px; font-size: 14px; }
  #ht_note { color: var(--accent); min-height: 20px; margin-top: 4px; }
</style>`;

const CODE = `  let app;
  ${MARK}: the app reads the private "houseTest" document twice a second; each press has a new n
  let testN = Date.now();
  function houseTest(secs) {
    if (!app) { el('ht_note').textContent = 'Not connected to the player yet.'; return; }
    const settings = gather();
    if (secs && !settings.house.trim()) { el('ht_note').textContent = 'Pick the icicle models first.'; return; }
    el('ht_note').textContent = secs ? 'Starting the test… (each model lights in its own colour with its number, then a text goes by)' : 'Stopping…';
    app.put('private', 'houseTest', { n: ++testN, secs, settings }).catch((e) => { el('ht_note').textContent = 'Could not reach the app: ' + e.message; });
  }
  function houseStatus(s) {
    if (!el('ht_info') || !s) return;
    el('ht_info').textContent = s.houseInfo || (s.house ? 'Reading the house…' : '');
    if (s.houseTest) el('ht_note').textContent = 'Test on the house: ' + s.houseTest + ' s left';
    else if (/^Test on the house/.test(el('ht_note').textContent)) el('ht_note').textContent = 'The test is over.';
  }`;

const FIELD = `      if (f.type === 'housetest') {
        const wrap = document.createElement('div');
        const l = document.createElement('label'); l.textContent = f.label;
        const line = document.createElement('div'); line.className = 'hostBtns';
        const mkB = (t, id, fn, ghost) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = t; if (ghost) b.className = 'ghost'; b.addEventListener('click', fn); return b; };
        line.append(mkB('🏠 Show a test on the house', 'ht_go', () => houseTest(60)), mkB('⏹ Stop', 'ht_stop', () => houseTest(0), true));
        const info = document.createElement('div'); info.id = 'ht_info'; info.className = 'hint';
        const note = document.createElement('div'); note.id = 'ht_note';
        const h = document.createElement('p'); h.className = 'hint'; h.textContent = 'For 60 seconds, with the settings on this page (saved or not): first each icicle model lights in its own colour with its number (check the order and that none is missing), then a sample text goes along the house. Save keeps the settings.';
        wrap.append(l, line, note, info, h); box.append(wrap); row = null;
        continue;
      }
      if (f.type === 'models') {`;

export function addHouseTest(dir) {
    const file = path.join(dir, 'config', 'index.html');
    let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (s.includes(MARK)) return false;
    const edits = [
        ['</style>', CSS],
        ['  let app;', CODE],
        ["      if (f.type === 'models') {", FIELD],
        ["app.onStatus((s) => { el('status').textContent = JSON.stringify(s, null, 2); });", "app.onStatus((s) => { el('status').textContent = JSON.stringify(s, null, 2); houseStatus(s); });"],
    ];
    for (const [a, b] of edits) {
        if (s.split(a).length !== 2) throw new Error(`${file}: "${a.slice(0, 50)}" not found once`);
        s = s.replace(a, () => b);
    }
    // the buttons have no value to load or save
    const skip = "if (f.section || f.type === 'models') continue;";
    if (s.split(skip).length !== 3) throw new Error(`${file}: fill/gather not as expected`);
    s = s.split(skip).join("if (f.section || f.type === 'models' || f.type === 'housetest') continue;");
    fs.writeFileSync(file, s);
    return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const dirs = process.argv.slice(2);
    if (!dirs.length) { console.log('usage: node _src/housetest.mjs <messages app folder>...'); process.exit(1); }
    for (const d of dirs) console.log(addHouseTest(path.resolve(d)) ? 'house test added:' : 'already has the house test:', d);
}
