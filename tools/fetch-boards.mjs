// Reads the 75 public boards from the official PolyTrack page, in a hidden Edge (or Chrome) window
// with its own temporary profile. Returns { generatedAt, tracks }.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process';
const GAME = 'https://app-polytrack.kodub.com';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Runs on the game page.
const read = async ids => {
  const tracks = []; let k = 0;
  const work = async () => {
    while (k < ids.length) {
      const i = k++, entries = []; let total = 0, skip = 0;
      do {
        const r = await fetch('https://vps.kodub.com/v6/leaderboard?version=0.6.3&trackId=' + ids[i] + '&skip=' + skip + '&amount=500&onlyVerified=false');
        if (!r.ok) throw Error('PolyTrack answered with error ' + r.status + '. Try again in a minute.');
        const j = await r.json(); total = j.total;
        for (const e of j.entries) entries.push({ userId: e.userId, nickname: e.nickname, frames: e.frames, countryCode: e.countryCode });
        skip += 500;
      } while (skip < total);
      tracks[i] = { trackId: ids[i], entries };
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return JSON.stringify({ generatedAt: new Date().toISOString(), tracks });
};

export async function fetchBoards(ids) {
  const exe = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
    .flatMap(d => [path.join(d, 'Microsoft/Edge/Application/msedge.exe'), path.join(d, 'Google/Chrome/Application/chrome.exe')]).find(f => fs.existsSync(f));
  if (!exe) throw Error('Microsoft Edge or Chrome was not found on this computer.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pp6-times-'));
  const browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  const gone = new Promise(r => { browser.once('exit', r); browser.once('error', r); });
  let ws;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort'); let address;
    for (let i = 0; i < 75 && !address; i++) { await sleep(200); try { const [port, id] = fs.readFileSync(portFile, 'utf8').trim().split('\n'); if (id) address = `ws://127.0.0.1:${port}${id}`; } catch {} }
    if (!address) throw Error('The hidden browser did not start.');
    ws = new WebSocket(address); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('Could not reach the hidden browser.')); });
    let n = 0; const waiting = new Map();
    ws.onmessage = m => { const d = JSON.parse(m.data), w = waiting.get(d.id); if (w) { waiting.delete(d.id); clearTimeout(w.timer); d.error ? w.no(Error(d.error.message)) : w.ok(d.result); } };
    const send = (method, params, sessionId) => new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, timer: setTimeout(() => no(Error('PolyTrack took too long to answer. Try again.')), 60000) }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: GAME + '/0.6.3/' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description?.split('\n')[0] || 'The page reported an error.'); return r.result.value; };
    let ready = false;
    for (let i = 0; i < 75 && !ready; i++) { ready = await evaluate(`location.origin === '${GAME}' && document.readyState !== 'loading'`).catch(() => false); if (!ready) await sleep(200); }
    if (!ready) throw Error('The PolyTrack page did not load. Check the internet connection.');
    return JSON.parse(await evaluate(`(${read})(${JSON.stringify(ids)})`));
  } finally {
    try { ws?.send(JSON.stringify({ id: 0, method: 'Browser.close' })); } catch {}
    await Promise.race([gone, sleep(4000)]); if (browser.exitCode === null) browser.kill();
    ws?.close(); try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
}
