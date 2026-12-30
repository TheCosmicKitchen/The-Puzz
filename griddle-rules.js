// gRiddle: whose ticket is it? The rules and the puzzle maker. No page code, so it runs in the browser (window.Griddle) and in Node.
//
// It's your diner and it's closing time. 4 or 5 regulars are waiting to pay and their tickets are mixed up. Each numbered ticket carries its own
// evidence: what was in the meal, what was left on the plate, the bill, the tip, the booth and who served it. Match every ticket to a diner.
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
const LEFT=['Clean plate','Left a bit','Left half','Left most'],SERVERS=['June','Ray','Pip'];
const STAFF={rosa:{n:'Rosa',knows:'the floor: booths, servers and tips'},lou:{n:'Lou',knows:'what came back on the plates'},hank:{n:'Hank',knows:'the kitchen'},mim:{n:'Mim',knows:'the books'}};

// ---- the facts. own: 1 for the ones only somebody running a diner would know. on: who it's about (one diner, two, two and a third, or three).
// make(c, ...diners) returns {f, say}: f(way) is what happened if that's the answer, and say(that) puts it as a fact (null: never say that one)
const yn=(yes,no)=>v=>v?yes:no,cap=s=>s[0].toUpperCase()+s.slice(1);
const versus=(c,s,t,g,win,same)=>({f:a=>Math.sign(g(a,s)-g(a,t)),say:v=>v?win(c.N(v>0?s:t),c.N(v>0?t:s)):same});
const count=(c,trio,test,say)=>{const names=`${c.N(trio[0])}, ${c.N(trio[1])} and ${c.N(trio[2])}`;return{f:a=>trio.filter(d=>test(c.T(a,d))).length,say:v=>cap(say(['none of ','just one of ','exactly two of ','all of '][v]+names))}};
// "or" and "if" clues. p and q are the two halves. "Or" always says it can be both, and an "if" says nothing about what happens when the first half isn't so
const either=(p,q,text,neither)=>({parts:[p,q],f:a=>p(a)||q(a),say:yn(text+' (maybe both).',neither||null)}),ifthen=(p,q,text)=>({parts:[p,q],f:a=>!p(a)||q(a),say:yn(text,null)});
const turn=(c,s,t)=>c.pick([[s,t],[t,s]]),floor=(c,d)=>{const A=c.N(d),b=c.pick([...new Set(c.tix.map(x=>x.booth))]),w=c.pick(c.crew);return c.pick([{f:a=>c.T(a,d).booth===b,yes:`${A} ate in Booth ${b}`,no:`${A} didn’t eat in Booth ${b}`},{f:a=>c.T(a,d).by===w,yes:`${w} served ${A}`,no:`${w} didn’t serve ${A}`},{f:a=>c.T(a,d).tip>0,yes:`${A} left a tip`,no:`${A} didn’t leave a tip`}])};
const FACTS={
  // Rosa runs the floor
  first:{staff:'rosa',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>-c.T(a,d).when,(x,y)=>`${x} ordered before ${y}.`)},
  together:{staff:'rosa',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).booth===c.T(a,t).booth,say:yn(`${c.N(s)} and ${c.N(t)} ate together.`,`${c.N(s)} and ${c.N(t)} didn’t eat together.`)})},
  server:{staff:'rosa',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).by===c.T(a,t).by,say:yn(`${c.N(s)} and ${c.N(t)} had the same server.`,`${c.N(s)} and ${c.N(t)} had different servers.`)})},
  howmany:{staff:'rosa',on:'two',make:(c,s,t)=>{const w=c.pick(c.crew),A=c.N(s),B=c.N(t);return{f:a=>(c.T(a,s).by===w)+(c.T(a,t).by===w),say:v=>[`${w} didn’t serve ${A} or ${B}.`,`${w} served just one of ${A} and ${B}.`,`${w} served both ${A} and ${B}.`][v]}}},
  served:{staff:'rosa',on:'one',make:(c,s)=>{const w=c.pick(c.crew);return{f:a=>c.booth(a,s).some(e=>c.T(a,e).by===w),say:yn(`${w} served someone in ${c.N(s)}’s booth.`,`${w} didn’t serve anyone in ${c.N(s)}’s booth.`)}}},
  tip:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).tip,(x,y)=>`${x} tipped more than ${y}.`,`${c.N(s)} and ${c.N(t)} tipped the same.`)},
  tipjar:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.by===c.T(a,d).by,'tip'),(x,y)=>`${x}’s server made more in tips than ${y}’s.`,null);return{f:a=>c.T(a,s).by===c.T(a,t).by?0:v.f(a),say:v.say}}},
  stiffed:{staff:'rosa',own:1,on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).tip),say:yn(`Someone in ${c.N(s)}’s booth left no tip.`,`Everyone in ${c.N(s)}’s booth left a tip.`)})},
  shift:{staff:'rosa',own:1,on:'one',make:(c,s)=>{const w=c.pick(c.crew);return{f:a=>c.some(a,x=>x.by===w&&x.when>c.T(a,s).when),say:yn(`${w} was still taking orders after ${c.N(s)}’s.`,`${w} took no more orders after ${c.N(s)}’s.`)}}},
  orfloor:{staff:'rosa',logic:1,on:'two',make:(c,s,t)=>{const p=floor(c,s),q=floor(c,t);return either(p.f,q.f,`${p.yes} or ${q.yes}`)}},
  iffloor:{staff:'rosa',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st),p=floor(c,s),q=floor(c,t),no=c.pick([0,1]);return ifthen(p.f,a=>q.f(a)!==!!no,`If ${p.yes}, ${no?q.no:q.yes}.`)}},
  // Lou clears the booths
  left:{staff:'lou',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).left,(x,y)=>`${x} left more on the plate than ${y}.`,`${c.N(s)} and ${c.N(t)} left the same amount.`)},
  mateleft:{staff:'lou',on:'one',make:(c,s)=>{const A=c.N(s);return{f:a=>{const m=c.booth(a,s).slice(1);return m.length?+m.some(e=>c.T(a,e).left>c.T(a,s).left):2},say:v=>[`${A} didn’t eat alone, and nobody eating with ${A} left more than ${A} did.`,`Someone eating with ${A} left more than ${A} did.`,`${A} ate alone.`][v]}}},
  dishwith:{staff:'lou',on:'one',make:(c,s)=>{const t=c.pick(c.tix.map((_,i)=>i)),A=c.N(s),dish='the '+c.tix[t].n.toLowerCase();return{f:a=>a[s]===t?2:+(c.T(a,s).booth===c.tix[t].booth),say:v=>[`${A} didn’t have ${dish}, or eat with whoever did.`,`${A} ate with whoever had ${dish}.`,null][v]}}},
  cleared:{staff:'lou',on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).left),say:yn(`Someone in ${c.N(s)}’s booth cleared their plate.`,`Nobody in ${c.N(s)}’s booth cleared their plate.`)})},
  waste:{staff:'lou',own:1,on:'three',make:(c,...d)=>count(c,d,x=>x.left>1,w=>`${w} left half their food or more.`)},
  ifplate:{staff:'lou',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st),no=c.pick([0,1]);return ifthen(a=>!c.T(a,s).left,a=>!c.T(a,t).left!==!!no,`If ${c.N(s)} finished all the food, ${no?`${c.N(t)} didn’t`:`so did ${c.N(t)}`}.`)}},
  // Hank runs the kitchen
  share:{staff:'hank',on:'two',make:(c,s,t)=>({f:a=>c.both(c.T(a,s),c.T(a,t))>0,say:yn(`${c.N(s)}’s and ${c.N(t)}’s meals shared an ingredient.`,`${c.N(s)}’s and ${c.N(t)}’s meals had no ingredients in common.`)})},
  eat:{staff:'hank',on:'fussy',make:(c,s,t)=>({f:a=>c.can(s,c.T(a,t)),say:yn(`${c.N(t)}’s meal had no ${c.no}, so ${c.N(s)} could have eaten it.`,`${c.N(t)}’s meal had ${c.no}, so ${c.N(s)} couldn’t have eaten it.`)})},
  boothhad:{staff:'hank',on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{f:a=>c.booth(a,s).some(e=>c.T(a,e).has.includes(i)),say:yn(`Someone in ${c.N(s)}’s booth had ${i}.`,`Nobody in ${c.N(s)}’s booth had ${i}.`)}}},
  queue:{staff:'hank',own:1,on:'two',make:(c,s,t)=>({f:a=>Math.abs(c.T(a,s).when-c.T(a,t).when)-1,say:v=>v?`${['','Just one order','Two orders','Three orders'][v]} came in between ${c.N(s)}’s and ${c.N(t)}’s.`:`${c.N(s)} and ${c.N(t)} ordered one right after the other.`})},
  out:{staff:'hank',own:1,on:'three',make:(c,...d)=>{const i=c.pick(c.stock);return count(c,d,x=>x.has.includes(i),w=>`${w} had ${i}.`)}},
  after:{staff:'hank',own:1,on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{f:a=>c.some(a,x=>x.when>c.T(a,s).when&&x.has.includes(i)),say:yn(`We needed more ${i} after ${c.N(s)} ordered.`,`We didn’t need any more ${i} after ${c.N(s)} ordered.`)}}},
  orhad:{staff:'hank',logic:1,on:'two',make:(c,s,t)=>{const i=c.pick(c.stock),j=c.pick([i,c.pick(c.stock)]),A=c.N(s),B=c.N(t);return either(a=>c.T(a,s).has.includes(i),a=>c.T(a,t).has.includes(j),i===j?`${A} or ${B} had ${i}`:`${A} had ${i} or ${B} had ${j}`,i===j?`Neither ${A} nor ${B} had ${i}.`:null)}},
  ifhad:{staff:'hank',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st),i=c.pick(c.stock),j=c.pick([i,c.pick(c.stock)]),B=c.N(t),no=c.pick([0,1]);return ifthen(a=>c.T(a,s).has.includes(i),a=>c.T(a,t).has.includes(j)!==!!no,`If ${c.N(s)} had ${i}, ${i===j?no?`${B} didn’t`:`so did ${B}`:no?`${B} didn’t have ${j}`:`${B} had ${j}`}.`)}},
  // Mim does the books
  price:{staff:'mim',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$,(x,y)=>`${x}’s bill was bigger than ${y}’s.`)},
  sumover:{staff:'mim',on:'two',make:(c,s,t)=>{const k=c.pick([12,15,18,20,22]);return{f:a=>c.T(a,s).$+c.T(a,t).$>k,say:yn(`${c.N(s)} and ${c.N(t)} spent over $${k} between them.`,`${c.N(s)} and ${c.N(t)} spent $${k} or less between them.`)}}},
  between:{staff:'mim',on:'mid',make:(c,s,t,u)=>({f:a=>(c.T(a,u).$-c.T(a,s).$)*(c.T(a,u).$-c.T(a,t).$)<0,say:yn(`${c.N(u)}’s bill was somewhere between ${c.N(s)}’s and ${c.N(t)}’s.`,`${c.N(u)}’s bill wasn’t between ${c.N(s)}’s and ${c.N(t)}’s.`)})},
  made:{staff:'mim',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$-c.T(a,d).has.length,(x,y)=>`We made more on ${x} than on ${y}. (Their bill, minus $1 an ingredient)`,`We made the same on ${c.N(s)} and ${c.N(t)}. (Their bill, minus $1 an ingredient)`)},
  comp:{staff:'mim',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.booth===c.T(a,d).booth,'$'),(x,y)=>`${x}’s booth ran up a bigger bill than ${y}’s.`,null);return{f:a=>c.T(a,s).booth===c.T(a,t).booth?0:v.f(a),say:v.say}}},
  orbill:{staff:'mim',logic:1,on:'two',make:(c,s,t)=>{const k=c.pick(c.tix).$,A=c.N(s),B=c.N(t);return either(a=>c.T(a,s).$>k,a=>c.T(a,t).$>k,`${A}’s bill or ${B}’s was over $${k}`,`Neither ${A}’s bill nor ${B}’s was over $${k}.`)}},
  ifbill:{staff:'mim',logic:1,on:'two',make:(c,...st)=>{const[s,t]=turn(c,...st),k=c.pick(c.tix).$,no=c.pick([0,1]);return ifthen(a=>c.T(a,s).$>k,a=>c.T(a,t).$>k!==!!no,`If ${c.N(s)}’s bill was over $${k}, ${c.N(t)}’s ${no?'wasn’t':'was too'}.`)}},
  split:{staff:'mim',own:1,on:'one',make:(c,s)=>{const A=c.N(s);return{f:a=>{const b=c.booth(a,s);return b.length>1?+(c.T(a,s).$*b.length>c.sum(a,x=>x.booth===c.T(a,s).booth,'$')):2},say:v=>[`${A} didn’t eat alone, and splitting the booth’s bill evenly wouldn’t save ${A} any money.`,`Splitting the booth’s bill evenly would save ${A} money.`,null][v]}}},
  special:{staff:'mim',own:1,on:'two',make:(c,s,t)=>{const i=c.pick(c.stock);return versus(c,s,t,(a,d)=>c.T(a,d).$-3*c.T(a,d).has.includes(i),(x,y)=>`With $3 off anything with ${i}, ${x}’s bill would be bigger than ${y}’s.`,null)}},
  cover:{staff:'mim',own:1,on:'one',make:(c,s)=>{const k=c.pick([12,15,18,20,25]);return{f:a=>c.sum(a,x=>x.by===c.T(a,s).by,'$')>=k,say:yn(`${c.N(s)}’s server sold $${k} or more in all.`,`${c.N(s)}’s server sold less than $${k} in all.`)}}}};
// ---- the house rules, one a night. pick(r, tix, who) finds something for it to be about (or nothing, if these tickets don't suit it); real(ticket, its row, the rule) is that ticket as it really was.
// diner: it only changes one person's ticket, whichever that is. hits: the facts it can change. skip: ones that would read oddly next to it
const BILLS=['orbill','ifbill','price','sumover','between','made','comp','split','cover'],shared=(tix,b)=>STUFF.filter(i=>tix.some(x=>x.booth===b&&x.has.includes(i)));
const TWISTS={
  critic:{hits:BILLS,skip:['special'],pick:(r,tix)=>({booth:r.pick(tix).booth}),real:(x,t,k)=>x.booth===k.booth?{...x,$:0}:x,title:k=>`Critic in Booth ${k.booth}`,text:k=>`There’s a food critic in Booth ${k.booth}, so that whole booth ate free.`},
  sick:{hits:['orfloor','iffloor','server','howmany','served','tipjar','shift','cover'],pick:(r,tix)=>{const [out,cover]=r.mix([...new Set(tix.map(x=>x.by))]);return new Set(tix.map(x=>x.by)).size>2&&{out,cover}},real:(x,t,k)=>x.by===k.out?{...x,by:k.cover}:x,title:k=>`${k.out}’s out sick`,text:k=>`${k.cover} covered, so every ${k.out} ticket was really ${k.cover}’s.`},
  special:{hits:BILLS,skip:['special'],pick:(r,tix)=>({i:some(r,tix)}),real:(x,t,k)=>x.has.includes(k.i)?{...x,$:x.$-3}:x,title:k=>cap(k.i)+' special',text:k=>`Anything with ${k.i} was $3 off. The tickets show the full price.`},
  ranout:{hits:['orhad','ifhad','share','eat','boothhad','out','after','made'],pick:(r,tix)=>{const at=r.i(tix.length-1),i=r.pick(STUFF.filter(i=>tix.some((x,t)=>t<=at&&x.has.includes(i))&&tix.some((x,t)=>t>at&&x.has.includes(i))));return i&&{i,at,no:tix[at].no}},real:(x,t,k)=>t>k.at?{...x,has:x.has.filter(i=>i!==k.i)}:x,title:k=>`Out of ${k.i}`,text:k=>`We ran out of ${k.i} after #${k.no}. Higher numbers came without it.`},
  backwards:{hits:['first','shift','after'],pick:(r,tix)=>({n:tix.length}),real:(x,t,k)=>({...x,when:k.n-1-t}),title:()=>'Backwards printer',text:()=>'The ticket printer ran backwards. The highest number ordered first.'},
  shared:{hits:['orhad','ifhad','share','eat','out','after'],skip:['made'],pick:(r,tix)=>{const b=r.pick(tix).booth,all=shared(tix,b);return tix.some(x=>x.booth===b&&x.has.length<all.length)&&{booth:b,all}},real:(x,t,k)=>x.booth===k.booth?{...x,has:k.all}:x,title:k=>`Booth ${k.booth} shared`,text:k=>`Everyone in Booth ${k.booth} tried everything on the table, so they all had every ingredient.`},
  birthday:{hits:BILLS,skip:['special'],diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,$:0}),title:(k,who)=>`${who[k.d].n}’s birthday`,text:(k,who)=>`${who[k.d].n}’s meal is on the house, so ${who[k.d].n}’s bill is $0.`},
  doggybag:{hits:['ifplate','left','mateleft','cleared','waste'],diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,left:0}),title:()=>'Doggy bag',text:(k,who)=>`${who[k.d].n} took the leftovers home, so ${who[k.d].n}’s plate counts as clean.`}};
const some=(r,tix)=>r.pick(STUFF.filter(i=>{const k=tix.filter(x=>x.has.includes(i)).length;return k&&k<tix.length}));   // an ingredient that's in some of the meals but not all
// rules: how many house rules are chalked up (only one is on). facts: how many, on top of what somebody can't have. link: how many facts you have to put together at the hardest moment. logic: how many of them are an "or" or an "if". kinds: which facts can turn up
const EASY=['first','together','server','left','price','share','eat','dishwith','tip','stiffed','queue','out','made','waste','howmany','shift','sumover','orhad','ifhad','ifplate'],MEDIUM=[...EASY,'orfloor','iffloor','orbill','ifbill','cleared','boothhad','tipjar','after','comp','split'],HARD=[...MEDIUM,'served','mateleft','between','special','cover'];
const LEVELS={easy:{seats:4,rules:1,facts:[3,4],link:[1,1],logic:[0,1],kinds:EASY},medium:{seats:4,rules:1,facts:[4,5],link:[2,2],logic:[1,2],kinds:MEDIUM},hard:{seats:5,rules:3,facts:[6,8],link:[2,2],logic:[1,3],kinds:HARD}};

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
  return(had,notes)=>{start??=facts.map(off);pool??=r.mix(plain).map(c=>({...c,is:true})).map(c=>({...c,off:off(c)}));for(const told of [start,[]]){const known=row.map((_,d)=>[...told,...had.map(c=>c.off)].reduce((m,o)=>m|o[d],0));let best=null,top=-Infinity;   // new things first, then plainer ways to say what the clues already do
    for(const c of pool){if(c.off.every((o,d)=>!(o&~known[d])))continue;let score=-.5*had.filter(h=>h.kind===c.kind).length-.5*had.filter(h=>h.d===c.d).length;
      c.off.forEach((o,d)=>{const keep=base[d]&~o&~known[d];notes[d].forEach((v,t)=>{if(o>>t&1)score+=v===2?40:v||known[d]>>t&1?0:1});if(o&&notes[d].every((v,t)=>!(keep>>t&1)||v===1))score+=40;if(o&&bits(base[d]&~o)===1)score-=20});if(score>top){top=score;best=c}}
    if(best)return best}return null}}

// ---- building a night, backwards
function dealDeck(r,L,twists){   // the kinds of fact come first. All different, from at least three of the staff, a good share of them an owner's, and at least one the house rule can bend
  const kinds=L.kinds.filter(k=>!twists.some(t=>t.skip?.includes(k)));
  for(;;){const n=L.facts[0]+r.i(L.facts[1]-L.facts[0]+1),deck=r.mix(kinds).slice(0,n),logic=deck.filter(k=>FACTS[k].logic).length;if(logic>=L.logic[0]&&logic<=L.logic[1]&&new Set(deck.map(k=>FACTS[k].staff)).size>=3&&deck.filter(k=>FACTS[k].own).length>=Math.floor(n/3)&&twists.every(t=>deck.some(k=>t.hits.includes(k))))return deck}}
function printTickets(r,n,three){   // numbers go up in the order people ordered; at least two share a booth and two share a server, but not the same split for both
  const booths=n===4?r.pick([[1,1,2,2],[1,1,2,3]]):r.pick([[1,1,2,2,3],[1,1,1,2,2]]);
  for(;;){const b=r.mix(booths),names=r.mix(SERVERS).slice(0,2+(three||n>4||r()<.4)),tix=r.mix(MENU).slice(0,n).map((m,i)=>({...m,booth:b[i],by:r.pick(names),left:r.i(4),tip:r.i(5)})),split=k=>tix.map(x=>tix.findIndex(y=>y[k]===x[k])).join(),kinds=k=>new Set(tix.map(x=>x[k])).size;
    if(kinds('by')<2||kinds('by')===n||split('by')===split('booth')||kinds('left')<3||kinds('tip')<3)continue;
    let no=12+r.i(70);const seen=[];tix.forEach(x=>{if(!seen.includes(x.booth))seen.push(x.booth)});   // booths are numbered as they first come up
    return tix.map((x,t)=>({...x,booth:seen.indexOf(x.booth)+1,no:no+=1+r.i(2),when:t}))}}
function dealer(r,who,tix,rules){   // puts a kind of fact to actual diners at this night's tables
  const n=who.length,all=who.map((_,d)=>d),fussy=who.findIndex(w=>w.no),secret=rules.length>1,print=all.map(()=>tix),real=rules.map(({twist,rule})=>all.map(d=>tix.map((x,t)=>!twist.diner||rule.d===d?twist.real(x,t,rule):x)));let view=null;   // real[rule][diner][ticket]: that ticket as it really was, if it's theirs
  const T=(a,d)=>(view||real[a[n]||0])[d][a[d]],c={tix,T,pick:r.pick,N:d=>who[d].n,no:who[fussy].no,titles:rules.map(({twist,rule})=>twist.title(rule,who)),crew:[...new Set((secret?tix:real[0][0].concat(real[0][n-1])).map(x=>x.by))],stock:STUFF.filter(i=>tix.some(x=>x.has.includes(i))),
    booth:(a,d)=>[d,...all.filter(e=>e!==d&&T(a,e).booth===T(a,d).booth)],sum:(a,is,k)=>all.reduce((t,d)=>t+(is(T(a,d))?T(a,d)[k]:0),0),some:(a,is)=>all.some(d=>is(T(a,d))),both:(x,y)=>x.has.filter(i=>y.has.includes(i)).length,can:(d,x)=>!x.has.includes(who[d].no)};
  return{allowed:()=>rules.flatMap((_,k)=>allOrders(n).filter(w=>w.every((t,d)=>c.can(d,(view||real[k])[d][t]))).map(w=>secret?[...w,k]:w)),   // nobody has what they can't have
    asPrinted:go=>{view=print;const v=go();view=null;return v},   // what you'd think if you missed the house rule
    deal:kind=>{const V=FACTS[kind],m=r.mix(all),two=m.slice(0,2).sort((a,b)=>a-b),d={one:m.slice(0,1),two,mid:[...two,m[2]],three:m.slice(0,3).sort((a,b)=>a-b),fussy:[fussy,m.find(x=>x!==fussy)]}[V.on];return{kind,staff:V.staff,own:!!V.own,...V.make(c,...d)}},
    plain:truth=>all.flatMap(d=>{const x=T(truth,d),A=c.N(d),say=(kind,staff,text,f)=>({kind,staff,d,text,f}),prices=[...new Set(tix.map(t=>t.$))].sort((a,b)=>a-b).slice(0,-1);return[   // every plain thing there is to say about each diner
      say('booth','rosa',`${A} ate in Booth ${x.booth}.`,a=>T(a,d).booth===x.booth),say('by','rosa',`${x.by} served ${A}.`,a=>T(a,d).by===x.by),
      say('tip','rosa',x.tip?`${A} left a tip.`:`${A} didn’t leave a tip.`,a=>!T(a,d).tip===!x.tip),...(x.tip?[say('tip','rosa',`${A} left a $${x.tip} tip.`,a=>T(a,d).tip===x.tip)]:[]),
      say('left','lou',x.left?`${A} didn’t finish the food.`:`${A} finished all the food.`,a=>!T(a,d).left===!x.left),...(x.left?[say('left','lou',`${A} left ${['','a bit','half','most'][x.left]} of the food.`,a=>T(a,d).left===x.left)]:[]),
      ...c.stock.map(i=>{const had=x.has.includes(i);return say('has','hank',`${A} ${had?'had':'didn’t have'} ${i}.`,a=>T(a,d).has.includes(i)===had)}),
      ...[[0,'first'],[n-1,'last']].map(([w,word])=>say('when','hank',`${A} ${x.when===w?'was':'wasn’t'} the ${word} to order.`,a=>(T(a,d).when===w)===(x.when===w))),
      ...prices.map(k=>say('bill','mim',`${A}’s bill was ${x.$>k?`over $${k}`:`$${k} or less`}.`,a=>T(a,d).$>k===x.$>k))]}).concat(secret?rules.map((_,k)=>k).filter(k=>k!==truth[n]).map(k=>({kind:'rule',staff:'mim',d:n,text:`Tonight’s house rule isn’t “${c.titles[k]}”.`,f:a=>a[n]!==k})):[])}}
function buildNight(r,L,deck,twists){   // print tickets, then look for an answer that these facts pin down on their own
  const n=L.seats,secret=twists.length>1,tix=printTickets(r,n,twists.includes(TWISTS.sick)),who=r.mix(PEOPLE).slice(0,n).map(p=>({...p,no:null}));who[r.i(n)].no=some(r,tix);
  const rules=twists.map(twist=>({twist,rule:twist.pick(r,tix,who)}));if(rules.some(x=>!x.rule))return;const{allowed,asPrinted,deal,plain}=dealer(r,who,tix,rules),all=allowed();if(all.length<6||secret&&new Set(all.map(w=>w[n])).size<rules.length)return;
  for(let t=0;t<(secret?30:12);t++){const cards=deck.map(deal),said=cards.map(c=>{const k=[];return all.map(w=>{const v=c.f(w),i=k.indexOf(v);return i<0?k.push(v)-1:i})}),groups=new Map();if(said.some(v=>v.every(x=>x===v[0]))||cards.some(c=>c.parts&&new Set(all.map(w=>2*c.parts[0](w)+c.parts[1](w))).size<4))continue;   // both halves of an "or" or an "if" have to be open questions
    all.forEach((w,i)=>{let k=0;for(const v of said)k=k*8+v[i];groups.set(k,groups.has(k)?-1:i)});   // -1: more than one way looks like this
    for(const one of r.mix([...groups.values()].filter(i=>i>=0)).slice(0,8)){const truth=all[one],facts=cards.map(c=>{const is=c.f(truth);return{...c,is,text:c.say(is)}});
      if(facts.some((c,j)=>!c.text||!all.some((w,i)=>i!==one&&said.every((v,x)=>x===j||v[i]===v[one]))))continue;   // every fact has to earn its place
      if(!secret){const naive=asPrinted(()=>allowed().filter(w=>facts.every(c=>c.f(w)===c.is)));if(naive.length===1&&naive[0].join()===truth.join())continue}   // and missing the house rule has to lead you astray
      const how=workOut(all,said,one,L.link[1]);if(!how||how.link<L.link[0])continue;
      const fussy=who.find(w=>w.no),d=who.indexOf(fussy),can=`${fussy.n} can’t have ${fussy.no}.`;
      return{who,tix,all,secret,rules:rules.map(({twist,rule})=>({id:Object.keys(TWISTS).find(k=>TWISTS[k]===twist),...rule,title:twist.title(rule,who),text:twist.text(rule,who)})),can,facts:r.mix(facts),truth,...how,extra:helper(all,facts,plain(truth),rng(`extra ${truth} ${tix[0].no} ${who.map(w=>w.n)}`)),
        breaks:way=>[...(all.some(w=>w[d]===way[d]&&w[n]===way[n])?[]:[can]),...facts.filter(c=>c.f(way)!==c.is).map(c=>c.text)],   // the facts a wrong answer goes against
        fooled:way=>!secret&&asPrinted(()=>allowed().some(w=>w.join()===way.join())&&facts.every(c=>c.f(way)===c.is))}}}}   // it fits what's printed, but not the house rule
function makePuzzle(level,seed,house){   // house: a house rule to use, if you want to choose it
  const L=LEVELS[level],r=rng(`griddle8 ${level} ${seed} ${house||''}`),ids=Object.keys(TWISTS);let twists;const draw=()=>twists=[...(house?[house]:[]),...r.mix(ids.filter(k=>k!==house))].slice(0,L.rules).map(k=>TWISTS[k]);draw();
  for(let tries=1;;tries++){if(tries%25===0)draw();   // no night to be had from that lot: try another, so it never runs dry
    const deck=dealDeck(r,L,twists);for(let t=0;t<8;t++){const p=buildNight(r,L,deck,twists);if(p)return{level,seed,tries,...p}}}}
const api={PEOPLE,STUFF,MENU,LEFT,SERVERS,LEVELS,STAFF,FACTS,TWISTS,allOrders,makePuzzle,workOut};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Griddle=api;
})(typeof window!=='undefined'?window:globalThis);
