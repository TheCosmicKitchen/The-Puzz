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
    // Offensive-word pass, Dec 2026 (prompted by feedback on RETARDED). Slurs, sexual slang and strong profanity go;
    // words whose everyday meaning is innocent stay (slag, cocked, prick, chinked, spade, paddy, colored, cracker),
    // queer and its forms stay (a reclaimed identity word, not a slur here),
    // and so do clinical words (penis, sperm).
    // Ableist slurs
    retard: 'ableist slur', retards: 'ableist slur', retarded: 'ableist slur', retarding: 'ableist slur',
    retardation: 'ableist slur', spastic: 'ableist slur', spastics: 'ableist slur', cretin: 'ableist slur',
    cretins: 'ableist slur', cretinism: 'ableist slur', imbecile: 'ableist slur', imbeciles: 'ableist slur',
    mongoloid: 'ableist slur', mongoloids: 'ableist slur', midget: 'ableist slur', midgets: 'ableist slur',
    cripple: 'ableist slur', cripples: 'ableist slur', schizo: 'ableist slur',
    // Racial and ethnic slurs
    nigger: 'racial slur', niggers: 'racial slur', nigga: 'racial slur', niggas: 'racial slur', negro: 'racial slur',
    coon: 'racial slur', coons: 'racial slur', chink: 'racial slur', chinks: 'racial slur', gook: 'racial slur',
    gooks: 'racial slur', wetback: 'racial slur', wetbacks: 'racial slur', gyp: 'ethnic slur', gyps: 'ethnic slur',
    gypped: 'ethnic slur', gypping: 'ethnic slur', gypsy: 'ethnic slur', darkie: 'racial slur', darkies: 'racial slur',
    honky: 'racial slur', honkies: 'racial slur', redskin: 'racial slur', redskins: 'racial slur', squaw: 'racial slur',
    squaws: 'racial slur', papoose: 'racial slur', dago: 'ethnic slur', dagos: 'ethnic slur', dagoes: 'ethnic slur',
    kraut: 'ethnic slur', krauts: 'ethnic slur', mick: 'ethnic slur', micks: 'ethnic slur', golliwog: 'racial slur',
    golliwogs: 'racial slur', wog: 'racial slur', wogs: 'racial slur', mulatto: 'racial slur', mulattoes: 'racial slur',
    coolie: 'racial slur', coolies: 'racial slur', gringo: 'ethnic slur', gringos: 'ethnic slur', jew: 'antisemitic (as a verb)',
    yid: 'antisemitic slur', yids: 'antisemitic slur', sheeny: 'antisemitic slur',
    // Homophobic slurs
    fag: 'homophobic slur', fags: 'homophobic slur', faggot: 'homophobic slur', faggots: 'homophobic slur',
    dyke: 'homophobic slur', dykes: 'homophobic slur', poof: 'homophobic slur', poofs: 'homophobic slur',
    poofter: 'homophobic slur', poofters: 'homophobic slur', sodomite: 'homophobic slur', sodomites: 'homophobic slur',
    sodomy: 'homophobic',
    // Misogynist slurs
    slut: 'misogynist slur', sluts: 'misogynist slur', whore: 'misogynist slur', whores: 'misogynist slur',
    whoring: 'misogynist slur', whoreish: 'misogynist slur', whorehouse: 'misogynist slur', bitch: 'misogynist slur',
    bitches: 'misogynist slur', bitched: 'profanity', bitching: 'profanity', bitchy: 'misogynist slur',
    cunt: 'misogynist slur', cunts: 'misogynist slur', hussy: 'misogynist slur', bimbo: 'misogynist slur',
    bimbos: 'misogynist slur', floozy: 'misogynist slur', slapper: 'misogynist slur', slappers: 'misogynist slur',
    harlot: 'misogynist slur', harlots: 'misogynist slur', strumpet: 'misogynist slur', strumpets: 'misogynist slur',
    hooker: 'misogynist slur', hookers: 'misogynist slur', wench: 'misogynist slur', wenches: 'misogynist slur',
    // Profanity
    fuck: 'profanity', fucks: 'profanity', fucked: 'profanity', fucking: 'profanity', fucker: 'profanity',
    fuckers: 'profanity', shit: 'profanity', shits: 'profanity', shitty: 'profanity', bullshit: 'profanity',
    bullshits: 'profanity', piss: 'profanity', pisses: 'profanity', pissed: 'profanity', pissing: 'profanity',
    pisser: 'profanity', pissers: 'profanity', asshole: 'profanity', arsed: 'profanity', arsing: 'profanity',
    wanks: 'profanity', wanked: 'profanity', wanking: 'profanity', wankers: 'profanity', tosser: 'profanity',
    tossers: 'profanity', bugger: 'profanity', buggers: 'profanity', buggered: 'profanity', buggering: 'profanity',
    buggery: 'profanity', bollocking: 'profanity', crappy: 'profanity', dick: 'profanity', dicks: 'profanity',
    // Sexual slang
    cums: 'sexual slang', cumming: 'sexual slang', dildos: 'sexual slang', porn: 'sexual slang', porno: 'sexual slang',
    orgasm: 'sexual', orgasms: 'sexual', horny: 'sexual slang', boner: 'sexual slang', boners: 'sexual slang',
    blowjob: 'sexual slang', blowjobs: 'sexual slang', clit: 'sexual slang', clits: 'sexual slang', tits: 'sexual slang',
    boobs: 'sexual slang', boobies: 'sexual slang', pussy: 'sexual slang', pussies: 'sexual slang', nympho: 'sexual slang',
    shagging: 'sexual slang', shagged: 'sexual slang',
    // Sexual violence and abuse
    rape: 'sexual violence', rapes: 'sexual violence', raped: 'sexual violence', raping: 'sexual violence', rapist: 'sexual violence',
    rapists: 'sexual violence', molest: 'abuse', molests: 'abuse', molested: 'abuse', molesting: 'abuse',
    molester: 'abuse', molesters: 'abuse', pedophile: 'abuse', pedophiles: 'abuse', pederast: 'abuse',
    pederasts: 'abuse', pederasty: 'abuse', incest: 'abuse',
    // Racist violence
    lynch: 'racist violence', lynches: 'racist violence', lynched: 'racist violence', lynching: 'racist violence',
    lyncher: 'racist violence', lynchers: 'racist violence',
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
