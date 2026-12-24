// Reads the current times and publishes them. Give it a saved data file to publish that instead. "--dry-run" checks it and changes nothing.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { fetchBoards } from './fetch-boards.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), dry = process.argv.includes('--dry-run');
const given = process.argv.slice(2).find(a => !a.startsWith('--'));
const stop = m => { console.error('\nNot published: ' + m); process.exit(1); };
const run = (cmd, ...a) => execFileSync(cmd, a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
try {
  if (!dry && run('git', 'status', '--porcelain', '--', 'src', 'docs')) stop('there are unsaved changes in src or docs. Commit or undo them first.');
  const live = fs.readFileSync(path.join(root, 'src/data.js'), 'utf8'), now = JSON.parse(live.slice(live.indexOf('= ') + 2, live.lastIndexOf(';')));
  let next;
  if (given) { try { next = JSON.parse(fs.readFileSync(given, 'utf8')); } catch { stop(given + ' is not a readable JSON file.'); } }
  else { console.log('Reading the 75 boards from PolyTrack. This takes under a minute...'); next = await fetchBoards(now.maps.map(m => m.id)); }
  const when = new Date(next.generatedAt), count = ts => ts.reduce((s, t) => s + (Array.isArray(t) ? t : t.entries).length, 0);
  if (isNaN(when) || !Array.isArray(next.tracks)) stop('This is not a PP6 data file.');
  const have = new Map(next.tracks.map(t => [t.trackId, t])), missing = now.maps.filter(m => !Array.isArray(have.get(m.id)?.entries));
  if (missing.length) stop('no board for ' + missing.map(m => m.name).join(', ') + '.');
  if (when <= new Date(now.generatedAt)) stop('the site already has times from ' + now.generatedAt + ', and this file is not newer (' + next.generatedAt + ').');
  const a = count(now.tracks), b = count(next.tracks);
  if (b < a * .9) stop('the file has ' + b + ' runs but the site has ' + a + '. It looks incomplete.');
  console.log(b + ' runs (the site has ' + a + '), read ' + next.generatedAt);
  if (dry) { console.log('Dry run: nothing changed.'); process.exit(0); }
  const boards = path.join(root, 'data/boards.json'), old = fs.existsSync(boards) ? fs.readFileSync(boards) : null;
  fs.writeFileSync(boards, JSON.stringify(next));
  try { console.log(run('node', 'tools/build-data.mjs')); console.log(run('node', 'tools/build.mjs')); console.log(run('node', 'tools/test.mjs')); }
  catch (e) { if (old) fs.writeFileSync(boards, old); fs.writeFileSync(path.join(root, 'src/data.js'), live); run('node', 'tools/build.mjs'); throw e; }
  run('git', 'commit', '-m', 'Update times to ' + next.generatedAt.slice(0, 16).replace('T', ' ') + ' UTC', '--', 'src/data.js', 'docs/index.html');
  run('git', 'push', 'origin', 'main');
  console.log('\nPublished. The live site updates in about a minute: https://hiksipt.github.io/PP6-Kacky-Index/');
} catch (e) { stop((e.stderr || e.message || String(e)).toString().trim()); }
