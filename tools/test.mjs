// node tools/test.mjs [folder holding the original site's kr.mjs and kacky-snapshot.json]
import fs from 'fs'; import assert from 'assert';
await import('../src/engine.js');
const K = globalThis.KTI, here = new URL('..', import.meta.url);
const maps = JSON.parse(fs.readFileSync(new URL('data/maps-full.json', here)));
const snap = JSON.parse(fs.readFileSync(new URL('data/boards.json', here)));
const r = K.rank(snap, maps, K.PP6);
r.boards.forEach((b, i) => {
  assert.equal(b.map.order, i + 1); if (!i) return;
  const a = r.boards[i - 1], wa = r.weights.get(a.map.id).weight, wb = r.weights.get(b.map.id).weight;
  assert(a.runs.length >= b.runs.length, 'order follows finishes');
  assert(a.runs.length === b.runs.length ? Math.abs(wa - wb) < 1e-12 : wb > wa, 'fewer finishes weighs more, ties weigh the same');
});
for (const b of r.boards) { const s = K.scoreBoard(b.runs, 1, K.PP6); assert(s.every((x, i) => !i || x <= s[i - 1] + 1e-9)); }
const p = K.prepare(snap, maps, K.PP6), t = K.rankPrepared(p, K.PP6);
const x = t.players[20], same = K.withRun(p, K.PP6, x.userId, x.runs[0].map.id, x.runs[0].frames).players.find(q => q.userId === x.userId);
assert(Math.abs(same.power - x.power) < 1e-6, 'repeating an existing run changes nothing');
const { build } = await import('./build.mjs');
assert.equal(fs.readFileSync(new URL('docs/index.html', here), 'utf8').replace(/\r\n/g, '\n'), build(), 'docs/index.html is out of date: run node tools/build.mjs');
console.log('PP6 checks pass;', r.players.length, 'players', r.runs, 'runs, merged', r.merged.length);
if (process.argv[2]) {
  const dir = 'file:///' + process.argv[2].replace(/\\/g, '/') + '/';
  const O = await import(dir + 'kr.mjs'), old = JSON.parse(fs.readFileSync(new URL(dir + 'kacky-snapshot.json')));
  // The original resolved Zeptjan by nickname as well; and its admin merges ran before the model.
  const alts = JSON.parse(fs.readFileSync(new URL(dir + 'moderation.json'))).rules;
  const mod = s => ({ ...s, tracks: s.tracks.map(t => ({ ...t, entries: t.entries.flatMap(e => { const a = alts.find(q => q.subjectUserId === e.userId); return !a ? [e] : a.action === 'purge' ? [] : [{ ...e, userId: a.canonicalUserId, nickname: a.canonicalName }]; }) })) });
  for (const [n, s, m] of [['PP5 data', old, O.o], ['PP6 data', snap, maps.map(m => ({ ...m }))]]) {
    const a = O.a(mod(s), new Map(m.map(q => [q.id, q]))).players, b = K.rank(s, m, K.PP5).players;
    assert.equal(a.length, b.length); let d = 0;
    a.forEach((q, i) => { assert.equal(q.userId, b[i].userId); d = Math.max(d, Math.abs(q.rating - b[i].rating)); });
    assert(d < .051); console.log(n, 'old equations match the original site for', a.length, 'players; largest rating difference', d.toFixed(3));
  }
}
