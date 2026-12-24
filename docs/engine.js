// Kacky PTI engine. Pure functions, used by the page and by the Node tests.
(function (root) {
  // The Poliest Poly 5 constants, unchanged from the original site.
  const PP5 = {
    label: 'PP5', orderBlend: .72, floor: .16, ceiling: 2.08, exponent: .74,
    completion: .35, placement: .31, separation: .34, placePower: 1.34, marginScale: 52.65,
    recordBonus: .113, portfolio: 36, decay: .971, minClears: 5,
    orderByFinishes: false, mergeNames: false
  };
  // Poliest Poly 6: 75 maps, tighter boards, and maps ordered by how many players finished them.
  const PP6 = Object.assign({}, PP5, {
    label: 'PP6', marginScale: 61, portfolio: 54, decay: .9808, minClears: 8,
    orderByFinishes: true, mergeNames: true
  });

  const ZEPTJAN = 'be1e557a67ebf0c1823349a8b4b037fdcca6edc7cf1abeb491322e71fbf2778a';
  const TVIRTY = 'e578b94eeedd9874dbc3c6d959cc39628df19f3f5067e549fd06dc5d888521a5';
  // Alternate accounts already merged on the original site (built in, or in its admin list).
  const ALTS = new Map([
    ['4ea6de5a49b87f48fd2cb9f4e883d8bbe4ba69b122abcb0afdc67ab721579d79', '96a5d7b5b46a2c2d1f1bd98c0cb38fd8918e2b6abb78fda23fd10b3b186064ad'],
    ['a3c199fbe13e8648520d4f026e051ef55fff41935ef7d9bdc9d0b8ded4fd3681', '12eb840a30162603b2dbf1f7db7dbad003d8a05d19682b4edc34f55f0b1c2d2e'],
    ['ec83370cd7d30388497c8ecfa9874a01a09ac50ed0e869ffd61884430b681cf0', ZEPTJAN],
    ['7210a3406a9611c59a62df151f7fae3f9ef6390fff679096f4342260ed58e973', ZEPTJAN],
    ['442195edba084d3320b9f76b17542b787896081e13444bf9d6a4ffd15010584f', ZEPTJAN],
    ['51c74b31f01660909dcdfe9becaac42018ae74f3b9bff28cd50b30f38dc52937', 'fbfaa552d04f8096d7b94b780f14264b451b2f720a54ad7a0861cb32c8cfbbf4'],
    ['4fec09f2a7f31f657e7d187146389e427b824506902195b24c06912bad619e38', TVIRTY],
    ['f92d9d14695ecf4a9db178047f2f497dded29b8d9cfa294b179a0c139390d035', TVIRTY]
  ]);
  const REMOVED = new Set([
    'af1058087750b3f541e854abf41d3d7e322c071cc206f961c6b7d86e9c425ef3',
    'b706875c6a3dc07ccb3e961b52adf9592311134ca1e4ef6173d872fda528aff6',
    '95c6c8952ab24c6d02c1704c1fce133299a10832b551e0a4fb5b1be73b1738c9'
  ]);

  const excluded = (id, name) => REMOVED.has(id)
    || /(?:^|[^a-z0-9])(?:tas|bf)(?:$|[^a-z0-9])/i.test(name)
    || name.normalize('NFKD').toLowerCase().includes('missonance');
  const nameKey = n => n.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  // Resolves accounts and builds one clean, sorted board per map.
  function prepare(snapshot, maps, cfg) {
    const order = new Map(maps.map(m => [m.id, m]));
    const clears = new Map(), byName = new Map();
    const canon = id => ALTS.get(id) || id;
    for (const t of snapshot.tracks) for (const e of t.entries) {
      if (!order.has(t.trackId) || !(e.frames > 0) || excluded(e.userId, e.nickname)) continue;
      const id = canon(e.userId), k = nameKey(e.nickname);
      clears.set(id, (clears.get(id) || 0) + 1);
      if (cfg.mergeNames && k.length >= 6 && k !== 'anonymous') {
        if (!byName.has(k)) byName.set(k, new Set());
        byName.get(k).add(id);
      }
    }
    // Accounts that share one distinctive name become the account with the most clears.
    const same = new Map(), merged = [];
    for (const ids of byName.values()) if (ids.size > 1) {
      const list = [...ids].sort((a, b) => clears.get(b) - clears.get(a) || (a < b ? -1 : 1));
      list.slice(1).forEach(id => { if (!same.has(id) && !same.has(list[0])) same.set(id, list[0]); });
      merged.push(list[0]);
    }
    const names = new Map();
    const boards = [];
    for (const t of snapshot.tracks) {
      const map = order.get(t.trackId);
      if (!map) continue;
      const best = new Map();
      for (const e of t.entries) {
        if (!(e.frames > 0) || excluded(e.userId, e.nickname)) continue;
        let id = canon(e.userId); id = same.get(id) || id;
        const run = { userId: id, name: e.nickname || 'Anonymous', country: e.countryCode || null, frames: e.frames };
        if (id === e.userId || !names.has(id)) names.set(id, run);
        const old = best.get(id);
        if (!old || run.frames < old.frames) best.set(id, run);
      }
      boards.push({ map, runs: [...best.values()].sort((a, b) => a.frames - b.frames) });
    }
    boards.sort((a, b) => (cfg.orderByFinishes ? b.runs.length - a.runs.length : 0) || a.map.order - b.map.order);
    // Most finishes is #1. The supplied order only decides which tied map is listed first.
    if (cfg.orderByFinishes) boards.forEach((b, i) => { b.map = { ...b.map, order: i + 1 }; });
    return { boards, names, merged, mapCount: maps.length };
  }

  function mapWeights(boards, mapCount, cfg) {
    const live = boards.filter(b => b.runs.length);
    const logs = live.map(b => Math.log(b.runs.length));
    const lo = Math.min(...logs), hi = Math.max(...logs), out = new Map();
    live.forEach((b, i) => {
      // Tied maps share the middle of the positions they cover, so they weigh the same.
      const at = cfg.orderByFinishes
        ? live.reduce((s, x) => s + (x.runs.length > b.runs.length ? 1 : x !== b && x.runs.length === b.runs.length ? .5 : 0), 0)
        : b.map.order - 1;
      const place = at / Math.max(1, mapCount - 1);
      const scarcity = (hi - logs[i]) / Math.max(.001, hi - lo);
      const difficulty = cfg.orderBlend * place + (1 - cfg.orderBlend) * scarcity;
      out.set(b.map.id, { difficulty, weight: cfg.floor + (cfg.ceiling - cfg.floor) * difficulty ** cfg.exponent });
    });
    return out;
  }

  function scoreBoard(runs, weight, cfg) {
    const s = runs.map((r, i) => {
      const next = runs[i + 1];
      const gap = next ? Math.max(0, (next.frames - r.frames) / r.frames) : 0;
      const place = 100 / (i + 1) ** cfg.placePower;
      const sep = 100 * (1 - Math.exp(-cfg.marginScale * gap));
      return weight * (i ? 1 : 1 + cfg.recordBonus) * (cfg.completion * 100 + cfg.placement * place + cfg.separation * sep);
    });
    for (let i = s.length - 2; i >= 0; i--) s[i] = Math.max(s[i], s[i + 1]);
    return s;
  }

  function rankPrepared(p, cfg) {
    const weights = mapWeights(p.boards, p.mapCount, cfg), by = new Map();
    let runs = 0;
    for (const b of p.boards) {
      if (!b.runs.length) continue;
      const w = weights.get(b.map.id).weight;
      scoreBoard(b.runs, w, cfg).forEach((score, i) => {
        const r = b.runs[i];
        if (!by.has(r.userId)) by.set(r.userId, []);
        by.get(r.userId).push({ map: b.map, rank: i + 1, frames: r.frames, weight: w, score });
        runs++;
      });
    }
    const list = [...by].map(([userId, all]) => {
      all.sort((a, b) => b.score - a.score);
      const who = p.names.get(userId);
      return {
        userId, name: who.name, country: who.country, runs: all, clears: all.length,
        power: all.slice(0, cfg.portfolio).reduce((s, r, i) => s + r.score * cfg.decay ** i, 0),
        records: all.filter(r => r.rank === 1).length,
        hardest: Math.max(...all.map(r => r.map.order)),
        avgPlace: all.reduce((s, r) => s + r.rank, 0) / all.length
      };
    }).sort((a, b) => b.power - a.power);
    const field = list.filter(x => x.clears >= cfg.minClears).map(x => x.power);
    const mean = field.reduce((a, b) => a + b, 0) / Math.max(1, field.length);
    const sd = Math.max(.001, Math.sqrt(field.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, field.length)));
    list.forEach((x, i) => { x.rank = i + 1; x.rating = Math.max(0, 1000 + 300 * (x.power - mean) / sd); });
    return { players: list, runs, weights, boards: p.boards, merged: p.merged };
  }

  const rank = (snapshot, maps, cfg) => rankPrepared(prepare(snapshot, maps, cfg), cfg);

  // Re-ranks everything as if this player had set this time on this map.
  function withRun(p, cfg, userId, mapId, frames) {
    const boards = p.boards.map(b => b.map.id !== mapId ? b : {
      map: b.map,
      runs: b.runs.filter(r => r.userId !== userId).concat({ userId, frames }).sort((x, y) => x.frames - y.frames)
    });
    return rankPrepared({ ...p, boards }, cfg);
  }

  function coach(p, cfg, table, userId) {
    const me = table.players.find(x => x.userId === userId);
    if (!me) return null;
    const total = p.mapCount, k = total / 50, mine = new Map(me.runs.map(r => [r.map.id, r]));
    const pct = p.boards.filter(b => mine.has(b.map.id)).map(b => mine.get(b.map.id).rank / b.runs.length).sort((a, b) => a - b);
    const mid = pct.length ? (pct[(pct.length - 1) >> 1] + pct[pct.length >> 1]) / 2 : 1;
    const tips = [];
    for (const b of p.boards) {
      const run = mine.get(b.map.id);
      if (!b.runs.length || (run && run.rank === 1)) continue;
      let target, frames, chance;
      if (run) {
        const step = Math.max(1, Math.ceil(run.rank * .28));
        target = Math.max(1, run.rank - step);
        frames = Math.max(1, b.runs[target - 1].frames - 1);
        chance = .78 + .22 * Math.min(1, step / 4);
      } else {
        target = b.runs.length + 1;
        frames = b.runs[b.runs.length - 1].frames + 1;
        const beyond = Math.max(0, b.map.order - me.hardest);
        chance = Math.exp(-.52 / k * Math.max(0, beyond - 1)) * Math.max(.55, 1.15 - mid * .35);
      }
      const after = withRun(p, cfg, userId, b.map.id, frames).players.find(x => x.userId === userId);
      const gain = after.power - me.power;
      if (gain <= .01) continue;
      tips.push({ map: b.map, from: run ? run.rank : null, target, frames, first: !run, gain, rating: after.rating, overall: after.rank, places: Math.max(0, me.rank - after.rank), priority: gain * chance * (run ? 1 : 1.18) });
    }
    const h = me.hardest / k;
    return {
      me, tips: tips.sort((a, b) => b.priority - a.priority).slice(0, 10),
      level: h >= 48 ? 'Final-tier' : h >= 40 ? 'Master' : h >= 28 ? 'Advanced' : h >= 15 ? 'Established' : 'Developing',
      profile: me.clears / total >= .86 ? 'Completion specialist' : me.records >= Math.round(3 * k) ? 'Separation hunter' : me.avgPlace <= 7 ? 'Precision specialist' : 'Progression specialist'
    };
  }

  root.KTI = { PP5, PP6, prepare, rankPrepared, rank, withRun, coach, scoreBoard };
})(typeof window === 'undefined' ? globalThis : window);
