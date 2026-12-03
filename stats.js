// Your own puzzle history, kept on this device in IndexedDB (database 'puzz'). Nothing leaves the device and
// there are no accounts. Best-effort: if IndexedDB isn't available (some private windows), the games carry on
// exactly as before.
//   solves: each finished daily, one row: the game, the day, seconds taken, your Puzz streak at the time and a
//           little per-game `meta` ({ steps: 4 }, { peeks: 1 }...). Finish screens and the home page read it.
//   days:   which Puzz dailies were finished on each day, copied from the streak cookie (which only keeps 42
//           days) so the history isn't lost, plus { day: 'best', puzz } for the best streak it has seen.
//   log:    running totals for a year-end look back, one row per game per day (key `d:<day>:<game>`, plus
//           `d:<day>:_` for page visits), however much is played: puzzles started and finished in each mode,
//           time, best time, hour of day, each game's own tallies summed, Joannagrams words. So it stays
//           small: a few KB a day even at a hundred endless puzzles.
(function () {
  const d = new Date(), DAY = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let db;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('puzz', 2);
    r.onupgradeneeded = () => {
      const x = r.result, has = n => x.objectStoreNames.contains(n);
      if (!has('solves')) x.createObjectStore('solves', { keyPath: 'key' });
      if (!has('days')) x.createObjectStore('days', { keyPath: 'day' });
      if (!has('log')) x.createObjectStore('log', { keyPath: 'key' });
    };
    // another tab opening a newer version: step aside so it can upgrade
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
    r.onerror = () => rej(r.error);
  }));
  const run = async (mode, fn, store = 'solves') => {
    const x = await open();
    return new Promise((res, rej) => {
      const t = x.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req.result); t.onerror = () => rej(t.error);
    });
  };
  // Every solve on this device, oldest first.
  const all = () => run('readonly', s => s.getAll()).catch(() => []);

  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // { solved, best, median } for one game's rows; best and median only when the game is timed.
  function summary(rows) {
    const t = rows.map(r => r.seconds).filter(Number.isFinite).sort((a, b) => a - b);
    return { solved: rows.length, best: t.length ? t[0] : null, median: t.length ? t[(t.length - 1) >> 1] : null };
  }
  // e.g. "12 solved · best 0:58 · median 1:40"
  function line(s) {
    if (!s || !s.solved) return '';
    const bits = [`${s.solved.toLocaleString()} solved`];
    if (s.best != null) bits.push(`best ${mmss(s.best)}`);
    if (s.median != null && s.solved > 2) bits.push(`median ${mmss(s.median)}`);
    return bits.join(' · ');
  }

  // Today's daily finished. `el` is the finish panel: a line of your totals for this game is added to it.
  async function solve(game, { seconds, meta } = {}, el) {
    const key = `${DAY}:${game}`;
    try {
      const had = await run('readonly', s => s.get(key));
      if (!had) await run('readwrite', s => s.put({ key, day: DAY, game, at: Date.now(),
        seconds: Number.isFinite(seconds) ? Math.round(seconds) : null,
        streak: window.Kitchen ? Kitchen.streak('puzz').current : null, meta: meta || {} }));
    } catch (e) { return; }
    if (!el) return;
    const text = line(summary((await all()).filter(r => r.game === game)));
    if (!text || !el.isConnected) return;
    let p = el.querySelector('.puzz-stats');
    if (!p) { p = document.createElement('p'); p.className = 'puzz-stats sub'; el.append(p); }
    p.textContent = `Your record on this device: ${text}.`;
  }

  // ---- The day's running totals ----
  // A day row for one game looks like:
  //   { key, kind: 'day', day, game,
  //     started: { daily: 1, endless: 40 }, finished: {...}, revealed: {...},   // puzzles, by mode
  //     secs: {...}, timed: {...}, best: {...},   // total seconds, how many were timed, quickest, by mode
  //     hours: { 21: 30, 22: 11 },                // finishes by hour of day
  //     sum: { words: 900, track: 40 },           // numbers the game passes with a finish, added up
  //     by: { size: { 3: 30, 4: 10 }, theme: {...} },   // kinds of puzzle played, counted
  //     c: { note: 120, undo: 9 },                // the game's own tallies, added up
  //     firsts: { 4: 12 }, stars: { 12: 3 },      // Shadowbox opening piece; where the Joannagrams ★ word fell
  //     words: { found, bonus, again, miss, longest, misses: { nite: 4 } },   // Joannagrams, misses capped at 30
  //     seen: [...] }                             // short hashes of today's finishes, so a re-shown one isn't recounted
  // Page visits go in `d:<day>:_` as { pages: { index: 3, shadowbox: 2 } }.
  const SKIP = new Set(['key', 'kind', 'game', 'day', 'at', 'mode', 'id', 'revealed', 'seconds', 'c']);
  const CAT = new Set(['size', 'len', 'hexes', 'theme', 'level', 'won', 'square', 'tries', 'shown']);
  const NOTC = new Set(['t0', 'first', 'lastP', 'len', 'star']);
  const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const obj = (o, k) => o[k] || (o[k] = {});
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  // Add one happening to a day row. Returns false if it was already counted.
  function apply(row, ev) {
    const m = ev.mode || '';
    if (ev.t === 'visit') { inc(obj(row, 'pages'), ev.page); return; }
    if (ev.t === 'start') { inc(obj(row, 'started'), m); return; }
    if (ev.t === 'word') {
      const W = obj(row, 'words'); inc(W, ev.r);
      if (ev.r === 'found' && ev.w && ev.w.length > (W.longest || '').length) W.longest = ev.w;
      if (ev.r === 'miss' && ev.w) { const M = obj(W, 'misses'); if (M[ev.w] || Object.keys(M).length < 30) inc(M, ev.w); }
      return;
    }
    if (ev.t !== 'finish') { inc(obj(row, 'events'), ev.t); return; }
    if (ev.seen) { const s = row.seen || (row.seen = []); if (s.includes(ev.seen)) return false; s.push(ev.seen); if (s.length > 200) s.shift(); }
    const i = ev.info || {};
    if (i.revealed) { inc(obj(row, 'revealed'), m); return; }
    inc(obj(row, 'finished'), m);
    if (Number.isFinite(i.seconds)) {
      const t = Math.round(i.seconds), B = obj(row, 'best');
      inc(obj(row, 'secs'), m, t); inc(obj(row, 'timed'), m); if (!(B[m] <= t)) B[m] = t;
    }
    inc(obj(row, 'hours'), new Date(ev.at).getHours());
    for (const [k, v] of Object.entries(i)) {
      if (SKIP.has(k) || v == null) continue;
      if (CAT.has(k) || typeof v === 'string') inc(obj(obj(row, 'by'), k), v);
      else if (typeof v === 'number') inc(obj(row, 'sum'), k, v);
    }
    const c = i.c || {};
    for (const [k, v] of Object.entries(c)) if (!NOTC.has(k) && typeof v === 'number') inc(obj(row, 'c'), k, v);
    if (c.first != null) inc(obj(row, 'firsts'), c.first);
    if (c.star) inc(obj(row, 'stars'), c.star);
  }
  // Read today's row for `game`, add `ev`, write it back, all in one transaction.
  function add(game, ev, day = DAY) {
    const key = `d:${day}:${game}`;
    return run('readwrite', s => {
      const g = s.get(key);
      g.onsuccess = () => { const row = g.result || { key, kind: 'day', day, game }; if (apply(row, ev) !== false) s.put(row); };
      return g;
    }, 'log').catch(() => {});
  }

  // Any finish, in any mode. `text` is the game's share text: it names the puzzle and the result, so a
  // finished game shown again after a reload isn't counted twice. `info` is { mode, ... }.
  function finish(game, text, info = {}) {
    return add(game, { t: 'finish', at: Date.now(), mode: info.mode, info, seen: hash(`${info.mode || ''}:${info.id || ''}:${text || ''}`) });
  }
  // A puzzle started: the first move on it (the games only call this once per puzzle), so endless puzzles
  // started but never finished show up too.
  function start(game, info = {}) { add(game, { t: 'start', mode: info.mode }); }
  // Anything else worth counting. Joannagrams sends 'word' with { w, r: found|bonus|again|miss }.
  function event(game, kind, data = {}) { add(game, Object.assign({ t: kind }, data)); }

  // Earlier versions kept a row per start, finish, word and visit. Fold any of those into day rows, once.
  function fold() {
    return run('readwrite', s => {
      const g = s.getAll();
      g.onsuccess = () => {
        const rows = {}, old = g.result.filter(r => r.kind !== 'day');
        if (!old.length) return;
        g.result.forEach(r => { if (r.kind === 'day') rows[r.key] = r; });
        old.sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(r => {
          const game = r.kind === 'visit' ? '_' : r.game, key = `d:${r.day}:${game}`;
          const row = rows[key] || (rows[key] = { key, kind: 'day', day: r.day, game });
          if (r.kind === 'finish') apply(row, { t: 'finish', at: r.at, mode: r.mode, info: r, seen: hash(r.key.split(':').slice(2).join(':')) });
          else if (r.kind === 'start') apply(row, { t: 'start', mode: r.mode });
          else if (r.kind === 'visit') apply(row, { t: 'visit', page: r.page });
          else apply(row, Object.assign({}, r, { t: r.kind }));
          s.delete(r.key);
        });
        Object.values(rows).forEach(r => s.put(r));
      };
      return g;
    }, 'log').catch(() => {});
  }
  const PUZZ = ['hex', 'sb', 'jg', 'ws', 'hk', 'cl', 'st', 'sm', 'ta', 'la', 'ts', 'cf'];
  const ymd = t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  // Copy the streak cookie's last 42 days (and best streak) into 'days', adding to what's already there.
  async function keepDays() {
    if (!window.Kitchen) return;
    const got = [];
    for (let i = 0; i < 42; i++) {
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i), games = Kitchen.doneOn(t).filter(g => PUZZ.includes(g));
      if (games.length) got.push({ day: ymd(t), games });
    }
    const best = Kitchen.streak('puzz').best;
    try {
      const old = await run('readonly', s => s.getAll(), 'days'), by = {};
      old.forEach(r => by[r.day] = r);
      await run('readwrite', s => {
        got.forEach(r => { const o = by[r.day], games = o ? [...new Set(o.games.concat(r.games))] : r.games;
          if (!o || games.length !== o.games.length) s.put({ day: r.day, games }); });
        if (best > ((by.best && by.best.puzz) || 0)) s.put({ day: 'best', puzz: best });
        return s.count();
      }, 'days');
    } catch (e) {}
  }
  // Count a visit to this page today.
  function visit() {
    const page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
    add('_', { t: 'visit', page });
  }
  const later = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  if (typeof indexedDB !== 'undefined') later(() => { fold().then(visit); keepDays(); });

  const days = () => run('readonly', s => s.getAll(), 'days').catch(() => []);
  const log = () => run('readonly', s => s.getAll(), 'log').catch(() => []);
  window.PuzzStats = { solve, all, summary, line, DAY, finish, start, event, days, log };
})();
