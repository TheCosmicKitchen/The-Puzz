// gRiddle: whose ticket is it? The rules and the puzzle maker. No page code, so it runs in the browser (window.Griddle) and in Node.
//
// It's your diner and it's closing time. 4 or 5 regulars are waiting to pay and their tickets are mixed up. Each numbered ticket carries its own
// evidence: what was in the meal, what was left on the plate, the bill, the tip, the booth and who served it. Match every ticket to a diner.
// Verifiers (VERIFY, below) are what the staff can check for you. They can start from anything in the diner, but always come back to a diner.
// Every question costs a coffee refill. Tickets go out once.
//
// Every night has one house rule (TWISTS) that changes what the tickets really mean, and the clues and answers all go by the rule, not the print.
// On Hard the rule is a secret: three are chalked up, one is on, and naming it is part of the answer. There a way is the tickets plus which rule: [ticket, ticket, ..., rule].
// Nights are built backwards: first the house rule and the verifiers, including the one that has to be asked first, then tickets and diners that make them work.
// So every night can be won for certain, but only from the right first question, and never with coffee to spare in the worst case.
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

// ---- the verifiers. own: 1 for the ones only somebody running a diner would ask. on: who it's about (one diner, two, two and a third, or three).
// make(c, ...diners) returns {f, q, clue, say}: f(way) is the answer, q the question, clue(answer) the same thing as a clue (null: never one), say(answer) the reply
const yn=(yes,no)=>v=>v?yes:no,ALONE='Ate alone';
const versus=(c,s,t,g,q,win,same)=>({f:a=>Math.sign(g(a,s)-g(a,t)),q,clue:v=>v?win(c.N(v>0?s:t),c.N(v>0?t:s)):same,say:v=>v?c.N(v>0?s:t):'Same'});
const count=(c,trio,test,q,clue)=>{const names=`${c.N(trio[0])}, ${c.N(trio[1])} and ${c.N(trio[2])}`;return{f:a=>trio.filter(d=>test(c.T(a,d))).length,q:q(names),clue:v=>clue(['none of ','just one of ','exactly two of ','all of '][v]+names),say:v=>['None','One','Two','All three'][v]}};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const VERIFY={
  // Rosa runs the floor
  first:{staff:'rosa',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>-c.T(a,d).when,`Who ordered first, ${c.N(s)} or ${c.N(t)}?`,(x,y)=>`${x} ordered before ${y}.`)},
  together:{staff:'rosa',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).booth===c.T(a,t).booth,q:`Did ${c.N(s)} and ${c.N(t)} eat together?`,clue:yn(`${c.N(s)} and ${c.N(t)} ate together.`,`${c.N(s)} and ${c.N(t)} didn’t eat together.`)})},
  server:{staff:'rosa',on:'two',make:(c,s,t)=>({f:a=>c.T(a,s).by===c.T(a,t).by,q:`Did ${c.N(s)} and ${c.N(t)} have the same server?`,clue:yn(`${c.N(s)} and ${c.N(t)} had the same server.`,`${c.N(s)} and ${c.N(t)} had different servers.`)})},
  howmany:{staff:'rosa',on:'two',make:(c,s,t)=>{const w=c.pick(c.crew),A=c.N(s),B=c.N(t);return{f:a=>(c.T(a,s).by===w)+(c.T(a,t).by===w),q:`How many of ${A} and ${B} did ${w} serve?`,clue:v=>[`${w} didn’t serve ${A} or ${B}.`,`${w} served just one of ${A} and ${B}.`,`${w} served both ${A} and ${B}.`][v],say:v=>['Neither','One','Both'][v]}}},
  served:{staff:'rosa',on:'one',make:(c,s)=>{const w=c.pick(c.crew);return{f:a=>c.booth(a,s).some(e=>c.T(a,e).by===w),q:`Did ${w} serve anyone in ${c.N(s)}’s booth?`,clue:yn(`${w} served someone in ${c.N(s)}’s booth.`,`${w} didn’t serve anyone in ${c.N(s)}’s booth.`)}}},
  tip:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).tip,`Who tipped more, ${c.N(s)} or ${c.N(t)}?`,(x,y)=>`${x} tipped more than ${y}.`,`${c.N(s)} and ${c.N(t)} tipped the same.`)},
  tipjar:{staff:'rosa',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.by===c.T(a,d).by,'tip'),`Whose server made more in tips, ${c.N(s)}’s or ${c.N(t)}’s?`,(x,y)=>`${x}’s server made more in tips than ${y}’s.`,null);return{...v,f:a=>c.T(a,s).by===c.T(a,t).by?2:v.f(a),clue:k=>k===2?null:v.clue(k),say:k=>k===2?'Same server':v.say(k)}}},
  stiffed:{staff:'rosa',own:1,on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).tip),q:`Did anyone in ${c.N(s)}’s booth leave no tip?`,clue:yn(`Someone in ${c.N(s)}’s booth left no tip.`,`Everyone in ${c.N(s)}’s booth left a tip.`)})},
  shift:{staff:'rosa',own:1,on:'one',make:(c,s)=>{const w=c.pick(c.crew);return{f:a=>c.some(a,x=>x.by===w&&x.when>c.T(a,s).when),q:`Did ${w} take any more orders after ${c.N(s)}’s?`,clue:yn(`${w} was still taking orders after ${c.N(s)}’s.`,`${w} took no more orders after ${c.N(s)}’s.`)}}},
  // Lou clears the booths
  left:{staff:'lou',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).left,`Who left more on the plate, ${c.N(s)} or ${c.N(t)}?`,(x,y)=>`${x} left more on the plate than ${y}.`,`${c.N(s)} and ${c.N(t)} left the same amount.`)},
  mateleft:{staff:'lou',on:'one',make:(c,s)=>{const A=c.N(s);return{f:a=>{const m=c.booth(a,s).slice(1);return m.length?+m.some(e=>c.T(a,e).left>c.T(a,s).left):2},q:`Did anyone eating with ${A} leave more than ${A} did?`,clue:v=>[`Nobody eating with ${A} left more than ${A} did.`,`Someone eating with ${A} left more than ${A} did.`,null][v],say:v=>['No','Yes',ALONE][v]}}},
  dishwith:{staff:'lou',on:'one',make:(c,s)=>{const t=c.pick(c.tix.map((_,i)=>i)),A=c.N(s),dish='the '+c.tix[t].n.toLowerCase();return{f:a=>a[s]===t?2:+(c.T(a,s).booth===c.tix[t].booth),q:`Did ${A} eat with whoever had ${dish}?`,clue:v=>[`${A} didn’t have ${dish}, or eat with whoever did.`,`${A} ate with whoever had ${dish}.`,null][v],say:v=>['No','Yes',`${A} had it`][v]}}},
  cleared:{staff:'lou',on:'one',make:(c,s)=>({f:a=>c.booth(a,s).some(e=>!c.T(a,e).left),q:`Did anyone in ${c.N(s)}’s booth clear their plate?`,clue:yn(`Someone in ${c.N(s)}’s booth cleared their plate.`,`Nobody in ${c.N(s)}’s booth cleared their plate.`)})},
  waste:{staff:'lou',own:1,on:'three',make:(c,...d)=>count(c,d,x=>x.left>1,n=>`How many of ${n} wasted half their food or more?`,w=>cap(`${w} wasted half their food or more.`))},
  // Hank runs the kitchen
  share:{staff:'hank',on:'two',make:(c,s,t)=>({f:a=>c.both(c.T(a,s),c.T(a,t))>0,q:`Did ${c.N(s)}’s and ${c.N(t)}’s meals share an ingredient?`,clue:yn(`${c.N(s)}’s and ${c.N(t)}’s meals shared an ingredient.`,`${c.N(s)}’s and ${c.N(t)}’s meals had no ingredients in common.`)})},
  eat:{staff:'hank',on:'fussy',make:(c,s,t)=>({f:a=>c.can(s,c.T(a,t)),q:`Could ${c.N(s)} have eaten ${c.N(t)}’s meal?`,clue:yn(`${c.N(s)} could have eaten ${c.N(t)}’s meal.`,`${c.N(s)} couldn’t have eaten ${c.N(t)}’s meal.`)})},
  boothhad:{staff:'hank',on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{f:a=>c.booth(a,s).some(e=>c.T(a,e).has.includes(i)),q:`Did anyone in ${c.N(s)}’s booth have ${i}?`,clue:yn(`Someone in ${c.N(s)}’s booth had ${i}.`,`Nobody in ${c.N(s)}’s booth had ${i}.`)}}},
  queue:{staff:'hank',own:1,on:'two',make:(c,s,t)=>({f:a=>Math.abs(c.T(a,s).when-c.T(a,t).when)-1,q:`How many orders came in between ${c.N(s)}’s and ${c.N(t)}’s?`,clue:v=>`${['No orders','Just one order','Two orders','Three orders'][v]} came in between ${c.N(s)}’s and ${c.N(t)}’s.`,say:v=>['None','One','Two','Three'][v]})},
  out:{staff:'hank',own:1,on:'three',make:(c,...d)=>{const i=c.pick(c.stock);return count(c,d,x=>x.has.includes(i),n=>`If we’d run out of ${i}, how many of ${n} would have gone hungry?`,w=>`If we’d run out of ${i}, ${w} would have gone hungry.`)}},
  after:{staff:'hank',own:1,on:'one',make:(c,s)=>{const i=c.pick(c.stock);return{f:a=>c.some(a,x=>x.when>c.T(a,s).when&&x.has.includes(i)),q:`Did we need any more ${i} after ${c.N(s)} ordered?`,clue:yn(`We needed more ${i} after ${c.N(s)} ordered.`,`We didn’t need any more ${i} after ${c.N(s)} ordered.`)}}},
  // Mim does the books
  price:{staff:'mim',on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$,`Whose bill was bigger, ${c.N(s)}’s or ${c.N(t)}’s?`,(x,y)=>`${x}’s bill was bigger than ${y}’s.`)},
  sumover:{staff:'mim',on:'two',make:(c,s,t)=>{const k=c.pick([12,15,18,20,22]);return{f:a=>c.T(a,s).$+c.T(a,t).$>k,q:`Did ${c.N(s)} and ${c.N(t)} spend over $${k} between them?`,clue:yn(`${c.N(s)} and ${c.N(t)} spent over $${k} between them.`,`${c.N(s)} and ${c.N(t)} spent $${k} or less between them.`)}}},
  between:{staff:'mim',on:'mid',make:(c,s,t,u)=>({f:a=>(c.T(a,u).$-c.T(a,s).$)*(c.T(a,u).$-c.T(a,t).$)<0,q:`Was ${c.N(u)}’s bill between ${c.N(s)}’s and ${c.N(t)}’s?`,clue:yn(`${c.N(u)}’s bill was somewhere between ${c.N(s)}’s and ${c.N(t)}’s.`,`${c.N(u)}’s bill wasn’t between ${c.N(s)}’s and ${c.N(t)}’s.`)})},
  made:{staff:'mim',own:1,on:'two',make:(c,s,t)=>versus(c,s,t,(a,d)=>c.T(a,d).$-c.T(a,d).has.length,`Who did we make more on, ${c.N(s)} or ${c.N(t)}, at $1 an ingredient?`,(x,y)=>`At $1 an ingredient, we made more on ${x} than on ${y}.`,`At $1 an ingredient, we made the same on ${c.N(s)} and ${c.N(t)}.`)},
  comp:{staff:'mim',own:1,on:'two',make:(c,s,t)=>{const v=versus(c,s,t,(a,d)=>c.sum(a,x=>x.booth===c.T(a,d).booth,'$'),`Whose booth would cost more to let off the bill, ${c.N(s)}’s or ${c.N(t)}’s?`,(x,y)=>`${x}’s booth ran up a bigger bill than ${y}’s.`,null);return{...v,f:a=>c.T(a,s).booth===c.T(a,t).booth?2:v.f(a),clue:k=>k===2?null:v.clue(k),say:k=>k===2?'Same booth':v.say(k)}}},
  split:{staff:'mim',own:1,on:'one',make:(c,s)=>{const A=c.N(s);return{f:a=>{const b=c.booth(a,s);return b.length>1?+(c.T(a,s).$*b.length>c.sum(a,x=>x.booth===c.T(a,s).booth,'$')):2},q:`If ${A}’s booth split the bill evenly, would ${A} save money?`,clue:v=>[`Splitting the booth’s bill evenly wouldn’t save ${A} any money.`,`Splitting the booth’s bill evenly would save ${A} money.`,null][v],say:v=>['No','Yes',ALONE][v]}}},
  special:{staff:'mim',own:1,on:'two',make:(c,s,t)=>{const i=c.pick(c.stock);return versus(c,s,t,(a,d)=>c.T(a,d).$-3*c.T(a,d).has.includes(i),`With $3 off anything with ${i}, whose bill would be bigger, ${c.N(s)}’s or ${c.N(t)}’s?`,(x,y)=>`With $3 off anything with ${i}, ${x}’s bill would be bigger than ${y}’s.`,null)}},
  cover:{staff:'mim',own:1,on:'one',make:(c,s)=>{const k=c.pick([12,15,18,20,25]);return{f:a=>c.sum(a,x=>x.by===c.T(a,s).by,'$')>=k,q:`Did ${c.N(s)}’s server sell enough to cover a $${k} shift?`,clue:yn(`${c.N(s)}’s server sold enough to cover a $${k} shift.`,`${c.N(s)}’s server didn’t sell enough to cover a $${k} shift.`)}}},
  look:{staff:'mim',cost:2,on:'one',make:(c,s)=>c.titles&&c.r()<.4?{f:a=>a[c.n],q:'Which house rule is on tonight?',say:k=>c.titles[k]}:c.r()<.5?{f:a=>a[s],q:`Which ticket is ${c.N(s)}’s?`,say:t=>'#'+c.tix[t].no}:{f:a=>a.indexOf(s),q:`Whose is ticket #${c.tix[s].no}?`,say:c.N}}};   // the whole answer, for twice the coffee
// ---- the house rules, one a night. pick(r, tix, who) finds something for it to be about (or nothing, if these tickets don't suit it); real(ticket, its row, the rule) is that ticket as it really was.
// diner: it only changes one person's ticket, whichever that is. hits: the verifiers it can change. skip: ones that would read oddly next to it
const BILLS=['price','sumover','between','made','comp','split','cover'],shared=(tix,b)=>STUFF.filter(i=>tix.some(x=>x.booth===b&&x.has.includes(i)));
const TWISTS={
  critic:{hits:BILLS,skip:['special'],pick:(r,tix)=>({booth:r.pick(tix).booth}),real:(x,t,k)=>x.booth===k.booth?{...x,$:0}:x,title:k=>`Critic in Booth ${k.booth}`,text:k=>`There’s a food critic in Booth ${k.booth}, so that whole booth ate free.`},
  sick:{hits:['server','howmany','served','tipjar','shift','cover'],pick:(r,tix)=>{const [out,cover]=r.mix([...new Set(tix.map(x=>x.by))]);return new Set(tix.map(x=>x.by)).size>2&&{out,cover}},real:(x,t,k)=>x.by===k.out?{...x,by:k.cover}:x,title:k=>`${k.out}’s out sick`,text:k=>`${k.cover} covered, so every ${k.out} ticket was really ${k.cover}’s.`},
  special:{hits:BILLS,skip:['special'],pick:(r,tix)=>({i:some(r,tix)}),real:(x,t,k)=>x.has.includes(k.i)?{...x,$:x.$-3}:x,title:k=>cap(k.i)+' special',text:k=>`Anything with ${k.i} was $3 off. The tickets show the full price.`},
  ranout:{hits:['share','eat','boothhad','out','after','made'],pick:(r,tix)=>{const at=r.i(tix.length-1),i=r.pick(STUFF.filter(i=>tix.some((x,t)=>t<=at&&x.has.includes(i))&&tix.some((x,t)=>t>at&&x.has.includes(i))));return i&&{i,at,no:tix[at].no}},real:(x,t,k)=>t>k.at?{...x,has:x.has.filter(i=>i!==k.i)}:x,title:k=>`Out of ${k.i}`,text:k=>`We ran out of ${k.i} after #${k.no}. Higher numbers came without it.`},
  backwards:{hits:['first','shift','after'],pick:(r,tix)=>({n:tix.length}),real:(x,t,k)=>({...x,when:k.n-1-t}),title:()=>'Backwards printer',text:()=>'The ticket printer ran backwards. The highest number ordered first.'},
  shared:{hits:['share','eat','out','after'],skip:['made'],pick:(r,tix)=>{const b=r.pick(tix).booth,all=shared(tix,b);return tix.some(x=>x.booth===b&&x.has.length<all.length)&&{booth:b,all}},real:(x,t,k)=>x.booth===k.booth?{...x,has:k.all}:x,title:k=>`Booth ${k.booth} shared`,text:k=>`Everyone in Booth ${k.booth} tried everything on the table, so they all had every ingredient.`},
  birthday:{hits:BILLS,skip:['special'],diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,$:0}),title:(k,who)=>`${who[k.d].n}’s birthday`,text:(k,who)=>`${who[k.d].n}’s meal is on the house, so ${who[k.d].n}’s bill is $0.`},
  doggybag:{hits:['left','mateleft','cleared','waste'],diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>({...x,left:0}),title:()=>'Doggy bag',text:(k,who)=>`${who[k.d].n} took the leftovers home, so ${who[k.d].n}’s plate counts as clean.`},
  rush:{hits:null,diner:1,pick:(r,tix,who)=>({d:r.i(who.length)}),real:x=>x,title:(k,who)=>`${who[k.d].n}’s in a rush`,text:(k,who)=>`Any question that mentions ${who[k.d].n} costs an extra refill.`}};
const some=(r,tix)=>r.pick(STUFF.filter(i=>{const k=tix.filter(x=>x.has.includes(i)).length;return k&&k<tix.length}));   // an ingredient that's in some of the meals but not all
// rules: how many house rules are chalked up (only one is on). left: how many ways the clues may leave. cups: what you can spend. starts: how many first questions still guarantee a win. kinds: which verifiers can turn up
const EASY=['first','together','server','left','price','share','eat','dishwith','tip','stiffed','queue','out','made','waste','howmany','shift','sumover'],MEDIUM=[...EASY,'cleared','boothhad','tipjar','after','comp','split'],HARD=[...MEDIUM,'served','mateleft','between','special','cover'];
const LEVELS={easy:{seats:4,left:[3,4],cups:3,starts:[2,3],asks:5,clues:[2,3],kinds:EASY},medium:{seats:4,left:[4,6],cups:3,starts:[1,1],asks:6,clues:[3,3],kinds:MEDIUM},hard:{seats:5,left:[6,9],cups:4,starts:[1,1],asks:6,clues:[3,5],rules:3,kinds:HARD}};

function rng(seed){let h=1779033703;for(const c of String(seed)){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19}
  const r=()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  r.i=n=>Math.floor(r()*n);r.pick=a=>a[r.i(a.length)];r.mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r.i(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};return r}
const orders={};   // every way to match n tickets to n diners: way[diner] = ticket
const allOrders=n=>orders[n]??=(function go(a){return a.length===n?[a]:Array.from({length:n},(_,i)=>i).filter(i=>!a.includes(i)).flatMap(i=>go([...a,i]))})([]);

// ---- can these ways always be told apart with this much coffee?
const parts=(ways,q)=>{const g=new Map();for(const w of ways){const k=q.f(w);g.has(k)?g.get(k).push(w):g.set(k,[w])}return[...g.values()]};
function sure(ways,asks,cups){if(ways.length<2)return true;return asks.some(q=>works(ways,asks,cups,q))}
const works=(ways,asks,cups,q)=>{if(q.cost>cups)return false;const g=parts(ways,q);return g.length>1&&g.every(w=>sure(w,asks,cups-q.cost))};
const starts=(ways,asks,cups)=>asks.filter(q=>works(ways,asks,cups,q));

// the same thing worked out fast, for the puzzle maker. asks are {ids, cost}: ids[way] is which answer that way gives. A set of ways is a bit mask, worked out once
const tell=says=>{const k=[],ids=says.map(v=>{const i=k.indexOf(v);return i<0?k.push(v)-1:i});return k.length>1&&ids};
function referee(n,asks){const memo=new Map(),full=(1<<n)-1;
  const first=(mask,cups,i)=>{const{ids,cost}=asks[i];if(cost>cups)return false;const g=[0,0,0,0,0,0,0,0,0];let kinds=0;for(let w=0;w<n;w++)if(mask>>w&1){if(!g[ids[w]])kinds++;g[ids[w]]|=1<<w}
    if(kinds<2)return false;for(const m of g)if(m&&!win(m,cups-cost))return false;return true};
  function win(mask,cups){if(!(mask&mask-1))return true;if(!cups)return false;const k=mask*8+cups;let v=memo.get(k);if(v===undefined){v=false;for(let i=0;i<asks.length&&!v;i++)v=first(mask,cups,i);memo.set(k,v)}return v}
  return{first:(i,cups)=>first(full,cups,i),win:cups=>win(full,cups)}}

// ---- building a night, backwards
function dealDeck(r,L,key,twists){   // the verifiers come first: the one to ask first, the rest of the questions, and the clues. All different, somebody from every job, and mostly an owner's questions
  const hit=k=>twists.some(t=>!t.hits||t.hits.includes(k)),skip=k=>twists.some(t=>t.skip?.includes(k));
  for(;;){const rest=r.mix(L.kinds.filter(k=>k!==key&&!skip(k))),nAsk=L.asks-(key==='look'?1:2),asks=[key,...rest.slice(0,nAsk),...(key==='look'?[]:['look'])],clues=rest.slice(nAsk,nAsk+L.clues[0]+r.i(L.clues[1]-L.clues[0]+1));
    if(new Set(asks.map(k=>VERIFY[k].staff)).size===4&&asks.filter(k=>VERIFY[k].own).length>=Math.floor(L.asks/2)&&clues.some(k=>VERIFY[k].own)&&new Set(clues.map(k=>VERIFY[k].staff)).size>1&&clues.some(hit)&&asks.some(hit))return{key,asks,clues}}}
function printTickets(r,n,three){   // numbers go up in the order people ordered; at least two share a booth and two share a server, but not the same split for both
  const booths=n===4?r.pick([[1,1,2,2],[1,1,2,3]]):r.pick([[1,1,2,2,3],[1,1,1,2,2]]);
  for(;;){const b=r.mix(booths),names=r.mix(SERVERS).slice(0,2+(three||n>4||r()<.4)),tix=r.mix(MENU).slice(0,n).map((m,i)=>({...m,booth:b[i],by:r.pick(names),left:r.i(4),tip:r.i(5)})),split=k=>tix.map(x=>tix.findIndex(y=>y[k]===x[k])).join(),kinds=k=>new Set(tix.map(x=>x[k])).size;
    if(kinds('by')<2||kinds('by')===n||split('by')===split('booth')||kinds('left')<3||kinds('tip')<3)continue;
    let no=12+r.i(70);const seen=[];tix.forEach(x=>{if(!seen.includes(x.booth))seen.push(x.booth)});   // booths are numbered as they first come up
    return tix.map((x,t)=>({...x,booth:seen.indexOf(x.booth)+1,no:no+=1+r.i(2),when:t}))}}
function dealer(r,who,tix,rules){   // puts a verifier to actual diners at this night's tables
  const n=who.length,all=who.map((_,d)=>d),fussy=who.findIndex(w=>w.no),secret=rules.length>1,print=all.map(()=>tix),real=rules.map(({twist,rule})=>all.map(d=>tix.map((x,t)=>!twist.diner||rule.d===d?twist.real(x,t,rule):x)));let view=null;   // real[rule][diner][ticket]: that ticket as it really was, if it's theirs
  const T=(a,d)=>(view||real[a[n]||0])[d][a[d]],c={r,n,tix,T,pick:r.pick,N:d=>who[d].n,titles:secret&&rules.map(({twist,rule})=>twist.title(rule,who)),crew:[...new Set((secret?tix:real[0][0].concat(real[0][n-1])).map(x=>x.by))],stock:STUFF.filter(i=>tix.some(x=>x.has.includes(i))),
    booth:(a,d)=>[d,...all.filter(e=>e!==d&&T(a,e).booth===T(a,d).booth)],sum:(a,is,k)=>all.reduce((t,d)=>t+(is(T(a,d))?T(a,d)[k]:0),0),some:(a,is)=>all.some(d=>is(T(a,d))),both:(x,y)=>x.has.filter(i=>y.has.includes(i)).length,can:(d,x)=>!x.has.includes(who[d].no)};
  const slow=!secret&&rules[0].twist===TWISTS.rush&&new RegExp('\\b'+who[rules[0].rule.d].n+'\\b');
  return{allowed:()=>rules.flatMap((_,k)=>allOrders(n).filter(w=>w.every((t,d)=>c.can(d,(view||real[k])[d][t]))).map(w=>secret?[...w,k]:w)),   // nobody has what they can't have
    asPrinted:go=>{view=print;const v=go();view=null;return v},   // what you'd think if you missed the house rule
    deal:kind=>{const V=VERIFY[kind],m=r.mix(all),two=m.slice(0,2).sort((a,b)=>a-b),d={one:m.slice(0,1),two,mid:[...two,m[2]],three:m.slice(0,3).sort((a,b)=>a-b),fussy:[fussy,m.find(x=>x!==fussy)]}[V.on],card={kind,staff:V.staff,own:!!V.own,say:v=>v?'Yes':'No',...V.make(c,...d)};return{...card,cost:(V.cost||1)+(slow&&slow.test(card.q)?1:0),plain:V.cost||1}}}}
function buildNight(r,L,deck,twists){   // print tickets, see which answers to the clues leave the right number of ways, then fit the questions to those ways
  const n=L.seats,secret=twists.length>1,tix=printTickets(r,n,twists.includes(TWISTS.sick)),who=r.mix(PEOPLE).slice(0,n).map(p=>({...p,no:null}));who[r.i(n)].no=some(r,tix);
  const rules=twists.map(twist=>({twist,rule:twist.pick(r,tix,who)}));if(rules.some(x=>!x.rule))return;const{allowed,asPrinted,deal}=dealer(r,who,tix,rules),all=allowed();if(all.length<L.left[1])return;
  const hands={},hand=k=>hands[k]??=[...new Map(Array.from({length:12},()=>deal(k)).map(c=>[c.q,c])).values()];   // a dozen goes at each verifier, same ones thrown out
  const at=new Map(all.map((w,i)=>[w,i])),says=c=>{if(!c.says){const k=[];c.says=all.map(w=>{const v=c.f(w),i=k.indexOf(v);return i<0?k.push(v)-1:i})}return c.says};   // what a verifier would say about every way, worked out once
  for(let t=0;t<(secret?24:6);t++){const cards=deck.clues.map(k=>r.pick(hand(k))),said=cards.map(says),groups=new Map();all.forEach((w,i)=>{let k=0;for(const v of said)k=k*8+v[i];groups.has(k)?groups.get(k).push(w):groups.set(k,[w])});
    for(const ways of r.mix([...groups.values()].filter(g=>g.length>=L.left[0]&&g.length<=L.left[1])).slice(0,4)){
      const one=at.get(ways[0]),clues=cards.map(c=>{const is=c.f(ways[0]);return{...c,is,text:c.clue(is)}});if(clues.some((c,i)=>!c.text||all.filter((w,x)=>said.every((v,j)=>j===i||v[x]===v[one])).length===ways.length))continue;   // every clue has to earn its place
      if(secret){if(new Set(ways.map(w=>w[n])).size<2)continue}   // the clues can't give the rule away
      else if(twists[0].hits){const naive=asPrinted(()=>allowed().filter(w=>clues.every(c=>c.f(w)===c.is)));if(naive.length===ways.length&&naive.every(w=>ways.includes(w)))continue}   // and missing the house rule has to lead you astray
      const useful=deck.asks.map(k=>hand(k).map(q=>({q,cost:q.cost,plain:q.plain,ids:tell(ways.map(w=>says(q)[at.get(w)]))})).filter(x=>x.ids));if(useful.some(u=>!u.length))continue;
      for(let u=0;u<60;u++){const asks=useful.map(x=>r.pick(x)),ref=referee(ways.length,asks);if(!ref.first(0,L.cups))continue;
        let good=1;for(let i=1;i<asks.length;i++)good+=ref.first(i,L.cups);if(good<L.starts[0]||good>L.starts[1]||ref.win(L.cups-1))continue;
        if(!secret&&!twists[0].hits){const as=referee(ways.length,asks.map(x=>({...x,cost:x.plain})));if(asks.every((_,i)=>as.first(i,L.cups)===ref.first(i,L.cups)))continue}   // a rush has to change which question comes first
        const truth=r.pick(ways);
        return{who,tix,all,secret,rules:rules.map(({twist,rule})=>({id:Object.keys(TWISTS).find(k=>TWISTS[k]===twist),...rule,title:twist.title(rule,who),text:twist.text(rule,who)})),clues,ways,asks:asks.map(x=>x.q),truth,cups:L.cups,
          fooled:(way,asked)=>{if(secret)return false;const said=asked.map(q=>q.f(truth));return asPrinted(()=>allowed().some(w=>w.join()===way.join())&&clues.every(c=>c.f(way)===c.is)&&asked.every((q,i)=>q.f(way)===said[i]))}}}}}}
function makePuzzle(level,seed,lead,house){   // lead: the verifier that must be asked first, and house: a house rule to use, if you want to choose them
  const L=LEVELS[level],r=rng(`griddle6 ${level} ${seed} ${lead||''} ${house||''}`),ids=Object.keys(TWISTS);let twists,key;
  const draw=()=>{twists=(L.rules?[...(house&&house!=='rush'?[house]:[]),...r.mix(ids.filter(k=>k!=='rush'&&k!==house))].slice(0,L.rules):[house||r.pick(ids)]).map(k=>TWISTS[k]);key=lead||(r()<.1?'look':r.pick(L.kinds.filter(k=>!twists.some(t=>t.skip?.includes(k)))))};draw();   // a rush would show in what the questions cost, so it's never one of the secret ones
  for(let tries=1;;tries++){if(tries%80===0)draw();   // no night to be had from that lot: try another, so it never runs dry
    const deck=dealDeck(r,L,key,twists);for(let t=0;t<12;t++){const p=buildNight(r,L,deck,twists);if(!p)continue;
    const order=Object.keys(STAFF);p.asks.sort((a,b)=>order.indexOf(a.staff)-order.indexOf(b.staff)||a.cost-b.cost);return{level,seed,key,tries,...p}}}}
const answer=(q,way)=>q.say(q.f(way));
const still=(p,asked)=>p.ways.filter(w=>asked.every(i=>p.asks[i].f(w)===p.asks[i].f(p.truth)));
const api={PEOPLE,STUFF,MENU,LEFT,SERVERS,LEVELS,STAFF,VERIFY,TWISTS,allOrders,makePuzzle,starts,sure,parts,answer,still};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Griddle=api;
})(typeof window!=='undefined'?window:globalThis);
