// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * Finishes the built settings page of Decorate the tree (config/index.html; build.mjs runs it as "afterBuild", and
 * Decorate the tree 2.0's own afterBuild calls it too). The shared settings page lists only matrices (a grid, or a custom
 * model whose pixels fill half of its buffer); a tree is decorated by where its pixels are, so any model will do: the
 * other models are added below the matrices, and a show without a matrix no longer says "No matrix found".
 * Running it twice changes nothing.
 *
 *   node ezplayer-apps/_tools/build.mjs ezplayer-apps/decorate-the-tree
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MARK = '// the tree is decorated by where its pixels are';
const OLD = `    if (current && !rows.some((r) => r.name === current)) sel.append(new Option(\`\${current} (not in this layout)\`, current));
    sel.value = current || '';
    if (!rows.length) el('targetsNote').textContent = \`No matrix found: the show has no model at least \${MIN.w} x \${MIN.h} pixels.\`;`;
const NEW = `    ${MARK}, so any model will do: a tree drawn as a custom model (sparse buffer) too
    const others = whole.filter((t) => !seen.has(t.model) && t.nodeCount >= 30 && seen.add(t.model))
      .sort((a, b) => a.model.localeCompare(b.model, undefined, { sensitivity: 'base' }));
    if (others.length) {
      const g = document.createElement('optgroup');
      g.label = 'Other models (decorated by where their pixels are)';
      for (const t of others) g.append(new Option(\`\${t.model} (\${t.nodeCount} pixels)\`, t.model));
      sel.append(g);
    }
    if (current && !seen.has(current)) sel.append(new Option(\`\${current} (not in this layout)\`, current));
    sel.value = current || '';
    if (!rows.length && !others.length) el('targetsNote').textContent = 'No model found in the show.';`;

/** the page's text with every model listed; throws when the shared page has changed (so a build never goes out half done) */
export function anyModel(s) {
    if (s.includes(MARK)) return s;
    if (!s.includes(OLD) || !s.includes('const whole = ') || !s.includes('const seen = new Set();')) throw new Error('picker.mjs: the shared model picker has changed; update picker.mjs');
    return s.replace(OLD, NEW);
}

export function finish(dir) {
    const file = path.join(dir, 'config', 'index.html');
    fs.writeFileSync(file, anyModel(fs.readFileSync(file, 'utf8')));
}

if (process.argv[2] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) finish(path.resolve(process.argv[2]));
