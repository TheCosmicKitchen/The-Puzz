#!/usr/bin/env node
// Joannagrams daily skeins. Writes DAILY4 into ../joannagrams.html and prints how varied the dailies are.
//
//   node tools/joannagrams_skeins.js            write DAILY4 into the page, print the variety report
//   node tools/joannagrams_skeins.js --check    print the report only (page unchanged)
//   --from N                                    keep the DAILY4 days before day N as they are (days already live)
//
// Since Dec 2026 a skein is a set of 7, 8 or 9 letters; from day 40 (3 Dec 2026) those letters always spell at least one
// ★ word using every ball. What makes a good one is skeinFrom() in the page (Endless uses it too); this only lays the
// dailies out. Each day it draws a dozen candidates of that day's
// ring size and keeps the one least like the days before it:
//   * look-alikes (40% or more of the smaller skein's words in the other) at least SPACING days apart;
//   * few words shared with the past week, and few of the same letters as the past few days;
//   * never the same letters twice, and a nine-ball day never right after another;
//   * a nudge toward sets that spell two or more ★ words.
// Ring sizes: mostly seven or eight, nine about one day in four (sizeFrom() in the page).
//
// Deterministic: rerunning gives the same DAILY4 unless the word lists, words-edits.js or the page's rules changed.
// Once DAILY4 is live, only rerun it with --from set to the first day you mean to change (tomorrow at the earliest).
// Days before DAILY_CUT never move (they come from the older orders in the page).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), PAGE = path.join(ROOT, 'joannagrams.html');
const CHECK = process.argv.includes('--check');
const DAYS = +(process.env.JG_DAYS || 3650);     // ten years of dailies
const TRIES = 12;      // candidates per day
const SPACING = 60;
const fromArg = process.argv.indexOf('--from'), FROM = fromArg > 0 ? +process.argv[fromArg + 1] : 0;

const html = fs.readFileSync(PAGE, 'utf8'), NL = html.includes('\r\n') ? '\r\n' : '\n';
let lines = html.split(NL);
const at = re => lines.findIndex(l => re.test(l));

// ---- load the page's word lists, rules and older orders ----
const core = require(path.join(ROOT, 'puzz-core.js'));
const ctx = { window: {}, console, hseed: core.hseed, mulberry: core.mulberry };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['words-edits.js', 'typeset-words.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
{
  const wl = at(/^const WORDS=/), from = at(/^const sig=/), to = at(/^function markSeen/);
  if (wl < 0 || from < 0 || to < 0) throw new Error('page layout changed: WORDS / sig / markSeen lines not found');
  const body = lines.slice(from, to).filter(l => !/^const DAILY4=/.test(l));
  const d4 = lines.find(l => /^const DAILY4=/.test(l)); ctx.LIVE = d4 ? d4.match(/^const DAILY4="([a-z ]*)"/)[1].split(' ') : [];
  // inside a function, so the page's top-level names are fast locals rather than sandbox globals
  const src = 'this.P=(function(){' + [lines[wl], 'var DAILY4=[];', ...body].join('\n') +
    '\n;return{answersFor,skeinWords,starsOf,skeinFrom,sizeFrom,skeinKey,dailyRoot,DAILY_CUT}})();';
  vm.runInContext(src, ctx);
}
const { answersFor, skeinWords, starsOf, skeinFrom, sizeFrom, skeinKey, dailyRoot, DAILY_CUT } = ctx.P;
// the DAILY4 days that stay as they are
const KEEP = FROM ? ctx.LIVE.slice(0, Math.max(0, FROM - DAILY_CUT)) : [];
if (FROM && KEEP.length !== FROM - DAILY_CUT) throw new Error('--from ' + FROM + ': the page has only ' + ctx.LIVE.length + ' DAILY4 days');
const { hseed, mulberry } = core;

// the page's own word list for a skein: letter sets are in alphabetical order, older dailies are words
const make = letters => ({ letters, stars: starsOf(skeinKey(letters)).length, set: new Set(letters === skeinKey(letters) ? skeinWords(letters) : answersFor(letters)), count: (() => { const c = {}; for (const ch of letters) c[ch] = (c[ch] || 0) + 1; return c; })() });
const shared = (a, b) => { let n = 0; for (const w of a.set) if (b.set.has(w)) n++; return n; };
const lookalike = (a, b) => shared(a, b) >= 0.4 * Math.min(a.set.size, b.set.size);
const sameLetters = (a, b) => { let n = 0; for (const ch in a.count) n += Math.min(a.count[ch], b.count[ch] || 0); return n; };

// how much a candidate echoes the days before it: lower is better
function cost(c, prev) {
  let s = 0;
  for (let k = 1; k <= SPACING && k <= prev.length; k++) if (lookalike(c, prev[prev.length - k])) s += 100 - k;
  for (let k = 1; k <= 7 && k <= prev.length; k++) s += shared(c, prev[prev.length - k]) * (8 - k) / 7;
  for (let k = 1; k <= 3 && k <= prev.length; k++) s += sameLetters(c, prev[prev.length - k]) * (4 - k) / 6;
  return s - 2 * Math.min(2, c.stars - 1);
}

// ---- lay out the days ----
const history = [...[...Array(DAILY_CUT - 1)].map((_, n) => dailyRoot(n + 1)), ...KEEP].map(make);
const used = new Set(history.map(h => skeinKey(h.letters)));
const out = history.slice();
const t0 = Date.now();
for (let d = KEEP.length; d < DAYS; d++) {
  const r = mulberry(hseed('joannagrams-stars-' + d));
  let n = sizeFrom(r);
  if (n === 9 && out[out.length - 1].letters.length === 9) n = r() < .5 ? 7 : 8;
  let best = null, bc = Infinity;
  for (let got = 0, t = 0; got < TRIES && t < 20000; t++) {
    const s = skeinFrom(r, n); if (!s || used.has(s)) continue; got++;
    const c = make(s), v = cost(c, out); if (v < bc) { bc = v; best = c; }
  }
  if (!best) throw new Error('no skein for day ' + (DAILY_CUT + d));
  used.add(best.letters); out.push(best);
  if (d % 500 === 499) console.error(`  ${d + 1} days laid out (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
const daily = out.slice(DAILY_CUT - 1);   // DAILY4 from DAILY_CUT: the kept days, then the new ones
const fresh = out.slice(history.length);

// ---- report: the older order (what days from DAILY_CUT would have been) against the new one ----
function report(name, seq, days = 365) {
  seq = seq.slice(0, days); const n = seq.length;
  let sh1 = 0, sh7 = 0, big = 0, la30 = 0, la60 = 0; const seen = {}, size = {}, rare = {}, stars = {};
  seq.forEach((c, i) => {
    if (i) { const s = shared(c, seq[i - 1]); sh1 += s; if (s >= 3) big++; }
    for (let k = 1; k <= 7 && k <= i; k++) sh7 += shared(c, seq[i - k]);
    for (let k = 1; k <= 60 && k <= i; k++) if (lookalike(c, seq[i - k])) { la60++; if (k <= 30) la30++; }
    c.set.forEach(w => seen[w] = (seen[w] || 0) + 1);
    stars[Math.min(c.stars, 3)] = (stars[Math.min(c.stars, 3)] || 0) + 1;
    size[c.letters.length] = (size[c.letters.length] || 0) + 1;
    for (const ch of 'bcfhkmpvwy') if (c.count[ch]) rare[ch] = (rare[ch] || 0) + 1;
  });
  const pct = x => Math.round(100 * x / n) + '%';
  const top = Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w, x]) => `${w} ${pct(x)}`).join(', ');
  console.log(`${name} (${n} days):
  look-alike pairs (40%+ of words shared) within 30 days: ${la30}, within 60 days: ${la60}
  words shared with yesterday: ${(sh1 / (n - 1)).toFixed(2)} on average (3 or more on ${Math.round(100 * big / (n - 1))}% of days); with the past week: ${(sh7 / n).toFixed(2)}
  ring sizes: ${Object.entries(size).map(([k, v]) => `${k} balls ${pct(v)}`).join(', ')}; words to find: ${(seq.reduce((a, c) => a + c.set.size, 0) / n).toFixed(1)} on average
  days with B C F H K M P V W Y: ${[...'bcfhkmpvwy'].map(ch => ch.toUpperCase() + ' ' + pct(rare[ch] || 0)).join(', ')}
  ★ words: ${[0, 1, 2, 3].map(k => `${k === 3 ? '3+' : k} ${pct(stars[k] || 0)}`).join(', ')}
  most common words: ${top}`);
}
console.log(`${daily.length} daily skeins from day ${DAILY_CUT}\n`);
report('Older order', [...Array(365)].map((_, n) => make(dailyRoot(DAILY_CUT + n))));
report('New order (from day ' + (DAILY_CUT + KEEP.length) + ')', fresh);
console.log('First two weeks: ' + fresh.slice(0, 14).map(c => c.letters.toUpperCase()).join(' '));

if (CHECK) process.exit(0);
const i = at(/^const DAILY4=/);
if (i < 0) throw new Error('no DAILY4 line in the page');
lines[i] = 'const DAILY4="' + daily.map(c => c.letters).join(' ') + '".split(\' \');';
fs.writeFileSync(PAGE, lines.join(NL));
console.log(`\nwrote DAILY4 (${daily.length} days) into joannagrams.html`);
