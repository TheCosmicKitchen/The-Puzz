// gRiddle: whose ticket is it? The rules and the puzzle maker. No page code, so it runs in the browser (window.Griddle) and in Node.
//
// It's your diner and it's closing time. 4 or 5 regulars are waiting to pay and their tickets are mixed up. Each numbered ticket carries its own
// evidence: what was in the meal, what was left on the plate, the bill, the tip and the booth. Match every ticket to a diner.
// It's all logic: the clues you start with (FACTS, below: what the staff saw) are always enough, and there is exactly one answer.
// Extra clues are only there for when you're stuck (helper). Each is something plain about one diner, and you never need one.
//
// Every night has one house rule (TWISTS) that changes what the tickets really mean, and the facts all go by the rule, not the print.
// On Hard the rule is a secret: three are chalked up, one is on, and working out which is part of the answer. There a way is the tickets plus which rule: [ticket, ticket, ..., rule].
// Nights are built backwards: first the house rule and the kinds of fact, then tickets and diners that make them work. A night is kept only if
// it has one answer, needs every fact, goes wrong if you miss the house rule, and can be worked out with nothing but crossing off (workOut): never a guess.
(function(root){
const PEOPLE=['Al','Bea','Cy','Dot','Ed','Flo','Gil','Hope'].map(n=>({n}));
const STUFF=['egg','cheese','bacon','beef','bread','potato','tomato','onion','mushroom','syrup'];   // each costs the diner $1
const MENU=[   // the same recipe and price every night, and no two prices alike
  {id:'chili',n:'Chili',has:['beef','tomato','onion','cheese'],$:9},{id:'steak',n:'Steak',has:['beef','potato','mushroom'],$:14},
  {id:'fries',n:'Loaded fries',has:['potato','cheese','bacon'],$:7},{id:'burger',n:'Burger',has:['beef','bread','cheese','onion'],$:11},
  {id:'hash',n:'Hash',has:['potato','onion','egg','bacon'],$:10},{id:'hoteggs',n:'Hot eggs',has:['egg','tomato'],$:8},
  {id:'soup',n:'Soup',has:['tomato','onion','bread'],$:5},{id:'omelette',n:'Omelette',has:['egg','cheese','mushroom'],$:6},
  {id:'pancakes',n:'Pancakes',has:['egg','syrup'],$:4},{id:'club',n:'Club sandwich',has:['bacon','bread','tomato'],$:12}];
const LEFT=['Clean plate','Left a bit','Left half','Left most'];
const STAFF={rosa:{n:'Rosa',knows:'the floor: booths and tips'},lou:{n:'Lou',knows:'what came back on the plates'},hank:{n:'Hank',knows:'the kitchen'},mim:{n:'Mim',knows:'the books'}};

// ---- the clues. Every clue is given twice: show() in symbols, which is what the page draws, and say() in words, for when it's tapped and for screen readers.
// If a new kind of clue can't be drawn with the symbols below, leave it out: they're all anybody has to learn, and they match what's printed on the tickets.
//   who:2 a diner · booth:2 that diner's booth · table:1 Booth 1 · food:egg · plate:0 how much was left, 0 a clean plate to 3 most, and 2+ half or more · rule:1 a house rule
//   tag:$ what's being compared · plate food left on the plate · q:just 1 how many of the things after it · n:$15 a number · no:food:egg not that
//   > < = ≠ + as usual · → and then · ( ) one half of an "or" or an "if"
// make(c, ...diners) returns {f, say, show}: f(way) is what happened if that's the answer, and say and show put that as a clue (say gives null: never say that one).
// own: 1 for the ones only somebody running a diner would know. logic: 1 for an "or" or an "if". on: who it's about (one diner, two or three)
const yn=(yes,no)=>v=>v?yes:no,cap=s=>s[0].toUpperCase()+s.slice(1),W=d=>'who:'+d;
const versus=(c,s,t,g,win,same,tag,as='who:',op='>')=>({f:a=>Math.sign(g(a,s)-g(a,t)),say:v=>v?win(c.N(v>0?s:t),c.N(v>0?t:s)):same,show:v=>v?[tag,as+(v>0?s:t),op,as+(v>0?t:s)]:[tag,as+s,'=',as+t]});
const count=(c,trio,test,say,show)=>{const names=`${c.N(trio[0])}, ${c.N(trio[1])} and ${c.N(trio[2])}`;return{f:a=>trio.filter(d=>test(c.T(a,d))).length,say:v=>cap(say(['none of ','just one of ','exactly two of ','all of '][v]+names)),show:v=>['q:'+['none','just 1','just 2','all 3'][v],...trio.map(W),...show]}};
// single things about one diner: f(way), then yes and no in words, y and n in symbols
const has=(c,d,i)=>({d,f:a=>c.T(a,d).has.includes(i),yes:`${c.N(d)} had ${i}`,no:`${c.N(d)} didn’t have ${i}`,y:[W(d),'food:'+i],n:[W(d),'no:food:'+i]}),sat=(c,d,b)=>({d,f:a=>c.T(a,d).booth===b,yes:`${c.N(d)} ate in Booth ${b}`,no:`${c.N(d)} didn’t eat in Booth ${b}`,y:[W(d),'table:'+b],n:[W(d),'no:table:'+b]});
const tipped=(c,d)=>({d,f:a=>c.T(a,d).tip>0,yes:`${c.N(d)} left a tip`,no:`${c.N(d)} didn’t leave a tip`,y:[W(d),'tag:tip'],n:[W(d),'tag:no tip']});
const clean=(c,d)=>({d,f:a=>!c.T(a,d).left,yes:`${c.N(d)} finished all the food`,no:`${c.N(d)} didn’t finish the food`,y:[W(d),'plate:0'],n:[W(d),'no:plate:0']}),bill=(c,d,k)=>({d,f:a=>c.T(a,d).$>k,yes:`${c.N(d)}’s bill was over $${k}`,no:`${c.N(d)}’s bill was $${k} or less`,y:['tag:$',W(d),'>','n:$'+k],n:['tag:$',W(d),'<','n:$'+(k+1)]});
const floor=(c,d)=>c.pick([sat(c,d,c.pick(c.booths)),sat(c,d,c.pick(c.booths)),tipped(c,d)]),food=(c,d)=>has(c,d,c.pick(c.stock)),spent=(c,d)=>bill(c,d,c.pick(c.tix).$),any=(c,d)=>c.pick([floor(c,d),floor(c,d),food(c,d),food(c,d),clean(c,d),spent(c,d)]);
// pair and need are for explaining it: need(i, v) is what the other half has to be when half i is v (nothing if it doesn't matter)
// and putting them together. "Or" always says it can be both, and an "if" says nothing about what happens when the first half isn't so
const half=t=>['(',...t,')'],turn=(c,s,t)=>c.pick([[s,t],[t,s]]);
const either=(p,q)=>({parts:[p.f,q.f],pair:[p,q],need:(i,v)=>v?undefined:true,f:a=>p.f(a)||q.f(a),say:yn(`${p.yes} or ${q.yes} (maybe both).`,null),show:()=>['q:1 or both',...half(p.y),...half(q.y)]});
const onlyone=(p,q)=>({parts:[p.f,q.f],pair:[p,q],need:(i,v)=>!v,f:a=>p.f(a)!==q.f(a),say:yn(`Only one of these is true: ${p.yes}, or ${q.yes}.`,null),show:()=>['q:just 1',...half(p.y),...half(q.y)]});
const ifthen=(c,p,q)=>{const no=c.pick([0,1]);return{parts:[p.f,q.f],pair:[p,q],need:(i,v)=>i?v===!!no?false:undefined:v?!no:undefined,f:a=>!p.f(a)||q.f(a)!==!!no,say:yn(`If ${p.yes}, ${no?q.no:q.yes}.`,null),show:()=>['q:if',...half(p.y),'→',...half(no?q.n:q.y)]}};
const FACTS={
  // Rosa runs the floor
  together:{staff:'rosa',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).booth===c.T(a,t).booth,say:yn(`${c.N(s)} and ${c.N(t)} ate together.`,`${c.N(s)} and ${c.N(t)} didn’t eat together.`),show:v=>['tag:Booth',W(s),v?'=':'≠',W(t)]})},
  howmany:{staff:'rosa',on:'two',make:(c,s,t)=>{const b=c.pick(c.booths),A=c.N(s),B=c.N(t);return{pair:[sat(c,s,b),sat(c,t,b)],need:(i,v)=>!v,f:a=>(c.T(a,s).booth===b)+(c.T(a,t).booth===b),say:v=>[`Neither ${A} nor ${B} ate in Booth ${b}.`,`Just one of ${A} and ${B} ate in Booth ${b}.`,`Both ${A} and ${B} ate in Booth ${b}.`][v],show:v=>['q:'+['none','just 1','both'][v],W(s),W(t),'table:'+b]}}},
  tip:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).tip,(x,y)=>`${x} tipped more than ${y}.`,`${c.N(s)} and ${c.N(t)} tipped the same.`,'tag:Tip')},
  tipjar:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.booth===c.T(a,d).booth,'tip'),(x,y)=>`${x}’s booth tipped more than ${y}’s.`,null,'tag:All tips','booth:');return{...v,f:a=>c.T(a,s).booth===c.T(a,t).booth?0:v.f(a)}}},
  stiffed:{staff:'rosa',own:1,on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).tip),say:yn(`Someone in ${c.N(s)}’s booth left no tip.`,`Everyone in ${c.N(s)}’s booth left a tip.`),show:v=>v?['q:1 or more','booth:'+s,'tag:no tip']:['q:all','booth:'+s,'tag:tip']})},
  orfloor:{staff:'rosa',logic:1,on:'two',make:(c,s,t)=>either(floor(c,s),floor(c,t))},
  iffloor:{staff:'rosa',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,floor(c,s),floor(c,t))}},
  ifor:{staff:'rosa',logic:1,on:'three',make:(c,...stu)=>{const[s]=stu.splice(c.pick([0,1,2]),1),p=any(c,s),q=any(c,stu[0]),r=any(c,stu[1]);return{parts:[p.f,q.f,r.f],f:a=>!p.f(a)||q.f(a)||r.f(a),say:yn(`If ${p.yes}, ${q.yes} or ${r.yes} (maybe both).`,null),show:()=>['q:if',...half(p.y),'→','q:1 or both',...half(q.y),...half(r.y)]}}},
  // Lou clears the booths
  left:{staff:'lou',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).left,(x,y)=>`${x} left more food than ${y}.`,`${c.N(s)} and ${c.N(t)} left the same amount of food.`,'plate')},
  cleared:{staff:'lou',on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).left),say:yn(`Someone in ${c.N(s)}’s booth finished all their food.`,`Nobody in ${c.N(s)}’s booth finished all their food.`),show:v=>[v?'q:1 or more':'q:none','booth:'+s,'plate:0']})},
  waste:{staff:'lou',own:1,on:'three',make:(c,...d)=>count(c,d,x=>x.left>1,w=>`${w} left half their food or more.`,['plate:2+'])},
  ifplate:{staff:'lou',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,clean(c,s),clean(c,t))}},
  // Hank runs the kitchen
  share:{staff:'hank',on:'two',make:(c,s,t)=>({f:a=>c.both(c.T(a,s),c.T(a,t))>0,say:yn(`${c.N(s)}’s and ${c.N(t)}’s meals had an ingredient in common.`,`${c.N(s)}’s and ${c.N(t)}’s meals had no ingredients in common.`),show:v=>[W(s),'+',W(t),v?'q:an ingredient in common':'q:no ingredients in common']})},
  had:{staff:'hank',on:'one',make:(c,s)=>{const x=food(c,s);return{f:x.f,say:v=>(v?x.yes:x.no)+'.',show:v=>v?x.y:x.n}}},
  boothhad:{staff:'hank',on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{f:a=>c.booth(a,s).some(e=>c.T(a,e).has.includes(i)),say:yn(`Someone in ${c.N(s)}’s booth had ${i}.`,`Nobody in ${c.N(s)}’s booth had ${i}.`),show:v=>[v?'q:1 or more':'q:none','booth:'+s,'food:'+i]}}},
  out:{staff:'hank',own:1,on:'three',make:(c,...d)=>{const i=c.pick(c.stock);return count(c,d,x=>x.has.includes(i),w=>`${w} had ${i}.`,['food:'+i])}},
  orhad:{staff:'hank',logic:1,on:'two',make:(c,s,t)=>either(food(c,s),food(c,t))},
  ifhad:{staff:'hank',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,food(c,s),food(c,t))}},
  // Mim does the books
  price:{staff:'mim',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$,(x,y)=>`${x}’s bill was bigger than ${y}’s.`,`${c.N(s)}’s and ${c.N(t)}’s bills were the same.`,'tag:$')},
  sumover:{staff:'mim',on:'two',make:(c,s,t)=>{const k=c.pick([12,15,18,20,22]);return{f:a=>c.T(a,s).$+c.T(a,t).$>k,say:yn(`${c.N(s)} and ${c.N(t)} spent over $${k} between them.`,`${c.N(s)} and ${c.N(t)} spent less than $${k+1} between them.`),show:v=>['tag:$',W(s),'+',W(t),v?'>':'<','n:$'+(v?k:k+1)]}}},
  comp:{staff:'mim',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.booth===c.T(a,d).booth,'$'),(x,y)=>`${x}’s booth ran up a bigger bill than ${y}’s.`,null,'tag:Total $','booth:');return{...v,f:a=>c.T(a,s).booth===c.T(a,t).booth?0:v.f(a)}}},
  cover:{staff:'mim',own:1,on:'one',make:(c,s)=>{const k=c.pick([11,14,17,19,24]);return{f:a=>c.sum(a,x=>x.booth===c.T(a,s).booth,'$')>k,say:yn(`${c.N(s)}’s booth spent over $${k} in all.`,`${c.N(s)}’s booth spent less than $${k+1} in all.`),show:v=>['tag:Total $','booth:'+s,v?'>':'<','n:$'+(v?k:k+1)]}}},
  orbill:{staff:'mim',logic:1,on:'two',make:(c,s,t)=>either(spent(c,s),spent(c,t))},
  ifbill:{staff:'mim',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,spent(c,s),spent(c,t))}},
  xor:{staff:'mim',logic:1,on:'two',make:(c,s,t)=>onlyone(any(c,s),any(c,t))}};
// ---- the house rules, one a night. pick(r, tix, who) finds something for it to be about (or nothing, if these tickets don't suit it); real(ticket, its row, the rule) is that ticket as it really was.
// diner: it only changes one person's ticket, whichever that is. hits: the clues it can change. show: the rule in the same symbols as the clues
const BILLS=['orbill','ifbill','price','sumover','comp','cover'],shared=(tix,b)=>STUFF.filter(i=>tix.some(x=>x.booth===b&&x.has.includes(i)));
const TWISTS={
  critic:{hits:BILLS,pick:(r,tix)=>({booth:r.pick(tix).booth}),real:(x,t,k)=>x.booth===k.booth?{...x,$:0}:x,title:k=>`Critic in Booth ${k.booth}`,show:k=>['table:'+k.booth,'→','n:$0'],text:k=>`There’s a food critic in Booth ${k.booth}, so that whole booth ate free.`},
  special:{hits:BILLS,pick:(r,tix)=>({i:some(r,tix)}),real:(x,t,k)=>x.has.includes(k.i)?{...x,$:x.$-3}:x,title:k=>cap(k.i)+' special',show:k=>['food:'+k.i,'→','n:−$3'],text:k=>`Anything with ${k.i} was $3 off. The tickets show the full price.`},
  swap:{hits:['orhad','ifhad','share','had','boothhad','out'],pick:(r,tix)=>{const i=some(r,tix);return{i,j:r.pick(STUFF.filter(j=>j!==i))}},real:(x,t,k)=>x.has.includes(k.i)?{...x,has:[...new Set(x.has.map(i=>i===k.i?k.j:i))]}:x,title:k=>`No ${k.i} left`,show:k=>['no:food:'+k.i,'→','food:'+k.j],text:k=>`The kitchen was out of ${k.i}, so anything with ${k.i} came with ${k.j} instead.`},
  shared:{hits:['orhad','ifhad','share','had','out'],pick:(r,tix)=>{const b=r.pick(tix).booth,all=shared(tix,b);return tix.some(x=>x.booth===b&&x.has.length<all.length)&&{booth:b,all}},real:(x,t,k)=>x.booth===k.booth?{...x,has:k.all}:x,title:k=>`Booth ${k.booth} shared`,show:k=>['table:'+k.booth,'→',...k.all.map(i=>'food:'+i)],text:k=>`Everyone in Booth ${k.booth} tried everything on the table, so they all had every ingredient.`},
  birthday:{hits:BILLS,diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,$:0}),title:(k,who)=>`${who[k.d].n}’s birthday`,show:k=>[W(k.d),'→','n:$0'],text:(k,who)=>`${who[k.d].n}’s meal is on the house, so ${who[k.d].n}’s bill is $0.`},
  doggybag:{hits:['ifplate','left','cleared','waste'],diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,left:0}),title:()=>'Doggy bag',show:k=>[W(k.d),'→','plate:0'],text:(k,who)=>`${who[k.d].n} took the leftovers home, so ${who[k.d].n}’s plate counts as clean.`}};
const some=(r,tix)=>r.pick(STUFF.filter(i=>{const k=tix.filter(x=>x.has.includes(i)).length;return k&&k<tix.length}));   // an ingredient that's in some of the meals but not all
// rules: how many house rules are chalked up (only one is on). facts: how many, on top of what somebody can't have. link: how many facts you have to put together at the hardest moment. logic: how many of them are an "or" or an "if". kinds: which facts can turn up
const EASY=['together','left','price','share','had','tip','stiffed','out','waste','howmany','sumover','orhad','ifhad','ifplate','xor'],MEDIUM=[...EASY,'ifor','orfloor','iffloor','orbill','ifbill','cleared','boothhad','tipjar','comp'],HARD=[...MEDIUM,'cover'];
const LEVELS={easy:{seats:4,rules:1,facts:[3,4],link:[1,1],logic:[0,1],kinds:EASY},medium:{seats:4,rules:1,facts:[4,5],link:[2,2],logic:[1,2],kinds:MEDIUM},hard:{seats:5,rules:3,facts:[6,8],link:[2,2],logic:[2,3],kinds:HARD}};

function rng(seed){let h=1779033703;for(const c of String(seed)){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19}
  const r=()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  r.i=n=>Math.floor(r()*n);r.pick=a=>a[r.i(a.length)];r.mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r.i(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};return r}
const orders={};   // every way to match n tickets to n diners: way[diner] = ticket
const allOrders=n=>orders[n]??=(function go(a){return a.length===n?[a]:Array.from({length:n},(_,i)=>i).filter(i=>!a.includes(i)).flatMap(i=>go([...a,i]))})([]);

// ---- can it be worked out on paper? Only ever crossing off, the way a person does: take one fact (or two together, up to most), and cross off
// whatever can't fit with it and the crosses so far. Returns how many facts had to be put together at the hardest moment, or nothing if it gets stuck.
// ways: [ticket, ticket, ..., rule]. said[fact][way]: what that fact would say about that way. one: the answer's place in ways
function workOut(ways,said,one,most){const wide=ways[0].length,fits=ids=>{const m=Array(wide).fill(0);for(const i of ids)for(let d=0;d<wide;d++)m[d]|=1<<ways[i][d];return m};
  let view=ways.map((_,i)=>i),marks=fits(view),link=0,moves=0;const sets=[[],...Array.from({length:most},()=>[])];(function add(set,from){for(let j=from;j<said.length;j++){const s=[...set,j];sets[s.length].push(s);if(s.length<most)add(s,j+1)}})([],0);
  while(view.length>1){let found=null;for(let k=1;k<=most&&!found;k++)for(const set of sets[k]){const m=fits(view.filter(i=>set.every(j=>said[j][i]===said[j][one])));if(m.some((x,d)=>x!==marks[d])){found=m;link=Math.max(link,k);moves++;break}}
    if(!found)return null;marks=found;for(;;){view=view.filter(i=>ways[i].every((t,d)=>marks[d]>>t&1));const m=fits(view);if(m.every((x,d)=>x===marks[d]))break;marks=m}}
  return{link,moves}}

// ---- extra clues, one at a time, for when you're stuck. Each one is picked to help with the notes you've made:
// first anything that shows up a wrong note, then whatever clears the most, and one that would give a ticket away only when nothing else is left.
// had: the extra clues so far. notes[diner][ticket]: 0 not sure, 1 no, 2 yes (on Hard the last row is the rules). Returns nothing once the extra clues alone give the whole answer
function helper(all,facts,plain,r){const row=all[0].map(()=>0),fits=c=>all.reduce((m,w)=>{if(!c||c.f(w)===c.is)w.forEach((v,d)=>m[d]|=1<<v);return m},row.slice()),base=fits(),off=c=>fits(c).map((m,d)=>base[d]&~m),bits=m=>base.reduce((b,_,v)=>b+(m>>v&1),0);let start,pool;
  return(had,notes)=>{start??=facts.map(off);pool??=r.mix(plain.filter(c=>!facts.some(f=>f.text===c.text))).map(c=>({...c,is:true})).map(c=>({...c,off:off(c)}));for(const told of [start,[]]){const known=row.map((_,d)=>[...told,...had.map(c=>c.off)].reduce((m,o)=>m|o[d],0));let best=null,top=-Infinity;   // new things first, then plainer ways to say what the clues already do
    for(const c of pool){if(c.off.every((o,d)=>!(o&~known[d])))continue;let score=-.5*had.filter(h=>h.kind===c.kind).length-.5*had.filter(h=>h.d===c.d).length;
      c.off.forEach((o,d)=>{const keep=base[d]&~o&~known[d];notes[d].forEach((v,t)=>{if(o>>t&1)score+=v===2?40:v||known[d]>>t&1?0:1});if(o&&notes[d].every((v,t)=>!(keep>>t&1)||v===1))score+=40;if(o&&bits(base[d]&~o)===1)score-=20});if(score>top){top=score;best=c}}
    if(best)return best}return null}}

// ---- the way to the answer, for when somebody gives up: the same crossing off as workOut, one step at a time, each with its reason in words.
// A step is {clues, off, yes, rules, on, why, look}: off and yes are the [diner, ticket] pairs it crosses off and settles, rules the house rules it rules out,
// on the rule once only one is left, and look what on the tickets it turns on ('$', 'tip', 'booth', 'plate' or an ingredient).
// Always the plainest step there is: what's left over first, then one clue (the simplest kinds first), and clues put together only when nothing else gets anywhere
const list=(a,and='or')=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a.at(-1);
const CMP={price:['is cheaper than','costs more than','costs the same as'],tip:['has a smaller tip than','has a bigger tip than','has the same tip as'],left:['has less food left than','has more food left than','has the same amount left as'],comp:['is from a booth that spent less than','is from a booth that spent more than'],tipjar:['is from a booth that tipped less than','is from a booth that tipped more than']};   // what the other ticket would have to be: less, more, the same
const REL={together:v=>v?'is in the same booth as':'is in a different booth from',share:v=>v?'has an ingredient in common with':'has no ingredients in common with'};
function explain(p){const n=p.who.length,N=d=>p.who[d].n,no=t=>'#'+p.tix[t].no,fine=new Set(p.all.map(w=>w.join())),ways=allOrders(n).flatMap(w=>p.secret?p.rules.map((_,k)=>[...w,k]):[w]);
  const clues=[{...p.can,kind:'can',of:[p.who.findIndex(w=>w.no)],ok:w=>fine.has(w.join())},...p.facts.map(c=>({...c,ok:w=>c.f(w)===c.is}))].map(c=>({c,ok:ways.map(c.ok)}));
  const full=(1<<n)-1,marks=[...p.who.map(()=>full),...(p.secret?[(1<<p.rules.length)-1]:[])],done=new Set(),steps=[],bits=m=>[...Array(9).keys()].filter(i=>m>>i&1),lone=m=>m&&!(m&m-1);
  const rank=({c})=>(c.kind==='can'?0:c.kind==='had'?1:c.kind==='comp'||c.kind==='tipjar'?4:CMP[c.kind]?2:REL[c.kind]||c.kind==='sumover'?3:c.kind==='ifor'||c.kind==='waste'||c.kind==='out'?6:c.pair?5:4)+(!settled()&&bends(c)?4:0);
  const look=cs=>[...new Set(cs.flatMap(c=>c.show.flatMap(t=>/^tag:(Total )?\$/.test(t)?['$']:/^tag:(tip|no tip|Tip|All tips)/.test(t)?['tip']:/^(booth|table|no:table|tag:Booth)/.test(t)?['booth']:/^(no:)?plate/.test(t)?['plate']:/^(no:)?food:/.test(t)?[t.split(':').at(-1)]:/in common/.test(t)?STUFF:[])))].concat(cs.some(c=>/^(tipjar|comp|cover|stiffed|cleared|boothhad)$/.test(c.kind))?['booth']:[]).filter((x,i,a)=>a.indexOf(x)===i);
  const settled=()=>!p.secret||lone(marks[n]),rule=()=>p.rules[p.secret?bits(marks[n])[0]:0],bends=c=>bits(p.secret?marks[n]:1).some(k=>c.kind!=='can'&&TWISTS[p.rules[k].id].hits.includes(c.kind));
  // what's wrong with a ticket, for the clues that come down to the ticket on its own: v is what the clue says, t the ticket's number
  const and=x=>list(x,'and'),food=c=>c.show.at(-1).split(':').at(-1),ALONE={had:(v,t,c)=>v?`There’s no ${food(c)} in ${list(t)}`:`There’s ${food(c)} in ${and(t)}`,
    howmany:(v,t,c)=>v===1?0:`${and(t)} ${t.length>1?'are':'is'}${v?'n’t':''} in Booth ${food(c)}`,out:(v,t,c)=>v===1||v===2?0:v?`There’s no ${food(c)} in ${list(t)}`:`There’s ${food(c)} in ${and(t)}`,
    waste:(v,t)=>v===1||v===2?0:`${and(t)} ${t.length>1?'have':'has'} ${v?'less than half':'half or more'} left`,
    stiffed:(v,t)=>v?`Everyone in the booth for ${list(t)} tipped`:`Somebody in the booth for ${list(t)} didn’t tip`,cleared:(v,t)=>`There’s ${v?'no':'a'} clean plate in the booth for ${list(t)}`,boothhad:(v,t,c)=>`${v?'Nobody':'Somebody'} in the booth for ${list(t)} had ${food(c)}`,cover:(v,t,c)=>`The booth for ${list(t)} spent ${v?`${c.show.at(-1).slice(2)} or less`:c.show.at(-1).slice(2)+' or more'}`};
  // a whole way with these two on these tickets and everybody else on whatever's left: enough for a clue about two people
  const suppose=(d,t,o,u)=>{const w=Array(n).fill(-1);w[d]=t;w[o]=u;const free=p.tix.map((_,i)=>i).filter(i=>i!==t&&i!==u);const a=w.map(v=>v<0?free.shift():v);return p.secret?[...a,bits(marks[n])[0]]:a};
  function because(cs,off,gone){const c=cs[0],why=[],mine=p.who.map((_,d)=>({d,t:off.filter(o=>o[0]===d).map(o=>o[1])})).filter(x=>x.t.length),one=cs.length===1,bent=c.kind!=='can'&&bends(c),known=!bent||settled(),guest=bent&&known&&TWISTS[rule().id].diner?rule().d:-1;let left=mine;
    const drop=(x,t)=>{left=left.map(y=>y===x||y.d===x.d?{d:y.d,t:y.t.filter(u=>!t.includes(u))}:y).filter(y=>y.t.length)},nots=(t,d)=>`so ${t.length>1?'those aren’t':'that’s not'} ${N(d)}’s.`,fits=(x,t,o,is)=>bits(marks[o]).every(u=>u===t||!is(suppose(x.d,t,o,u)));
    if(one)for(const x of mine){const ts=x.t.map(no);
      if(!c.of.includes(x.d)){   // somebody the clue isn't about loses a ticket when the ones it is about have to have it
        const t=x.t.filter(t=>p.who.every((_,e)=>c.of.includes(e)||!(marks[e]>>t&1)||off.some(o=>o[0]===e&&o[1]===t)));if(t.length&&t.length<=c.of.length&&c.of.length<3&&known){const them=mine.filter(y=>!c.of.includes(y.d)&&y.t.join()===x.t.join());if(t.length===x.t.length){if(them[0]===x)why.push(`${list(c.of.map(N),t.length===c.of.length?'and':'or')} must have ${and(t.map(no))} for this to be true, so ${t.length>1?'they’re':'it’s'} not ${list(them.map(y=>N(y.d)+'’s'))}.`);drop(x,x.t)}}continue}
      if(c.kind==='can'){why.push(`There’s ${p.who[x.d].no} in ${and(ts)}, ${nots(ts,x.d)}`);drop(x,x.t);continue}
      if(!known)continue;
      if(ALONE[c.kind]&&guest<0){const text=ALONE[c.kind](c.is===true?1:+c.is,ts,c);if(c.kind==='howmany'||c.kind==='out'||c.kind==='waste'){const all=c.kind==='howmany'?2:3,v=c.is;if(v===0||v===all){const R=rule(),t=x.t.filter(t=>{const y=TWISTS[R.id].diner?p.tix[t]:TWISTS[R.id].real(p.tix[t],t,R);return (c.kind==='howmany'?y.booth===+food(c):c.kind==='out'?y.has.includes(food(c)):y.left>1)===(v===0)});if(t.length){why.push(ALONE[c.kind](v,t.map(no),c)+', '+nots(t,x.d));drop(x,t)}}}else if(text){why.push(text+', '+nots(ts,x.d));drop(x,x.t)}if(!left.some(y=>y.d===x.d))continue}
      if(c.pair&&(c.kind!=='howmany'||c.is===1)){const i=c.pair.findIndex(h=>h.d===x.d),h=c.pair[i],q=c.pair[1-i],o=q.d;for(const v of [true,false]){const want=c.need(i,v);if(want===undefined)continue;const t=x.t.filter(t=>{const u=bits(marks[o]).find(u=>u!==t);return u!==undefined&&h.f(suppose(x.d,t,o,u))===v&&fits(x,t,o,a=>q.f(a)===want)});if(!t.length)continue;why.push(`With ${list(t.map(no))}, ${v?h.yes:h.no}. Then it needs “${want?q.yes:q.no}”, and no ticket ${N(o)} could have fits.`);drop(x,t)}continue}
      if(CMP[c.kind]||REL[c.kind]||c.kind==='sumover'){const o=c.of.find(d=>d!==x.d),t=x.t.filter(t=>fits(x,t,o,a=>c.f(a)===c.is)),both=c.kind==='comp'||c.kind==='tipjar';if(!t.length)continue;
        if(guest===o&&!both){why.push(`${N(o)}’s ${rule().id==='birthday'?'bill is $0':'plate counts as clean'} by the house rule, so ${list(t.map(no))} can’t be ${N(x.d)}’s.`);drop(x,t)}
        else if(guest<0||!both&&!c.of.includes(guest)){const rel=CMP[c.kind]?CMP[c.kind][c.is===0?2:(c.is>0)===(x.d===c.of[0])?0:1]:c.kind==='sumover'?`adds up to ${c.is?'over':'less than'} ${c.show.at(-1).slice(2)} with`:REL[c.kind](c.is);why.push(`No ticket ${N(o)} could have ${rel} ${list(t.map(t=>no(t)+(both?'’s':'')))}, ${nots(t,x.d)}`);drop(x,t)}}}
    const it=cs.length>2?'these three couldn’t all be true':cs.length>1?'these two couldn’t both be true':'this couldn’t be true';
    if(left.length)why.push(`${why.length?'And if':'If'} ${list(left.map(x=>`${N(x.d)} had ${list(x.t.map(no))}`))}, ${it}.`);if(gone.length)why.push(`If ${list(gone.map(k=>`“${p.rules[k].title}”`))} was on, ${it}.`);return why}
  const take=(off,gone=[])=>{off.forEach(([d,t])=>marks[d]&=~(1<<t));gone.forEach(k=>marks[n]&=~(1<<k))};
  function leftover(){   // no clue needed: somebody with one ticket left, a ticket with one person left, or two people with two tickets between them
    const all=p.who.map((_,d)=>d),who=t=>all.filter(d=>marks[d]>>t&1),settle=(d,t,text)=>{const off=[...all.filter(e=>e!==d&&marks[e]>>t&1).map(e=>[e,t]),...bits(marks[d]).filter(u=>u!==t).map(u=>[d,u])];done.add(d);take(off);return{off,yes:[[d,t]],text}};
    for(const d of all)if(!done.has(d)&&lone(marks[d])){const t=bits(marks[d])[0];return settle(d,t,who(t).length>1?`${no(t)} is the only ticket left for ${N(d)}, so it’s nobody else’s.`:[t,d])}
    for(const t of all){const w=who(t);if(w.length===1&&!done.has(w[0]))return settle(w[0],t,`Nobody else can have ${no(t)}, so it’s ${N(w[0])}’s.`)}
    for(let size=2;size<n-1;size++)for(let set=1;set<=full;set++){const ds=bits(set);if(ds.length!==size)continue;const m=ds.reduce((m,d)=>m|marks[d],0),off=all.filter(d=>!ds.includes(d)).flatMap(d=>bits(marks[d]&m).map(t=>[d,t]));if(bits(m).length===size&&off.length){take(off);return{off,yes:[],text:`${list(bits(m).map(no),'and')} have to go to ${list(ds.map(N),'and')}, so they’re nobody else’s.`}}}}
  const start=p.secret?{why:['Only one of these is on tonight. Until you know which, a ticket is only out if it’s out whichever one is on.'],look:[]}:{why:[p.rules[0].text],look:[]};steps.push({clues:[],off:[],yes:[],rules:[],on:p.secret?null:0,start:1,...start});
  while(done.size<n||!settled()){const lines=[];for(let x;(x=leftover());)lines.push(x);
    if(lines.length){steps.push({clues:[],off:lines.flatMap(x=>x.off),yes:lines.flatMap(x=>x.yes),rules:[],on:null,why:[...lines.filter(x=>typeof x.text==='string').map(x=>x.text),...[lines.map(x=>x.text).filter(Array.isArray)].filter(x=>x.length).map(x=>`That leaves ${list(x.map(([t,d])=>`${no(t)} for ${N(d)}`),'and')}.`)],look:[]});continue}
    const view=ways.map((_,i)=>i).filter(i=>ways[i].every((v,d)=>marks[d]>>v&1));let best=null;
    const attempt=set=>{const m=marks.map(()=>0);for(const i of view)if(set.every(x=>x.ok[i]))ways[i].forEach((v,d)=>m[d]|=1<<v);const off=[],gone=[];m.forEach((x,d)=>bits(marks[d]&~x).forEach(t=>d<n?off.push([d,t]):gone.push(t)));const got=off.length+gone.length;if(!got)return;const score=-10*set.reduce((t,x)=>t+rank(x),0)+got;if(!best||score>best.score)best={set,off,gone,score}};
    clues.forEach(x=>attempt([x]));if(!best)clues.forEach((x,i)=>clues.slice(i+1).forEach(y=>attempt([x,y])));if(!best)clues.forEach((x,i)=>clues.slice(i+1).forEach((y,j)=>i&&attempt([clues[0],x,y])));if(!best)return null;
    const cs=best.set.map(x=>x.c),was=settled(),why=because(cs,best.off,best.gone);take(best.off,best.gone);const on=!was&&settled()?bits(marks[n])[0]:null;if(on!==null)why.push(`That leaves “${p.rules[on].title}”, so that’s tonight’s house rule.`);
    steps.push({clues:cs,off:best.off,yes:[],rules:best.gone,on,why,look:look(cs)})}
  return steps}

const open=(all,parts)=>{const seen=new Set(all.map(w=>parts.reduce((k,p)=>2*k+p(w),0)));return parts.length<3?seen.size===4:[4,5,6,7].every(k=>seen.has(k))&&seen.size>4};   // every part of an "or" or an "if" has to be an open question, so none of it is just for show

// ---- building a night, backwards
function dealDeck(r,L,twists){   // the kinds of fact come first. All different, from at least three of the staff, a good share of them an owner's, and at least one the house rule can bend
  for(;;){const n=L.facts[0]+r.i(L.facts[1]-L.facts[0]+1),deck=r.mix(L.kinds).slice(0,n),logic=deck.filter(k=>FACTS[k].logic).length;if(logic>=L.logic[0]&&logic<=L.logic[1]&&new Set(deck.map(k=>FACTS[k].staff)).size>=3&&deck.filter(k=>FACTS[k].own).length>=Math.floor(n/3)&&twists.every(t=>deck.some(k=>t.hits.includes(k))))return deck}}
function printTickets(r,n){   // at least two share a booth
  const booths=n===4?r.pick([[1,1,2,2],[1,1,2,3]]):r.pick([[1,1,2,2,3],[1,1,1,2,2]]);
  for(;;){const b=r.mix(booths),tix=r.mix(MENU).slice(0,n).map((m,i)=>({...m,booth:b[i],left:r.i(4),tip:r.i(5)})),kinds=k=>new Set(tix.map(x=>x[k])).size;
    if(kinds('left')<3||kinds('tip')<3)continue;
    let no=12+r.i(70);const seen=[];tix.forEach(x=>{if(!seen.includes(x.booth))seen.push(x.booth)});   // booths are numbered as they first come up
    return tix.map((x,t)=>({...x,booth:seen.indexOf(x.booth)+1,no:no+=1+r.i(2)}))}}
function dealer(r,who,tix,rules){   // puts a kind of fact to actual diners at this night's tables
  const n=who.length,all=who.map((_,d)=>d),fussy=who.findIndex(w=>w.no),secret=rules.length>1,print=all.map(()=>tix),real=rules.map(({twist,rule})=>all.map(d=>tix.map((x,t)=>!twist.diner||rule.d===d?twist.real(x,t,rule):x)));let view=null;   // real[rule][diner][ticket]: that ticket as it really was, if it's theirs
  const T=(a,d)=>(view||real[a[n]||0])[d][a[d]],c={tix,T,pick:r.pick,N:d=>who[d].n,no:who[fussy].no,titles:rules.map(({twist,rule})=>twist.title(rule,who)),booths:[...new Set(tix.map(x=>x.booth))],stock:STUFF.filter(i=>tix.some(x=>x.has.includes(i))),
    booth:(a,d)=>[d,...all.filter(e=>e!==d&&T(a,e).booth===T(a,d).booth)],sum:(a,is,k)=>all.reduce((t,d)=>t+(is(T(a,d))?T(a,d)[k]:0),0),both:(x,y)=>x.has.filter(i=>y.has.includes(i)).length,can:(d,x)=>!x.has.includes(who[d].no)};
  return{allowed:()=>rules.flatMap((_,k)=>allOrders(n).filter(w=>w.every((t,d)=>c.can(d,(view||real[k])[d][t]))).map(w=>secret?[...w,k]:w)),   // nobody has what they can't have
    asPrinted:go=>{view=print;const v=go();view=null;return v},   // what you'd think if you missed the house rule
    deal:kind=>{const V=FACTS[kind],m=r.mix(all),two=m.slice(0,2).sort((a,b)=>a-b),d={one:m.slice(0,1),two,three:m.slice(0,3).sort((a,b)=>a-b)}[V.on];return{kind,of:d,staff:V.staff,own:!!V.own,...V.make(c,...d)}},
    plain:truth=>all.flatMap(d=>{const x=T(truth,d),A=c.N(d),as=(kind,staff,p)=>{const v=p.f(truth);return{kind,staff,d,text:(v?p.yes:p.no)+'.',show:v?p.y:p.n,f:a=>p.f(a)===v}},is=(kind,staff,text,show,f)=>({kind,staff,d,text,show,f}),prices=[...new Set(tix.map(t=>t.$))].sort((a,b)=>a-b).slice(0,-1);return[   // every plain thing there is to say about each diner
      as('booth','rosa',sat(c,d,x.booth)),as('tip','rosa',tipped(c,d)),...(x.tip?[is('tip','rosa',`${A} left a $${x.tip} tip.`,[W(d),`tag:tip $${x.tip}`],a=>T(a,d).tip===x.tip)]:[]),
      as('left','lou',clean(c,d)),...(x.left?[is('left','lou',`${A} left ${['','a bit','half','most'][x.left]} of the food.`,[W(d),'plate:'+x.left],a=>T(a,d).left===x.left)]:[]),
      ...c.stock.map(i=>as('has','hank',has(c,d,i))),...prices.map(k=>as('bill','mim',bill(c,d,k)))]}).concat(secret?rules.map((_,k)=>k).filter(k=>k!==truth[n]).map(k=>({kind:'rule',staff:'mim',d:n,text:`Tonight’s house rule isn’t “${c.titles[k]}”.`,show:['no:rule:'+k],f:a=>a[n]!==k})):[])}}
function buildNight(r,L,deck,twists){   // print tickets, then look for an answer that these facts pin down on their own
  const n=L.seats,secret=twists.length>1,tix=printTickets(r,n),who=r.mix(PEOPLE).slice(0,n).map(p=>({...p,no:null}));who[r.i(n)].no=some(r,tix);
  const rules=twists.map(twist=>({twist,rule:twist.pick(r,tix,who)}));if(rules.some(x=>!x.rule))return;const{allowed,asPrinted,deal,plain}=dealer(r,who,tix,rules),all=allowed();if(all.length<6||secret&&new Set(all.map(w=>w[n])).size<rules.length)return;
  for(let t=0;t<(secret?30:12);t++){const cards=deck.map(deal),said=[],mute=[],groups=new Map();if(!cards.every(c=>{if(c.parts&&!open(all,c.parts))return false;const k=[];said.push(all.map(w=>{const v=c.f(w),i=k.indexOf(v);return i<0?k.push(v)-1:i}));mute.push(k.map(v=>!c.say(v)));return k.length>1}))continue;
    all.forEach((w,i)=>{let k=0;for(const v of said)k=k*8+v[i];groups.set(k,groups.has(k)?-1:i)});   // -1: more than one way looks like this. mute: answers a clue has no words for
    for(const one of r.mix([...groups.values()].filter(i=>i>=0&&!said.some((v,j)=>mute[j][v[i]]))).slice(0,8)){const truth=all[one],facts=cards.map(c=>{const is=c.f(truth);return{...c,is,text:c.say(is),show:c.show(is)}});
      if(facts.some((c,j)=>!c.text||!all.some((w,i)=>i!==one&&said.every((v,x)=>x===j||v[i]===v[one]))))continue;   // every fact has to earn its place
      if(!secret){const naive=asPrinted(()=>allowed().filter(w=>facts.every(c=>c.f(w)===c.is)));if(naive.length===1&&naive[0].join()===truth.join())continue}   // and missing the house rule has to lead you astray
      const how=workOut(all,said,one,L.link[1]);if(!how||how.link<L.link[0])continue;
      const fussy=who.find(w=>w.no),d=who.indexOf(fussy),can={text:`${fussy.n} can’t have ${fussy.no}.`,show:[W(d),'no:food:'+fussy.no]};
      return{who,tix,all,secret,rules:rules.map(({twist,rule})=>({id:Object.keys(TWISTS).find(k=>TWISTS[k]===twist),...rule,title:twist.title(rule,who),short:twist.short,text:twist.text(rule,who),show:twist.show(rule,tix)})),can,facts:r.mix(facts),truth,...how,extra:helper(all,facts,plain(truth),rng(`extra ${truth} ${tix[0].no} ${who.map(w=>w.n)}`)),
        breaks:way=>[...(all.some(w=>w[d]===way[d]&&w[n]===way[n])?[]:[can]),...facts.filter(c=>c.f(way)!==c.is)],   // the facts a wrong answer goes against
        fooled:way=>!secret&&asPrinted(()=>allowed().some(w=>w.join()===way.join())&&facts.every(c=>c.f(way)===c.is))}}}}   // it fits what's printed, but not the house rule
function makePuzzle(level,seed,house){   // house: a house rule to use, if you want to choose it
  const L=LEVELS[level],r=rng(`griddle12 ${level} ${seed} ${house||''}`),ids=Object.keys(TWISTS);let twists;const draw=()=>twists=[...(house?[house]:[]),...r.mix(ids.filter(k=>k!==house))].slice(0,L.rules).map(k=>TWISTS[k]);draw();
  for(let tries=1;;tries++){if(tries%25===0)draw();   // no night to be had from that lot: try another, so it never runs dry
    const deck=dealDeck(r,L,twists);for(let t=0;t<8;t++){const p=buildNight(r,L,deck,twists);if(p)return{level,seed,tries,...p,steps:()=>explain(p),real:(t,k)=>{const R=p.rules[k],T=TWISTS[R.id];return T.diner?p.tix[t]:T.real(p.tix[t],t,R)}}}}}
const api={PEOPLE,STUFF,MENU,LEFT,LEVELS,STAFF,FACTS,TWISTS,allOrders,makePuzzle,workOut};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Griddle=api;
})(typeof window!=='undefined'?window:globalThis);
