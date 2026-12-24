// ==UserScript==
// @name         PP6 Kacky Index updater
// @namespace    https://hiksipt.github.io/PP6-Kacky-Index/
// @version      1.0
// @description  Lets the PP6 Kacky Index read the public PolyTrack boards when you press Update.
// @match        https://app-polytrack.kodub.com/*
// @run-at       document-end
// @grant        none
// ==/UserScript==
if (location.hash === '#pp6-update') (async (ids, site) => {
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
  })(["0983a2c457b490ec0fb686a374b5f7fa2036f0eb294ed37a7d4be5381e743def","a1cebd047b6e6e2bef0448a23b65f000cc60fb59db1421fe1afe38fd514ff2fe","e208dccb36f3d0845eac31c438eb78707ad016a460473e66bb25087f8d5b0b94","9c969b1e1ceb02c1e6f1114bf7ecfb34174ff0e3e05f645a2e8f2b2f72e39cb7","ee5d5f685b51440f643f264a0627f5bfe92b4bd9b81535dff5bfa954cab01f63","77a3d567444d6e9d6ddc162b657fc5017cd6acd0354c797b1c0535173ed2d552","896b4e250e88c11930bc262798c49356556f29c78b6d4702094eb600ed491549","9d46a20de71217b4b24276d014a0f435bac66c7a2acf57194110db19bff72b89","d903b1ae49b1005ee68411aceb3b13644251bca88b9f5bf3a997b3ac2a4903f7","c05db113cdae72a19ec923de145835dcc467a4287b9f4bda84fcc5063b091421","e01656ae3d4e50d62b522ab0b4cc85ebda336d86f3f2458e01d1794eaf71f091","ff10987ebfef13ed1501419cfce139e1a453834d280a8a71c6201350063ac453","ab73d1d11b4c05079547525b4306a9608e3678761603c93e98f829317584a336","54d480d9de73d5ee2712f5c5f613dc36c3614f79efd77746ffcdc05c8349f8c1","799060040a398143c926a068d6c19a363b75148c7d7b15c081d563088385c010","42d33005af13c955ffd8a23fe60e17e690355dc1880b88ba4e09878f07a3498b","597fe70418812801fdea8d8736c31ac3a74917e8284115816b49e0205e7d46b7","b029b0ffd7c8198587d35989e07e85d17b7baf8a8d24ad45d01e61ceec3d5d81","7fe03b2a6797ca6b0439f85fe0c591ab9ecdc45f79033761010ccdd84c4b367e","521e7b7f11b1512b0438a5b5a1586f99572875fa3d5759ee8134092fbf6b319c","eefaf5bf78e666bca83d80468f852e64032c31b6d223d46043e5408796b507fe","6c8ada0e65a7880e817e8983e9900d849d9f0d0dc9f5878397abae6066fe23ac","726fd6af6c667a40eaf882a0253d5c8ee3e0d71dc35882ecdd4425ced30f2ec6","84e6633d9073771437cd00faf5edf1b45b2df2a24a46e44c0882efd381c68c8f","3f3f064477923b3abc7f4d0c40056affda6a31fd289d6218ba58ed22aa55a35f","a6354b9844f86dd64c670ada59dd0e89d245f7d54689bf6b5696e5fee20b727a","63b5bddf90f6c6e5ce612e4e03803bcb1e1ae570f8ef45d99148fa3895f7b008","cdb22d9702aab55eeab9669c7787ac25c4f8829b4d8593d5e35dcc0eb15537fd","34cf4fe4ffef2f2b830993138694ddd0da4ee99c9f1235e89a980ada7ef09e25","2eae6811ba3fd868fe6950cb60b4d8ac3bd831506705745648df6dfb5732c131","8555fc1e9131a2a70bbccd3149a73eccca4ce9ac33ce4c09f9910cd6241cd2c1","14bfeb0e6b429455ab6344e39ee7682af61738a953290d01ef65577519c56222","6577c517003f208ca79e76d684cb6d05bbeb1e2cda18511798cd7f525c1cc4a2","e86cfe29f2e7fd5d45f17a91f4bc98f2caf2ca6c124ba09aee7b2f683b890fc8","ad313afa3b4426e764342c3801bce1afa623adcd9e24725003d0630393190387","06aecc024623e05c7fab80e90b6e737b9a310b98b1d428b7cca08dcf1bb3c8c1","e01a120434f00dd1515374c11911717b6372b9f9254b1ac4bd9a3cd9f640b71d","c295a13422fc25aa23dab91a92817d199079540f5c863265a65280891ecf38e1","2d253a1afa0f67b55eba35a5254a9feb9f62caf315c311d0afc1c488809edb9b","23d0099a899098798a41a12b71f51a53599da369eee827f63e0be40458381ee5","507932288c8d835fdadcb90ba8ad5c7738df7e94e4694be47f75adeae07f7e9b","879ce7d0f9c37e0cb6435fdc114f7e91ce84c69fd54628cbe1772d48d6d73f95","17dd1b9c5234e2f455362e8baca50c3a9327f9899ff0580060b533f0c03956c7","f21d7742d57eda25a9d7f006333b4309e23464f72908d0164f5fe03a321833aa","23dc1ce0185b5f38f4a73f26613674cf561813cffc959d05cdf8781316fec051","e408e86a9b6fd0fe0de161414614be8586e70937fe16ff1890a06038e9796c5c","fb5f5424f0f7895f0d0cbef02e0d426a9834e1d3ef190f489c08a4b324f6dcbd","97bbcb5e66e9f3d66796b46a4bd4f61d1b8f6a3edf7757f2c72c34c65b4725bd","bcecbef76cd2ca2e688d0f598ae50ca093cec77bbfd3f58d2ded0d3df2940c5e","009f372d6eb49e641947aab50aaadea56e96fc6cef5e51e0fa13ae3ba7a3c6e2","de56ddaa6f743211dc9616de9206977c4c34b3a049f8748d1a0f6eea5246ba7d","f2bfe4f5d7dbbcc898323369df225b284a0ec9608ff4cc62542384041dfc91ae","bf7a47a82ba93b9a4a5e03fcf606b46bf37205820523b5f346912179e2fd722b","17e1dc5bd86f030fb52b34a4f1761c24c4e5c54859ae85573099a3a06d6c5a8e","21a571e13e71800f9a2f20b4d3839f1ac3df37adfc267a2eb24ec1f408b27597","909d8b15f7ae69bb4222de6fe0fa768e04125d03b4b66a11c63ba35bd3415812","a30c69e2fc765ef3bef68164830972e5743fefe16d8a0a13486162ab075a0c6a","17538a78f4ea7acc5948bcc213c49dbb262591f9c1cde1da28f1eae63bf0b969","7bdb6f1c5cc243ee83958278ea6a0f7f5fda363d75ec455ad398a77992152808","6c7aaf0720ae7a6981e762fe997ddab792176b53195596cd24e42a50a503c344","a016196116ef9b077a75fa2d60e5c6d4f554f68f639b4e36194e0c2d2ea466ea","f73dd069581e0de67ceff2c133b30e1e0650db65dc8dd242c76b409dc3df4651","e48d1b6dc0d31fac1569f61b639b160bb6e86034450c6243b022f258c6d489f7","fe9e98a3e0efbda16a0e5ce961ed36e38a686cdad7b64ce5bb8a6cf33ef3bd0e","7ad28bd932cd5e454683c7f39afb5aa7e2a86fd9ccf21f14668a989a1af0ae1a","6e77ad786bc1caab1be99f3a65c420d96a2eb7c952f749bb5ffb7c7ab3de165f","663bbc3fb2f87fd9ead6edc0b0acb5d9412cadf27bead7d4dc1f50c8d354184a","ac13a9653039d9298bf3667b357e497479b1aaae3cafa88b77ff1f40e9aad424","3f5cde4e4ff4f0beeae0ddb3f41d79f71c1526e642662572759c46b0aeed4ca8","926881b81d924e79e92003e2ed76fabb4301fe3fed60b57acbe4f6e3d9c8e058","58b78c0da24fefaa647fabc192f238a92c2684117b4f7f309fb0d38d19d96692","5daced7886d2bd0b99feb3527808b85c659d2379e48c765818b94f5a2d94dddd","c1037bdd936127ffe246fe3d98968ed4af15091301c36cb2b7eb218cf9ce3ccf","d4549176d623d8c0146a812d1abedd3d84adbb9e6f9d4c70a5ac87d90d43a34f","9c91f6eb899e7206c5e1f7d92b1f1b9192ce5de9402845eaf8086fa9d89cf72e"],"https://hiksipt.github.io/PP6-Kacky-Index/");
