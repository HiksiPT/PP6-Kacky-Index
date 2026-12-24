{
  const $ = id => document.getElementById(id), K = window.KTI, D = window.PP6_DATA, maps = D.maps;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const time = ms => { const s = ms / 1000, m = Math.floor(s / 60); return m ? m + ':' + (s - m * 60).toFixed(3).padStart(6, '0') : s.toFixed(3) + 's'; };
  const flag = c => /^[a-z]{2}$/i.test(c || '') ? String.fromCodePoint(...[...c.toUpperCase()].map(x => 127397 + x.charCodeAt(0))) + ' ' : '';
  const day = iso => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(iso)) + ' UTC';
  const who = p => esc(flag(p.country) + p.name), num = n => n.toLocaleString('en-GB');
  const SIZE = 50, KEY = 'pp6-kacky-snapshot';
  const builtIn = { generatedAt: D.generatedAt, tracks: maps.map((m, i) => ({ trackId: m.id, entries: D.tracks[i].map(e => ({ userId: D.ids[e[0]], nickname: e[1], frames: e[2], countryCode: e[3] || null })) })) };
  let snap = builtIn, prep, tables, ordered, eq = 'PP6', page = 1, picked = null;

  // Accepts only the fields the page uses, and only for the 75 known maps.
  function clean(raw) {
    const by = new Map((raw && raw.tracks || []).map(t => [t && t.trackId, t]));
    if (!raw || isNaN(new Date(raw.generatedAt))) throw Error('This is not a PP6 boards file.');
    return { generatedAt: new Date(raw.generatedAt).toISOString(), tracks: maps.map(m => {
      const t = by.get(m.id);
      if (!t || !Array.isArray(t.entries)) throw Error('The file has no board for ' + m.name + '.');
      return { trackId: m.id, entries: t.entries.filter(e => e && typeof e.userId === 'string' && e.frames > 0).map(e => ({ userId: e.userId, nickname: String(e.nickname || 'Anonymous'), frames: +e.frames, countryCode: e.countryCode || null })) };
    }) };
  }

  function compute() {
    prep = K.prepare(snap, maps, K.PP6);
    ordered = prep.boards.map(b => b.map);
    tables = { PP6: K.rankPrepared(prep, K.PP6), PP5: K.rank(snap, ordered, K.PP5) };
    picked = picked && tables.PP6.players.some(p => p.userId === picked) ? picked : tables.PP6.players[0].userId;
    draw();
  }

  function draw() {
    const t = tables.PP6;
    $('when').textContent = day(snap.generatedAt);
    $('counts').textContent = num(t.players.length) + ' players · 75 maps';
    $('foot').textContent = 'Snapshot ' + snap.generatedAt.slice(0, 10);
    $('reset').hidden = $('save').hidden = snap === builtIn;
    const chosen = $('wm').value;
    $('wm').innerHTML = ordered.map(m => `<option value="${m.id}">#${m.order} ${esc(m.name)}</option>`).join('');
    if (chosen) $('wm').value = chosen;
    const names = t.merged.map(id => t.players.find(p => p.userId === id)).filter(Boolean).map(p => p.name);
    $('merged').textContent = names.join(', ') || 'none';
    $('stairs').innerHTML = prep.boards.map(b => { const w = t.weights.get(b.map.id); return `<button data-map="${b.map.order}" style="height:${w ? w.weight / 2.08 * 100 : 2}%" aria-label="#${b.map.order} ${esc(b.map.name)}, weight ${w ? w.weight.toFixed(2) : 0}"></button>`; }).join('');
    $('podium').innerHTML = t.players.slice(0, 3).map((p, i) => `<button data-player="${p.userId}"><i>${i + 1}</i><strong>${who(p)}</strong><b>${p.rating.toFixed(0)} <small>KTI</small></b><span>${p.clears} of 75 clears · ${p.records} best runs · hardest #${p.hardest}</span></button>`).join('');
    drawMaps(); drawRows(); drawCoach();
  }

  function drawRows() {
    const t = tables[eq], other = new Map(tables[eq === 'PP6' ? 'PP5' : 'PP6'].players.map(p => [p.userId, p.rank]));
    const q = $('q').value.trim().toLowerCase(), list = q ? t.players.filter(p => p.name.toLowerCase().includes(q)) : t.players;
    const pages = Math.max(1, Math.ceil(list.length / SIZE)); page = Math.min(page, pages);
    $('other-col').textContent = eq === 'PP6' ? 'Old rank' : 'New rank';
    $('summary').innerHTML = `<span><b>${num(t.players.length)}</b> players</span><span><b>75</b> maps</span><span><b>${num(t.runs)}</b> finishes</span><span>${eq === 'PP6' ? 'PP6 equations' : 'Original PP5 equations on PP6 results'}</span>`;
    $('rows').innerHTML = list.slice((page - 1) * SIZE, page * SIZE).map(p => `<button class="row" data-player="${p.userId}"><span class="n">${p.rank}</span><strong>${who(p)}</strong><span>#${p.hardest} ${esc(ordered[p.hardest - 1].name)}</span><span>${p.clears} clears · ${p.records} best · avg #${p.avgPlace.toFixed(1)}</span><em>${other.has(p.userId) ? '#' + other.get(p.userId) : '–'}</em><span class="k r">${p.rating.toFixed(0)}</span></button>`).join('') || '<p class="empty">No player matches that search.</p>';
    $('page').textContent = `Page ${page} of ${pages}`; $('prev').disabled = page === 1; $('next').disabled = page === pages;
  }

  function drawMaps() {
    const t = tables.PP6;
    $('mrows').innerHTML = prep.boards.map(b => {
      const w = t.weights.get(b.map.id), s = w ? K.scoreBoard(b.runs, w.weight, K.PP6) : [], f = x => x === undefined ? '–' : x.toFixed(1);
      return `<tr><td>${b.map.order}</td><td><button data-map="${b.map.order}">${esc(b.map.name)}</button></td><td>${esc(b.map.author)}</td><td class="r">${b.runs.length}</td><td>${b.runs[0] ? time(b.runs[0].frames) + ' ' + esc(b.runs[0].name) : '–'}</td><td class="r">${w ? w.weight.toFixed(2) : '–'}×</td><td class="r">${f(s[0])}</td><td class="r">${f(s[4])}</td><td class="r">${f(s[s.length - 1])}</td></tr>`;
    }).join('');
  }

  function openPlayer(id) {
    const p = tables[eq].players.find(x => x.userId === id); if (!p) return;
    const top = n => p.runs.filter(r => r.rank <= n).length;
    $('dbody').innerHTML = `<p class="eye">Rank ${p.rank} · ${eq} equations</p><h2>${who(p)}</h2><p class="big">${p.rating.toFixed(0)}<small>KTI</small></p>
      <div class="facts">${[[p.clears + ' / 75', 'maps cleared'], ['#' + p.hardest, 'hardest clear'], [p.records, 'best runs'], ['#' + p.avgPlace.toFixed(1), 'average place'], [top(3), 'top-three runs'], [top(10), 'top-ten runs']].map(f => `<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</div>
      <button class="buy" data-coach="${p.userId}">Find the best next map</button>
      <table><thead><tr><th>Map</th><th class="r">Time</th><th class="r">Weight</th><th class="r">Place</th><th class="r">Points</th></tr></thead><tbody>${p.runs.map(r => `<tr><td>#${r.map.order} ${esc(r.map.name)}</td><td class="r">${time(r.frames)}</td><td class="r">${r.weight.toFixed(2)}×</td><td class="r">#${r.rank}</td><td class="r"><b>${r.score.toFixed(1)}</b></td></tr>`).join('')}</tbody></table>`;
    show($('dlg'));
  }

  function openMap(order) {
    const b = prep.boards[order - 1], w = tables.PP6.weights.get(b.map.id), s = w ? K.scoreBoard(b.runs, w.weight, K.PP6) : [];
    $('dbody').innerHTML = `<p class="eye">Map #${order} of 75 · by ${esc(b.map.author)}</p><h2>${esc(b.map.name)}</h2><p>${b.runs.length} finishers${w ? ` · weight ${w.weight.toFixed(2)}×` : ''}</p>
      <table><thead><tr><th>Place</th><th>Player</th><th class="r">Time</th><th class="r">Points</th></tr></thead><tbody>${b.runs.map((r, i) => `<tr><td>#${i + 1}</td><td>${who(r)}</td><td class="r">${time(r.frames)}</td><td class="r"><b>${s[i].toFixed(1)}</b></td></tr>`).join('')}</tbody></table>`;
    show($('dlg'));
  }
  const show = d => { if (!d.open) d.showModal(); d.scrollTop = 0; };

  let coachFor = null;
  function drawCoach() {
    if ($('v-coach').hidden) return;
    const key = picked + snap.generatedAt; if (coachFor === key) return; coachFor = key;
    const c = K.coach(prep, K.PP6, tables.PP6, picked), t = c.tips[0], m = c.me;
    const step = x => x.first ? 'first clear' : `#${x.from} → #${x.target}`;
    $('coach-out').innerHTML = `<div class="strip">${[['Player', who(m)], ['Level', c.level], ['Skillset', c.profile], ['Hardest clear', '#' + m.hardest + ' ' + esc(ordered[m.hardest - 1].name)]].map(x => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>` + (!t ? '<div class="best"><p>No map would raise this rating.</p></div>' :
      `<div class="best"><div><p class="eye">Best next target · now rank ${m.rank}</p><h3>${esc(t.map.name)}</h3><p>Map #${t.map.order}, ${t.first ? 'first clear' : 'time improvement'}.</p><p>${t.first ? 'Any valid finish counts here. The time matters less than getting to the end.' : `Moving from #${t.from} to about #${t.target} improves your placement and can open a bigger gap to the next finisher.`}</p></div>
      <div class="cells"><div><b>${t.first ? 'New' : '#' + t.from}</b><span>current place</span></div><div><b>${t.first ? 'Finish' : '#' + t.target}</b><span>target</span></div><div><b>${t.first ? 'Any time' : time(t.frames)}</b><span>target time</span></div><div><b>+${(t.rating - m.rating).toFixed(1)}</b><span>KTI${t.places ? `, up ${t.places} place${t.places > 1 ? 's' : ''}` : ''}</span></div></div></div>
      <div class="alts">${c.tips.slice(1).map((x, i) => `<div><span>${i + 2}</span><span><b>${esc(x.map.name)}</b><small>Map #${x.map.order} · ${step(x)}${x.first ? '' : ' · ' + time(x.frames)}</small></span><b>+${(x.rating - m.rating).toFixed(1)}</b></div>`).join('')}</div>`);
    $('wo').textContent = '';
  }
  function choose(id) { picked = id; $('cq').value = ''; $('sugg').innerHTML = ''; drawCoach(); }

  function parseTime(s) {
    const m = s.trim().replace(',', '.').match(/^(?:(\d+):)?(\d+(?:\.\d+)?)s?$/);
    return m ? Math.round(((+m[1] || 0) * 60 + +m[2]) * 1000) : 0;
  }

  const VIEWS = ['rankings', 'coach', 'maps', 'methodology'];
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'rankings';
    VIEWS.forEach(x => { $('v-' + x).hidden = x !== v; const a = document.querySelector(`nav a[href="#${x}"]`); x === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    scrollTo(0, 0); drawCoach();
  }

  const copy = async (text, btn) => { const was = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Copy was blocked'; } setTimeout(() => { btn.textContent = was; }, 1800); };

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.player) openPlayer(b.dataset.player);
    else if (b.dataset.map) openMap(+b.dataset.map);
    else if (b.dataset.coach) { $('dlg').close(); choose(b.dataset.coach); location.hash = 'coach'; }
    else if (b.dataset.pick) choose(b.dataset.pick);
    else if (b.classList.contains('x')) b.closest('dialog').close();
    else if (b.dataset.eq) { eq = b.dataset.eq; document.querySelectorAll('[data-eq]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawRows(); }
  });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('mousedown', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
  const label = e => { const b = e.target.closest('[data-map]'); if (b) $('stair-note').textContent = b.getAttribute('aria-label') + ', ' + prep.boards[b.dataset.map - 1].runs.length + ' finishers'; };
  $('stairs').addEventListener('pointerover', label); $('stairs').addEventListener('focusin', label);
  $('q').addEventListener('input', () => { page = 1; drawRows(); });
  $('prev').onclick = () => { page--; drawRows(); }; $('next').onclick = () => { page++; drawRows(); };
  $('cq').addEventListener('input', () => { const q = $('cq').value.trim().toLowerCase(); $('sugg').innerHTML = q ? tables.PP6.players.filter(p => p.name.toLowerCase().includes(q)).slice(0, 8).map(p => `<button type="button" data-pick="${p.userId}">#${p.rank} <b>${who(p)}</b></button>`).join('') : ''; });
  $('what').addEventListener('submit', e => {
    e.preventDefault();
    const ms = parseTime($('wt').value); if (!ms) { $('wo').textContent = 'Enter a time such as 0:31.500 or 31.5.'; return; }
    const id = $('wm').value, me = tables.PP6.players.find(p => p.userId === picked), a = K.withRun(prep, K.PP6, picked, id, ms).players.find(p => p.userId === picked), r = a.runs.find(x => x.map.id === id), d = a.rating - me.rating;
    $('wo').textContent = `${me.name}: #${r.rank} on ${r.map.name} for ${r.score.toFixed(1)} points. KTI ${me.rating.toFixed(1)} → ${a.rating.toFixed(1)} (${d >= 0 ? '+' : ''}${d.toFixed(1)}), overall rank ${me.rank} → ${a.rank}.`;
  });
  $('copy').onclick = () => copy(JSON.stringify({ generatedAt: snap.generatedAt, equations: K[eq], rankings: tables[eq].players.map(p => ({ rank: p.rank, userId: p.userId, name: p.name, country: p.country, rating: +p.rating.toFixed(1), power: +p.power.toFixed(2), clears: p.clears, bestRuns: p.records, hardestClear: p.hardest, averagePlace: +p.avgPlace.toFixed(2), runs: p.runs.map(r => ({ map: r.map.order, name: r.map.name, rank: r.rank, timeMs: r.frames, points: +r.score.toFixed(2) })) })) }, null, 1), $('copy'));
  $('open-update').onclick = () => show($('upd'));
  // Takes a snapshot from the bookmark or a file; throws with a readable message if it is not usable.
  function take(raw) {
    snap = clean(raw); compute();
    let kept = true; try { localStorage.setItem(KEY, JSON.stringify(snap)); } catch { kept = false; }
    $('umsg').textContent = `Updated: ${num(tables.PP6.runs)} finishes as of ${day(snap.generatedAt)}.${kept ? '' : ' This browser could not store it, so it lasts until you reload.'}`;
  }
  $('file').addEventListener('change', async () => {
    const f = $('file').files[0]; if (!f) return;
    try { take(JSON.parse(await f.text())); }
    catch (err) { $('umsg').textContent = err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message; }
    $('file').value = '';
  });

  const GAME = 'https://app-polytrack.kodub.com', here = /^(hiksipt\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname);
  $('upd-here').hidden = !here; $('upd-away').hidden = here;
  $('mark').href = window.PP6_BOOKMARK(maps.map(m => m.id), location.origin + location.pathname);
  $('mark').addEventListener('click', e => { e.preventDefault(); $('mark-note').textContent = 'Drag it to the bookmarks bar, then click it on the PolyTrack tab.'; });
  $('open-game').onclick = () => { $('umsg').textContent = window.open(GAME + '/0.6.3/#pp6-update', '_blank') ? 'Reading the times on the PolyTrack tab. If nothing happens there, the updater script is not installed or is switched off.' : 'Your browser blocked the new tab. Allow pop-ups for this site and try again.'; };
  addEventListener('message', e => {
    if (e.origin !== GAME || !e.data || e.data.type !== 'pp6-boards') return;
    show($('upd'));
    try { take(e.data.boards); e.source.postMessage({ type: 'pp6-done' }, GAME); } catch (err) { $('umsg').textContent = err.message; }
  });
  // Opened by the bookmark itself: tell it this page is ready for the data.
  if (here && window.opener) window.opener.postMessage({ type: 'pp6-ready' }, GAME);
  $('save').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(snap)], { type: 'application/json' })); a.href = u; a.download = 'pp6-boards.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  $('reset').onclick = () => { try { localStorage.removeItem(KEY); } catch {} snap = builtIn; compute(); $('umsg').textContent = 'Showing the built-in snapshot.'; };
  addEventListener('hashchange', route);

  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.generatedAt > builtIn.generatedAt) snap = clean(s); } catch {}
  compute(); route();
}
