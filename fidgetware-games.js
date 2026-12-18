// Fidget Ware microgames, Doodle desk look. Used by fidgetware.html (the game) and docs/fidgetware/ (the tuning bench and playtest.js).
// A game is GAMES[key](ctx) -> {cmd, T?, draw(now), down?(p), move?(p), up?(p), timeout?()}.
// ctx: {sk, svg, level 1-3, speed, mood, win(crisp), fail(), t0, T}. Each game also sets ctx.dbg, read-only state for playtest.js bots. Points p are in the 300x300 viewBox: {x, y, t, e}.
// Sounds scheduled at creation check ctx.win first, so preview copies (made without win/fail) stay silent.
(function(){
const AC={c:null},MUTE={on:false};
const ac=()=>AC.c||(AC.c=new (window.AudioContext||window.webkitAudioContext)());
const tone=(f1,f2,dur,type='sine',vol=.2,delay=0)=>{if(MUTE.on)return;try{const a=ac(),t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.02)}catch(e){}};
const noise=(dur,vol,hp,lp)=>{if(MUTE.on)return;try{const a=ac(),b=a.createBuffer(1,a.sampleRate*dur|0,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();f.type=lp?'lowpass':'highpass';f.frequency.value=lp||hp;g.gain.value=vol;s.buffer=b;s.connect(f).connect(g).connect(a.destination);s.start()}catch(e){}};
const NOTES=[523,587,659,784,880,988,1047,1175,1319];
const SFX={
 pop:(p=1)=>tone((480+Math.random()*160)*p,110,.09,'sine',.3),
 note:i=>tone(NOTES[i%9],NOTES[i%9],.16,'triangle',.16),
 boing:()=>tone(160,320,.18,'triangle',.12),
 clack:loud=>{noise(.05,loud?.6:.18,loud?1200:3000);tone(loud?190:320,60,.08,'triangle',loud?.4:.12)},
 click:()=>{noise(.02,.35,3000);tone(2100,1500,.03,'square',.05)},
 stab:()=>{noise(.04,.3,800);tone(700,350,.06,'triangle',.18)},
 tick:()=>tone(1000,1000,.04,'sine',.08),
 drum:(hi)=>{tone(hi?220:150,60,.12,'sine',.45);noise(.03,.25,0,2400)},
 whir:v=>tone(200+v*9000,220+v*9000,.05,'sawtooth',.03),
 squish:()=>tone(220,140,.15,'sine',.12),
 rip:()=>noise(.12,.25,2500),
 tear:()=>{noise(.25,.5,1500);tone(400,90,.25,'sawtooth',.08)},
 swoosh:()=>noise(.08,.18,0,1800),
 splort:()=>{tone(140,40,.2,'sine',.45);noise(.09,.35,0,1400);tone(900,1500,.08,'triangle',.08,.06)},
 spray:()=>noise(.07,.12,1800),
 slice:()=>{noise(.12,.3,3500);tone(1800,900,.1,'sine',.05)},
 stir:()=>noise(.05,.06,0,700),
 snap:()=>{noise(.02,.4,2500);tone(1200,800,.05,'triangle',.12)},
 win:()=>[660,880,1320].forEach((f,i)=>tone(f,f,.12,'triangle',.14,i*.07)),
 crisp:()=>[1320,1760,2640].forEach((f,i)=>tone(f,f*1.01,.1,'sine',.1,.22+i*.05)),
 fail:()=>tone(300,90,.35,'sawtooth',.1),
 buzz:(ms=9)=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}};

const INK='#1d1d1d',HI='#fff176',PAPER='#fffdf5',HANDS=['#f6d1b1','#e8b48f','#c68a62','#9a6244','#6b412c'];
const face=(cx,cy,s,m)=>{
 const ey=cy-s*.08,w=Math.max(2.5,s*.085),E=[cx-s*.36,cx+s*.36];let e='',mo='';
 const st=`stroke="${INK}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
 if(m==='happy'){e=E.map(x=>`<path d="M${x-s*.11} ${ey+s*.05}L${x} ${ey-s*.07}L${x+s*.11} ${ey+s*.05}" ${st}/>`).join('');mo=`<path d="M${cx-s*.2} ${cy+s*.1}Q${cx} ${cy+s*.44} ${cx+s*.2} ${cy+s*.1}Z" fill="${INK}"/>`}
 else if(m==='sad'){e=E.map(x=>`<path d="M${x-s*.09} ${ey-s*.09}L${x+s*.09} ${ey+s*.09}M${x+s*.09} ${ey-s*.09}L${x-s*.09} ${ey+s*.09}" ${st}/>`).join('');mo=`<path d="M${cx-s*.16} ${cy+s*.3}Q${cx} ${cy+s*.1} ${cx+s*.16} ${cy+s*.3}" ${st}/>`}
 else if(m==='wow'){e=E.map(x=>`<circle cx="${x}" cy="${ey}" r="${s*.13}" fill="${INK}"/><circle cx="${x-s*.04}" cy="${ey-s*.04}" r="${s*.045}" fill="#fff"/>`).join('');mo=`<ellipse cx="${cx}" cy="${cy+s*.22}" rx="${s*.08}" ry="${s*.11}" fill="${INK}"/>`}
 else if(m==='dizzy'){e=E.map(x=>`<path d="M${x} ${ey}m-${s*.1} 0a${s*.1} ${s*.1} 0 1 1 ${s*.1} ${s*.1}" ${st}/>`).join('');mo=`<path d="M${cx-s*.16} ${cy+s*.2}q${s*.08} -${s*.08} ${s*.16} 0t${s*.16} 0" ${st}/>`}
 else{e=E.map(x=>`<circle cx="${x}" cy="${ey}" r="${s*.085}" fill="${INK}"/>`).join('');mo=`<path d="M${cx-s*.14} ${cy+s*.14}Q${cx} ${cy+s*.28} ${cx+s*.14} ${cy+s*.14}" ${st}/>`}
 return E.map(x=>`<ellipse cx="${x+(x<cx?-1:1)*s*.16}" cy="${cy+s*.12}" rx="${s*.12}" ry="${s*.07}" fill="#ff8787" opacity=".75"/>`).join('')+e+mo};

const SK={doodle:{id:'doodle',pitch:.9,ink:INK,tray:'#fff3bf',cols:['#ff6b6b','#ffa94d','#ffd43b','#69db7c','#4dabf7','#b197fc'],
 col(c){return typeof c==='number'?this.cols[c%6]:c},
 shape(t,a,c,lit){const k=this.col(c);return `${lit?`<${t} ${a} fill="${HI}" stroke="${HI}" stroke-width="14"/>`:''}<g transform="translate(5 4)"><${t} ${a} fill="${k}"/></g><${t} ${a} fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`},
 ball(x,y,r,c,p,lit){const k=this.col(c);const hl=lit?`<circle cx="${x}" cy="${y}" r="${r+14}" fill="${HI}"/>`:'';return hl+(p?`<circle cx="${x+4}" cy="${y+3}" r="${r}" fill="${k}" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r*.55}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="3 3"/>`:`<circle cx="${x+4}" cy="${y+3}" r="${r}" fill="${k}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${x-r*.55} ${y-r*.1}Q${x-r*.5} ${y-r*.55} ${x-r*.1} ${y-r*.6}" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`)},
 face}};

const tx=(x,y,s,size=18,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${INK}" class="burst" ${extra}>${s}</text>`;
const hint=(s,y=286)=>`<text x="150" y="${y}" text-anchor="middle" class="hint" fill="${INK}">${s}</text>`;
const rnd=n=>Math.random()*n|0, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const norm=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const hit=p=>{const t=p.e&&p.e.target&&p.e.target.closest&&p.e.target.closest('[data-i]');return t?+t.dataset.i:-1};
const flashMsg=(m,now,x=150,y=40,size=24)=>m&&now-m.t<450?tx(x,y-(now-m.t)/30,m.w,size,`opacity="${(1-(now-m.t)/450).toFixed(2)}"`):'';
const mixHex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const rays=(x,y,r1,r2,k=8)=>`<path d="${[...Array(k)].map((_,i)=>{const a=i/k*2*Math.PI;return`M${(x+r1*Math.cos(a)).toFixed(1)} ${(y+r1*Math.sin(a)).toFixed(1)}L${(x+r2*Math.cos(a)).toFixed(1)} ${(y+r2*Math.sin(a)).toFixed(1)}`}).join('')}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
const confetti=(list,now)=>list.map(q=>{const d=now-q.t;if(d>550)return'';const x=q.x+q.vx*d,y=q.y+q.vy*d+.0009*d*d;return`<rect x="${(x-4).toFixed(1)}" y="${(y-4).toFixed(1)}" width="8" height="8" rx="2" fill="${q.c}" stroke="${INK}" stroke-width="1.5" transform="rotate(${(d*.6+q.r)%360|0} ${x.toFixed(1)} ${y.toFixed(1)})" opacity="${(1-d/550).toFixed(2)}"/>`}).join('');
const burstAt=(list,x,y,t,n=12,cols=['#ff6b6b','#ffd43b','#69db7c','#4dabf7','#b197fc','#ffa94d'])=>{for(let i=0;i<n;i++){const a=Math.random()*2*Math.PI,v=.12+Math.random()*.18;list.push({x,y,t,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.12,c:cols[i%cols.length],r:rnd(90)})}};

const GAMES={
// POP IN ORDER! Simon-style: watch the bubbles light up, then pop them in the same order.
pop(c){const{sk,level:L,speed}=c,cols=3,rows=L==1?2:3,n=cols*rows,steps=L+2,x0=36,y0=94,cw=228/cols,ch=164/rows,r=Math.min(cw,ch)*.34;
 const order=[...Array(n).keys()].sort(()=>Math.random()-.5),seq=order.slice(0,steps),pp=Array(n).fill(0);
 const step=Math.max(170,560/speed),S0=Math.max(350,800/speed)+500,inS=S0+steps*step,B=performance.now();let pos=0,wrong=-1e9,bad=-1,ended=false;
 for(let k=0;k<steps;k++)setTimeout(()=>{if(!ended&&c.win)SFX.note(seq[k])},S0+k*step);
 const row=i=>Math.floor(i/cols);c.dbg={seq,S0,step,inS};
 return{cmd:'POP IN ORDER!',T:inS+steps*Math.max(300,820/speed)+500,
 draw(now){const t=now-(c.t0||B),sh=now-wrong<240?Math.sin(now/18)*5:0,show=t<inS;
  let s=`<g transform="translate(${sh} 0)">`+sk.shape('rect','x="20" y="34" width="260" height="236" rx="44"',sk.tray);let top='';
  for(let i=0;i<n;i++){const k=seq.indexOf(i),lit=(show&&k>=0&&t>=S0+k*step&&t<S0+k*step+step*.75)||i===bad,x=x0+cw*(i%cols+.5),y=y0+ch*(row(i)+.5);
   if(lit)top+=`<circle cx="${x}" cy="${y}" r="${r+22}" fill="${HI}" stroke="${INK}" stroke-width="3"/>`+rays(x,y,r+27,r+38)+sk.ball(x,y,r*1.2,i,false);
   else s+=sk.ball(x,y,r,i,pp[i])}
  s+=top+sk.face(150,62,34,show?'wow':c.mood);
  for(let i=0;i<n;i++)s+=`<rect data-i="${i}" x="${x0+cw*(i%cols)}" y="${y0+ch*row(i)}" width="${cw}" height="${ch}" fill="transparent"/>`;
  c.svg.innerHTML=s+'</g>'+hint(t<S0?'get ready…':show?'watch…':`your turn: ${pos}/${steps}`)},
 down(p){const i=hit(p);if(i<0||pp[i])return;const t=p.t-(c.t0||B);if(t<inS){wrong=p.t;SFX.boing();return}
  if(i!==seq[pos]){bad=seq[pos];wrong=p.t;ended=true;SFX.boing();c.fail();return}
  pp[i]=1;pos++;SFX.note(i);SFX.pop(sk.pitch);SFX.buzz();if(pos==steps){ended=true;c.win(p.t-(c.t0||B)-inS<(this.T-inS)*.45)}},
 timeout(){ended=true;c.fail()}}},

// CLACK! magnetic slider in a maze: slide the knob along the corridors to the lit magnet.
clack(c){const{sk,level:L,speed}=c,n=L==1?3:4,M=42,S=216/n,P=i=>[M+S*(i%n+.5),M+S*(Math.floor(i/n)+.5)],open=new Set(),key=(a,b)=>a<b?a+'-'+b:b+'-'+a;
 const nb0=i=>{const r=Math.floor(i/n),q=i%n,o=[];if(q>0)o.push(i-1);if(q<n-1)o.push(i+1);if(r>0)o.push(i-n);if(r<n-1)o.push(i+n);return o};
 {const seen=new Set([0]),st=[0];while(st.length){const a=st[st.length-1],f=nb0(a).filter(j=>!seen.has(j));if(!f.length){st.pop();continue}const b=f[rnd(f.length)];open.add(key(a,b));seen.add(b);st.push(b)}}
 const nb=i=>nb0(i).filter(j=>open.has(key(i,j)));
 const dist=s=>{const d=Array(n*n).fill(-1),q=[s];d[s]=0;while(q.length){const a=q.shift();for(const b of nb(a))if(d[b]<0){d[b]=d[a]+1;q.push(b)}}return d};
 const goals=[];let from=0;for(let g=0;g<L;g++){const d=dist(from),mx=Math.max(...d),lo=L==1?Math.max(2,mx-1):Math.min(3,mx),hi=L==1?mx:Math.max(lo,5);let cand=d.map((v,i)=>v>=lo&&v<=hi&&i!==from?i:-1).filter(i=>i>=0);const gl=cand[rnd(cand.length)];goals.push(gl);from=gl}
 let a=0,b=null,f=0,drag=false,off=[0,0],gi=0,clean=0,vel=0,lt=0,lk=P(0),burst=null,ended=false;
 const kp=()=>{if(b==null)return P(a);const A=P(a),B=P(b);return[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]};
 c.dbg={n,S,goals,nb,P,get node(){return a},get edge(){return b},get gi(){return gi},kp};
 const arrive=(node,t)=>{if(node!==goals[gi])return;const cl=vel>.4;if(cl)clean++;burst={t,node,clean:cl};SFX.clack(cl);SFX.buzz(cl?18:8);gi++;if(gi==goals.length){ended=true;c.win(t-c.t0<c.T*.6)}};
 return{cmd:'CLACK!',T:(L==1?5000:L==2?7000:8500)/speed,
 draw(now){let s=sk.shape('rect',`x="${M-12}" y="${M-12}" width="${S*n+24}" height="${S*n+24}" rx="18"`,sk.tray);
  if(!ended&&gi<goals.length){const[gx,gy]=P(goals[gi]);s+=`<circle cx="${gx}" cy="${gy}" r="${S*.36}" fill="${HI}"/>`+rays(gx,gy,S*.4,S*.48)+sk.shape('circle',`cx="${gx}" cy="${gy}" r="${S*.2}"`,0)}
  let w='';for(let i=0;i<n*n;i++){const r=Math.floor(i/n),q=i%n,x=M+S*q,y=M+S*r;if(q<n-1&&!open.has(key(i,i+1)))w+=`M${x+S} ${y}V${y+S}`;if(r<n-1&&!open.has(key(i,i+n)))w+=`M${x} ${y+S}H${x+S}`}
  s+=`<path d="${w}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><rect x="${M}" y="${M}" width="${S*n}" height="${S*n}" fill="none" stroke="${INK}" stroke-width="7" rx="4"/>`;
  const[kx,ky]=kp(),k=S*.62;s+=sk.shape('rect',`x="${kx-k/2}" y="${ky-k/2}" width="${k}" height="${k}" rx="${k*.3}"`,4)+sk.face(kx,ky+2,k*.62,burst&&now-burst.t<260&&burst.clean?'wow':c.mood);
  if(burst&&now-burst.t<420){const a=1-(now-burst.t)/420,[bx,by]=P(burst.node);s+=tx(clamp(bx,60,240),by-S*.45-(1-a)*14,burst.clean?'CLACK!':'tk',burst.clean?28:18,`opacity="${a.toFixed(2)}"`)}
  c.svg.innerHTML=s+hint(L==1?'slide it through the maze to the magnet':`magnet ${Math.min(gi+1,goals.length)} of ${goals.length}`,293)},
 down(p){if(ended)return;drag=true;const k=kp();off=[k[0]-p.x,k[1]-p.y];lt=p.t;lk=k},
 move(p){if(!drag||ended)return;const T=[p.x+off[0],p.y+off[1]];
  for(let it=0;it<10;it++){if(b==null){const A=P(a),dx=T[0]-A[0],dy=T[1]-A[1],d=Math.hypot(dx,dy);if(d<4)break;let best=null,bd=.35;for(const j of nb(a)){const B=P(j),dot=(dx*(B[0]-A[0])+dy*(B[1]-A[1]))/(S*d);if(dot>bd){bd=dot;best=j}}if(best==null)break;b=best;f=0}
   const A=P(a),B=P(b),t=((T[0]-A[0])*(B[0]-A[0])+(T[1]-A[1])*(B[1]-A[1]))/(S*S);
   if(t>=1){a=b;b=null;f=0;arrive(a,p.t);if(ended)break;continue}if(t<=0){b=null;f=0;continue}f=t;break}
  const k=kp(),dt=Math.max(1,p.t-lt);vel=vel*.5+Math.hypot(k[0]-lk[0],k[1]-lk[1])/dt*.5;lk=k;lt=p.t},
 up(){drag=false}}},

// SPEAR IT! an upright clicky pen: tap the clicker on the beat, the tip spears each ball. The last one flies off when you spear the next.
pen(c){const{sk,level:L,speed}=c,n=[4,6,8][L-1],iv=Math.max(150,560/speed),win=Math.min(130,iv*.42),perf=Math.min(60,iv*.2),lead=iv*3,TX=150,TY=236,px=(TX+20)/lead,rest=new Set();
 if(L==3)while(rest.size<2)rest.add(1+rnd(n-1));
 const t0=performance.now()+lead,notes=[...Array(n)].map((_,i)=>({t:t0+i*iv,rest:rest.has(i),j:null,at:0}));let press=-1e9,msg=null,stray=0,ended=false,onTip=-1,fly=[];
 c.dbg={notes,iv};
 for(let k=0;k<3;k++)setTimeout(()=>{if(!ended&&c.win)SFX.tick()},k*iv);
 const finish=()=>{if(ended)return;ended=true;const miss=notes.filter(o=>o.j==='miss'||o.j==='shh').length,perf=notes.every(o=>o.rest||o.j==='perfect');miss<=1?c.win(miss==0&&perf&&stray==0):c.fail()};
 return{cmd:'SPEAR IT!',T:lead+(n-1)*iv+500,
 draw(now){for(const o of notes)if(!o.j&&now-o.t>win){o.j=o.rest?'rested':'miss';o.at=now;if(!o.rest)msg={w:'miss',t:now}}
  if(!ended&&now>notes[n-1].t+180)finish();
  const dn=now-press<100?30:0;let s=`<path d="M0 ${TY}H300" stroke="${INK}" stroke-width="3" stroke-dasharray="6 7"/>`;
  const near=notes.some(o=>!o.j&&!o.rest&&Math.abs(o.t-now)<70);
  s+=`<circle cx="${TX}" cy="${TY}" r="20" fill="${near?HI:'none'}" stroke="${INK}" stroke-width="3.5" stroke-dasharray="5 5"/>`;
  notes.forEach((o,i)=>{if(o.j==='perfect'||o.j==='ok'||o.j==='shh')return;let x=TX-(o.t-now)*px,y=TY;
   if(o.j==='miss'||o.j==='rested'){x=TX+(now-o.t)*px;y=TY+Math.max(0,now-o.at-60)**2*.0005}if(x<-20||x>320||y>330)return;
   s+=o.rest?`<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="4 4"/>`+tx(x,y+30,'shh',15):sk.ball(x,y,13,i,false)});
  fly.forEach(q=>{const d=now-q.t,x=q.x+q.vx*d,y=q.y+q.vy*d+.0016*d*d;if(y<330)s+=`<g transform="rotate(${d*.8|0} ${x.toFixed(1)} ${y.toFixed(1)})">`+sk.ball(x,y,13,q.i,false)+'</g>'});
  s+=`<g transform="translate(0 ${dn})">`;
  s+=sk.shape('rect',`x="137" y="${16+(now-press<100?6:0)}" width="26" height="28" rx="8"`,0);
  s+=sk.shape('rect','x="124" y="40" width="52" height="146" rx="24"',4)+sk.shape('rect','x="172" y="54" width="12" height="76" rx="6"',2);
  s+=sk.shape('rect','x="128" y="160" width="44" height="26" rx="8"','#dee2e6')+sk.face(150,104,32,c.mood);
  if(onTip>=0)s+=sk.ball(150,198,13,onTip,false);
  s+=sk.shape('polygon','points="139,184 161,184 150,212"','#dee2e6')+'</g>';
  s+=flashMsg(msg,now,64,200,24);
  c.svg.innerHTML=s+hint('tap on the beat to click the pen down',290)},
 down(p){press=p.t;SFX.click();let best=null,bd=win+1;for(const o of notes){if(o.j)continue;const d=Math.abs(o.t-p.t);if(d<bd){bd=d;best=o}}
  if(!best){stray++;return}best.at=p.t;
  if(onTip>=0){fly.push({i:onTip,t:p.t,x:150,y:228,vx:(Math.random()<.5?-1:1)*(.14+Math.random()*.1),vy:-.5});onTip=-1}
  if(best.rest){best.j='shh';msg={w:'shh!',t:p.t};SFX.boing();return}
  best.j=bd<perf?'perfect':'ok';onTip=notes.indexOf(best);msg={w:best.j==='perfect'?'perfect!':'ok',t:p.t};SFX.stab();SFX.buzz()},
 timeout(){finish()}}},

// SPIN! flick the spinner just so: it slows down and has to stop with its arrow on the star.
spin(c){const{sk,level:L,speed}=c,CX=150,CY=170,W=[64,46,36][L-1]*Math.PI/180,acc=2.2e-5*Math.sqrt(speed),need=L==3?1.5*Math.PI:Math.PI;
 let tgt;do{tgt=Math.random()*2*Math.PI-Math.PI}while(Math.abs(norm(tgt+Math.PI/2))<1.3);
 let ang=0,vel=0,drag=false,pa=0,pt=0,fv=0,flicks=0,last=null,ended=false,turned=0,released=false,msg=null,lastWhir=0;
 c.dbg={W,acc,need,get tgt(){return tgt},get ang(){return ang},get vel(){return vel},get drag(){return drag}};
 const settle=now=>{if(!released||ended)return;released=false;const d=norm(ang-Math.PI/2-tgt);
  if(turned<need){msg={w:L==3?'spin it harder!':'flick it!',t:now};return}
  if(Math.abs(d)<=W/2){ended=true;SFX.buzz(20);c.win(flicks==1)}else{msg={w:Math.abs(d)<W*1.2?'so close!':'try again',t:now};SFX.boing()}};
 return{cmd:'SPIN!',
 draw(now){const dt=last?Math.min(50,now-last):16;last=now;
  if(!drag&&vel){const s=Math.sign(vel),nv=vel-s*acc*dt;if(Math.sign(nv)!==s){const rem=vel*vel/(2*acc);ang+=s*rem;turned+=rem;vel=0;settle(now)}else{const d=(vel+nv)/2*dt;ang+=d;turned+=Math.abs(d);vel=nv}}
  if(Math.abs(vel)>.004&&now-lastWhir>90){lastWhir=now;SFX.whir(Math.abs(vel))}
  const a0=tgt-W/2,a1=tgt+W/2,arc=(r,a)=>`${(CX+r*Math.cos(a)).toFixed(1)} ${(CY+r*Math.sin(a)).toFixed(1)}`;
  let s=`<circle cx="${CX}" cy="${CY}" r="120" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="3 8"/>`;
  s+=`<path d="M${arc(104,a0)}A104 104 0 0 1 ${arc(104,a1)}L${arc(134,a1)}A134 134 0 0 0 ${arc(134,a0)}Z" fill="#69db7c" stroke="${INK}" stroke-width="3"/>`+tx(CX+119*Math.cos(tgt),CY+119*Math.sin(tgt)+8,'★',24);
  s+=`<g transform="rotate(${(ang*180/Math.PI).toFixed(1)} ${CX} ${CY})">`+sk.shape('path',`d="M${CX} ${CY-96}a30 30 0 0 1 22 50l40 70a32 32 0 1 1-26 20h-72a32 32 0 1 1-26-20l40-70a30 30 0 0 1 22-50z"`,5);
  [[0,-72],[62,36],[-62,36]].forEach(([x,y])=>s+=`<circle cx="${CX+x}" cy="${CY+y}" r="13" fill="#e9ecef" stroke="${INK}" stroke-width="3"/>`);
  s+=`<path d="M${CX-12} ${CY-100}L${CX+12} ${CY-100}L${CX} ${CY-132}Z" fill="${INK}"/></g>`+`<circle cx="${CX}" cy="${CY}" r="30" fill="${HI}" stroke="${INK}" stroke-width="3.5"/>`+sk.face(CX,CY+2,30,ended?c.mood:Math.abs(vel)>.012?'dizzy':Math.abs(vel)>.003?'wow':c.mood);
  c.svg.innerHTML=s+flashMsg(msg,now,150,70,24)+hint(L==3?'spin it round at least once, stop the arrow on ★':'flick it so the arrow stops on ★',22)},
 down(p){if(ended)return;drag=true;flicks++;vel=0;turned=0;released=false;pa=Math.atan2(p.y-CY,p.x-CX);pt=p.t;fv=0},
 move(p){if(!drag)return;const a=Math.atan2(p.y-CY,p.x-CX),d=norm(a-pa),dt=Math.max(1,p.t-pt);ang+=d;fv=fv*.5+(d/dt)*.5;pa=a;pt=p.t},
 up(p){if(!drag)return;drag=false;if(Math.abs(fv)<.003){msg={w:'flick it!',t:p.t};return}vel=fv;released=true;turned=0}}},

// SQUISH! hold to squeeze. The squeeze dial is a wobbly spiral: let go while the dot is in the green.
squish(c){const{sk,level:L,speed}=c,zw=[.2,.13,.11][L-1],z0=.45+Math.random()*.35,rate=Math.sqrt(speed)/1000,skin=HANDS[rnd(5)],GX=222,GY=94,ph=Math.random()*6;
 let s=0,hold=false,tries=0,last=null,ended=false,msg=null,zc=z0;
 c.dbg={zw,rate,get s(){return s},get zc(){return zc}};
 const sp=u=>{const th=u*2.5*2*Math.PI-Math.PI/2,r=8+u*58;return[GX+r*Math.cos(th),GY+r*Math.sin(th)]};
 const spath=(a,b)=>{let d='';for(let u=Math.max(0,a);u<b;u+=.008){const[x,y]=sp(u);d+=(d?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}const[x,y]=sp(Math.min(b,1));return d+'L'+x.toFixed(1)+' '+y.toFixed(1)};
 return{cmd:'SQUISH!',
 draw(now){const dt=last?Math.min(50,now-last):16;last=now;if(L==3)zc=clamp(z0-.16*Math.sin(now/420),zw/2+.08,1-zw/2);
  if(hold)s+=dt*rate*(1+.65*Math.sin(now/110+ph));else s=Math.max(0,s-dt*rate*1.6);
  if(!ended&&s>1.06){ended=true;hold=false;msg={w:'squirt!',t:now};SFX.boing();c.fail()}
  const k=Math.min(s,1.06),rx=62*(1+k*.45),ry=62*(1-k*.45),cy=262-ry,ft=cy-ry-46+(hold?6:0);
  let g=`<path d="M8 262H240" stroke="${INK}" stroke-width="3"/>`+sk.shape('ellipse',`cx="98" cy="${cy}" rx="${rx}" ry="${ry}"`,0)+sk.face(98,cy,Math.min(40,ry*.75),ended?c.mood:hold?'wow':c.mood);
  g+=sk.shape('rect',`x="72" y="${ft}" width="52" height="50" rx="24"`,skin)+`<path d="M84 ${ft+14}h28" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
  g+=`<path d="${spath(0,1)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="${spath(zc-zw/2,zc+zw/2)}" fill="none" stroke="#69db7c" stroke-width="11" stroke-linecap="round"/><path d="${spath(zc-zw/2,zc+zw/2)}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".5"/>`;
  const[dx,dy]=sp(Math.min(1,s));g+=`<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="8" fill="${s>1?'#ff6b6b':HI}" stroke="${INK}" stroke-width="3"/>`;
  c.svg.innerHTML=g+flashMsg(msg,now,110,40)+hint('hold, let go when the dot is in the green',290)},
 down(){if(ended)return;hold=true;tries++;SFX.squish()},
 up(){if(!hold||ended)return;hold=false;if(Math.abs(s-zc)<=zw/2){ended=true;SFX.buzz(20);c.win(tries==1&&Math.abs(s-zc)<zw*.25)}else{msg={w:s<zc?'more!':'too much!',t:performance.now()};SFX.boing()}},
 timeout(){ended=true;c.fail()}}},

// MATCH THE LIGHTS! fidget cube switches: flip switches until the lights match the card. Level 3: each switch flips its neighbours too.
flick(c){const{sk,level:L}=c,n=L==1?3:4,lo=L==3,X=n==3?[80,150,220]:[60,120,180,240];
 const apply=flips=>{const l=Array(n).fill(false);flips.forEach((f,i)=>{if(!f)return;for(const j of lo?[i-1,i,i+1]:[i])if(j>=0&&j<n)l[j]=!l[j]});return l};
 let target;do{target=apply([...Array(n)].map(()=>Math.random()<.5))}while(target.every(v=>!v));
 let min=99;for(let m=0;m<1<<n;m++){const f=[...Array(n)].map((_,i)=>!!(m>>i&1));if(apply(f).every((v,i)=>v===target[i]))min=Math.min(min,f.filter(Boolean).length)}
 const sw=Array(n).fill(false);let lights=Array(n).fill(false),flips=0,ended=false,lastFlip=-1e9,lastI=-1;
 c.dbg={target,min,get lights(){return lights},X,lo};
 return{cmd:'MATCH THE LIGHTS!',T:(L==3?7500:5000)/c.speed,
 draw(now){let s=sk.shape('rect','x="70" y="14" width="160" height="52" rx="6"',HI)+target.map((v,i)=>`<circle cx="${150-(n-1)*16+i*32}" cy="40" r="10" fill="${v?'#ffd43b':'#fff'}" stroke="${INK}" stroke-width="3"/>`).join('');
  s+=sk.shape('rect','x="18" y="82" width="264" height="200" rx="30"',sk.cols[1]);
  X.forEach((x,i)=>{const on=lights[i];if(on)s+=rays(x,116,22,30);s+=`<circle cx="${x}" cy="116" r="16" fill="${on?'#ffd43b':'#dee2e6'}" stroke="${INK}" stroke-width="3.5"/>`;
   s+=sk.shape('rect',`x="${x-22}" y="150" width="44" height="96" rx="14"`,'#f8f9fa');const k=now-lastFlip<90&&lastI===i?6:0;s+=sk.shape('rect',`x="${x-13}" y="${sw[i]?158+k:204-k}" width="26" height="36" rx="10"`,4);
   s+=`<rect data-i="${i}" x="${x-30}" y="96" width="60" height="180" fill="transparent"/>`});
  c.svg.innerHTML=s+hint(lo?'each switch also flips its neighbours':'flip switches to match the card',298)},
 down(p){if(ended)return;let i=hit(p);if(i<0)i=X.reduce((b,x,j)=>Math.abs(p.x-x)<Math.abs(p.x-X[b])?j:b,0);
  sw[i]=!sw[i];flips++;lastFlip=p.t;lastI=i;for(const j of lo?[i-1,i,i+1]:[i])if(j>=0&&j<n)lights[j]=!lights[j];SFX.clack(true);SFX.buzz(12);
  if(lights.every((v,j)=>v===target[j])){ended=true;c.win(flips<=min)}}}},

// PEEL! peel the label off the bottle in one go. Pull too fast and it tears.
peel(c){const{sk,level:L}=c,lim0=L==1?.5:.32;let prog=50,strain=0,maxS=0,drag=false,lx=0,lt=0,ended=false,msg=null,lastRip=0;
 c.dbg={lim0,get prog(){return prog}};
 return{cmd:'PEEL!',
 draw(now){if(!drag)strain=Math.max(0,strain-.02);
  let s=sk.shape('rect','x="22" y="96" width="232" height="136" rx="46"',4)+sk.shape('rect','x="252" y="132" width="36" height="64" rx="10"',0);
  if(L==3)s+=`<rect x="140" y="110" width="45" height="108" fill="${HI}" opacity=".9"/>`+tx(162,104,'sticky',14);
  if(prog<248){s+=sk.shape('rect',`x="${prog}" y="114" width="${248-prog}" height="100"`,2);if(prog<110)s+=tx(160,174,'FIZZ',34)}
  const red=strain>.35;s+=sk.shape('ellipse',`cx="${prog}" cy="164" rx="13" ry="54"`,red?'#ff8787':'#ffe066')+sk.face(prog,160,24,ended?c.mood:red?'wow':'idle');
  if(prog<70&&!drag)s+=tx(prog+40,90,'peel →',20);
  if(red&&!ended)s+=tx(prog,96,'eep!',20);
  c.svg.innerHTML=s+flashMsg(msg,now,150,50)+hint(L==3?'slow down on the sticky bit':'slow and steady',272)},
 down(p){if(!ended&&Math.abs(p.x-prog)<44&&p.y>90&&p.y<240){drag=true;lx=p.x;lt=p.t}},
 move(p){if(!drag||ended)return;const dt=Math.max(1,p.t-lt),v=(p.x-lx)/dt,lim=L==3&&prog>138&&prog<186?.12:lim0;
  if(v>lim)strain+=(v-lim)*dt*.012;else strain=Math.max(0,strain-dt*.002);maxS=Math.max(maxS,strain);lx=p.x;lt=p.t;
  if(strain>=1){ended=true;drag=false;msg={w:'riiip!',t:p.t};SFX.tear();c.fail();return}
  if(p.x>prog){prog=Math.min(248,p.x);if(p.t-lastRip>70){lastRip=p.t;SFX.rip()}}
  if(prog>=246){ended=true;drag=false;c.win(maxS<.25&&p.t-c.t0<c.T*.6)}},
 up(){drag=false}}},

// WRAP! bubble wrap cut into a shape: sweep across it and pop every bubble. One sweep for crisp.
wrap(c){const{sk,level:L}=c,sp=[.36,.29,.24][L-1],CX=150,CY=166,RR=112;
 const SH=[['circle',(u,v)=>u*u+v*v<=1],['heart',(u,v)=>{const x=u*1.25,y=-v*1.25+.25;return(x*x+y*y-1)**3-x*x*y**3<=0}],['diamond',(u,v)=>Math.abs(u)+Math.abs(v)<=1],
  ['flower',(u,v)=>{const r=Math.hypot(u,v);return r<=1&&r<=.62+.36*Math.cos(5*Math.atan2(v,u))}],['ring',(u,v)=>{const r=Math.hypot(u,v);return r<=1&&r>=.45}],['plus',(u,v)=>Math.abs(u)<.37||Math.abs(v)<.37]];
 const[shape,fn]=SH[rnd(SH.length)],pos=[];for(let row=0,y=-1;y<=1.001;y+=sp*.866,row++)for(let x=-1+(row%2?sp/2:0);x<=1.001;x+=sp)if(fn(x,y))pos.push([CX+x*RR,CY+y*RR]);
 const r=sp*RR*.4,n=pos.length,pp=Array(n).fill(0),tint=sk.cols[rnd(6)];let drag=false,strokes=0,lp=null,left=n,ended=false;
 c.dbg={pos,r,pp};
 const popAt=(x,y,t)=>{for(let i=0;i<n;i++){if(pp[i])continue;if((pos[i][0]-x)**2+(pos[i][1]-y)**2<(r+7)**2){pp[i]=1;left--;SFX.pop(.8+Math.random()*.5)}}if(!left&&!ended){ended=true;SFX.buzz(20);c.win(strokes==1&&t-c.t0<c.T*.6)}};
 const sweep=p=>{if(lp){const d=Math.hypot(p.x-lp.x,p.y-lp.y),k=Math.max(1,Math.ceil(d/6));for(let j=1;j<=k;j++)popAt(lp.x+(p.x-lp.x)*j/k,lp.y+(p.y-lp.y)*j/k,p.t)}else popAt(p.x,p.y,p.t);lp=p};
 const R2=sp*RR*.62;
 return{cmd:'WRAP!',
 draw(){let s=pos.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${R2+3}" fill="${INK}"/>`).join('')+pos.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${R2}" fill="#d0ebff"/>`).join('');
  pos.forEach(([x,y],i)=>s+=sk.ball(x,y,r,pp[i]?tint:'#ffffff',pp[i]));
  c.svg.innerHTML=s+hint(`${shape} · ${left} left · sweep, don't tap`,296)},
 down(p){if(ended)return;drag=true;strokes++;lp=null;sweep(p)},
 move(p){if(drag&&!ended)sweep(p)},
 up(){drag=false;lp=null}}},

// DRUM! listen to the desk drum, then tap the same rhythm back.
drum(c){const{sk,level:L,speed}=c,pat=[[0,1,2],[0,1,1.5,2],[0,.5,1,2,2.5]][L-1],ub=Math.max(150,480/speed),B=performance.now(),S0=Math.max(350,800/speed)+150,demo=pat.map(b=>S0+b*ub),you=demo[demo.length-1]+ub*1.8,skin=HANDS[rnd(5)];
 let taps=[],ended=false,msg=null,lastTap=-1e9;
 demo.forEach((d,i)=>setTimeout(()=>{if(!ended&&c.win)SFX.drum(i==0)},d));
 setTimeout(()=>{if(!ended&&c.win)SFX.tick()},you-ub*.6);
 c.dbg={pat,ub,you,B};
 const judge=()=>{ended=true;const rel=taps.map(t=>t-taps[0]),errs=rel.map((r,i)=>Math.abs(r-pat[i]*ub)),mx=Math.max(...errs);mx<Math.max(75,ub*.35)?c.win(mx<50):(msg={w:'off beat',t:performance.now()},c.fail())};
 return{cmd:'DRUM!',T:you+pat[pat.length-1]*ub+ub*2.6,
 draw(now){const t=now-B,listen=t<you-ub*.6,demoHit=demo.some(d=>t>=d&&t<d+110),hit=demoHit||now-lastTap<110;
  let s=sk.shape('rect','x="16" y="150" width="268" height="96" rx="18"',sk.cols[1])+`<path d="M40 182q60-10 110 0t110 0M40 214q60-10 110 0t110 0" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/>`;
  s+=sk.shape('ellipse',`cx="150" cy="${hit?150:128}" rx="46" ry="${hit?20:24}"`,skin)+`<path d="M122 ${hit?146:122}h56" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
  if(hit)s+=`<path d="M86 150l-18-10M214 150l18-10M150 112v-14" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  const W=200,x0=50,len=pat[pat.length-1];pat.forEach((b,i)=>{const x=x0+b/len*W;s+=`<circle cx="${x}" cy="62" r="9" fill="${listen&&t>=demo[i]?'#ffa94d':'none'}" stroke="${INK}" stroke-width="3"/>`});
  taps.forEach(tt=>{const x=x0+((tt-taps[0])/ub)/len*W;s+=`<circle cx="${clamp(x,20,280)}" cy="62" r="5" fill="${INK}"/>`});
  s+=sk.face(150,(hit?150:128)+4,20,ended?c.mood:hit?'wow':'idle');
  c.svg.innerHTML=s+tx(150,34,listen?'listen…':'your turn!',22)+flashMsg(msg,now,150,110)+hint(listen?'':'tap the same rhythm',286)},
 down(p){if(ended)return;const t=p.t-B;if(t<you-ub*.6){msg={w:'wait for it',t:p.t};return}taps.push(p.t);lastTap=p.t;SFX.drum(taps.length==1);SFX.buzz();if(taps.length==pat.length)judge()},
 timeout(){if(!ended){ended=true;c.fail()}}}},

// FOLD! infinity cube: swipe the arrows in order. Every fold flips the cube to a new picture with a note. Hollow arrows mean the other way.
fold(c){const{sk,level:L}=c,n=L+2,D=['up','right','down','left'],seq=[...Array(n)].map(()=>D[rnd(4)]),inv=seq.map((d,i)=>L==3&&i>0&&Math.random()<.4);
 const X=150,Y=176,PIC=[
  ['heart',3,()=>sk.shape('path',`d="M${X} ${Y+44}C${X-70} ${Y},${X-44} ${Y-58},${X} ${Y-22}C${X+44} ${Y-58},${X+70} ${Y},${X} ${Y+44}Z"`,'#ff6b6b')],
  ['star',4,()=>sk.shape('polygon',`points="${[...Array(10)].map((_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?22:54;return(X+r*Math.cos(a)).toFixed(1)+','+(Y+r*Math.sin(a)).toFixed(1)}).join(' ')}"`,'#ffd43b')],
  ['moon',5,()=>sk.shape('path',`d="M${X+14} ${Y-50}A52 52 0 1 0 ${X+14} ${Y+50}A40 40 0 1 1 ${X+14} ${Y-50}Z"`,'#fff3bf')],
  ['flower',0,()=>[0,1,2,3,4].map(i=>{const a=i*2*Math.PI/5;return sk.shape('circle',`cx="${(X+28*Math.cos(a)).toFixed(1)}" cy="${(Y+28*Math.sin(a)).toFixed(1)}" r="20"`,'#b197fc')}).join('')+sk.shape('circle',`cx="${X}" cy="${Y}" r="16"`,'#ffd43b')],
  ['fish',2,()=>sk.shape('polygon',`points="${X+22},${Y} ${X+56},${Y-26} ${X+56},${Y+26}"`,'#4dabf7')+sk.shape('ellipse',`cx="${X-8}" cy="${Y}" rx="44" ry="28"`,'#4dabf7')+`<circle cx="${X-30}" cy="${Y-6}" r="5" fill="${INK}"/>`],
  ['sun',4,()=>rays(X,Y,36,58,10)+sk.shape('circle',`cx="${X}" cy="${Y}" r="30"`,'#ffa94d')],
  ['bolt',5,()=>sk.shape('polygon',`points="${X+8},${Y-56} ${X-30},${Y+6} ${X-2},${Y+6} ${X-10},${Y+56} ${X+30},${Y-8} ${X+2},${Y-8}"`,'#ffd43b')],
  ['cloud',1,()=>sk.shape('path',`d="M${X-44} ${Y+22}a22 22 0 0 1 4-42a30 30 0 0 1 56-8a24 24 0 0 1 28 50z"`,'#ffffff')]].sort(()=>Math.random()-.5);
 let pos=0,wrongs=0,start=null,fired=false,lastFold=-1e9,ax='x',wrong=-1e9,ended=false,spark=[];
 c.dbg={seq,inv,get pos(){return pos}};
 const opp={up:'down',down:'up',left:'right',right:'left'},ang={up:-90,right:0,down:90,left:180};
 const arrow=(x,y,d,hollow,cur)=>`<g transform="translate(${x} ${y}) rotate(${ang[d]})">${cur?`<circle r="20" fill="${HI}"/>`:''}<path d="M-12 -5h10v-8l14 13-14 13v-8h-10z" fill="${hollow?'none':INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;
 const swipe=(d,t)=>{const want=inv[pos]?opp[seq[pos]]:seq[pos];if(d!==want){wrongs++;wrong=t;SFX.boing();return}
  pos++;lastFold=t;ax=d==='up'||d==='down'?'y':'x';SFX.swoosh();SFX.note(pos*2);SFX.buzz();burstAt(spark,X,Y,t,10);
  if(pos==n){ended=true;c.win(wrongs==0&&t-c.t0<c.T*.6)}};
 return{cmd:'FOLD!',
 draw(now){const p=(now-lastFold)/240,showPrev=p<.5,k=p>=1?1:Math.abs(1-2*p),sx=ax==='x'?Math.max(.02,k):1,sy=ax==='y'?Math.max(.02,k):1,sh=now-wrong<220?Math.sin(now/18)*5:0;
  const fi=showPrev?Math.max(0,pos-1):pos,[,ci,pic]=PIC[fi%PIC.length];
  let s=seq.map((d,i)=>i<pos?'':arrow(150-(n-1)*25+i*50,40,d,inv[i],i==pos)).join('');
  s+=`<g transform="translate(${X+sh} ${Y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-X} ${-Y})">`;
  [[X-62,Y-62],[X,Y-62],[X-62,Y],[X,Y]].forEach(([x,y],i)=>s+=sk.shape('rect',`x="${x}" y="${y}" width="62" height="62" rx="8"`,i%3==0?ci:ci+1));
  s+=pic()+'</g>'+confetti(spark,now);
  if(ended)s+=sk.face(X,Y+4,30,c.mood);
  c.svg.innerHTML=s+hint(L==3?'swipe the arrows · hollow = opposite way':'swipe the arrows in order',282)},
 down(p){start=p;fired=false},
 move(p){if(!start||fired||ended)return;const dx=p.x-start.x,dy=p.y-start.y;if(Math.hypot(dx,dy)<36)return;fired=true;swipe(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'),p.t)},
 up(){start=null}}},

// DOODLE! trace the line from the dot to the star without leaving it.
doodle(c){const{sk,level:L}=c,tol=[22,20,19][L-1],pts=[];
 if(L==1)for(let x=40;x<=260;x+=3)pts.push([x,170+40*Math.sin((x-40)/220*Math.PI*2)]);
 else if(L==2){const K=[[40,120],[95,220],[150,120],[205,220],[260,120]];for(let i=0;i<4;i++){const[a,b]=K[i],[e,f]=K[i+1],m=Math.ceil(Math.hypot(e-a,f-b)/3);for(let j=0;j<m;j++)pts.push([a+(e-a)*j/m,b+(f-b)*j/m])}pts.push(K[4])}
 else for(let a=0;a<=Math.PI*3;a+=.035){const r=104-a*7.5;pts.push([150+r*Math.cos(a),168+r*Math.sin(a)])}
 const N=pts.length;let idx=0,drag=false,off=false,offs=0,maxD=0,ended=false,trail=[];
 c.dbg={pts,tol,get idx(){return idx}};
 const P=a=>a.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L');
 return{cmd:'DOODLE!',
 draw(){let s=`<path d="M${P(pts)}" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".6"/>`;
  s+=`<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="11" fill="#69db7c" stroke="${INK}" stroke-width="3"/>`+tx(pts[N-1][0],pts[N-1][1]+9,'★',30);
  if(idx>0)s+=`<path d="M${P(pts.slice(0,idx+1))}" fill="none" stroke="#4dabf7" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(off&&trail.length>1)s+=`<path d="M${P(trail)}" fill="none" stroke="#ff6b6b" stroke-width="5" stroke-linecap="round"/>`;
  const[x,y]=pts[idx];s+=`<g transform="translate(${x} ${y}) rotate(-40)">`+sk.shape('rect','x="2" y="-7" width="54" height="14" rx="3"',2)+`<path d="M2 -7L-12 0L2 7Z" fill="#f6d1b1" stroke="${INK}" stroke-width="2.5"/><circle cx="-10" cy="0" r="2.5" fill="${INK}"/></g>`;
  c.svg.innerHTML=s+(off?tx(150,40,'back to the line!',20):'')+hint(L==3?'trace the spiral in':'trace from the dot to the star',290)},
 down(p){if(ended)return;const[x,y]=pts[idx];if(Math.hypot(p.x-x,p.y-y)<30){drag=true;off=false;trail=[]}},
 move(p){if(!drag||ended)return;let best=-1,bd=1e9;for(let j=idx;j<Math.min(N,idx+16);j++){const d=Math.hypot(p.x-pts[j][0],p.y-pts[j][1]);if(d<bd){bd=d;best=j}}
  if(bd<tol){if(off){off=false;trail=[]}if(best>idx){idx=best;maxD=Math.max(maxD,bd)}if(idx>=N-2){ended=true;c.win(offs==0&&maxD<tol*.7)}}
  else{if(!off){off=true;offs++;SFX.boing()}trail.push([p.x,p.y]);if(trail.length>40)trail.shift()}},
 up(){drag=false}}},

// STRIKE! (Strike puzzle on a pop-it): pop the bubble(s) so what's left adds up to the target. Puzzles get a gentler clock.
strike(c){const{sk,level:L,speed}=c,n=L==1?3:4,k=L==3?2:1;let nums,pick,target;
 const combos=(arr,k)=>k==1?arr.map((_,i)=>[i]):arr.flatMap((_,i)=>arr.map((_,j)=>j>i?[i,j]:null).filter(Boolean));
 for(let g=0;g<200;g++){nums=[...Array(n)].map(()=>1+rnd(9));const cb=combos(nums,k);pick=cb[rnd(cb.length)];const tot=nums.reduce((a,b)=>a+b,0);target=tot-pick.reduce((a,i)=>a+nums[i],0);
  if(cb.filter(x=>tot-x.reduce((a,i)=>a+nums[i],0)===target).length===1)break}
 const pp=Array(n).fill(0),x0=150-(n-1)*30;let popped=0,ended=false,show=false;
 c.dbg={nums,pick,x0};
 return{cmd:'STRIKE!',T:7000/Math.pow(speed,.6),
 draw(){let s=sk.shape('rect','x="26" y="104" width="248" height="128" rx="40"',sk.tray);
  s+=sk.shape('rect','x="96" y="26" width="108" height="56" rx="6"',HI)+tx(150,66,'= '+target,34);
  nums.forEach((v,i)=>{const x=x0+i*60;s+=sk.ball(x,160,24,i,pp[i],show&&pick.includes(i))+tx(x,170,v,28,pp[i]?'opacity=".35"':'');if(pp[i])s+=`<path d="M${x-16} ${160}h32" stroke="${INK}" stroke-width="4"/>`;s+=`<rect data-i="${i}" x="${x-30}" y="120" width="60" height="80" fill="transparent"/>`});
  s+=sk.face(150,212,24,c.mood);
  c.svg.innerHTML=s+hint(`pop ${k==1?'one':'two'} so the rest add up`,270)},
 down(p){const i=hit(p);if(i<0||pp[i]||ended)return;pp[i]=1;popped++;SFX.pop(sk.pitch);SFX.buzz();
  if(popped==k){ended=true;const left=nums.reduce((a,v,j)=>a+(pp[j]?0:v),0);if(left===target)c.win(p.t-c.t0<c.T*.6);else{show=true;c.fail()}}},
 timeout(){show=true;ended=true;c.fail()}}},

// ---------- oddly satisfying ----------

// ZIT! a comical blob: pop each zit the moment it goes ripe (white top). Too soon is "ow!", too late and it splats the screen.
zit(c){const{sk,level:L,speed}=c,k=L+2,nf=L==3?2:0,q=Math.sqrt(speed),G=900/q,W=[1000,760,620][L-1]/q,stag=520/q,CX=150,CY=176,body=['#ffd8a8','#d0bfff','#c3fae8','#ffc9c9'][rnd(4)];
 const spots=[];for(let g=0;spots.length<k+nf&&g<500;g++){const a=Math.random()*2*Math.PI,r=30+Math.random()*58,x=CX+r*Math.cos(a),y=CY+10+r*Math.sin(a);if(Math.hypot(x-150,y-150)<52)continue;if(spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<38))continue;spots.push([x,y])}
 const zits=spots.slice(0,k).map((s,i)=>({x:s[0],y:s[1],a:250+i*stag+Math.random()*120,popped:false})),fr=spots.slice(k);
 let ows=0,ended=false,msg=null,pinch=null,conf=[],splat=null,moodT=-1e9,moodM='idle';
 c.dbg={zits,fr,G,W};
 const T=Math.max(...zits.map(z=>z.a))+G+W+300;
 return{cmd:'ZIT!',T,
 draw(now){const t=now-c.t0;if(!ended)for(const z of zits)if(!z.popped&&t>z.a+G+W){ended=true;splat={x:z.x,y:z.y,t:now};SFX.splort();c.fail();break}
  const ripe=zits.some(z=>!z.popped&&t>=z.a+G);
  let s=`<ellipse cx="${CX-46}" cy="${CY+104}" rx="24" ry="10" fill="${INK}"/><ellipse cx="${CX+46}" cy="${CY+104}" rx="24" ry="10" fill="${INK}"/>`+sk.shape('circle',`cx="${CX}" cy="${CY}" r="104"`,body);
  s+=sk.face(150,150,58,now-moodT<380?moodM:ended?c.mood:ripe?'wow':'idle');
  fr.forEach(([x,y])=>s+=[[0,0],[7,4],[-3,7]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="2.6" fill="#8d5524"/>`).join(''));
  zits.forEach(z=>{if(z.popped||t<z.a)return;const g=clamp((t-z.a)/G,0,1),late=t>z.a+G+W*.55,wob=late?Math.sin(now/30)*2:0,r=4+9*g;
   s+=`<circle cx="${z.x+wob}" cy="${z.y}" r="${r+3}" fill="#ffa8a8" opacity=".6"/><circle cx="${z.x+wob}" cy="${z.y}" r="${r}" fill="#ff8787" stroke="${INK}" stroke-width="2.5"/>`;
   if(g>=1)s+=`<circle cx="${z.x+wob}" cy="${z.y-2}" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`+(late?tx(z.x,z.y-18,'!',16):'')});
  if(pinch&&now-pinch.t<160){const sk2=HANDS[2];s+=`<ellipse cx="${pinch.x-16}" cy="${pinch.y}" rx="9" ry="13" fill="${sk2}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${pinch.x+16}" cy="${pinch.y}" rx="9" ry="13" fill="${sk2}" stroke="${INK}" stroke-width="2.5"/>`}
  s+=confetti(conf,now);
  if(splat){const d=now-splat.t;s+=`<path d="M60 90q30-40 60-10q40-30 70 10q50 10 30 50q30 40-20 60q-10 40-60 20q-50 30-70-20q-40-10-20-50q-30-40 10-60z" fill="#fff3bf" stroke="${INK}" stroke-width="3.5" opacity="${Math.min(1,d/120)}"/>`+tx(150,170,'SPLAT!',40)}
  c.svg.innerHTML=s+flashMsg(msg,now,150,40)+hint(L==3?'only the zits, not the freckles':'pop them when the white top shows',296)},
 down(p){if(ended)return;pinch={x:p.x,y:p.y,t:p.t};const t=p.t-c.t0;
  let best=null,bd=26;for(const z of zits){if(z.popped||t<z.a)continue;const d=Math.hypot(p.x-z.x,p.y-z.y);if(d<bd){bd=d;best=z}}
  if(best){if(t>=best.a+G){best.popped=true;burstAt(conf,best.x,best.y,p.t,12);SFX.splort();SFX.buzz(25);moodM='happy';moodT=p.t;msg={w:['pop!','splort!','ahh!'][rnd(3)],t:p.t};if(zits.every(z=>z.popped)){ended=true;c.win(ows==0)}}
   else{ows++;moodM='sad';moodT=p.t;msg={w:'ow!',t:p.t};SFX.boing();if(ows>=2){ended=true;c.fail()}}return}
  if(fr.some(([x,y])=>Math.hypot(p.x-x,p.y-y)<16)){ows++;moodM='sad';moodT=p.t;msg={w:"that's a freckle!",t:p.t};SFX.boing();if(ows>=2){ended=true;c.fail()}}}}},

// WASH! pressure-wash the grime off the tiles. Level 3 has stubborn patches that need a second pass.
wash(c){const{sk,level:L}=c,G=12,X0=40,Y0=50,Wd=220,Hd=210,cw=Wd/G,ch=Hd/G,R=[30,25,21][L-1],need=.94;
 const dirt=[...Array(G*G)].map(()=>L==3&&Math.random()<.15?2:1),hitAt=Array(G*G).fill(-1e9),tiles=[...Array(16)].map(()=>sk.cols[rnd(6)]);
 let clean=0,drag=false,lp=null,pt=null,ended=false,lastSpray=0;
 c.dbg={X0,Y0,Wd,Hd,R,G,dirt,get ratio(){return clean/(G*G)}};
 const blast=(x,y,t)=>{for(let i=0;i<G*G;i++){if(!dirt[i])continue;const cx=X0+cw*(i%G+.5),cy=Y0+ch*(Math.floor(i/G)+.5);if((cx-x)**2+(cy-y)**2<R*R&&t-hitAt[i]>140){hitAt[i]=t;dirt[i]--;if(!dirt[i])clean++}}
  if(!ended&&clean/(G*G)>=need){ended=true;SFX.buzz(20);c.win(t-c.t0<c.T*.6)}};
 const sweep=p=>{if(lp){const d=Math.hypot(p.x-lp.x,p.y-lp.y),k=Math.max(1,Math.ceil(d/8));for(let j=1;j<=k;j++)blast(lp.x+(p.x-lp.x)*j/k,lp.y+(p.y-lp.y)*j/k,p.t)}else blast(p.x,p.y,p.t);lp=p;pt=p;if(p.t-lastSpray>70){lastSpray=p.t;SFX.spray()}};
 return{cmd:'WASH!',T:(L==3?6500:5000)/c.speed,
 draw(now){let s=sk.shape('rect',`x="${X0-8}" y="${Y0-8}" width="${Wd+16}" height="${Hd+16}" rx="10"`,'#ced4da');
  tiles.forEach((col,i)=>s+=`<rect x="${X0+Wd/4*(i%4)}" y="${Y0+Hd/4*Math.floor(i/4)}" width="${Wd/4}" height="${Hd/4}" fill="${col}" stroke="${INK}" stroke-width="2.5"/>`);
  for(let i=0;i<G*G;i++)if(dirt[i])s+=`<rect x="${(X0+cw*(i%G)-.5).toFixed(1)}" y="${(Y0+ch*Math.floor(i/G)-.5).toFixed(1)}" width="${(cw+1).toFixed(1)}" height="${(ch+1).toFixed(1)}" fill="${dirt[i]>1?'#5c4b3b':'#8d7b68'}"/>`;
  if(drag&&pt)s+=`<path d="M300 300L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M300 300L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}" stroke="#ffd43b" stroke-width="4" stroke-linecap="round"/><circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${R}" fill="#d0ebff" opacity=".5" stroke="#4dabf7" stroke-width="3" stroke-dasharray="4 5"/>`;
  const pc=Math.floor(clean/(G*G)*100);s+=`<rect x="60" y="14" width="180" height="16" rx="8" fill="none" stroke="${INK}" stroke-width="3"/><rect x="62" y="16" width="${(176*Math.min(1,clean/(G*G)/need)).toFixed(1)}" height="12" rx="6" fill="#4dabf7"/>`;
  c.svg.innerHTML=s+hint(`${pc}% clean · drag to blast`,288)},
 down(p){if(ended)return;drag=true;lp=null;sweep(p)},
 move(p){if(drag&&!ended)sweep(p)},
 up(){drag=false;lp=null;pt=null}}},

// SOAP! slice the bar of soap along the dashed lines. Straight cuts only.
soap(c){const{sk,level:L}=c,BX=50,BY=86,BW=200,BH=150,col=['#ffc9de','#d0ebff','#d3f9d8','#fff3bf','#e5dbff'][rnd(5)],tol=[14,12,10][L-1];
 const lines=L==1?[{v:1,p:117},{v:1,p:183}]:L==2?[{v:1,p:117},{v:1,p:183},{v:0,p:161}]:[{v:1,p:100},{v:1,p:150},{v:1,p:200},{v:0,p:161}];
 let pts=[],drag=false,crooked=0,maxDev=0,ended=false,curls=[],msg=null;
 c.dbg={lines,BX,BY,BW,BH,tol};
 const judge=t=>{if(pts.length<2)return;const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),v=Math.max(...ys)-Math.min(...ys)>Math.max(...xs)-Math.min(...xs);
  const spans=v?Math.min(...ys)<=BY+14&&Math.max(...ys)>=BY+BH-14:Math.min(...xs)<=BX+14&&Math.max(...xs)>=BX+BW-14;if(!spans){msg={w:'all the way through!',t};return}
  const inside=pts.filter(p=>p.x>=BX&&p.x<=BX+BW&&p.y>=BY&&p.y<=BY+BH);let best=null,bd=1e9;
  for(const l of lines){if(l.cut||!!l.v!==v)continue;const dev=Math.max(...inside.map(p=>Math.abs((v?p.x:p.y)-l.p)));if(dev<bd){bd=dev;best=l}}
  if(!best||bd>32){msg={w:'missed the line',t};SFX.boing();return}
  best.cut=true;best.path=bd<=tol?null:inside.map(p=>[p.x,p.y]);if(bd>tol){crooked++;msg={w:'wonky!',t}}else msg={w:['shhk','so clean','ahh'][rnd(3)],t};maxDev=Math.max(maxDev,bd);SFX.slice();SFX.buzz(14);
  const ends=v?[[best.p,BY],[best.p,BY+BH]]:[[BX,best.p],[BX+BW,best.p]];ends.forEach(([x,y])=>curls.push({x,y,t}));
  if(lines.every(l=>l.cut)){ended=true;crooked<=1?c.win(crooked==0&&maxDev<=tol*.5):c.fail()}};
 return{cmd:'SOAP!',T:(L==3?6000:5000)/c.speed,
 draw(now){let s=sk.shape('rect',`x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="14"`,col)+`<rect x="${BX+14}" y="${BY+14}" width="${BW-28}" height="${BH-28}" rx="8" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;
  lines.forEach(l=>{const d=l.v?`M${l.p} ${BY}V${BY+BH}`:`M${BX} ${l.p}H${BX+BW}`;if(!l.cut)s+=`<path d="${d}" stroke="${INK}" stroke-width="2.5" stroke-dasharray="6 6"/>`;else s+=`<path d="${l.path?'M'+l.path.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'):d}" stroke="${PAPER}" stroke-width="6" fill="none" stroke-linecap="round"/>`});
  curls.forEach(q=>{const d=now-q.t;if(d<700)s+=`<path d="M${q.x} ${q.y+d*.08}m-6 0a6 6 0 1 0 6-6a3 3 0 1 0 3 3" fill="none" stroke="${col==='#fff3bf'?'#fab005':INK}" stroke-width="2.5" opacity="${(1-d/700).toFixed(2)}"/>`});
  if(drag&&pts.length>1){s+=`<path d="M${pts.map(q=>q.x.toFixed(1)+' '+q.y.toFixed(1)).join('L')}" fill="none" stroke="${INK}" stroke-width="2" opacity=".5"/>`;const q=pts[pts.length-1];s+=`<rect x="${q.x-3}" y="${q.y-26}" width="6" height="30" rx="2" fill="#dee2e6" stroke="${INK}" stroke-width="2"/>`}
  c.svg.innerHTML=s+flashMsg(msg,now,150,60)+hint('slice along the lines, straight through',282)},
 down(p){if(ended)return;drag=true;pts=[p]},
 move(p){if(drag)pts.push(p)},
 up(p){if(!drag)return;drag=false;if(!ended)judge(p.t);pts=[]}}},

// MIX! stir the paint can round and round, the same way, until the colours blend. Level 3: don't splash over the rim.
mix(c){const{sk,level:L}=c,CX=150,CY=160,R=100,need=[2.5,3,3.5][L-1]*2*Math.PI,pairs=[['#ff6b6b','#4dabf7'],['#ffd43b','#4dabf7'],['#ff6b6b','#ffd43b'],['#ffffff','#b197fc'],['#69db7c','#ffd43b']],[A,B]=pairs[rnd(pairs.length)],MIX=mixHex(A,B,.5);
 let tot=0,dir=0,changes=0,splash=0,out=false,drag=false,pa=0,sa=0,pt=null,ended=false,msg=null,lastStir=0;
 c.dbg={CX,CY,R,need,get tot(){return tot}};
 return{cmd:'MIX!',
 draw(now){const b=Math.min(1,tot/need);let s=sk.shape('circle',`cx="${CX}" cy="${CY}" r="${R+12}"`,'#ced4da')+`<circle cx="${CX}" cy="${CY}" r="${R}" fill="${mixHex(A,MIX,b)}" stroke="${INK}" stroke-width="3"/>`;
  if(b<1)for(const k of[0,Math.PI]){let d='';for(let r=8;r<R-6;r+=4){const th=sa+k+r*.03*(1+5*b);d+=(d?'L':'M')+(CX+r*Math.cos(th)).toFixed(1)+' '+(CY+r*Math.sin(th)).toFixed(1)}s+=`<path d="${d}" fill="none" stroke="${B}" stroke-width="${(18*(1-b)+2).toFixed(1)}" stroke-linecap="round" opacity="${(1-b*.85).toFixed(2)}"/>`}
  const C=2*Math.PI*(R+24);s+=`<circle cx="${CX}" cy="${CY}" r="${R+24}" fill="none" stroke="${INK}" stroke-width="2" opacity=".3"/><circle cx="${CX}" cy="${CY}" r="${R+24}" fill="none" stroke="#69db7c" stroke-width="6" stroke-dasharray="${(C*b).toFixed(1)} ${C}" transform="rotate(-90 ${CX} ${CY})" stroke-linecap="round"/>`;
  const sx=pt?pt.x:CX+40,sy=pt?pt.y:CY-30;s+=`<path d="M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx+70).toFixed(1)} ${(sy-90).toFixed(1)}" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx+70).toFixed(1)} ${(sy-90).toFixed(1)}" stroke="#e9c46a" stroke-width="9" stroke-linecap="round"/>`;
  if(ended)s+=sk.face(CX,CY,44,c.mood);
  c.svg.innerHTML=s+flashMsg(msg,now,150,40)+hint(L==3?'stir one way, keep inside the can':'stir round and round, one way',294)},
 down(p){if(ended)return;drag=true;pa=Math.atan2(p.y-CY,p.x-CX);pt=p},
 move(p){if(!drag||ended)return;pt=p;const r=Math.hypot(p.x-CX,p.y-CY),a=Math.atan2(p.y-CY,p.x-CX),d=norm(a-pa);pa=a;
  if(r>R){if(!out){out=true;if(L==3){splash++;tot*=.8;msg={w:'splash!',t:p.t};SFX.boing()}}return}out=false;if(r<22||Math.abs(d)<.002)return;
  const sg=Math.sign(d);if(dir&&sg!==dir){changes++;if(L>=2){tot*=.75;msg={w:'one way!',t:p.t}}}dir=sg;tot+=Math.abs(d);sa+=d;
  if(p.t-lastStir>90){lastStir=p.t;SFX.stir()}
  if(tot>=need){ended=true;SFX.buzz(20);c.win(changes==0&&splash==0)}},
 up(){drag=false;pt=null}}},

// KNOLL! tidy the desk: drag each thing into its outline until it clicks.
knoll(c){const{sk,level:L}=c;
 const DEF={pencil:{w:84,h:14,d:(x,y)=>sk.shape('rect',`x="${x-34}" y="${y-7}" width="76" height="14" rx="3"`,2)+`<path d="M${x-34} ${y-7}L${x-46} ${y}L${x-34} ${y+7}Z" fill="#f6d1b1" stroke="${INK}" stroke-width="2.5"/>`},
  stub:{w:56,h:14,d:(x,y)=>sk.shape('rect',`x="${x-20}" y="${y-7}" width="48" height="14" rx="3"`,5)+`<path d="M${x-20} ${y-7}L${x-30} ${y}L${x-20} ${y+7}Z" fill="#f6d1b1" stroke="${INK}" stroke-width="2.5"/>`},
  eraser:{w:38,h:22,d:(x,y)=>sk.shape('rect',`x="${x-19}" y="${y-11}" width="38" height="22" rx="5"`,0)},
  coin:{w:28,h:28,d:(x,y)=>sk.shape('circle',`cx="${x}" cy="${y}" r="14"`,'#ffd43b')+`<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${INK}" stroke-width="2"/>`},
  battery:{w:44,h:20,d:(x,y)=>sk.shape('rect',`x="${x-20}" y="${y-10}" width="38" height="20" rx="4"`,3)+`<rect x="${x+18}" y="${y-5}" width="5" height="10" fill="${INK}"/>`},
  ruler:{w:96,h:16,d:(x,y)=>sk.shape('rect',`x="${x-48}" y="${y-8}" width="96" height="16" rx="2"`,'#ffe066')+`<path d="${[...Array(11)].map((_,i)=>`M${x-44+i*8.8} ${y-8}v${i%5?5:9}`).join('')}" stroke="${INK}" stroke-width="1.5"/>`}};
 const kinds=(L==1?['pencil','eraser','coin']:L==2?['pencil','eraser','coin','battery']:['pencil','stub','eraser','coin','ruler']).sort(()=>Math.random()-.5);
 const items=[];let sx=34,sy=74;kinds.forEach(k=>{const d=DEF[k];if(sx+d.w>266){sx=34;sy+=54}items.push({k,slot:[sx+d.w/2,sy],pos:null,done:false,at:-1e9});sx+=d.w+18});
 items.forEach(it=>{for(let g=0;g<60;g++){const d=DEF[it.k],p=[40+d.w/2+Math.random()*(220-d.w),186+Math.random()*80];if(!items.some(o=>o.pos&&Math.abs(o.pos[0]-p[0])<(d.w+DEF[o.k].w)/2+4&&Math.abs(o.pos[1]-p[1])<24)){it.pos=p;break}}if(!it.pos)it.pos=[150,230]});
 let held=null,off=[0,0],moved=0,drops=0,ended=false,msg=null;
 c.dbg={items,DEF,get held(){return held}};
 return{cmd:'KNOLL!',T:(L==1?5000:L==2?6000:7000)/c.speed,
 draw(now){let s=sk.shape('rect','x="18" y="40" width="264" height="'+(items.some(i=>i.slot[1]>100)?120:74)+'" rx="12"',sk.tray);
  items.forEach(it=>{const d=DEF[it.k],[x,y]=it.slot;s+=`<rect x="${x-d.w/2-3}" y="${y-d.h/2-3}" width="${d.w+6}" height="${d.h+6}" rx="${it.k==='coin'?17:6}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 5" opacity="${it.done?0:.7}"/>`});
  items.forEach(it=>{if(it===held)return;s+=DEF[it.k].d(...it.pos);if(it.done&&now-it.at<300)s+=rays(it.pos[0],it.pos[1],DEF[it.k].w/2+6,DEF[it.k].w/2+14,8)});
  if(held)s+=`<g transform="translate(${held.pos[0]} ${held.pos[1]}) scale(1.08) translate(${-held.pos[0]} ${-held.pos[1]})">`+DEF[held.k].d(...held.pos)+'</g>';
  s+=sk.face(262,30,22,ended?c.mood:'idle');
  c.svg.innerHTML=s+flashMsg(msg,now,150,170)+hint('drag each thing into its outline',294)},
 down(p){if(ended)return;for(let i=items.length-1;i>=0;i--){const it=items[i],d=DEF[it.k];if(it.done)continue;if(Math.abs(p.x-it.pos[0])<d.w/2+10&&Math.abs(p.y-it.pos[1])<d.h/2+14){held=it;off=[it.pos[0]-p.x,it.pos[1]-p.y];moved=0;items.splice(i,1);items.push(it);return}}},
 move(p){if(!held)return;const np=[p.x+off[0],p.y+off[1]];moved+=Math.hypot(np[0]-held.pos[0],np[1]-held.pos[1]);held.pos=np},
 up(p){if(!held)return;const it=held;held=null;if(Math.hypot(it.pos[0]-it.slot[0],it.pos[1]-it.slot[1])<20){it.pos=[...it.slot];it.done=true;it.at=p.t;SFX.snap();SFX.buzz(14);msg={w:'click',t:p.t};if(items.every(i=>i.done)){ended=true;c.win(drops==0)}}else if(moved>15){drops++;SFX.boing()}}}}};

// The planned games. [command, thing, how you play, tag]. BUILT maps a list id to a GAMES key.
const LIST={
toy:[
['POP IN ORDER!','Pop-it','Watch the bubbles light up, then pop them in the same order.','tap'],
['POP THE HEART!','Pop-it picture','Pop only the bubbles inside the outline. Leave the rest.','tap'],
['SPIN!','Fidget spinner','Flick it just so, so the arrow stops on the star.','flick'],
['BALANCE!','Spinner on a fingertip','Tilt the finger so the spinning spinner stays on.','drag'],
['CLICK!','Fidget cube buttons','Press all five clicky buttons. One of them is a quiet one.','tap'],
['ROLL!','Fidget cube joystick','Steer the little roller ball onto the dot.','drag'],
['MATCH THE LIGHTS!','Fidget cube switches','Flip the switches until the lights match the card. At level 3 each switch flips its neighbours too.','tap'],
['TWIST!','Tangle','Twist the segments round until the loop closes.','tap'],
['FOLD!','Infinity cube','Swipe the arrows in order. Every fold flips to a new picture.','swipe'],
['PUSH!','Marble mesh','Push the marble all the way along its mesh tube.','drag'],
['LOOP!','Flippy chain','Tap in rhythm to keep the chain flipping over.','rhythm'],
['SQUISH!','Stress ball','Hold to squeeze; let go while the spiral dial is in the green.','hold'],
['STRETCH!','NeeDoh','Pull it as far as it goes, and not one bit further.','drag'],
['CLACK!','Magnetic slider','Slide it through the maze to the lit magnet.','drag'],
['HEADS!','Haptic coin','Spin the coin, and catch it on heads.','timing'],
['TYPE!','Keycap clicker','Press the keys in the order they light up.','tap'],
['WRAP!','Bubble wrap','Sweep across the shape and pop the lot.','swipe'],
['POKE!','Thinking putty','Poke at the air bubble until it goes crack.','tap'],
['ROLL ON!','Spiky ring','Roll the ring up a finger, from knuckle to tip.','drag'],
['SLICE!','Kinetic sand','Cut one straight, satisfying slice.','swipe'],
['WIGGLE!','Articulated slug','Wiggle the slug across to the leaf.','drag'],
['BRUSH!','Flip sequins','Brush the sequins to bring out the hidden picture.','swipe'],
['PEAS!','Pea pod popper','Squeeze out every pea, one after another.','tap'],
['BOOP!','Mochi squishy','Boop it, and catch it after exactly three wobbles.','timing']],
hand:[
['SPEAR IT!','Pen click','Tap the clicker on the beat; the pen spears each ball.','rhythm'],
['AROUND!','Pen spin','Circle the pen once round the thumb.','drag'],
['TWIRL!','Ring spin','Spin the ring round its finger three times.','drag'],
['CURL!','Hair twirl','Wind the curl round a finger, then let it spring.','drag'],
['BOUNCE!','Knee bounce','Keep the knee bouncing along with the song, gently enough that the cat stays asleep.','rhythm'],
['DRUM!','Desk drumming','Listen to the rhythm, then tap it back.','rhythm'],
['BEND!','Paperclip','Bend the paperclip to match the shape.','drag'],
['PEEL!','Bottle label','Peel the label off in one piece. Slowly does it.','drag'],
['EVEN!','Hoodie strings','Tug the strings until they hang level.','drag'],
['DOODLE!','Margin doodle','Trace the line without leaving it.','drag'],
['ZIP!','Zipper','Zip it up, down, then up again.','swipe'],
['RIP!','Velcro','One big rip of the velcro.','swipe']],
odd:[
['ZIT!','Cartoon zit','Pop each zit the moment it goes ripe. Too soon is "ow!", too late and it splats.','tap timing'],
['WASH!','Pressure washer','Blast the grime off until the tiles shine.','drag'],
['SOAP!','Soap cutting','Slice the soap along the lines. Straight cuts only.','swipe'],
['MIX!','Paint can','Stir round and round, one way, until the colours blend.','circle'],
['KNOLL!','Desk tidy','Drag everything into its outline, click by click.','drag'],
['SLIME!','Slime','Fold and press the slime until it crackles.','drag'],
['CRUSH!','Hydraulic press','Hold to press down; stop right on the line.','hold'],
['FILM!','Screen protector','Peel the film off a brand new screen in one go.','drag'],
['LINT!','Sweater shaver','Shave every fuzz ball off the sweater.','drag'],
['MOW!','Lawn stripes','Mow perfect straight stripes.','swipe'],
['ICE!','Cake icing','Spin the turntable and smooth the icing flat.','hold'],
['DOMINO!','Domino run','Set them up evenly, then tip the first one.','tap']],
puz:[
['STRIKE!','Strike, on a pop-it','The bubbles have numbers on them. Pop the one that makes the row hit its target.','Strike'],
['MAKE IT!','Tally, on an abacus','Slide beads across to make the target number.','Tally'],
['SUM!','Numberweave, on gear dials','Turn the dial so A ? B = C comes out true.','Numberweave'],
['NOTE!','Clefdle, on keycaps','Press the A–G key that matches the note on the staff.','Clefdle'],
['SPELL!','Joannagrams, on a yarn tangle','Chain three yarn balls into a word.','Joannagrams'],
['ALL ABOARD!','Whistlestop, on marble mesh','Push the marble along the line, through every stop.','Whistlestop'],
['MATCH!','Hexstitch, on a hex spinner','Spin the hex until its colours meet its neighbours.','Hexstitch'],
['FIT!','Shadowbox, on a slider','Slide the piece into its shadow.','Shadowbox'],
['PLAY!','Typeset, on keycaps','Make any word from the four tiles.','Typeset'],
['CROCHET!','Looming Dread, on a hook','Tap to chain stitches into a granny square before the Dread wakes up.','Looming']],
boss:[
['THE BIG POP','Giant pop-it','Pop every bubble on a huge pop-it, flip it, and pop the other side.','12 seconds'],
['SIX SIDES','The whole fidget cube','All six faces in a row: click, roll, flick, spin, glide, breathe.','12 seconds'],
['PENCIL CASE','Everything in the case','Unzip it and play four mini fidgets back to back, faster each time.','12 seconds'],
['THE DESK','A desk orchestra','Pen click, desk drum and knee bounce all at once, in one groove.','12 seconds']]};
const BUILT={'toy-0':'pop','toy-13':'clack','hand-0':'pen','toy-2':'spin','toy-11':'squish','toy-6':'flick','hand-7':'peel','toy-16':'wrap','hand-5':'drum','toy-8':'fold','hand-9':'doodle','puz-0':'strike','odd-0':'zit','odd-1':'wash','odd-2':'soap','odd-3':'mix','odd-4':'knoll'};
window.FW={SFX,SK,GAMES,LIST,BUILT,MUTE};
})();
