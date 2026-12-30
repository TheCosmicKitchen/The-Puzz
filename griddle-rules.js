// gRiddle: fill in what's missing about the night. The rules and the puzzle maker. No page code, so it runs in the browser (window.Griddle) and in Node.
//
// It's your diner, and you're putting last night back together. 4 or 5 regulars came in. For each of them there are three things to know: which booth they sat in,
// what they had, and what they tipped. Some of it you know already. The rest are "?"s, and the clues are always enough to fill them all in, with exactly one answer.
// Extra clues are only there for when you're stuck (helper). Each is something plain about one person, and you never need one.
//
// MONEY: there are two kinds, and no clue ever mixes them. "Meal $" is what the food cost (the menu price, then the house rule). "Tip $" is what somebody left on top.
// Never say spent, paid or bill: nobody can tell whether the tip's in it.
//
// Every night has one house rule (TWISTS) that changes what really happened, and the clues all go by the rule, not the menu.
// On Hard the rule is a secret: three are up, one is on, and working out which is one of the "?"s.
// A way is one way to fill everything in: [option for "?" 0, option for "?" 1, ..., and on Hard which rule]. way.menu is everybody's row by the menu, way.real by the house rule.
// Nights are built backwards: first what happened, then which parts go missing, then clues that bring it back. A night is kept only if it has one answer, needs every clue,
// goes wrong if you miss the house rule, and can be worked out with nothing but crossing off (workOut): never a guess.
(function(root){
const PEOPLE=['Al','Bea','Cy','Dot','Ed','Flo','Gil','Hope'].map(n=>({n}));
const STUFF=['egg','cheese','bacon','beef','bread','potato','tomato','onion','mushroom','syrup'];
const MENU=[   // the same recipe and price every night, and no two prices alike. the: how it goes in a sentence
  {id:'chili',n:'Chili',has:['beef','tomato','onion','cheese'],$:9},{id:'steak',n:'Steak',has:['beef','potato','mushroom'],$:14},
  {id:'fries',n:'Fries',the:'loaded fries',has:['potato','cheese','bacon'],$:7},{id:'burger',n:'Burger',has:['beef','bread','cheese','onion'],$:11},
  {id:'hash',n:'Hash',has:['potato','onion','egg','bacon'],$:10},{id:'hoteggs',n:'Hot eggs',has:['egg','tomato'],$:8},
  {id:'soup',n:'Soup',has:['tomato','onion','bread'],$:5},{id:'omelette',n:'Omelette',has:['egg','cheese','mushroom'],$:6},
  {id:'pancakes',n:'Pancakes',has:['egg','syrup'],$:4},{id:'club',n:'Club',the:'club sandwich',has:['bacon','bread','tomato'],$:12}].map(m=>({the:m.n.toLowerCase(),...m}));
const DISHES=Object.fromEntries(MENU.map(m=>[m.id,m]));

// ---- the clues. Every clue is given twice: show() in symbols, which is what the page draws, and say() in words, for when it's tapped and for screen readers.
//   who:2 a person · booth:2 everybody in that person's booth · table:1 Booth 1 · food:egg
//   tag:Meal $ and tag:Meals $ what the food cost, one meal or added up · tag:Tip $ and tag:Tips $ the same for tips · tag:tip $3, tag:a tip, tag:no tip
//   q:just 1 how many of the things after it · n:$15 a number · no:food:egg not that · rule:1 a house rule · > < = ≠ + as usual · → and then · ( ) one half of an "or" or an "if"
// make(c, ...people) returns {f, say, show}: f(way) is what happened if that's the answer, and say and show put that as a clue (say gives null: never say that one).
// about: the floor, the kitchen or the money, so a night has some of each. own: 1 for the ones only somebody running a diner would know. logic: 1 for an "or" or an "if". on: how many people it's about
const yn=(yes,no)=>v=>v?yes:no,cap=s=>s[0].toUpperCase()+s.slice(1),W=d=>'who:'+d;
const versus=(c,s,t,g,win,same,tag,as='who:')=>({g,f:a=>Math.sign(g(a,s)-g(a,t)),say:v=>v?win(c.N(v>0?s:t),c.N(v>0?t:s)):same,show:v=>v?[tag,as+(v>0?s:t),'>',as+(v>0?t:s)]:[tag,as+s,'=',as+t]});
const boothSum=(c,k)=>(a,d)=>c.sum(a,x=>x.booth===c.T(a,d).booth,k),apart=(c,s,t,v)=>({...v,f:a=>c.T(a,s).booth===c.T(a,t).booth?0:v.f(a)});   // a booth against another booth: nothing to say if they sat together
// single things about one person: f(way), then yes and no in words, y and n in symbols
const has=(c,d,i)=>({d,f:a=>c.T(a,d).has.includes(i),yes:`${c.N(d)} had ${i}`,no:`${c.N(d)} didn’t have ${i}`,y:[W(d),'food:'+i],n:[W(d),'no:food:'+i]}),sat=(c,d,b)=>({d,f:a=>c.T(a,d).booth===b,yes:`${c.N(d)} sat in Booth ${b}`,no:`${c.N(d)} didn’t sit in Booth ${b}`,y:[W(d),'table:'+b],n:[W(d),'no:table:'+b]});
const tipped=(c,d)=>({d,f:a=>c.T(a,d).tip>0,yes:`${c.N(d)} left a tip`,no:`${c.N(d)} left no tip`,y:[W(d),'tag:a tip'],n:[W(d),'tag:no tip']});
const cost=(c,d,k)=>({d,f:a=>c.T(a,d).$>k,yes:`${c.N(d)}’s meal cost more than $${k}`,no:`${c.N(d)}’s meal cost less than $${k+1}`,y:['tag:Meal $',W(d),'>','n:$'+k],n:['tag:Meal $',W(d),'<','n:$'+(k+1)]});
const floor=(c,d)=>c.pick([sat(c,d,c.pick(c.booths)),sat(c,d,c.pick(c.booths)),tipped(c,d)]),food=(c,d)=>has(c,d,c.pick(c.stock)),price=(c,d)=>cost(c,d,c.pick(c.prices)),any=(c,d)=>c.pick([floor(c,d),floor(c,d),food(c,d),food(c,d),price(c,d)]);
// putting two together. "Or" always says it can be both, and an "if" says nothing about what happens when the first half isn't so
// pair and need are for explaining it: need(i, v) is what the other half has to be when half i is v (nothing if it doesn't matter)
const half=t=>['(',...t,')'],turn=(c,s,t)=>c.pick([[s,t],[t,s]]);
const either=(p,q)=>({parts:[p.f,q.f],pair:[p,q],need:(i,v)=>v?undefined:true,f:a=>p.f(a)||q.f(a),say:yn(`${p.yes} or ${q.yes} (maybe both).`,null),show:()=>['q:1 or both',...half(p.y),...half(q.y)]});
const onlyone=(p,q)=>({parts:[p.f,q.f],pair:[p,q],need:(i,v)=>!v,f:a=>p.f(a)!==q.f(a),say:yn(`Only one of these is true: ${p.yes}, or ${q.yes}.`,null),show:()=>['q:just 1',...half(p.y),...half(q.y)]});
const ifthen=(c,p,q)=>{const no=c.pick([0,1]);return{parts:[p.f,q.f],pair:[p,q],need:(i,v)=>i?v===!!no?false:undefined:v?!no:undefined,f:a=>!p.f(a)||q.f(a)!==!!no,say:yn(`If ${p.yes}, ${no?q.no:q.yes}.`,null),show:()=>['q:if',...half(p.y),'→',...half(no?q.n:q.y)]}};
const FACTS={
  // the floor: who sat where, and tips
  together:{about:'floor',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).booth===c.T(a,t).booth,say:yn(`${c.N(s)} and ${c.N(t)} sat together.`,`${c.N(s)} and ${c.N(t)} didn’t sit together.`),show:v=>['tag:Booth',W(s),v?'=':'≠',W(t)]})},
  howmany:{about:'floor',on:'two',make:(c,s,t)=>{const b=c.pick(c.booths),A=c.N(s),B=c.N(t);return{pair:[sat(c,s,b),sat(c,t,b)],need:(i,v)=>!v,f:a=>(c.T(a,s).booth===b)+(c.T(a,t).booth===b),say:v=>[`Neither ${A} nor ${B} sat in Booth ${b}.`,`Just one of ${A} and ${B} sat in Booth ${b}.`,`Both ${A} and ${B} sat in Booth ${b}.`][v],show:v=>['q:'+['none','just 1','both'][v],W(s),W(t),'table:'+b]}}},
  tip:{about:'floor',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).tip,(x,y)=>`${x} tipped more than ${y}.`,`${c.N(s)} and ${c.N(t)} tipped the same.`,'tag:Tip $')},
  tipjar:{about:'floor',own:1,on:'two',make:(c,s,t)=>apart(c,s,t,versus(c,s,t,boothSum(c,'tip'),(x,y)=>`Add up each booth’s tips: ${x}’s booth tipped more than ${y}’s booth.`,null,'tag:Tips $','booth:'))},
  stiffed:{about:'floor',own:1,on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).tip),say:yn(`Someone in ${c.N(s)}’s booth left no tip.`,`Everyone in ${c.N(s)}’s booth left a tip.`),show:v=>v?['q:1 or more','booth:'+s,'tag:no tip']:['q:all','booth:'+s,'tag:a tip']})},
  orfloor:{about:'floor',logic:1,on:'two',make:(c,s,t)=>either(floor(c,s),floor(c,t))},
  iffloor:{about:'floor',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,floor(c,s),floor(c,t))}},
  ifor:{about:'floor',logic:1,on:'three',make:(c,...stu)=>{const[s]=stu.splice(c.pick([0,1,2]),1),p=any(c,s),q=any(c,stu[0]),r=any(c,stu[1]);return{parts:[p.f,q.f,r.f],f:a=>!p.f(a)||q.f(a)||r.f(a),say:yn(`If ${p.yes}, ${q.yes} or ${r.yes} (maybe both).`,null),show:()=>['q:if',...half(p.y),'→','q:1 or both',...half(q.y),...half(r.y)]}}},
  // the kitchen: what was in the meals
  share:{about:'kitchen',on:'two',make:(c,s,t)=>({f:a=>c.both(c.T(a,s),c.T(a,t))>0,say:yn(`${c.N(s)}’s and ${c.N(t)}’s meals had an ingredient in common.`,`${c.N(s)}’s and ${c.N(t)}’s meals had no ingredients in common.`),show:v=>[W(s),'+',W(t),v?'q:an ingredient in common':'q:no ingredients in common']})},
  had:{about:'kitchen',on:'one',make:(c,s)=>{const i=c.pick(c.stock),x=has(c,s,i);return{i,f:x.f,say:v=>(v?x.yes:x.no)+'.',show:v=>v?x.y:x.n}}},
  bothhad:{about:'kitchen',on:'two',make:(c,s,t)=>{const i=c.pick(c.stock),A=c.N(s),B=c.N(t);return{i,pair:[has(c,s,i),has(c,t,i)],need:(k,v)=>!v,f:a=>c.T(a,s).has.includes(i)+c.T(a,t).has.includes(i),say:v=>[`Neither ${A} nor ${B} had ${i}.`,`Just one of ${A} and ${B} had ${i}.`,`${A} and ${B} both had ${i}.`][v],show:v=>['q:'+['none','just 1','both'][v],W(s),W(t),'food:'+i]}}},
  boothhad:{about:'kitchen',on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{i,f:a=>c.booth(a,s).some(e=>c.T(a,e).has.includes(i)),say:yn(`Someone in ${c.N(s)}’s booth had ${i}.`,`Nobody in ${c.N(s)}’s booth had ${i}.`),show:v=>[v?'q:1 or more':'q:none','booth:'+s,'food:'+i]}}},
  out:{about:'kitchen',own:1,on:'three',make:(c,...d)=>{const i=c.pick(c.stock),names=`${c.N(d[0])}, ${c.N(d[1])} and ${c.N(d[2])}`;return{i,f:a=>d.filter(x=>c.T(a,x).has.includes(i)).length,say:v=>cap(['none of ','just one of ','exactly two of ','all of '][v])+names+` had ${i}.`,show:v=>['q:'+['none','just 1','just 2','all 3'][v],...d.map(W),'food:'+i]}}},
  orhad:{about:'kitchen',logic:1,on:'two',make:(c,s,t)=>either(food(c,s),food(c,t))},
  ifhad:{about:'kitchen',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,food(c,s),food(c,t))}},
  // the money: what the meals cost. Tips are never in these
  price:{about:'money',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$,(x,y)=>`${x}’s meal cost more than ${y}’s meal.`,`${c.N(s)}’s and ${c.N(t)}’s meals cost the same.`,'tag:Meal $')},
  sumover:{about:'money',on:'two',make:(c,s,t)=>{const k=c.pick([12,15,18,20,22]),sum=a=>c.T(a,s).$+c.T(a,t).$;return{sum,k,f:a=>sum(a)>k,say:v=>`Add up ${c.N(s)}’s and ${c.N(t)}’s meals: they cost ${v?'more than $'+k:'less than $'+(k+1)}. Tips aren’t counted.`,show:v=>['tag:Meals $',W(s),'+',W(t),v?'>':'<','n:$'+(v?k:k+1)]}}},
  comp:{about:'money',own:1,on:'two',make:(c,s,t)=>apart(c,s,t,versus(c,s,t,boothSum(c,'$'),(x,y)=>`Add up each booth’s meals: ${x}’s booth cost more than ${y}’s booth. Tips aren’t counted.`,null,'tag:Meals $','booth:'))},
  cover:{about:'money',own:1,on:'one',make:(c,s)=>{const k=c.pick([11,14,17,19,24]),sum=a=>boothSum(c,'$')(a,s);return{sum,k,f:a=>sum(a)>k,say:v=>`Add up the meals in ${c.N(s)}’s booth: they cost ${v?'more than $'+k:'less than $'+(k+1)}. Tips aren’t counted.`,show:v=>['tag:Meals $','booth:'+s,v?'>':'<','n:$'+(v?k:k+1)]}}},
  orbill:{about:'money',logic:1,on:'two',make:(c,s,t)=>either(price(c,s),price(c,t))},
  ifbill:{about:'money',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st);return ifthen(c,price(c,s),price(c,t))}},
  xor:{about:'money',logic:1,on:'two',make:(c,s,t)=>onlyone(any(c,s),any(c,t))}};
// ---- the house rules, one a night. pick(r, rows, who) finds something for it to be about (or nothing, if this night doesn't suit it); real(rows, the rule) is everybody's row as it really was.
// hits: the clues it can change. show: the rule in the same symbols as the clues
const BILLS=['orbill','ifbill','price','sumover','comp','cover'],FOOD=['orhad','ifhad','share','had','bothhad','boothhad','out'];
const TWISTS={
  critic:{hits:BILLS,pick:(r,rows)=>({booth:r.pick(rows).booth}),real:(rows,k)=>rows.map(x=>x.booth===k.booth?{...x,$:0}:x),title:()=>'Food critic',show:k=>['table:'+k.booth,'→','tag:Meal','n:$0'],text:k=>`There was a food critic in Booth ${k.booth}, so every meal in that booth cost $0. Tips don’t change.`},
  special:{hits:BILLS,pick:(r,rows)=>({i:some(r,rows)}),real:(rows,k)=>rows.map(x=>x.has.includes(k.i)?{...x,$:x.$-3}:x),title:k=>cap(k.i)+' special',show:k=>['food:'+k.i,'→','tag:Meal','n:−$3'],text:k=>`Every meal with ${k.i} cost $3 less than the price you see. Tips don’t change.`},
  swap:{hits:FOOD,pick:(r,rows)=>{const i=some(r,rows);return{i,j:r.pick(STUFF.filter(j=>j!==i))}},real:(rows,k)=>rows.map(x=>x.has.includes(k.i)?{...x,has:[...new Set(x.has.map(i=>i===k.i?k.j:i))]}:x),title:k=>`Out of ${k.i}`,show:k=>['no:food:'+k.i,'→','food:'+k.j],text:k=>`The kitchen ran out of ${k.i}, so every meal with ${k.i} came with ${k.j} instead.`},
  shared:{hits:FOOD.filter(k=>k!=='boothhad'),pick:(r,rows)=>{const b=r.pick(rows).booth,all=pooled(rows,b);return rows.some(x=>x.booth===b&&x.has.length<all.length)&&{booth:b}},real:(rows,k)=>{const all=pooled(rows,k.booth);return rows.map(x=>x.booth===k.booth?{...x,has:all}:x)},title:()=>'Shared plates',show:k=>['table:'+k.booth,'→','q:shared'],text:k=>`Everyone in Booth ${k.booth} shared their food, so each of them had every ingredient on that table.`},
  birthday:{hits:BILLS,pick:(r,rows)=>({d:r.i(rows.length)}),real:(rows,k)=>rows.map((x,d)=>d===k.d?{...x,$:0}:x),title:(k,who)=>`${who[k.d].n}’s birthday`,show:k=>[W(k.d),'→','tag:Meal','n:$0'],text:(k,who)=>`It was ${who[k.d].n}’s birthday, so ${who[k.d].n}’s meal cost $0. Tips don’t change.`}};
const pooled=(rows,b)=>STUFF.filter(i=>rows.some(x=>x.booth===b&&x.has.includes(i)));
const some=(r,rows)=>r.pick(STUFF.filter(i=>{const k=rows.filter(x=>x.has.includes(i)).length;return k&&k<rows.length}));   // an ingredient that's in some of the meals but not all
// mix: how many "?"s of each kind, [meals, booths, tips]: always the same total on a level, so nights are about as hard as each other. fill: that total, counting the rule on Hard
// rules: how many house rules are up (only one is on). facts: how many clues. link: how many you have to put together at the hardest moment. logic: how many of them are an "or" or an "if". kinds: which clues can turn up
const EASY=['together','price','share','had','bothhad','tip','stiffed','out','howmany','sumover','orhad','ifhad','xor'],MEDIUM=[...EASY,'ifor','orfloor','iffloor','orbill','ifbill','boothhad','tipjar','comp'],HARD=[...MEDIUM,'cover'];
const LEVELS={easy:{seats:4,fill:6,mix:[[3,2,1],[4,2,0],[3,3,0]],rules:1,facts:[4,5],link:[1,1],logic:[0,1],kinds:EASY},medium:{seats:4,fill:7,mix:[[4,2,1],[3,3,1],[3,2,2]],rules:1,facts:[5,6],link:[2,2],logic:[1,2],kinds:MEDIUM},hard:{seats:5,fill:8,mix:[[4,2,1],[4,3,0],[3,3,1],[3,2,2]],rules:3,facts:[6,7],link:[2,2],logic:[2,3],kinds:HARD}};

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
// first anything that shows up a wrong note, then whatever clears the most, and one that would give a "?" away only when nothing else is left.
// had: the extra clues so far. notes[which "?"][which option]: 0 not sure, 1 no, 2 yes (on Hard the last row is the rules). Returns nothing once the extra clues alone give the whole answer
function helper(all,facts,plain,r){const row=all[0].map(()=>0),fits=c=>all.reduce((m,w)=>{if(!c||c.f(w)===c.is)w.forEach((v,d)=>m[d]|=1<<v);return m},row.slice()),base=fits(),off=c=>fits(c).map((m,d)=>base[d]&~m),bits=m=>base.reduce((b,_,v)=>b+(m>>v&1),0);let start,pool;
  return(had,notes)=>{start??=facts.map(off);pool??=r.mix(plain.filter(c=>!facts.some(f=>f.text===c.text))).map(c=>({...c,is:true})).map(c=>({...c,off:off(c)}));for(const told of [start,[]]){const known=row.map((_,d)=>[...told,...had.map(c=>c.off)].reduce((m,o)=>m|o[d],0));let best=null,top=-Infinity;   // new things first, then plainer ways to say what the clues already do
    for(const c of pool){if(c.off.every((o,d)=>!(o&~known[d])))continue;let score=-.5*had.filter(h=>h.kind===c.kind).length-.5*had.filter(h=>h.d===c.d).length;
      c.off.forEach((o,d)=>{const keep=base[d]&~o&~known[d];notes[d].forEach((v,t)=>{if(o>>t&1)score+=v===2?40:v||known[d]>>t&1?0:1});if(o&&notes[d].every((v,t)=>!(keep>>t&1)||v===1))score+=40;if(o&&bits(base[d]&~o)===1)score-=20});if(score>top){top=score;best=c}}
    if(best)return best}return null}}

// ---- the way to the answer, for when somebody gives up: the same crossing off as workOut, one step at a time, each with its reason in words.
// A step is {clues, off, fill, rules, on, why, look}: off is the [which "?", which option] pairs it crosses off, fill the "?"s it settles, rules the house rules it rules out,
// on the rule once only one is left, and look what in the room it turns on ('$', 'tip', 'booth' or an ingredient).
// Always the plainest step there is: what's left over first, then one clue (the simplest kinds first), and clues put together only when nothing else gets anywhere
const list=(a,and='or')=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+and+' '+a.at(-1);
function explain(p,T){const N=d=>p.who[d].n,G=p.gaps,at=G.length,ways=p.all,clues=p.facts.map(c=>({c,ok:ways.map(w=>c.f(w)===c.is)}));
  const bits=m=>[...Array(12).keys()].filter(i=>m>>i&1),lone=m=>m&&!(m&m-1),marks=ways[0].map((_,i)=>ways.reduce((m,w)=>m|1<<w[i],0)),steps=[],done=new Set();
  const settled=()=>!p.secret||lone(marks[at]),bends=c=>bits(p.secret?marks[at]:1).some(k=>TWISTS[p.rules[k].id].hits.includes(c.kind));
  const rank=({c})=>(c.kind==='had'?1:c.kind==='comp'||c.kind==='tipjar'?4:c.g?2:c.kind==='together'||c.kind==='share'||c.kind==='sumover'?3:c.kind==='ifor'||c.kind==='out'?6:c.pair?5:4)+(!settled()&&bends(c)?4:0);
  const look=cs=>[...new Set(cs.flatMap(c=>c.show.flatMap(t=>/^tag:Meals? \$/.test(t)?['$']:/^tag:(Tips? \$|a tip|no tip)/.test(t)?['tip']:/^(booth|table|no:table|tag:Booth)/.test(t)?['booth']:/^(no:)?food:/.test(t)?[t.split(':').at(-1)]:/in common/.test(t)?STUFF:[])))];
  // an option in words: "Flo had the burger", or a few of them at once
  const opt=(j,vs,and)=>{const g=G[j],o=vs.map(v=>g.opts[v]),A=N(g.d);return g.k==='food'?`${A} had the ${list(o.map(i=>DISHES[i].the),and)}`:g.k==='booth'?`${A} sat in Booth ${list(o,and)}`:o.length===1&&!o[0]?`${A} left no tip`:`${A} tipped ${list(o.map(v=>'$'+v),and)}`};
  const span=(ws,f)=>{let a=Infinity,b=-Infinity;for(const w of ws){const x=f(w);if(x<a)a=x;if(x>b)b=x}return[a,b]},most=([a,b])=>a===b?'$'+b:'at most $'+b,least=([a,b])=>a===b?'$'+a:'at least $'+a;
  function reason(c,j,vs,view){   // why one clue rules these out: ws is every way left that has one of them
    const g=G[j],d=g.d,ws=view.filter(w=>vs.includes(w[j])),about=c.of?.includes(d),o=c.of?.find(x=>x!==d),them=c.of?.map(N);if(!ws.length)return null;
    if((c.kind==='comp'||c.kind==='tipjar')&&ws.every(w=>T(w,c.of[0]).booth===T(w,c.of[1]).booth))return `${list(them,'and')} would be in the same booth`;
    if(c.g){const[s,t]=c.of,hi=c.is>0?s:t,lo=c.is>0?t:s,H=span(ws,w=>c.g(w,hi)),L=span(ws,w=>c.g(w,lo));
      if(c.is===0){const S=new Set(ws.map(w=>c.g(w,d===t?t:s))),O=new Set(ws.map(w=>c.g(w,d===t?s:t)));if(!about||[...S].some(x=>O.has(x)))return null;return c.kind==='tip'?`${N(o)}’s tip couldn’t match`:`${N(o)}’s meal couldn’t cost the same`}
      if(H[1]>L[0])return null;return{price:`${N(hi)}’s meal would cost ${most(H)} and ${N(lo)}’s ${least(L)}`,tip:`${N(hi)}’s tip would be ${most(H)} and ${N(lo)}’s ${least(L)}`,comp:`the meals in ${N(hi)}’s booth would add up to ${most(H)}, and the ones in ${N(lo)}’s booth to ${least(L)}`,tipjar:`the tips from ${N(hi)}’s booth would add up to ${most(H)}, and the ones from ${N(lo)}’s booth to ${least(L)}`}[c.kind]}
    if(c.sum){const S=span(ws,c.sum);return `${c.kind==='cover'?'the meals in '+N(c.of[0])+'’s booth':`${them[0]}’s and ${them[1]}’s meals`} would add up to ${c.is?most(S):least(S)}`}
    if(c.kind==='had')return about&&g.k==='food'?`there’d be ${c.is?'no '+c.i:c.i} in ${N(d)}’s meal`:null;
    if((c.kind==='bothhad'||c.kind==='out')&&(c.is===0||c.is===c.of.length)&&about&&g.k==='food'&&ws.every(w=>T(w,d).has.includes(c.i)===!c.is))return `there’d be ${c.is?'no '+c.i:c.i} in ${N(d)}’s meal`;
    if(c.kind==='out')return null;
    if(c.kind==='together'&&about&&g.k==='booth'){const b=vs.map(v=>g.opts[v]);return c.is?`${N(o)} can’t be there too`:b.length===1?`${N(o)} would be there too`:null}
    if(c.kind==='howmany'&&c.is!==1)return about&&g.k==='booth'?`that’s ${c.is?'not ':''}Booth ${c.show.at(-1).slice(6)}`:null;
    if(c.kind==='share'&&about&&g.k==='food')return c.is?`nothing ${N(o)} could have had shares an ingredient with that`:`everything ${N(o)} could have had shares an ingredient with that`;
    if(c.kind==='boothhad')return `${c.is?'nobody':'somebody'} in ${N(c.of[0])}’s booth would have ${c.i}`;
    if(c.kind==='stiffed')return c.is?`everyone in ${N(c.of[0])}’s booth would have tipped`:`somebody in ${N(c.of[0])}’s booth would have left no tip`;
    if(c.pair)for(const i of [0,1]){const h=c.pair[i],q=c.pair[1-i],v=h.f(ws[0]);if(h.d!==d||!ws.every(w=>h.f(w)===v))continue;const want=c.need(i,v);if(want!==undefined&&ws.every(w=>q.f(w)!==want))return `${vs.length===1&&(v?h.yes:h.no)===opt(j,vs)?'':`“${v?h.yes:h.no}” would be true, so `}it needs “${want?q.yes:q.no}”, and that can’t be`}
    return null}
  function because(cs,off,gone,view,fill){const why=[],by=[...new Set(off.map(o=>o[0]))].map(j=>[j,off.filter(o=>o[0]===j).map(o=>o[1])]),dead=cs.length>2?'these three couldn’t all be true':cs.length>1?'these two couldn’t both be true':'this couldn’t be true',rest=[];
    for(const[j,vs]of by){const c=cs[0];if(cs.length>1||!settled()&&bends(c)){rest.push([j,vs]);continue}
      const all=reason(c,j,vs,view);if(all){why.push(`If ${opt(j,vs)}, ${all}.`);continue}const odd=[];for(const v of vs){const x=vs.length>1&&reason(c,j,[v],view);if(x)why.push(`If ${opt(j,[v])}, ${x}.`);else odd.push(v)}if(odd.length)rest.push([j,odd])}
    const need=rest.map(([j,vs])=>[j,vs.filter(v=>!fill.some(([k,u])=>k!==j&&G[k].k===G[j].k&&G[k].opts[u]===G[j].opts[v]&&(G[j].k==='food')))]).filter(x=>x[1].length);if(need.length||why.length)rest.splice(0,9,...need);
    if(rest.length)why.push(`${why.length?'And if':'If'} ${list(rest.map(([j,vs])=>opt(j,vs)))}, ${dead}.`);
    if(gone.length)why.push(`If ${list(gone.map(k=>`“${p.rules[k].title}”`))} was on, ${dead}.`);return why}
  const fits=view=>view.reduce((m,w)=>{w.forEach((v,j)=>m[j]|=1<<v);return m},marks.map(()=>0)),diff=m=>{const off=[],gone=[];m.forEach((x,j)=>bits(marks[j]&~x).forEach(v=>j<at?off.push([j,v]):gone.push(v)));return{off,gone}};
  const settle=was=>G.map((_,j)=>j).filter(j=>lone(marks[j])&&!was.has(j)).map(j=>{done.add(j);return[j,bits(marks[j])[0]]});
  steps.push({clues:[],off:[],fill:[],rules:[],look:[],on:p.secret?null:0,start:1,why:[p.secret?'Only one of these is on tonight. Until you know which, something is only out if it’s out whichever one is on.':p.rules[0].text]});
  for(let go=0;go<80&&(done.size<at||!settled());go++){const view=ways.filter(w=>w.every((v,j)=>marks[j]>>v&1)),{off}=diff(fits(view)),was=new Set(done);
    if(off.length){   // no clue needed: a meal can only go to one person, and a booth only has so many seats
      const why=[],same=k=>G.map((_,j)=>j).filter(j=>G[j].k===k),before=marks.slice();off.forEach(([j,v])=>marks[j]&=~(1<<v));const fill=settle(was);
      for(const k of ['food','booth']){const ids=same(k),gone=[...new Set(off.filter(([j])=>G[j].k===k).map(([,v])=>v))];if(!gone.length)continue;
        const taken=gone.filter(v=>ids.some(j=>before[j]===1<<v)),name=v=>k==='food'?'the '+DISHES[G[ids[0]].opts[v]].the:'Booth '+G[ids[0]].opts[v];
        if(k==='food'&&taken.length)why.push(taken.map(v=>`${N(G[ids.find(j=>before[j]===1<<v)].d)} had ${name(v)}`).join(' and ')+', so nobody else did.');
        if(k==='booth'&&taken.length)why.push(`${list(taken.map(name),'and')} ${taken.length>1?'are':'is'} full now.`);
        const other=gone.filter(v=>!taken.includes(v)&&!fill.some(([j])=>G[j].k===k));if(other.length){const set=ids.filter(j=>!off.some(o=>o[0]===j)&&!lone(marks[j]));why.push(set.length&&k==='food'?`${list(set.map(j=>N(G[j].d)),'and')} had ${list(other.map(name),'and')} between them, so nobody else did.`:k==='food'?'There’s no other way to give everyone one of the meals.':'There’s no other way to fit everyone in the booths.')}
        const left=fill.filter(([j])=>G[j].k===k);if(left.length)why.push(`That leaves ${list(left.map(([j,v])=>`${name(v)} for ${N(G[j].d)}`),'and')}.`)}
      steps.push({clues:[],off,fill,rules:[],on:null,look:[],why});continue}
    let best=null;const idx=ways.map((_,i)=>i).filter(i=>ways[i].every((v,j)=>marks[j]>>v&1));
    const attempt=set=>{const x=diff(fits(idx.filter(i=>set.every(s=>s.ok[i])).map(i=>ways[i]))),got=x.off.length+x.gone.length;if(!got)return;const score=-10*set.reduce((t,s)=>t+rank(s),0)+got;if(!best||score>best.score)best={set,...x,score}};
    clues.forEach(x=>attempt([x]));if(!best)clues.forEach((x,i)=>clues.slice(i+1).forEach(y=>attempt([x,y])));if(!best)clues.forEach((x,i)=>clues.slice(i+1).forEach((y,j)=>clues.slice(i+j+2).forEach(z=>attempt([x,y,z]))));if(!best)return null;
    const cs=best.set.map(x=>x.c),knew=settled(),was0=marks.slice();best.off.forEach(([j,v])=>marks[j]&=~(1<<v));best.gone.forEach(k=>marks[at]&=~(1<<k));const fill=settle(was),now=marks.slice();marks.splice(0,99,...was0);const why=because(cs,best.off,best.gone,view,fill);marks.splice(0,99,...now);
    if(fill.length)why.push(`So ${list(fill.map(([j,v])=>opt(j,[v])),'and')}.`);const on=!knew&&settled()?bits(marks[at])[0]:null;if(on!==null)why.push(`That leaves “${p.rules[on].title}”, so that’s tonight’s house rule.`);
    steps.push({clues:cs,off:best.off,fill,rules:best.gone,on,why,look:look(cs)})}
  return done.size===at&&settled()?steps:null}

const open=(all,parts)=>{const seen=new Set(all.map(w=>parts.reduce((k,p)=>2*k+p(w),0)));return parts.length<3?seen.size===4:[4,5,6,7].every(k=>seen.has(k))&&seen.size>4};   // every part of an "or" or an "if" has to be an open question, so none of it is just for show

// ---- building a night, backwards
// which ways a clue leaves, as bits: a set of clues is checked by and-ing them together, so hundreds of sets can be tried for the price of one
const pack=a=>{const b=new Uint32Array((a.length+31)>>5);a.forEach((x,i)=>{if(x)b[i>>5]|=1<<(i&31)});return b},pop=(a,b)=>{let k=0;for(let i=0;i<a.length;i++){let x=a[i]&b[i];x-=x>>>1&0x55555555;x=(x&0x33333333)+(x>>>2&0x33333333);k+=Math.imul(x+(x>>>4)&0x0F0F0F0F,0x01010101)>>>24}return k},both=(a,b)=>a.map((x,i)=>x&b[i]);
// a set of clues that leaves one answer, with every one of them needed. Each is picked to close in a bit at a time, so the last one leaves nothing else
function pickSet(r,L,pool,every){const n=L.facts[0]+r.i(L.facts[1]-L.facts[0]+1),lg=L.logic[0]+r.i(L.logic[1]-L.logic[0]+1),slots=r.mix(Array.from({length:n},(_,j)=>j<lg)),set=[];let left=every,size=pop(every,every);
  for(let j=0;j<n;j++){const can=pool.filter(c=>c.logic===slots[j]&&!set.some(x=>x.kind===c.kind));let best=null;
    if(j===n-1){const end=can.filter(c=>pop(left,c.bits)===1);if(!end.length)return null;best=r.pick(end)}
    else{const want=Math.pow(size,1-1/(n-j));let top=Infinity;for(let g=0;g<8&&can.length;g++){const c=r.pick(can),k=pop(left,c.bits),off=Math.abs(Math.log(k/want));if(k<size&&k>1&&off<top){top=off;best=c}}if(!best)return null}
    set.push(best);left=both(left,best.bits);size=pop(left,left)}
  return set.every((_,j)=>{let l=every;set.forEach((x,i)=>{if(i!==j)l=both(l,x.bits)});return pop(l,l)>1})?set:null}
function evening(r,L){   // what really happened: who came, where they sat, what they had and what they tipped. Booths are numbered from the left
  const n=L.seats,sizes=r.mix(n===4?r.pick([[2,2],[2,2],[2,1,1]]):r.pick([[2,2,1],[3,2]])),who=r.mix(PEOPLE).slice(0,n),booth=r.mix(sizes.flatMap((k,b)=>Array(k).fill(b+1)));
  for(;;){const rows=r.mix(MENU).slice(0,n).map((m,d)=>({...m,booth:booth[d],tip:r.i(5)}));if(new Set(rows.map(x=>x.tip)).size>2)return{who,rows,sizes}}}
function lose(r,L,rows){   // which parts go missing. Nobody loses all three. Whoever is missing a seat is missing their meal too, so what's in every meal is always either on their table or on the shelf
  const[f,b,t]=r.pick(L.mix),all=rows.map((_,d)=>d);let seat;do seat=r.mix(all).slice(0,b);while(new Set(seat.map(d=>rows[d].booth)).size<2);
  const meal=[...seat,...r.mix(all.filter(d=>!seat.includes(d)))].slice(0,f),tip=r.mix(all.filter(d=>!seat.includes(d))).slice(0,t);if(tip.length<t)return null;
  const food=meal.map(d=>rows[d]).sort((x,y)=>x.$-y.$).map(x=>x.id),booths=[...new Set(seat.map(d=>rows[d].booth))].sort();
  return all.flatMap(d=>[...(seat.includes(d)?[{d,k:'booth',opts:booths}]:[]),...(meal.includes(d)?[{d,k:'food',opts:food}]:[]),...(tip.includes(d)?[{d,k:'tip',opts:[rows[d].tip,...r.mix([0,1,2,3,4].filter(v=>v!==rows[d].tip)).slice(0,3)].sort()}]:[])]).map(g=>({...g,is:g.opts.indexOf(g.k==='food'?rows[g.d].id:rows[g.d][g.k])}))}
function buildNight(r,L,twists){
  const{who,rows,sizes}=evening(r,L),n=who.length,gaps=lose(r,L,rows);if(!gaps)return;const secret=twists.length>1,at=gaps.length,rules=twists.map(twist=>({twist,rule:twist.pick(r,rows,who)}));if(rules.some(x=>!x.rule))return;
  const dress=a=>{a.menu=rows.map(x=>({...x}));gaps.forEach((g,j)=>{const o=g.opts[a[j]];if(g.k==='food')Object.assign(a.menu[g.d],DISHES[o]);else a.menu[g.d][g.k]=o});const{twist,rule}=rules[secret?a[at]:0];a.real=twist.real(a.menu,rule);return a};   // everybody's row if this is how it went
  // every way to fill it all in: the meals in any order, the empty seats in any order, any of the tips
  const js=k=>gaps.map((_,j)=>j).filter(j=>gaps[j].k===k),F=js('food'),B=js('booth'),seats=B.map(j=>gaps[j].is),fill=(ways,ids,sets)=>ways.flatMap(w=>sets.map(s=>{const a=w.slice();ids.forEach((j,i)=>a[j]=s[i]);return a}));
  let all=[Array(at).fill(0)];all=fill(all,F,allOrders(F.length));all=fill(all,B,[...new Map(allOrders(B.length).map(o=>{const s=o.map(i=>seats[i]);return[s.join(),s]})).values()]);js('tip').forEach(j=>all=fill(all,[j],gaps[j].opts.map((_,i)=>[i])));if(secret)all=all.flatMap(w=>rules.map((_,k)=>[...w,k]));all.forEach(dress);
  let paper=false;const T=(a,d)=>(a.real?a:dress(a))[paper?'menu':'real'][d],everyone=who.map((_,d)=>d),c={T,pick:r.pick,N:d=>who[d].n,booths:sizes.map((_,b)=>b+1),stock:STUFF.filter(i=>rows.some(x=>x.has.includes(i))),prices:rows.map(x=>x.$),booth:(a,d)=>everyone.filter(e=>T(a,e).booth===T(a,d).booth),sum:(a,is,k)=>everyone.reduce((t,d)=>t+(is(T(a,d))?T(a,d)[k]:0),0),both:(x,y)=>x.has.filter(i=>y.has.includes(i)).length};
  const by=f=>{paper=true;const v=f();paper=false;return v};   // by the menu: what you'd think if you missed the house rule
  const is=[...gaps.map(g=>g.is),...(secret?[r.i(rules.length)]:[])],one=all.findIndex(w=>w.join()===is.join()),truth=all[one],pool=[],texts=new Set(),deal=kind=>{const V=FACTS[kind],m=r.mix(everyone),of=m.slice(0,{one:1,two:2,three:3}[V.on]).sort((a,b)=>a-b);return{kind,of,about:V.about,own:!!V.own,...V.make(c,...of)}};
  for(const kind of L.kinds)for(let g=0;g<5;g++){const x=deal(kind),is=x.f(truth),text=x.say(is);if(!text||texts.has(text)||x.parts&&!open(all,x.parts))continue;const ok=all.map(w=>x.f(w)===is);if(ok.every(v=>v))continue;texts.add(text);pool.push({...x,logic:!!FACTS[kind].logic,is,text,show:x.show(is),ok,bits:pack(ok)})}   // plenty of true clues that say something
  const every=pack(all.map(()=>true));if(!secret)by(()=>pool.forEach(x=>x.paper=pack(all.map(w=>x.f(w)===x.is))));
  for(let go=0;go<200;go++){const facts=pickSet(r,L,pool,every);if(!facts||new Set(facts.map(x=>x.about)).size<3||facts.filter(x=>x.own).length<Math.floor(facts.length/4)||!twists.every(t=>facts.some(x=>t.hits.includes(x.kind))))continue;
    if(!secret&&facts.every(x=>x.paper[one>>5]>>>(one&31)&1)){let l=every;facts.forEach(x=>l=both(l,x.paper));if(pop(l,l)===1)continue}   // missing the house rule has to lead you astray
    const how=workOut(all,facts.map(x=>x.ok),one,L.link[1]);if(!how||how.link<L.link[0])continue;
    const plain=everyone.flatMap(d=>{const x=T(truth,d),as=(kind,p)=>{const v=p.f(truth);return{kind,d,text:(v?p.yes:p.no)+'.',show:v?p.y:p.n,f:a=>p.f(a)===v}};return[   // every plain thing there is to say about each person
      ...c.booths.map(b=>as('booth',sat(c,d,b))),as('tip',tipped(c,d)),...(x.tip?[{kind:'tip',d,text:`${who[d].n} tipped $${x.tip}.`,show:[W(d),'tag:tip $'+x.tip],f:a=>T(a,d).tip===x.tip}]:[]),...c.stock.map(i=>as('has',has(c,d,i))),...[...new Set(c.prices)].sort((a,b)=>a-b).slice(0,-1).map(k=>as('cost',cost(c,d,k)))]})
      .concat(secret?rules.map((_,k)=>k).filter(k=>k!==truth[at]).map(k=>({kind:'rule',d:n,text:`Tonight’s house rule isn’t “${rules[k].twist.title(rules[k].rule,who)}”.`,show:['no:rule:'+k],f:a=>a[at]!==k})):[]);
    const known=who.map((w,d)=>{const lost=k=>gaps.some(g=>g.d===d&&g.k===k);return{n:w.n,booth:lost('booth')?null:rows[d].booth,food:lost('food')?null:rows[d].id,tip:lost('tip')?null:rows[d].tip}});
    return{who:known,sizes,gaps,all,secret,truth:is,facts:r.mix(facts),T,...how,rules:rules.map(({twist,rule})=>({id:Object.keys(TWISTS).find(k=>TWISTS[k]===twist),...rule,title:twist.title(rule,who),text:twist.text(rule,who),show:twist.show(rule)})),extra:helper(all,facts,plain,rng(`extra ${is} ${who.map(w=>w.n)}`)),
      breaks:way=>facts.filter(x=>x.f(way)!==x.is),   // the clues a wrong answer goes against
      fooled:way=>!secret&&by(()=>facts.every(x=>x.f(way)===x.is))}}}   // it fits the menu, but not the house rule
function makePuzzle(level,seed,house){   // house: a house rule to use, if you want to choose it
  const L=LEVELS[level],r=rng(`griddle14 ${level} ${seed} ${house||''}`),ids=Object.keys(TWISTS);
  let twists;for(let tries=1;;tries++){if(tries%60===1)twists=[...(house?[house]:[]),...r.mix(ids.filter(k=>k!==house))].slice(0,L.rules).map(k=>TWISTS[k]);const p=buildNight(r,L,twists);if(p)return{level,seed,tries,...p,steps:()=>explain(p,p.T),real:(rows,k)=>TWISTS[p.rules[k].id].real(rows,p.rules[k])}}}
const api={PEOPLE,STUFF,MENU,DISHES,LEVELS,FACTS,TWISTS,allOrders,makePuzzle,workOut};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Griddle=api;
})(typeof window!=='undefined'?window:globalThis);
