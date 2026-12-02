// Your own puzzle history, kept on this device in IndexedDB (database 'puzz'). Nothing leaves the device and
// there are no accounts. Best-effort: if IndexedDB isn't available (some private windows), the games carry on
// exactly as before.
//   solves: each finished daily, one row: the game, the day, seconds taken, your Puzz streak at the time and a
//           little per-game `meta` ({ steps: 4 }, { peeks: 1 }...). Finish screens and the home page read it.
//   days:   which Puzz dailies were finished on each day, copied from the streak cookie (which only keeps 42
//           days) so the history isn't lost, plus { day: 'best', puzz } for the best streak it has seen.
//   log:    everything else, for a year-end look back: a row per page visit; a row when a puzzle is started
//           and when it's finished, in any mode (daily, endless, revealed, given up), with that game's
//           details; and small per-game events (each word tried in Joannagrams).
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

  // Any finish, in any mode, for the look back. `text` is the game's share text: it names the puzzle and the
  // result, so a finished game shown again after a reload isn't counted twice. `info` is { mode, ... }.
  async function finish(game, text, info = {}) {
    const key = `f:${game}:${info.mode || ''}:${info.id || ''}:${text || ''}`;
    try {
      const had = await run('readonly', s => s.get(key), 'log');
      if (!had) await run('readwrite', s => s.put(Object.assign({ key, kind: 'finish', game, day: DAY, at: Date.now() }, info)), 'log');
    } catch (e) {}
  }
  // A puzzle started: the first move on it. `info` is { mode, id }; once per puzzle, so endless puzzles
  // started but never finished show up too.
  function start(game, info = {}) {
    const key = `s:${game}:${info.mode || ''}:${info.id || ''}`;
    run('readonly', s => s.get(key), 'log').then(had => had ||
      run('readwrite', s => s.put(Object.assign({ key, kind: 'start', game, day: DAY, at: Date.now() }, info)), 'log')).catch(() => {});
  }
  // Anything else worth counting: { mode, ... } plus whatever the game passes.
  function event(game, kind, data = {}) {
    const at = Date.now();
    run('readwrite', s => s.put(Object.assign({ key: `e:${at}:${Math.random().toString(36).slice(2, 7)}`, kind, game, day: DAY, at }, data)), 'log').catch(() => {});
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
  // A row per page visit: which page, when, and whether it was a daily or a #seed (endless, free play).
  function visit() {
    const page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
    run('readwrite', s => s.put({ key: `v:${Date.now()}:${page}`, kind: 'visit', page, day: DAY, at: Date.now(), seed: location.hash.length > 1 ? 1 : 0 }), 'log').catch(() => {});
  }
  const later = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  if (typeof indexedDB !== 'undefined') later(() => { visit(); keepDays(); });

  const days = () => run('readonly', s => s.getAll(), 'days').catch(() => []);
  const log = () => run('readonly', s => s.getAll(), 'log').catch(() => []);
  window.PuzzStats = { solve, all, summary, line, DAY, finish, start, event, days, log };
})();
