// Your Puzz, Wrapped: a look back at everything played on this phone, worked out from the stats.js stores
// (PuzzStats.days(), .all() and .log()). Nothing is sent anywhere. Cards with nothing to say are left out.
//   ?demo        made-up numbers in the real stores' shapes (a keen player since late October)
//   ?demo=sparse made-up numbers for someone who's barely started
//   ?peek        the real numbers before the reveal time
(function () {
const REVEAL = window.PUZZ_WRAPPED_AT;   // wrapped-at.js
const Q = new URLSearchParams(location.search), DEMO = Q.get('demo'), PEEK = DEMO != null || Q.has('peek');

const GAMES = {hex:'Hexstitch',sb:'Shadowbox',jg:'Joannagrams',ws:'Whistlestop',ds:'Dungeon Scrawl',ts:'Typeset',st:'Strike',ta:'Tally',nw:'Numberweave',cf:'Clefdle'};
const COL = {sb:'--f1',hex:'--f3',jg:'--f0',ws:'--f2',ta:'--f1',cf:'--f0',st:'--f3',ts:'--f2',nw:'--f3',ds:'--f0'};
const col = g => `var(${COL[g]})`;
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayOf = s => new Date(s + 'T12:00');
const fmtDay = s => dayOf(s).toLocaleDateString(undefined, {day:'numeric', month:'short'});
const mmss = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const med = a => { const t = a.slice().sort((x,y) => x-y); return t[(t.length-1) >> 1]; };
const sum = (a, f) => a.reduce((s, r) => s + (f(r) || 0), 0);
const most = o => Object.entries(o || {}).filter(e => e[1] > 0).sort((a,b) => b[1]-a[1])[0];
const upTo = (list, v) => list.filter(x => v >= x[0]).pop();
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const $ = id => document.getElementById(id);

// ---------------------------------------------------------------------------------------------------
// Made-up data in the stores' real shapes, for trying the page out
// ---------------------------------------------------------------------------------------------------
function demo(kind) {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = w => { let t = Object.values(w).reduce((a,b) => a+b, 0), r = rnd()*t; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };
  const today = new Date(); today.setHours(0,0,0,0);
  const sparse = kind === 'sparse';
  const FROM = new Date(today); FROM.setDate(FROM.getDate() - (sparse ? 6 : 51));
  const LOG_FROM = new Date(today); LOG_FROM.setDate(LOG_FROM.getDate() - (sparse ? 99 : 9));
  const ROWS_FROM = new Date(today); ROWS_FROM.setDate(ROWS_FROM.getDate() - (sparse ? 6 : 15));
  const days = [], solves = [], rows = {};
  const row = (day, game) => rows[day+game] || (rows[day+game] = {key:`d:${day}:${game}`, kind:'day', day, game});
  const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const ob = (o, k) => o[k] || (o[k] = {});
  const BASE = {sb:190, hex:150, ws:240, ta:90, st:75, cf:110, nw:160};
  const finish = (r, mode, at, secs, info) => {
    inc(ob(r,'finished'), mode); inc(ob(r,'started'), mode); inc(ob(r,'hours'), new Date(at).getHours());
    if (secs != null) { inc(ob(r,'secs'), mode, secs); inc(ob(r,'timed'), mode); const B = ob(r,'best'); if (!(B[mode] <= secs)) B[mode] = secs; }
    for (const [k, v] of Object.entries(info)) {
      if (k === 'c') { for (const [ck, cv] of Object.entries(v)) { if (ck === 'first') inc(ob(r,'firsts'), cv); else if (ck === 'star') inc(ob(r,'stars'), cv); else inc(ob(r,'c'), ck, cv); } }
      else if (['size','hexes','theme','tries','square','len'].includes(k)) inc(ob(ob(r,'by'), k), v);
      else inc(ob(r,'sum'), k, v);
    }
  };
  const tally = g => {
    if (g === 'sb') { const n = rnd() < .25 ? 4 : 3; return {size:n, c:{note:Math.floor(rnd()*n*n*1.6), stamp:n*n+Math.floor(rnd()*3), undo:Math.floor(rnd()*rnd()*5), first:+pick({4:3,5:1,0:2,9:1,14:1})}}; }
    if (g === 'hex') { const hexes = rnd() < .3 ? 27 : 19, c = {single:0, pair:0, nope:Math.floor(rnd()*rnd()*4)}; for (let k = 0; k < hexes;) { if (rnd() < .3 && k < hexes-1) { c.pair++; k += 2; } else { c.single++; k++; } } for (let f = 0; f < 4; f++) c['fab'+f] = Math.floor(hexes/4 + (f===1?2:-1)*rnd()*2); return {hexes, c}; }
    if (g === 'ws') { const track = 14 + Math.floor(rnd()*14), back = Math.floor(rnd()*rnd()*12); return {track, tries:rnd() < .65 ? 1 : 2, theme:pick({stations:3,tunnels:2,repairs:2,mixed:1}), c:{lay:track+back, back}}; }
    if (g === 'jg') { const w = 24 + Math.floor(rnd()*14); return {words:w, square:1, c:{star:Math.ceil(w*(.2+rnd()*.5))}}; }
    return {};
  };
  let on = true;
  for (let d = new Date(FROM); d <= today; d.setDate(d.getDate()+1)) {
    on = on ? rnd() < .92 : rnd() < .5; if (!on) continue;
    const day = ymd(d), games = new Set();
    if (rnd() < .88) games.add('sb'); if (!sparse && rnd() < .85) games.add('jg'); if (!sparse && rnd() < .4) games.add('hex'); if (!sparse && rnd() < .35) games.add('ws');
    if (!sparse && rnd() < .12) games.add(pick({ta:3,cf:2,st:2,ts:1})); if (!games.size) games.add('sb');
    days.push({day, games:[...games]});
    const frac = (d - FROM) / (today - FROM || 1);
    for (const g of games) {
      const h = rnd() < .6 ? 21 + Math.floor(rnd()*3) : rnd() < .5 ? 7 + Math.floor(rnd()*2) : 12 + Math.floor(rnd()*2);
      const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, Math.floor(rnd()*60)).getTime();
      const seconds = BASE[g] ? Math.round(BASE[g]*(1-.35*frac)*(.6+rnd()*.8)) : null, t = tally(g);
      if (d >= ROWS_FROM) solves.push({key:`${day}:${g}`, day, game:g, at, seconds, meta:g==='jg'?{words:t.words,square:1}:{}});
      if (d >= LOG_FROM) { finish(row(day,g), 'daily', at, seconds, t); inc(ob(row(day,'_'),'pages'), g); }
    }
    if (d >= LOG_FROM) {
      const e = Math.floor(rnd()*7);
      for (let k = 0; k < e; k++) {
        const g = pick({sb:6,jg:5,hex:2,ws:1}), m = g === 'ws' ? 'journey' : 'endless', r = row(day, g), at = +d + 22*36e5 + k*4e5;
        if (rnd() < .12) { inc(ob(r,'started'), m); continue; }
        finish(r, m, at, BASE[g] ? Math.round(BASE[g]*(.6+rnd()*.8)) : null, tally(g));
      }
      inc(ob(row(day,'_'),'pages'), 'index', 1 + Math.floor(rnd()*3));
      if (games.has('jg')) { const W = ob(row(day,'jg'),'words'); W.found = (W.found||0) + 30; W.bonus = rnd() < .5 ? 1 : 0; W.miss = 3;
        W.longest = pick({stitching:2, crocheted:1, tapestry:2, toastiest:1}); W.misses = {[pick({nite:3, tosat:1, stane:1})]:2}; }
    }
  }
  days.push({day:'best', puzz:sparse ? 3 : 19});
  return {solves, days, log:Object.values(rows)};
}

async function getData() {
  if (DEMO != null) return demo(DEMO);
  const P = window.PuzzStats;
  if (!P) return {solves:[], days:[], log:[]};
  const [solves, days, log] = await Promise.all([P.all(), P.days(), P.log()]);
  return {solves, days, log};
}

// ---------------------------------------------------------------------------------------------------
// The cards
// ---------------------------------------------------------------------------------------------------
const C = [];
const N = (v, f = '') => `<span class="count" data-to="${v}" data-f="${f}">${f === 'time' ? mmss(v) : Number(v).toLocaleString()}</span>`;
const d = (i, step = 60, base = 0) => `--d:${base + i*step}ms`;
const facts = list => { list = list.filter(Boolean); return list.length ? `<div class="facts">${list.map(([v, t], i) => `<div class="up" style="${d(i,90,350)}"><b>${v}</b><span>${t}</span></div>`).join('')}</div>` : ''; };
const plural = (n, w, ws = w + 's') => `${n.toLocaleString()} ${n === 1 ? w : ws}`;
const SN = ['circle','cross','triangle','square'], CN = ['red','blue','gold','green'];   // Shadowbox pieces: colour p>>2, shape p&3
const sbPiece = p => { const s = p & 3, k = 'fill="#fff"';
  const g = s === 0 ? `<circle r="4.5" ${k}/>` : s === 1 ? `<path d="M-4,-4L4,4M4,-4L-4,4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>` : s === 2 ? `<path d="M0,-5L4.8,3.6H-4.8Z" ${k}/>` : `<rect x="-4" y="-4" width="8" height="8" rx="1" ${k}/>`;
  return `<rect x="-11" y="-11" width="22" height="22" rx="4" fill="var(--f${p >> 2})"/>${g}`; };

function gate() {
  const at = REVEAL.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'});
  C.push(`<section class="card gate"><svg class="gift" viewBox="0 0 120 120"><rect x="18" y="48" width="84" height="62" rx="8" fill="var(--f0)"/><rect x="12" y="34" width="96" height="20" rx="6" fill="var(--f0)"/>
    <rect x="53" y="34" width="14" height="76" fill="var(--f2)"/><ellipse cx="44" cy="28" rx="16" ry="9" fill="none" stroke="var(--f2)" stroke-width="7" transform="rotate(-20 44 28)"/><ellipse cx="76" cy="28" rx="16" ry="9" fill="none" stroke="var(--f2)" stroke-width="7" transform="rotate(20 76 28)"/></svg>
    <div class="eb up">Not quite yet</div><h2 class="up" style="--d:80ms">Something's being wrapped</h2>
    <p class="lede up" style="--d:160ms">Come back at ${esc(at)} on ${REVEAL.toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'long'})}.</p></section>`);
}

function build(D) {
  const today = new Date(); today.setHours(0,0,0,0); const T = ymd(today);
  const solves = D.solves.filter(r => GAMES[r.game] && r.day).sort((a, b) => (a.at||0) - (b.at||0));
  const L = D.log.filter(r => r.kind === 'day' && GAMES[r.game]);
  const visitRows = D.log.filter(r => r.kind === 'day' && r.game === '_');
  // which dailies were finished each day: the streak cookie's archive, the solves, and the day totals
  const perDay = {}, addDay = (day, g) => (perDay[day] = perDay[day] || new Set()).add(g);
  D.days.forEach(r => { if (r.day !== 'best' && Array.isArray(r.games)) r.games.forEach(g => GAMES[g] && addDay(r.day, g)); });
  solves.forEach(r => addDay(r.day, r.game));
  L.forEach(r => { if (r.finished && r.finished.daily) addDay(r.day, r.game); });
  Object.keys(perDay).forEach(k => { if (k > T) delete perDay[k]; });
  const dayList = Object.keys(perDay).sort();
  const playedAny = dayList.length || L.some(r => r.finished);
  if (!playedAny) {
    C.push(`<section class="card gate"><div class="eb up">Your Puzz, Wrapped</div><h2 class="up" style="--d:80ms">Nothing to unwrap yet</h2>
      <p class="lede up" style="--d:160ms">This phone hasn't kept any puzzles yet. Play a few and come back.</p><p class="sub up" style="--d:240ms"><a href="./">Back to The Puzz</a></p></section>`);
    return null;
  }
  const FROM = dayList[0] || [...L].sort((a, b) => a.day < b.day ? -1 : 1)[0].day;
  const spanDays = Math.round((today - dayOf(FROM)) / 864e5) + 1;
  const logDays = L.concat(visitRows).map(r => r.day).sort(), LOG_FROM = logDays[0] || null;
  const total = Object.values(perDay).reduce((a, s) => a + s.size, 0);
  const count = {}; Object.values(perDay).forEach(s => s.forEach(g => count[g] = (count[g] || 0) + 1));
  const ranked = Object.entries(count).sort((a, b) => b[1] - a[1]);

  // helpers over the day totals
  const rowsOf = g => L.filter(r => r.game === g);
  const sumM = (rows, f, keep = m => m !== 'daily') => sum(rows, r => sum(Object.entries(r[f] || {}), ([m, v]) => keep(m) ? v : 0));
  const extra = g => sumM(rowsOf(g), 'finished');       // endless (and the Whistlestop journey): never a daily
  const merge = (rows, f) => { const o = {}; rows.forEach(r => Object.entries(r[f] || {}).forEach(([k, v]) => { if (typeof v === 'number') o[k] = (o[k] || 0) + v; })); return o; };
  const byOf = (rows, k) => merge(rows.map(r => ({x: (r.by || {})[k]})), 'x');
  const beforeLog = g => dayList.filter(x => perDay[x].has(g) && (!LOG_FROM || x < LOG_FROM)).length;
  const played = g => (count[g] || 0) + extra(g);

  // streaks
  let best = {n:0}, cur = {n:0};
  dayList.forEach((x, i) => { const next = i && Math.round((dayOf(x) - dayOf(dayList[i-1])) / 864e5) === 1; cur = next ? {n:cur.n+1, from:cur.from, to:x} : {n:1, from:x, to:x}; if (cur.n > best.n) best = {...cur}; });
  const yest = new Date(today); yest.setDate(yest.getDate() - 1);
  const curRun = cur.to === T || cur.to === ymd(yest) ? cur.n : 0;
  const stored = (D.days.find(r => r.day === 'best') || {}).puzz || 0;
  const bestN = Math.max(best.n, stored), bestDated = best.n >= stored;

  // time and when
  const timed = solves.filter(r => Number.isFinite(r.seconds) && r.seconds > 0);
  const fastest = timed.reduce((a, r) => !a || r.seconds < a.seconds ? r : a, null);
  const totalSec = sum(timed, r => r.seconds) + sumM(L, 'secs');
  const hours = Array(24).fill(0);
  L.forEach(r => Object.entries(r.hours || {}).forEach(([h, n]) => hours[+h] += n));
  solves.filter(r => r.at && (!LOG_FROM || r.day < LOG_FROM)).forEach(r => hours[new Date(r.at).getHours()]++);
  const whenN = sum(hours, x => x), nightN = sum(hours.map((n, h) => h >= 21 || h < 4 ? n : 0), x => x), night = whenN ? nightN / whenN : 0;
  const wd = Array(7).fill(0); dayList.forEach(x => wd[dayOf(x).getDay()]++);
  const WD = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], favDay = WD[wd.indexOf(Math.max(...wd))];
  const endStarts = sumM(L, 'started', m => m === 'endless'), endFins = sumM(L, 'finished', m => m === 'endless');
  const endTop = {}; L.forEach(r => { const n = (r.finished || {}).endless; if (n) endTop[r.game] = (endTop[r.game] || 0) + n; });
  const endBest = most(endTop);
  const visits = sum(visitRows, r => sum(Object.values(r.pages || {}), x => x));
  const byGame = {}; timed.forEach(r => (byGame[r.game] = byGame[r.game] || []).push(r));
  const imp = Object.entries(byGame).map(([g, rs]) => { if (rs.length < 10) return null; rs = rs.slice().sort((a, b) => a.day < b.day ? -1 : 1);
    const a = med(rs.slice(0, 5).map(r => r.seconds)), b = med(rs.slice(-5).map(r => r.seconds)); return {g, a, b, r: b / a}; }).filter(x => x && x.r < .95).sort((x, y) => x.r - y.r)[0];
  const top = ranked[0] || [most(Object.fromEntries(Object.keys(GAMES).map(g => [g, played(g)])))[0], 0];

  // ---- cover ----
  C.push(`<section class="card cover" id="cover"><div class="wrap">${Array.from({length:96}, (_, i) => `<span style="background:var(--f${(i*7+Math.floor(i/8))%4});animation-delay:${(i%8)*25+Math.floor(i/8)*15}ms"></span>`).join('')}</div>
    <div class="ribbon-v"></div><div class="ribbon-h"></div>
    <svg class="bow" viewBox="0 0 90 60"><ellipse cx="25" cy="28" rx="22" ry="14" fill="none" stroke="var(--surface)" stroke-width="9" transform="rotate(-18 25 28)"/><ellipse cx="65" cy="28" rx="22" ry="14" fill="none" stroke="var(--surface)" stroke-width="9" transform="rotate(18 65 28)"/><circle cx="45" cy="30" r="9" fill="var(--surface)"/></svg>
    <div class="tag up"><div class="eb">A little something</div><h2>Your Puzz, Wrapped</h2><p class="sub">Everything since ${fmtDay(FROM)}, worked out on your phone. Tap to unwrap.</p></div></section>`);

  // ---- calendar quilt ----
  if (dayList.length) {
    const Q = ['<span class="m"></span>', ...'MTWTFSS'.split('').map(x => `<span class="h">${x}</span>`)];
    const from = dayOf(FROM), mon = new Date(from); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    let row = 0;
    for (let w = new Date(mon); w <= today; w.setDate(w.getDate() + 7), row++) {
      const prev = new Date(w.getFullYear(), w.getMonth(), w.getDate() - 7);
      Q.push(`<span class="m">${row === 0 || prev.getMonth() !== w.getMonth() ? w.toLocaleDateString(undefined, {month:'short'}) : ''}</span>`);
      for (let k = 0; k < 7; k++) {
        const dd = new Date(w.getFullYear(), w.getMonth(), w.getDate() + k), key = ymd(dd), c = perDay[key] ? perDay[key].size : 0, dl = `--d:${(row + k) * 35 + 250}ms`;
        if (key < FROM) { Q.push('<span class="x"></span>'); continue; }
        if (key > T) { Q.push(`<span class="fut" style="${dl}"></span>`); continue; }
        Q.push(`<span class="${key === T ? 'today' : ''}" style="${dl};${c ? `background:color-mix(in srgb,var(--f3) ${Math.min(100, 28 + c * 18)}%,var(--felt))` : ''}"></span>`);
      }
    }
    const weeks = Math.max(1, Math.round(spanDays / 7));
    C.push(`<section class="card"><div class="eb up">${spanDays < 14 ? 'Your first days of puzzles' : `${weeks} weeks of puzzles`}</div><div class="huge">${N(total)}</div>
      <p class="lede up" style="--d:150ms">${total === 1 ? 'daily' : 'dailies'} finished, on <b>${dayList.length}</b> of the last ${spanDays} days.</p>
      <div class="quilt">${Q.join('')}</div>
      <div class="grow"></div><p class="foot">One square a day, filled in like a quilt. The ringed one is today.</p></section>`);
  }

  // ---- number one ----
  if (ranked.length) {
    const mx = ranked[0][1];
    C.push(`<section class="card"><div class="eb up">Your number one</div><h2 class="up" style="--d:80ms;color:${col(ranked[0][0])}">${GAMES[ranked[0][0]]}</h2>
      <p class="lede up" style="--d:160ms">Finished on <b>${N(mx)}</b> of your ${plural(dayList.length, 'puzzle day')}.</p>
      ${ranked.length > 1 ? `<ol class="rank">${ranked.slice(0, 6).map(([g, n], i) => `<li class="up" style="${d(i,110,250)}"><span class="n">${i+1}</span><span class="bar" style="${d(i,110,300)};width:${Math.max(18, n/mx*100)}%;background:${col(g)}">${GAMES[g]}</span><span class="c">${n}</span></li>`).join('')}</ol>` : ''}
      <div class="grow"></div><p class="foot">${Object.keys(count).length} of ${Object.keys(GAMES).length} games played.</p></section>`);
  }

  // ---- streak ----
  if (bestN >= 2) {
    C.push(`<section class="card"><div class="eb up">Longest streak</div><div class="huge">${N(bestN)}</div>
      <p class="lede up" style="--d:150ms">days in a row${bestDated ? `, from <b>${fmtDay(best.from)}</b> to <b>${fmtDay(best.to)}</b>` : ''}.</p>
      <div class="chain">${Array.from({length: Math.min(bestN, 60)}, (_, i) => `<i style="${d(i,45,300)}"></i>`).join('')}</div>
      <div class="grow"></div><p class="foot up" style="--d:900ms">${curRun >= 2 ? `And it's still going: ${curRun} days and counting.` : 'Every link a puzzle.'}</p></section>`);
  }

  // ---- one card per big game, in the order she plays them most ----
  const order = ['sb','jg','hex','ws'].filter(g => played(g) > 0).sort((a, b) => played(b) - played(a));
  const gameCard = {};
  let sbBoxes = 0, grannies = 0, wordsN = 0;

  gameCard.sb = () => {
    const R = rowsOf('sb'), T = merge(R, 'c'), first = most(merge(R, 'firsts')); sbBoxes = played('sb');
    const sizes = byOf(R, 'size'), tiles = sum(Object.entries(sizes), ([k, n]) => k*k*n) + 9 * beforeLog('sb'), stackM = tiles * .015;
    const HIGH = [[1.8,'you'],[4.4,'a double-decker bus'],[5.5,'a giraffe'],[8,'a house'],[18,'a blue whale on its tail'],[46,"Nelson's Column"]];
    const H = HIGH.filter(h => h[0] <= Math.max(stackM * 1.15, 5.5)), max = Math.max(stackM, ...H.map(h => h[0])) * 1.08, y = v => 160 - v / max * 150;
    let stack = H.map(h => `<line x1="80" x2="300" y1="${y(h[0])}" y2="${y(h[0])}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="300" y="${y(h[0])-4}" text-anchor="end" font-size="11" fill="var(--muted)" font-family="var(--display)">${h[1]} · ${h[0]} m</text>`).join('');
    const top = y(stackM); for (let k = 0; k < 20; k++) { const yy = 160 - (160 - top) * (k + 1) / 20; stack += `<rect class="drop" style="--d:${500+k*55}ms" x="18" y="${yy.toFixed(1)}" width="50" height="${Math.max(.5, (160-top)/20-1).toFixed(1)}" rx="2" fill="var(--f${k%4})"/>`; }
    const tall = upTo(HIGH, stackM);
    C.push(`<section class="card game" style="--gc:${col('sb')}"><div class="eb up">Shadowbox</div><h2 class="up" style="--d:80ms">${N(sbBoxes)} ${sbBoxes === 1 ? 'box' : 'boxes'} filled</h2>
      ${facts([T.note && [N(T.note), 'notes pencilled in'], T.stamp && [N(T.stamp), 'pieces placed'],
        first && [`<svg class="opening" viewBox="-12 -12 24 24" width="30" height="30">${sbPiece(+first[0])}</svg>`, `your opening move: ${CN[first[0] >> 2]} ${SN[first[0] & 3]}`],
        T.undo != null && [N(T.undo || 0), 'undos (no shame)']])}
      <div class="real up" style="--d:700ms"><div class="eb">If they were real tiles</div>
        <svg class="pic" viewBox="0 0 300 168">${stack}</svg>
        <p>${tiles.toLocaleString()} wooden pieces, stacked <b>${stackM.toFixed(1)} m</b> tall${tall ? `: taller than ${tall[1]}` : ''}.</p></div></section>`);
  };

  gameCard.jg = () => {
    const R = rowsOf('jg'), W = R.map(r => r.words || {});
    const found = sum(W, w => w.found), bonus = sum(W, w => w.bonus);
    const longest = W.reduce((a, w) => (w.longest || '').length > a.length ? w.longest : a, '');
    const misses = {}; W.forEach(w => Object.entries(w.misses || {}).forEach(([k, n]) => misses[k] = (misses[k] || 0) + n));
    const missTop = most(misses);
    const stars = merge(R, 'stars'), starList = Object.entries(stars).flatMap(([k, n]) => Array(n).fill(+k)), starAt = starList.length ? med(starList) : null;
    wordsN = (merge(R, 'sum').words || 0) + sum(solves.filter(r => r.game === 'jg' && (!LOG_FROM || r.day < LOG_FROM)), r => (r.meta || {}).words);
    grannies = played('jg');
    const yarnM = Math.round(wordsN * .3);
    const MAKES = [[1,'a coaster'],[4,'a cushion cover'],[12,'a scarf'],[30,'a baby blanket'],[48,'a lap blanket'],[80,'a sofa throw'],[120,'a blanket for the bed'],
      [250,'a king-size bedspread'],[700,'a rug for the whole living room'],[1500,'wall-to-wall carpet for a one-bed flat'],[3630,'a badminton court'],[7200,'a volleyball court'],[11600,'a tennis court, tramlines and all']];
    const TALL = [[46,"Enough to hang from the top of Nelson's Column"],[96,'Taller than Big Ben'],[105,'Longer than a football pitch'],[330,'Taller than the Eiffel Tower'],[443,'Taller than the Empire State Building'],
      [828,'Taller than the Burj Khalifa'],[1609,'A whole mile of it'],[5000,'Five kilometres: a parkrun'],[8849,'Higher than Everest'],[21097,'A half marathon'],[42195,'A full marathon']];
    const made = upTo(MAKES, grannies) || MAKES[0], nextMake = MAKES.find(m => m[0] > grannies), far = upTo(TALL, yarnM);
    C.push(`<section class="card game" style="--gc:${col('jg')}"><div class="eb up">Joannagrams</div><h2 class="up" style="--d:80ms">${N(wordsN || found)} words stitched</h2>
      ${facts([longest && [esc(longest.toUpperCase()), 'your longest word'], starAt && [`#${starAt}`, 'where the ★ word usually turns up'],
        missTop && [esc(missTop[0].toUpperCase()), `your favourite non-word (${plural(missTop[1], 'try', 'tries')})`], bonus > 0 && [N(bonus), 'bonus stitches']])}
      <div class="real up" style="--d:700ms"><div class="eb">If it were real yarn</div>
        <canvas class="blanket" data-n="${grannies}"></canvas>
        <p><b>${N(grannies)}</b> granny ${grannies === 1 ? 'square' : 'squares'}: ${made[1]}${nextMake ? ` (${nextMake[0] - grannies} more for ${nextMake[1]})` : ''}.${yarnM >= 1 ? ` And <b>${yarnM >= 2000 ? (yarnM/1000).toFixed(1) + ' km' : yarnM.toLocaleString() + ' m'}</b> of yarn${far ? `: ${far[1].charAt(0).toLowerCase() + far[1].slice(1)}` : ''}.` : ''}</p></div></section>`);
  };

  gameCard.hex = () => {
    const R = rowsOf('hex'), T = merge(R, 'c'), quilts = played('hex');
    const hexes = sum(Object.entries(byOf(R, 'hexes')), ([k, n]) => k*n) + 19 * beforeLog('hex');
    const FAB = ['Madder','Indigo','Saffron','Sage'], fav = most({0:T.fab0||0, 1:T.fab1||0, 2:T.fab2||0, 3:T.fab3||0});
    const rosettes = Math.floor(hexes / 7), area = hexes * 16.8 / 1e4, Rr = 9;
    const hx = (cx, cy, f, dl) => { let p = ''; for (let k = 0; k < 6; k++) { const a = Math.PI/3*k + Math.PI/6; p += `${k ? 'L' : 'M'}${(cx + Rr*Math.cos(a)).toFixed(1)},${(cy + Rr*Math.sin(a)).toFixed(1)}`; } return `<path class="spin" style="--d:${dl}ms" d="${p}Z" fill="var(--f${f})" stroke="var(--surface)" stroke-width="1.5"/>`; };
    const ros = (cx, cy, k) => { const w = Rr*Math.sqrt(3); let g = hx(cx, cy, 2, 600 + k*120); for (let j = 0; j < 6; j++) { const a = Math.PI/3*j; g += hx(cx + w*Math.cos(a), cy + w*Math.sin(a), [1,3,0,1,3,0][(j+k)%6], 650 + k*120 + j*35); } return g; };
    const pos = [[45,40],[105,40],[165,40],[225,40],[75,92],[135,92],[195,92],[255,92]], shown = Math.max(1, Math.min(rosettes, 8));
    C.push(`<section class="card game" style="--gc:${col('hex')}"><div class="eb up">Hexstitch</div><h2 class="up" style="--d:80ms">${N(quilts)} ${quilts === 1 ? 'quilt' : 'quilts'} pieced</h2>
      ${facts([[N(hexes), 'hexes stitched'], fav && [`<span style="color:var(--f${fav[0]})">${FAB[fav[0]]}</span>`, 'your favourite fabric'],
        T.pair && [N(T.pair), 'pairs sewn as one'], T.nope && [N(T.nope), 'times a crossed swatch said no']])}
      <div class="real up" style="--d:700ms"><div class="eb">If it were a real quilt</div>
        <svg class="pic" viewBox="0 0 300 130">${pos.slice(0, shown).map(([x, y], k) => ros(x, y, k)).join('')}</svg>
        <p>${rosettes ? `One-inch hexies make <b>${rosettes}</b> flower ${rosettes === 1 ? 'rosette' : 'rosettes'}${rosettes > 8 ? ' (here are the first eight)' : ''}: a Grandmother's Flower Garden of <b>${area.toFixed(2)} m²</b>.` : `Seven one-inch hexies make a flower rosette. You're on your way.`}</p></div></section>`);
  };

  gameCard.ws = () => {
    const R = rowsOf('ws'), T = merge(R, 'c'), lines = played('ws');
    const tries = byOf(R, 'tries'), triesN = sum(Object.values(tries), x => x), firstTry = triesN ? (tries[1] || 0) / triesN : null;
    const miles = (merge(R, 'sum').track || 0) + 20 * beforeLog('ws');
    const THEMES = {stops:'Stops & buffers',signals:'Signals',stations:'Stations',tickets:'Tickets',platforms:'Platforms',mixed:'Mixed line',repairs:'Repairs',tunnels:'Tunnels',custom:'Hand-picked lines'};
    const fav = most(byOf(R, 'theme'));
    const TRIPS = [[47,'London to Brighton'],[163,'London to Manchester'],[290,'London to Paris'],[400,'London to Edinburgh'],[874,"Land's End to John o' Groats"]];
    const trip = upTo(TRIPS, miles), nextTrip = TRIPS.find(t => t[0] > miles);
    const path = 'M20,95 C60,20 100,140 140,70 S220,20 280,60';
    C.push(`<section class="card game" style="--gc:${col('ws')}"><div class="eb up">Whistlestop</div><h2 class="up" style="--d:80ms">${N(lines)} ${lines === 1 ? 'line' : 'lines'} ridden</h2>
      ${facts([firstTry != null && [`${N(Math.round(firstTry * 100))}%`, 'right first time'], T.lay && [N(T.lay), 'bits of track laid'],
        T.back && [N(T.back), 'taken back up again'], fav && THEMES[fav[0]] && [THEMES[fav[0]], 'your favourite kind of line']])}
      <div class="real up" style="--d:700ms"><div class="eb">If every square were a mile</div>
        <svg class="pic" viewBox="0 0 300 120"><path d="${path}" fill="none" stroke="var(--felt)" stroke-width="10" stroke-linecap="round"/>
          <path class="draw" style="--len:330" d="${path}" fill="none" stroke="var(--f2)" stroke-width="4" stroke-linecap="round" stroke-dasharray="330"/>
          <g class="train" style="offset-path:path('${path}')"><rect x="-9" y="-6" width="18" height="12" rx="3" fill="var(--ink)"/><circle cx="6" cy="-9" r="2.5" fill="var(--ink)"/></g>
          <text x="20" y="116" font-size="11" fill="var(--muted)" font-family="var(--display)">first stop</text><text x="280" y="84" text-anchor="end" font-size="11" fill="var(--muted)" font-family="var(--display)">${miles} miles</text></svg>
        <p>You've laid <b>${plural(miles, 'mile')}</b> of line${trip ? `: further than ${trip[1]} (${trip[0]} mi)` : ''}.${nextTrip ? ` ${nextTrip[0] - miles} more and you'd reach ${nextTrip[1].split(' to ')[1]}.` : ''}</p></div></section>`);
  };
  order.forEach(g => gameCard[g]());

  // ---- beyond the daily ----
  if (endStarts > 0) {
    C.push(`<section class="card"><div class="eb up">Beyond the daily</div><h2 class="up" style="--d:80ms">One more go</h2>
      <p class="lede up" style="--d:160ms">When the day's puzzle was done, you kept going.</p>
      ${facts([[N(endFins), `endless ${endFins === 1 ? 'puzzle' : 'puzzles'} finished`], [`${N(Math.round(endFins / endStarts * 100))}%`, `of the ${endStarts} you started`],
        endBest && [`<span style="color:${col(endBest[0])}">${GAMES[endBest[0]]}</span>`, `your endless go-to (${endBest[1]})`], visits > 0 && [N(visits), 'times you opened a Puzz page']])}
      <div class="grow"></div><p class="foot">Since ${fmtDay(LOG_FROM)}: that's when your phone started counting these.</p></section>`);
  }

  // ---- quickest ----
  if (fastest) {
    const tops = Object.entries(byGame).sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([g, rs]) => { const t = rs.map(r => r.seconds);
      return [`<span style="color:${col(g)}">${mmss(Math.min(...t))}</span>`, `${GAMES[g]} best${t.length > 2 ? ` · usual ${mmss(med(t))}` : ''}`]; });
    const kettles = Math.round(totalSec / 180);
    C.push(`<section class="card"><div class="eb up">Quickest hands</div><h2 class="up" style="--d:80ms">${N(fastest.seconds, 'time')}</h2>
      <p class="lede up" style="--d:160ms">Your fastest daily: <b style="color:${col(fastest.game)}">${GAMES[fastest.game]}</b> on ${fmtDay(fastest.day)}.</p>
      ${facts(tops)}
      <div class="grow"></div><p class="lede up" style="--d:800ms;text-align:center">All told: <b>${Math.floor(totalSec / 3600)}h ${Math.round(totalSec % 3600 / 60)}m</b> of puzzling.</p>
      ${kettles >= 2 ? `<p class="foot up" style="--d:950ms">That's ${N(kettles)} kettles boiled. Hope you had a cup on the go.</p>` : ''}</section>`);
  }

  // ---- clock ----
  if (whenN >= 3) {
    const R0 = 58, R1 = 112, mh = Math.max(...hours);
    const wedges = hours.map((c, h) => { if (!c) return ''; const a0 = (h/24)*2*Math.PI - Math.PI/2 + .02, a1 = ((h+1)/24)*2*Math.PI - Math.PI/2 - .02, r = R0 + (R1 - R0) * c / mh;
      const p = (a, rr) => `${(125 + rr*Math.cos(a)).toFixed(1)},${(125 + rr*Math.sin(a)).toFixed(1)}`;
      return `<path style="--d:${250 + h*45}ms" d="M${p(a0,R0)}L${p(a0,r)}A${r},${r} 0 0 1 ${p(a1,r)}L${p(a1,R0)}A${R0},${R0} 0 0 0 ${p(a0,R0)}Z" fill="${h >= 21 || h < 5 ? 'var(--f1)' : h < 12 ? 'var(--f2)' : 'var(--f3)'}"/>`; }).join('');
    C.push(`<section class="card"><div class="eb up">When you play</div><h2 class="up" style="--d:80ms">${night > .5 ? 'After dark' : 'Bright and early'}</h2>
      <p class="lede up" style="--d:160ms"><b>${N(Math.round((night > .5 ? night : 1 - night) * 100))}%</b> of your puzzles were finished ${night > .5 ? 'after 9 at night' : 'before 9 at night'}.${dayList.length >= 7 ? ` ${favDay}s were your busiest.` : ''}</p>
      <svg class="clock" viewBox="0 0 250 250">${wedges}<circle cx="125" cy="125" r="${R0 - 6}" fill="var(--bg)"/>
        <text x="125" y="118" text-anchor="middle" font-family="var(--display)" font-size="13" fill="var(--muted)">midnight ↑</text>
        <text x="125" y="140" text-anchor="middle" font-family="var(--display)" font-size="13" fill="var(--muted)">noon ↓</text></svg>
      <div class="grow"></div></section>`);
  }

  // ---- getting quicker ----
  if (imp) {
    C.push(`<section class="card"><div class="eb up">Getting quicker</div><h2 class="up" style="--d:80ms;color:${col(imp.g)}">${GAMES[imp.g]}</h2>
      <p class="lede up" style="--d:160ms">Your usual time is down <b>${N(Math.round((1 - imp.r) * 100))}%</b>.</p>
      <div class="race"><div class="row up" style="--d:250ms"><span class="lab">First 5</span><div class="track"><div class="fill" style="--d:350ms;width:100%;background:var(--line)">${mmss(imp.a)}</div></div></div>
        <div class="row up" style="--d:450ms"><span class="lab">Last 5</span><div class="track"><div class="fill" style="--d:800ms;width:${imp.r * 100}%;background:${col(imp.g)}">${mmss(imp.b)}</div></div></div></div>
      <div class="grow"></div><p class="foot">Median of your first five timed dailies against your last five.</p></section>`);
  }

  // ---- persona ----
  const persona = (night > .5 ? 'Night Owl' : 'Early Bird') + ' ' + (ranked.length && ranked[0][1] / Math.max(1, dayList.length) > .6 ? 'Devotee' : Object.keys(count).length >= 7 ? 'Explorer' : 'Tinkerer');
  const traits = [dayList.length >= 7 && `${favDay}s`, top && GAMES[top[0]] && `${GAMES[top[0]]} first`, bestN >= 2 && `${bestN}-day streak`, endFins > 0 && `${endFins} for fun`, grannies > 0 && `${grannies} granny ${grannies === 1 ? 'square' : 'squares'}`].filter(Boolean);
  C.push(`<section class="card persona"><div class="eb up">Your Puzz persona</div><h2 class="up" style="--d:80ms">The ${persona}</h2>
    <svg class="badge" viewBox="-60 -60 120 120"><polygon points="0,-56 48,-28 48,28 0,56 -48,28 -48,-28" fill="none" stroke="#fff" stroke-width="5"/>
      ${night > .5 ? '<path d="M14,-22a26,26 0 1 0 8,36a20,20 0 1 1 -8,-36z" fill="#fff"/>' : '<circle r="16" fill="#fff"/>'}</svg>
    <p class="sub up" style="--d:600ms;text-align:center">${night > .5 ? 'The house is quiet, the kettle is on, and there is one more box to fill.' : 'First light, first puzzle.'}</p>
    <div class="traits">${traits.map((t, i) => `<span style="${d(i,90,800)}">${esc(t)}</span>`).join('')}</div>
    <div class="grow"></div></section>`);

  // ---- share ----
  const em = ranked.slice(0, 5).map(([g]) => ({'--f0':'🟥','--f1':'🟦','--f2':'🟨','--f3':'🟩'})[COL[g]]).join('');
  const bits = [wordsN > 0 && `${wordsN.toLocaleString()} words`, sbBoxes > 0 && plural(sbBoxes, 'box', 'boxes'), grannies > 0 && plural(grannies, 'granny square')].filter(Boolean);
  C.push(`<section class="card share"><div class="confetti">${Array.from({length:28}, (_, i) => `<i style="left:${(i*37)%100}%;background:var(--f${i%4});--d:${(i*97)%900}ms"></i>`).join('')}</div>
    <div class="eb up" style="position:relative;z-index:2">That's a wrap</div><h2 class="up" style="--d:80ms;position:relative;z-index:2">Made for you</h2>
    <div class="sheet up" style="--d:250ms"><div>My Puzz, Wrapped</div><div class="sub" style="margin:2px 0 0">${[plural(total, 'daily', 'dailies'), plural(dayList.length, 'day'), bestN >= 2 && `${bestN}-day streak`].filter(Boolean).join(' · ')}</div>
      ${em ? `<div class="em">${em}</div>` : ''}${bits.length ? `<div>${bits.join(' · ')}</div>` : ''}<div class="sub" style="margin:2px 0 0">The ${persona}</div></div>
    <div class="btns up" style="--d:400ms"><button id="shareBtn">Share</button><button class="alt" id="againBtn">Watch again</button></div>
    <div class="grow"></div><p class="ded up" style="--d:700ms;position:relative;z-index:2"><span class="heart">♥</span>Made for Joanna by John,<br>who loves her material analysis</p>
    <p class="foot" style="position:relative;z-index:2">Worked out on your phone, from your own puzzles. Nothing was sent anywhere.</p></section>`);
  return true;
}

// ---------------------------------------------------------------------------------------------------
// Story player
// ---------------------------------------------------------------------------------------------------
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rollUp(card) {
  card.querySelectorAll('.count').forEach(el => {
    const to = +el.dataset.to, f = el.dataset.f, show = v => el.textContent = f === 'time' ? mmss(Math.round(v)) : Math.round(v).toLocaleString();
    if (still || !to) { show(to); return; }
    const t0 = performance.now(), dur = 1100;
    const step = t => { const k = Math.min(1, (t - t0) / dur); show(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    show(0); requestAnimationFrame(step);
  });
}
// The granny-square blanket, on a canvas so thousands of squares are no trouble. Squares are sewn on from the
// top-left corner outwards; the view starts close up and pulls back as the blanket grows (at most ~3 seconds).
let blanketRun = 0;
function blanket(cv) {
  const run = ++blanketRun, n = +cv.dataset.n, W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
  if (!n || !W) return; cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = Math.max(1, Math.round(Math.sqrt(n * W / H))), rows = Math.ceil(n / cols), sz = Math.min(W / cols, H / rows);
  const ox = (W - cols * sz) / 2, oy = (H - rows * sz) / 2, css = getComputedStyle(cv), F = [0,1,2,3].map(i => css.getPropertyValue('--f' + i).trim());
  const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({r, c, k: Math.max((c + 1) / cols, (r + 1) / rows)});
  cells.sort((a, b) => a.k - b.k || (a.r + a.c) - (b.r + b.c)); cells.length = n;
  const maxZoom = Math.max(1, 28 / sz), dur = still ? 0 : Math.min(3000, 800 + n * 14), pop = Math.max(1, n * .04);
  let cam = maxZoom, t0 = null;
  const draw = (shown, s) => { x.clearRect(0, 0, W, H); const q = sz * s, end = Math.min(n, Math.ceil(shown));
    for (let i = 0; i < end; i++) { const {r, c} = cells[i], X = ox + c * q, Y = oy + r * q; if (X > W || Y > H) continue;
      const a = Math.min(1, (shown - i) / pop), g = a < 1 ? 1.7 * a - .7 * a * a : 1, w = q * .9 * g, cx = X + q / 2, cy = Y + q / 2, k = i * 3;
      x.fillStyle = F[k % 4]; x.fillRect(cx - w/2, cy - w/2, w, w);
      if (w > 6) { x.fillStyle = F[(k + 1) % 4]; x.fillRect(cx - w*.3, cy - w*.3, w*.6, w*.6); x.fillStyle = F[(k + 2) % 4]; x.fillRect(cx - w*.13, cy - w*.13, w*.26, w*.26); } } };
  if (!dur) { draw(n, 1); return; }
  const frame = t => { if (run !== blanketRun) return; if (t0 == null) t0 = t + 700;
    const p = Math.max(0, Math.min(1, (t - t0) / dur)), e = p < .5 ? 2*p*p : 1 - 2*(1-p)*(1-p), shown = e * n;
    const want = Math.min(maxZoom, 1 / cells[Math.max(0, Math.min(n - 1, Math.floor(shown)))].k); cam += (want - cam) * .12; if (p === 1) cam += (1 - cam) * .2;
    draw(shown + pop, cam); if (p < 1 || cam > 1.002) requestAnimationFrame(frame); else draw(n + pop, 1); };
  draw(0, cam); requestAnimationFrame(frame);
}

function play() {
  $('cards').innerHTML = C.join('');
  const cards = [...document.querySelectorAll('.card')], bars = $('bars'), story = cards.length > 1;
  bars.innerHTML = story ? cards.map(() => '<i><b></b></i>').join('') : '';
  $('home').hidden = false;
  let at = 0;
  const show = i => { at = Math.max(0, Math.min(cards.length - 1, i)); cards.forEach((c, k) => c.classList.toggle('on', k === at));
    [...bars.children].forEach((b, k) => b.classList.toggle('done', k <= at));
    rollUp(cards[at]); const bl = cards[at].querySelector('.blanket'); if (bl) blanket(bl);
    $('taps').style.display = !story || cards[at].classList.contains('share') ? 'none' : ''; };
  const next = () => { const cover = $('cover'); if (at === 0 && cover) cover.classList.add('opened'); setTimeout(() => show(at + 1), at === 0 && cover ? 380 : 0); };
  $('next').onclick = next; $('back').onclick = () => show(at - 1);
  addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft') show(at - 1); });
  if ($('againBtn')) $('againBtn').onclick = () => { $('cover').classList.remove('opened'); show(0); };
  if ($('shareBtn')) $('shareBtn').onclick = async () => { const t = document.querySelector('.share .sheet').innerText;
    try { if (navigator.share) await navigator.share({text: t}); else { await navigator.clipboard.writeText(t); $('shareBtn').textContent = 'Copied'; } } catch (e) {} };
  show(0);
}

(async function () {
  if (!PEEK && Date.now() < REVEAL) { gate(); play(); return; }
  if (DEMO == null && Date.now() >= REVEAL) try { localStorage.setItem('puzz-wrapped-opened', '1'); } catch (e) {}   // the home page's gift turns quiet
  let D; try { D = await getData(); } catch (e) { D = {solves:[], days:[], log:[]}; }
  if (DEMO != null) window.wrappedDemo = D;   // to poke at in the console
  build(D); play();
})();
})();
