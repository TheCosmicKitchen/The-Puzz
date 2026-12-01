// Word list edits, applied by every word game when it loads: Typeset, Dungeon Scrawl, Joannagrams and Clefdle.
// The big lists (typeset-words.js, and the lists inside joannagrams.html and clefdle.html) are never edited by hand;
// this file is the one place to say "not this word" or "this word too".
//
// How changes get here: the word editor in The Puzz Lab (lab/words.html) lets anyone search the lists, flag words
// and suggest removals and additions. "Send for approval" opens a GitHub issue listing them. Once approved, copy
// them into the two lists below (lower case, one word per line, with a short reason) and commit.
//
//   remove: the word stops counting anywhere. Typeset won't put it on a board or accept it, Scrawl and Joannagrams
//           won't accept it, and Clefdle skips it if it comes up as a day's answer. It doesn't change any other
//           day's puzzle: Joannagrams' daily pattern words and every game's daily order stay as they were.
//   add:    the word becomes a valid play in every game whose letters allow it. Added words are accepted, never
//           chosen as answers or boards, so they don't change anyone's daily puzzle either.
window.PuzzWordEdits = (function () {
  const remove = {
    // word: 'reason',
  };
  const add = {
    // word: 'reason',
  };

  const norm = w => String(w).trim().toLowerCase();
  const removed = new Set(Object.keys(remove).map(norm));
  const added = Object.keys(add).map(norm).filter(w => !removed.has(w));
  return {
    remove, add,
    // false for a removed word
    keep: w => !removed.has(norm(w)),
    removed: w => removed.has(norm(w)),
    // the added words, optionally only those a game can spell (a test such as w => /^[a-g]+$/.test(w))
    added: test => test ? added.filter(test) : added.slice(),
  };
})();
