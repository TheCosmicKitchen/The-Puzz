# The Puzz

Live at https://thecosmickitchen.github.io/The-Puzz/

Free daily puzzles, served as plain static pages on GitHub Pages. No build step and no server.

- `index.html`: today's set
- `hexstitch.html`: Calico-style hex tiling with pattern hexes and stitched pairs
- `shadowbox.html`: colour-and-shape pieces. Every colour patch is shown off the board as a loose shape to fit in your head; fences, tallies and links settle the shapes.
- `joannagrams.html`: crochet anagrams. The goal is to find every hidden word: chain letters into words, and each one crochets a cluster onto the granny square (there used to be a hidden blanket word to unscramble; it went in Dec 2026). From 2 Dec 2026 a skein is a set of 7, 8 or 9 letters, and from 3 Dec those letters always spell at least one ★ pattern word using every ball (any SCOWL common word from `typeset-words.js`; every other full-length word they spell is a ★ word too). Rules in `skeinFrom()` in the page. Dailies are laid out ten years ahead by `tools/joannagrams_skeins.js` (rerun with `--from <first day to change>`) so look-alike skeins are at least two months apart and sets with several ★ words come often; Endless winds fresh letters every time. Each finished square uncovers a tile of a weekly pixel-art picture, in a shuffled order fixed per week (three tile scenes, then 30 single pictures from `blankets.js` uncovered two rows at a time, rotate week to week; earlier days of the week stay playable). Made for Joanna. Hand-drawn weekly pictures go in `joannagrams-art/`: a PNG plus a line in `art.js` (see its README, and `preview.html` to try one).
- `whistlestop.html`: train-themed route puzzle in the spirit of The Witness. A 40-stop journey teaches one sign per chapter by experimentation and fills in a sign book; finishing it unlocks endless lines, where a fold-away "Signs" rail picks which signs the lines use (a pick that matches an old themed line makes that line, so old route codes still work). There is also a daily line.
- `typeset.html`: one-play word game. Everyone gets the same 11 × 11 sheet with words already on it and the same seven tiles; make one play and compare your score with the day's record (the best play using everyday words, found by a built-in solver). Practice mode gives fresh sheets. Word list: SCOWL by Kevin Atkinson (`typeset-words.js`, licence in `typeset-words-LICENSE.txt`).
- `strike.html`: Sumplete-style number grid; strike numbers so every row and column hits its target. Unique solutions.
- `tally.html`: six numbers, + − × ÷, exact target guaranteed, par = fewest steps.
- `clefdle.html`: Wordle in sheet music, for sight-reading practice. Every word uses only the letters A to G and is written and read as notes on a staff: each tile is a snippet of staff you swipe (or drag) up and down. No letter is shown while you write a guess; once a row is entered, its notes are named under the tiles. The clef (treble, bass, alto) and word length (4 to 7) change by weekday. Answers and guesses come from the SCOWL list Typeset uses.
- `looming.html`: Looming Dread, a cozy crochet idle game built on Joannagrams (beta). Spin: chain yarn-ball letters into words for yarn (each word also pays a second of the workshop per letter). Skeins fill by letters spun (long words fill them faster). Workers only come from finished skeins: each skein crochets a granny square plus one of every other kind whose pattern you own, times Extra hooks. Yarn buys upgrades: patterns for the ten kinds (granny squares up to the Yarn Singularity, each ~4.5x the last), Extra hooks, four x2 upgrades per kind, Plumper yarn and a Bigger hook. The Dread (on the main screen, under the machine): feed the fluffy monster to level it up; each level lets you buy the next pattern (and a bigger hook at 2, 4 and 6), level 10 ends the beta. One Play screen: the machine runs above the yarn ring, the next upgrades sit in bubbles just off the ring (tap to buy), and the crew of workers (squares holding hooks in pairs, one pair of hands per Extra hooks) floods the floor below; everything is drawn on two canvases from sprites baked once, paused when off screen. A golden lucky skein gives x7 yarn. Workers spin while you're away (up to eight hours). Words come from `typeset-words.js` and respect `words-edits.js`. Not a daily; saved on the device.
- `numberweave.html`: a crossword of little sums (A op B = C). Easy is a fixed square of four sums with + −; Medium, Hard and Expert grow free-form crosswords and add × ÷, then ^ (power) and mod, decoy tiles, and on Expert missing operators. Any filling that makes every sum true counts, so it doesn't check for a unique solution. Not in streaks yet.

Every puzzle is generated in the browser from a seed. The daily seed is the date, so everyone gets the same puzzle. Endless mode uses a random seed, which appears in the URL hash so a puzzle can be shared. A built-in solver checks that each puzzle has exactly one solution before showing it.

## Word lists

Typeset and Dungeon Scrawl share `typeset-words.js` (SCOWL); Joannagrams and Clefdle keep their lists inside their pages. None of those are edited by hand. `words-edits.js` is the one place to remove a word from every game or add one, with a reason, and each word game applies it when it loads. Removing a word never changes another day's puzzle.

`lab/words.html` is the word editor: search the lists, see where each word is used, flag words and suggest removals and additions. Suggestions stay in that browser until "Send for approval" opens a GitHub issue listing them; approved ones are copied into `words-edits.js`.

## Streaks

Streaks live in `streak.js` (the same file in The Puzz and The Muze; keep both copies identical). It keeps one small cookie, `ck1`, on path `/` so both sites share it: the last 42 days of which dailies you finished, plus each site's best streak. It is only read by the pages themselves, though as a cookie the browser also sends it to GitHub Pages with each request (about 120 bytes, unused there).

## Your history

`stats.js` keeps every finished daily on the device in IndexedDB (database `puzz`, store `solves`, one row per day and game): the time taken, the Puzz streak at the time, and a small per-game `meta` object (moves, peeks, steps...). Finish screens show your record for that game ("12 solved · best 0:58 · median 1:40") and the home page shows your totals. Nothing leaves the device, and there are no accounts.
