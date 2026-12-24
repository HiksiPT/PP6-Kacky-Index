// Builds the updater, as a bookmark and as a userscript. The inner function runs on the PolyTrack game page:
// it reads the public boards there and sends them to this site. It must not use anything outside itself.
{
  const run = async (ids, site) => {
    const game = 'https://app-polytrack.kodub.com', origin = new URL(site).origin;
    if (location.origin !== game) { location.href = game + '/0.6.3/'; return; }
    if (document.getElementById('pp6-box')) return;
    const box = document.createElement('div'), text = document.createElement('p'), close = document.createElement('button');
    box.id = 'pp6-box';
    box.style.cssText = 'position:fixed;z-index:2147483647;top:20px;right:20px;width:300px;padding:20px;background:#f1efe8;color:#10100f;border:2px solid #10100f;box-shadow:8px 8px 0 #8f38ff;font:16px/1.5 Arial,sans-serif;text-align:left';
    text.style.cssText = 'margin:0 0 12px;color:#10100f;font:inherit';
    const button = (b, label) => { b.textContent = label; b.style.cssText = 'font:bold 15px Arial,sans-serif;padding:10px 14px;margin:0 8px 0 0;border:0;background:#8f38ff;color:#fff;cursor:pointer'; box.append(b); };
    box.append(text); button(close, 'Close'); close.onclick = () => box.remove();
    document.body.append(box);
    let k = 0, done = 0; const tracks = [];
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
        text.textContent = 'Reading boards: ' + (++done) + ' of ' + ids.length;
      }
    };
    text.textContent = 'Reading boards…';
    try { await Promise.all([work(), work(), work(), work()]); }
    catch (e) { text.textContent = e.message; return; }
    const message = { type: 'pp6-boards', boards: { generatedAt: new Date().toISOString(), tracks } };
    let sent = false;
    addEventListener('message', e => {
      if (e.origin !== origin || !e.data) return;
      if (e.data.type === 'pp6-ready') e.source.postMessage(message, origin);
      if (e.data.type === 'pp6-done') { sent = true; text.textContent = 'Done. The new times are on the PP6 Kacky Index tab.'; if (location.hash === '#pp6-update') setTimeout(() => window.close(), 600); }
    });
    if (window.opener) window.opener.postMessage(message, origin);
    // The game was not opened from the site (or that tab is gone): offer to open it with the data.
    setTimeout(() => {
      if (sent) return;
      text.textContent = 'All 75 boards read.';
      const go = document.createElement('button'); button(go, 'Show the new rankings');
      go.onclick = () => { if (window.open(site, '_blank')) go.remove(); else text.textContent = 'Your browser blocked the new tab. Allow pop-ups for PolyTrack and press the button again.'; };
    }, window.opener ? 2500 : 0);
  };
  const call = (ids, site) => '(' + run + ')(' + JSON.stringify(ids) + ',' + JSON.stringify(site) + ')';
  window.PP6_BOOKMARK = (ids, site) => 'javascript:' + encodeURIComponent(call(ids, site) + ';void 0');
  // Does nothing unless the site opened the game page with #pp6-update.
  window.PP6_USERSCRIPT = (ids, site) => `// ==UserScript==
// @name         PP6 Kacky Index updater
// @namespace    ${site}
// @version      1.0
// @description  Lets the PP6 Kacky Index read the public PolyTrack boards when you press Update.
// @match        https://app-polytrack.kodub.com/*
// @run-at       document-end
// @grant        none
// ==/UserScript==
if (location.hash === '#pp6-update') ${call(ids, site)};
`;
}
