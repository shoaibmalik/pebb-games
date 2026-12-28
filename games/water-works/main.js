// Water Works (ages 12+). Brought in as written; the only change is the portal hookup at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),TAU=Math.PI*2;
function seeded(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const CHAPTERS=[
 {name:'Spring Fields',note:'Learn the flow',sizes:[[4,4],[4,5],[5,5],[5,5],[5,6],[6,6]],rocks:0,bolts:0,wrap:false},
 {name:'Orchard',note:'Rocks in the soil',sizes:[[5,6],[6,6],[6,7],[6,7],[7,7],[7,8]],rocks:.09,bolts:0,wrap:false},
 {name:'Canal Town',note:'Bigger, and some pipes are bolted in place',sizes:[[7,8],[7,8],[8,8],[8,9],[8,9],[9,10]],rocks:.08,bolts:.08,wrap:false},
 {name:'Drought',note:'Beat the clock. Pipes wrap from one edge to the other',sizes:[[5,5],[5,6],[6,6],[6,7],[7,7],[7,8]],rocks:0,bolts:0,wrap:true}];
// directions: 0 up, 1 right, 2 down, 3 left
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const rot=(m,n=1)=>{n&=3;return((m<<n)|(m>>(4-n)))&15};
const bits=m=>(m&1)+(m>>1&1)+(m>>2&1)+(m>>3&1);

let L,C,R,N,cells,src,moves,opt,history,state='menu',pinMode=false,cur=0,T=0,time=0,limit=0,parts=[],muted=false,won=0,stars={},hints=0,level=null,prog={};
try{const s=JSON.parse(localStorage.getItem('waterworks')||'{}');stars=s.stars||{}}catch(e){}
const save=()=>{try{localStorage.setItem('waterworks',JSON.stringify({stars}))}catch(e){}};

function nb(i,d){let x=i%C+DX[d],y=(i/C|0)+DY[d];if(L.wrap){x=(x+C)%C;y=(y+R)%R}else if(x<0||y<0||x>=C||y>=R)return-1;return y*C+x}

/* ---------- puzzle generator: grow a tree from the well, so every board has a solution ---------- */
function generate(cfg,seed){const r=seeded(seed);L=cfg;[C,R]=[cfg.w,cfg.h];if(innerWidth>innerHeight&&R>C)[C,R]=[R,C];N=C*R;
  for(let attempt=0;attempt<300;attempt++){
    const rock=new Array(N).fill(false);src=(R>>1)*C+(C>>1);
    for(let k=0,want=Math.round(N*cfg.rocks);k<want;){const i=r()*N|0;if(i!==src&&!rock[i]){rock[i]=true;k++}}
    const m=new Array(N).fill(0),seen=new Array(N).fill(false),list=[src];seen[src]=true;
    while(list.length){const li=r()<.55?list.length-1:r()*list.length|0,i=list[li];const open=[];
      if(bits(m[i])<3)for(let d=0;d<4;d++){const j=nb(i,d);if(j>=0&&!seen[j]&&!rock[j])open.push([d,j])}
      if(!open.length){list.splice(li,1);continue}
      const[d,j]=open[r()*open.length|0];m[i]|=1<<d;m[j]|=1<<((d+2)%4);seen[j]=true;list.push(j)}
    if(seen.filter(Boolean).length!==N-rock.filter(Boolean).length)continue;
    cells=m.map((v,i)=>({sol:v,m:v,rock:rock[i],bolt:false,pin:false,ang:0,fill:0,wet:false,dist:0,leaf:bits(v)===1&&i!==src,kind:r()*4|0,seed:r()}));
    if(cfg.bolts)for(const c of cells)if(!c.rock&&r()<cfg.bolts)c.bolt=true;
    opt=0;for(const c of cells){if(c.rock||c.bolt)continue;const k=r()*4|0;c.m=rot(c.sol,k);let best=4;for(let n=0;n<4;n++)if(rot(c.m,n)===c.sol){best=n;break}opt+=best}
    if(opt<N*.5)continue;flow();if(!solved())return}
}
function flow(){for(const c of cells){c.wet=false;c.dist=1e9}const q=[src];cells[src].wet=true;cells[src].dist=0;
  for(let h=0;h<q.length;h++){const i=q[h],c=cells[i];for(let d=0;d<4;d++){if(!(c.m>>d&1))continue;const j=nb(i,d);if(j<0)continue;const n=cells[j];if(!n.wet&&!n.rock&&n.m>>((d+2)%4)&1){n.wet=true;n.dist=c.dist+1;n.from=i;q.push(j)}}}}
const leaks=i=>{const c=cells[i],out=[];for(let d=0;d<4;d++){if(!(c.m>>d&1))continue;const j=nb(i,d);if(j<0||cells[j].rock||!(cells[j].m>>((d+2)%4)&1))out.push(d)}return out};
const solved=()=>cells.every((c,i)=>c.rock||(c.wet&&!leaks(i).length));

/* ---------- levels ---------- */
function levelCfg(ch,n){const c=CHAPTERS[ch],[w,h]=c.sizes[n];return{w,h,rocks:c.rocks,bolts:c.bolts,wrap:c.wrap,ch,n,id:`${ch}-${n}`,name:`${c.name} ${n+1}`,seed:1000+ch*97+n*13,limit:ch===3?[75,90,110,135,165,200][n]:0}}
function today(){const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
function dailyCfg(){const s=today();return{w:7,h:8,rocks:.07,bolts:.04,wrap:false,id:'day-'+s,name:'Daily puzzle',seed:s,limit:0,daily:true}}
function play(cfg){audio();level=cfg;generate(cfg,cfg.seed);moves=0;history=[];time=0;limit=cfg.limit;hints=0;won=0;parts=[];cur=src;state='play';
  $('menu').style.display='none';$('done').style.display='none';$('play').style.display='flex';$('lname').textContent=cfg.daily?'DAILY':`${cfg.ch+1}-${cfg.n+1}`;$('clockbox').style.display=cfg.limit?'':'none';
  $('tip').textContent=cfg.wrap?'Edges connect: a pipe leaving one side comes back on the other.':cfg.bolts?'Pipes with red bolts cannot turn. Build around them.':cfg.id==='0-0'?'Tap a pipe to turn it. Fill every field and house, with no leaks.':'';resize();hud()}
function hud(){const tot=cells.filter(c=>c.leaf).length,w=cells.filter(c=>c.leaf&&c.wet).length;$('wet').textContent=`💧 ${w}/${tot}`;$('turns').textContent=`${moves} / ${opt}`;
  if(limit){const s=Math.max(0,Math.ceil(limit-time));$('clock').textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`;$('clock').style.color=s<20?'#c2332b':''}
  $('undo').disabled=!history.length||state!=='play';$('hint').disabled=state!=='play'}
function turn(i,dir=1){if(state!=='play')return;const c=cells[i];if(c.rock)return;if(c.bolt){tone(150,90,.12,'square',.07);$('tip').textContent='That one is bolted tight.';return}if(c.pin){tone(200,180,.08,'square',.05);$('tip').textContent='Pinned. Hold it again to free it.';return}
  c.m=rot(c.m,dir);c.ang-=dir*Math.PI/2;moves++;history.push([i,dir]);tone(330+Math.random()*60,520,.07,'triangle',.09);after()}
function pin(i){const c=cells[i];if(state!=='play'||c.rock||c.bolt)return;c.pin=!c.pin;tone(c.pin?700:400,c.pin?900:300,.1,'sine',.1)}
function undo(){const h=history.pop();if(!h||state!=='play')return;const c=cells[h[0]];c.m=rot(c.m,-h[1]);c.ang+=h[1]*Math.PI/2;moves--;tone(300,200,.07);after()}
function hint(){if(state!=='play')return;
  // fix the wrong pipe nearest the well
  let best=-1,bd=1e9;cells.forEach((c,i)=>{if(c.rock||c.bolt||c.m===c.sol)return;const d=Math.abs(i%C-src%C)+Math.abs((i/C|0)-(src/C|0))+(c.wet?-.5:0);if(d<bd){bd=d;best=i}});
  if(best<0)return;const c=cells[best];let n=0;while(rot(c.m,n)!==c.sol)n++;c.m=c.sol;c.ang-=n*Math.PI/2;c.pin=true;hints++;cur=best;c.flash=1;history=[];tone(660,1320,.3,'sine',.12);after()}
function after(){const before=cells.map(c=>c.wet);flow();cells.forEach((c,i)=>{if(c.wet&&!before[i]&&c.leaf)tone(523+Math.random()*200,1046,.18,'sine',.07,.15)});
  if(solved()){state='won';won=T;for(const c of cells)c.pin=false;
    let st=moves<=Math.ceil(opt*1.25)?3:moves<=Math.ceil(opt*1.8)?2:1;if(hints)st=Math.min(st,hints>2?1:2);if(st>(stars[level.id]||0))stars[level.id]=st;save();level.got=st;
    [523,659,784,1046,1318].forEach((f,i)=>tone(f,f,.3,'triangle',.12,.3+i*.13));setTimeout(()=>showDone(true),1900)}
  hud()}
function showDone(win){if(state!==(win?'won':'lost'))return;$('done').style.display='block';$('dt').textContent=win?'The village is green!':'The crops dried up';$('stars').textContent=win?'★'.repeat(level.got)+'☆'.repeat(3-level.got):'';
  $('ds').textContent=win?`${moves} turns (best possible about ${opt})${hints?` · ${hints} hint${hints>1?'s':''}`:''}`:'Pin the pipes you are sure of and work outward from the well.';
  $('next').style.display=win&&!level.daily&&!(level.ch===3&&level.n===5)?'':'none'}

/* ---------- sound ---------- */
let ac;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(A)ac=new A()}
function tone(f,to,d,type='triangle',v=.1,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}

/* ---------- drawing ---------- */
const cv=$('c'),g=cv.getContext('2d');let S=60,OX=0,OY=0,CW=0,CH=0;
function resize(){const b=$('wrap').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);CW=b.width;CH=b.height;cv.width=CW*d;cv.height=CH*d;g.setTransform(d,0,0,d,0,0);if(C){S=Math.min((CW-20)/C,(CH-20)/R,110);OX=(CW-S*C)/2;OY=(CH-S*R)/2}}
addEventListener('resize',resize);
function ground(c,x,y,f){const dry=[212,176,118],green=[108,178,80],mix=dry.map((v,i)=>Math.round(v+(green[i]-v)*f));g.fillStyle=`rgb(${mix})`;g.beginPath();g.roundRect(x+1.5,y+1.5,S-3,S-3,S*.14);g.fill();
  const r=seeded(c.seed*1e9);g.fillStyle=f>.5?'rgba(30,110,40,.35)':'rgba(120,80,40,.28)';for(let i=0;i<7;i++){const px=x+S*(.1+r()*.8),py=y+S*(.1+r()*.8);if(f>.5){g.fillRect(px,py,S*.02,-S*.07);g.fillRect(px+S*.03,py,S*.02,-S*.05)}else{g.fillRect(px,py,S*.08,S*.015)}}
  if(f>.8&&c.seed<.3){const px=x+S*(.12+r()*.16),py=y+S*(.12+r()*.16);g.fillStyle='#fff';for(let i=0;i<5;i++){g.beginPath();g.arc(px+Math.cos(i*TAU/5)*S*.035,py+Math.sin(i*TAU/5)*S*.035,S*.024,0,TAU);g.fill()}g.fillStyle=c.seed<.15?'#ffc53d':'#ee5a6f';g.beginPath();g.arc(px,py,S*.022,0,TAU);g.fill()}}
function pipes(c,f){const w=S*.24,end=S*.5;const lines=(wd,col)=>{g.strokeStyle=col;g.lineWidth=wd;g.lineCap='butt';g.lineJoin='round';for(let d=0;d<4;d++)if(c.m>>d&1){g.beginPath();g.moveTo(0,0);g.lineTo(DX[d]*end,DY[d]*end);g.stroke()}g.fillStyle=col;g.beginPath();g.arc(0,0,wd/2,0,TAU);g.fill()};
  const rust=c.bolt;lines(w+S*.08,rust?'#5a2f22':'#4a4f5c');lines(w,rust?'#a86a4a':'#b9c1cd');lines(w*.62,'#4a3a2e');
  if(f>0){g.globalAlpha=Math.min(1,f*1.4);lines(w*.62*Math.min(1,.3+f),'#2fa8e8');lines(w*.16,'#9fe0ff');g.globalAlpha=1}
  g.fillStyle=rust?'#7a4531':'#7d8696';for(let d=0;d<4;d++)if(c.m>>d&1){g.save();g.rotate(d*Math.PI/2);g.fillRect(-w*.72,-end,w*1.44,S*.07);g.restore()}
  if(rust){g.fillStyle='#d8402f';for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){g.beginPath();g.arc(a*S*.34,b*S*.34,S*.045,0,TAU);g.fill()}}}
function well(x,y){g.save();g.translate(x,y);g.fillStyle='#8a5a3a';g.beginPath();g.arc(0,0,S*.31,0,TAU);g.fill();g.fillStyle='#c97b4f';g.beginPath();g.arc(0,0,S*.27,0,TAU);g.fill();g.fillStyle='#2fa8e8';g.beginPath();g.arc(0,0,S*.19,0,TAU);g.fill();
  g.strokeStyle='#cfefff';g.lineWidth=2;for(let i=0;i<2;i++){const k=(T*.7+i*.5)%1;g.globalAlpha=1-k;g.beginPath();g.arc(0,0,S*.19*k,0,TAU);g.stroke()}g.globalAlpha=1;g.fillStyle='#6b4a32';g.fillRect(-S*.31,-S*.04,S*.62,S*.07);g.fillStyle='#ffc53d';g.beginPath();g.arc(0,0,S*.07,0,TAU);g.fill();g.restore()}
function target(c,x,y,f){g.save();g.translate(x,y);const happy=f>.9,bounce=happy?Math.abs(Math.sin(T*3+c.seed*9))*S*.02:0;g.translate(0,-bounce);
  if(c.kind===0){ // house
    g.fillStyle='#f1dfc0';g.fillRect(-S*.21,-S*.08,S*.42,S*.29);g.fillStyle='#c4533d';g.beginPath();g.moveTo(-S*.27,-S*.07);g.lineTo(0,-S*.3);g.lineTo(S*.27,-S*.07);g.fill();g.fillStyle='#6b4a32';g.fillRect(-S*.06,S*.05,S*.12,S*.16);g.fillStyle=happy?'#ffd84a':'#8a8f9a';g.fillRect(-S*.17,-S*.02,S*.09,S*.09);g.fillRect(S*.08,-S*.02,S*.09,S*.09)}
  else if(c.kind===1){ // wheat
    g.strokeStyle=happy?'#c98a12':'#8d7350';g.lineWidth=S*.03;for(let i=-2;i<=2;i++){const s=happy?Math.sin(T*2+i)*S*.02:i*S*.02,h=happy?S*.25:S*.14;g.beginPath();g.moveTo(i*S*.09,S*.2);g.quadraticCurveTo(i*S*.09,0,i*S*.09+s,S*.18-h*1.6);g.stroke();g.fillStyle=happy?'#ffcf3f':'#a68a62';g.beginPath();g.ellipse(i*S*.09+s,S*.18-h*1.6,S*.035,S*.08,0,0,TAU);g.fill()}}
  else if(c.kind===2){ // fruit tree
    g.fillStyle='#6b4a32';g.fillRect(-S*.045,0,S*.09,S*.22);g.fillStyle=happy?'#2f8a3a':'#9a8450';for(const[a,b,rr]of[[-.13,-.02,.14],[.13,-.02,.14],[0,-.15,.17]]){g.beginPath();g.arc(a*S,b*S,rr*S*(happy?1:.75),0,TAU);g.fill()}
    if(happy){g.fillStyle='#ffa62b';for(const[a,b]of[[-.12,.02],[.1,-.1],[.14,.05],[-.02,-.18]]){g.beginPath();g.ellipse(a*S,b*S,S*.035,S*.045,.4,0,TAU);g.fill()}}}
  else{ // cow at a trough
    g.fillStyle='#3d3540';g.beginPath();g.ellipse(S*.03,-S*.03,S*.19,S*.13,0,0,TAU);g.fill();g.beginPath();g.arc(-S*.17,happy?S*.02:-S*.08,S*.09,0,TAU);g.fill();g.strokeStyle='#e8dcc4';g.lineWidth=S*.03;g.beginPath();g.arc(-S*.17,(happy?-S*.03:-S*.13),S*.09,Math.PI*.95,Math.PI*2.05);g.stroke();g.fillStyle='#3d3540';for(const a of[-.07,.05,.13])g.fillRect(a*S,S*.04,S*.045,S*.1);
    g.fillStyle='#8a5a3a';g.fillRect(-S*.28,S*.13,S*.24,S*.09);g.fillStyle=happy?'#2fa8e8':'#5a4230';g.fillRect(-S*.26,S*.14,S*.2,S*.035)}
  if(!happy){g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(S*.27,-S*.25,S*.11,0,TAU);g.fill();g.fillStyle='#2fa8e8';g.beginPath();g.moveTo(S*.27,-S*.33);g.quadraticCurveTo(S*.34,-S*.23,S*.27,-S*.2);g.quadraticCurveTo(S*.2,-S*.23,S*.27,-S*.33);g.fill()}g.restore()}
function draw(dt){g.clearRect(0,0,CW,CH);if(!cells)return;
  g.fillStyle='rgba(60,38,22,.55)';g.beginPath();g.roundRect(OX-8,OY-8,S*C+16,S*R+16,18);g.fill();
  if(L.wrap){g.strokeStyle='#2fa8e8';g.lineWidth=3;g.setLineDash([8,8]);g.lineDashOffset=-T*16;g.strokeRect(OX-5,OY-5,S*C+10,S*R+10);g.setLineDash([])}
  cells.forEach((c,i)=>{const x=OX+i%C*S,y=OY+(i/C|0)*S,cx=x+S/2,cy=y+S/2;
    // water advances outward from the well
    const ready=i===src||(c.wet&&cells[c.from]&&cells[c.from].fill>.65);c.fill=ready?Math.min(1,c.fill+dt*7):c.wet?c.fill:Math.max(0,c.fill-dt*5);
    c.ang*=Math.pow(.0000005,dt);ground(c,x,y,c.rock?(state==='won'?1:0):c.fill);
    if(c.rock){g.fillStyle='#7d7568';g.beginPath();g.ellipse(cx,cy+S*.05,S*.3,S*.22,0,0,TAU);g.fill();g.fillStyle='#9d9484';g.beginPath();g.ellipse(cx-S*.07,cy-S*.03,S*.19,S*.15,-.3,0,TAU);g.fill();return}
    if(c.pin){g.strokeStyle='#ffc53d';g.lineWidth=3;g.beginPath();g.roundRect(x+4,y+4,S-8,S-8,S*.12);g.stroke();g.fillStyle='#ffc53d';g.beginPath();g.arc(x+S*.16,y+S*.16,S*.055,0,TAU);g.fill()}
    g.save();g.translate(cx,cy);g.rotate(c.ang);pipes(c,c.fill);g.restore();
    if(i===src)well(cx,cy);else if(c.leaf)target(c,cx,cy,c.fill);
    if(c.fill>.9&&state==='play'&&Math.abs(c.ang)<.05)for(const d of leaks(i))if(Math.random()<dt*14){const e=S*.47;parts.push({x:cx+DX[d]*e,y:cy+DY[d]*e,vx:DX[d]*S*(.4+Math.random()*.6)+(Math.random()-.5)*S*.4,vy:DY[d]*S*.6-S*.5*Math.random(),t:.45})}
    if(c.flash>0){c.flash-=dt;g.strokeStyle=`rgba(255,255,255,${c.flash})`;g.lineWidth=5;g.strokeRect(x+3,y+3,S-6,S-6)}
    if(i===cur&&keyboard&&state==='play'){g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(x+2,y+2,S-4,S-4)}});
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;p.vy+=S*4*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t<=0){parts.splice(i,1);continue}g.fillStyle=p.c||'#4fc0f5';g.beginPath();g.arc(p.x,p.y,Math.max(1.5,S*.032),0,TAU);g.fill()}
  if(state==='won'&&T-won<2.5&&Math.random()<dt*60){parts.push({x:OX+Math.random()*S*C,y:OY+Math.random()*S*R*.6,vx:(Math.random()-.5)*S,vy:-S*(1+Math.random()),t:1,c:['#ffc53d','#ee5a6f','#fff','#2fa8e8'][Math.random()*4|0]})}
  if(state==='lost'){g.fillStyle='rgba(190,110,40,.35)';g.fillRect(0,0,CW,CH)}}
function step(dt){T+=dt;if(state==='play'&&limit){time+=dt;if(time>=limit){state='lost';tone(300,80,.9,'sawtooth',.1);setTimeout(()=>showDone(false),600)}hud()}}

/* ---------- menu and input ---------- */
let keyboard=false,press=null;
function menu(){state='menu';$('play').style.display=$('done').style.display='none';$('menu').style.display='flex';
  const d=dailyCfg();$('daily').textContent=stars[d.id]?`Daily puzzle ${'★'.repeat(stars[d.id])}${'☆'.repeat(3-stars[d.id])}`:'💧 Daily puzzle';
  const box=$('chapters');box.innerHTML='';CHAPTERS.forEach((c,ch)=>{const open=ch===0||Object.keys(stars).filter(k=>k.startsWith((ch-1)+'-')).length>=4;const el=document.createElement('div');el.className='chap';el.innerHTML=`<b>${ch+1}. ${c.name}</b><small>${open?c.note:'🔒 Finish 4 levels of the chapter before'}</small><div class="lv"></div>`;
    const lv=el.querySelector('.lv');c.sizes.forEach((_,n)=>{const b=document.createElement('button'),st=stars[`${ch}-${n}`]||0;b.textContent=n+1;const i=document.createElement('i');i.textContent='★'.repeat(st)+'☆'.repeat(3-st);b.append(i);b.disabled=!open||(n>0&&!stars[`${ch}-${n-1}`]);b.onclick=()=>play(levelCfg(ch,n));lv.append(b)});box.append(el)})}
$('daily').onclick=()=>play(dailyCfg());$('home').onclick=menu;$('undo').onclick=undo;$('hint').onclick=hint;$('reset').onclick=$('again').onclick=()=>play(level);
$('next').onclick=()=>{let{ch,n}=level;if(++n>5){n=0;ch++}play(levelCfg(ch,n))};
function at(e){const b=cv.getBoundingClientRect(),x=Math.floor((e.clientX-b.left-OX)/S),y=Math.floor((e.clientY-b.top-OY)/S);return x<0||y<0||x>=C||y>=R?-1:y*C+x}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audio();keyboard=false;const i=at(e);if(i<0)return;cur=i;if(e.button===2){pin(i);return}clearTimeout(press?.t);press={i,x:e.clientX,y:e.clientY,shift:e.shiftKey,done:false};press.t=setTimeout(()=>{if(press){press.done=true;pin(press.i);if(navigator.vibrate)navigator.vibrate(20)}},420)});
cv.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>18){clearTimeout(press.t);press=null}});
cv.addEventListener('pointerup',()=>{if(!press)return;clearTimeout(press.t);if(!press.done)turn(press.i,press.shift?-1:1);press=null});
cv.addEventListener('pointercancel',()=>{clearTimeout(press?.t);press=null});cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='m'){muted=!muted;return}if(state==='menu')return;if(k==='escape'){menu();return}if(k==='z'){undo();return}if(k==='h'){hint();return}
  const d={arrowup:0,arrowright:1,arrowdown:2,arrowleft:3}[k];if(d!==undefined){e.preventDefault();keyboard=true;const x=(cur%C+DX[d]+C)%C,y=((cur/C|0)+DY[d]+R)%R;cur=y*C+x;return}
  if((k==='enter'||k===' ')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();keyboard=true;turn(cur)}if(k==='p')pin(cur)});
menu();
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!window.HOLD&&state!=='menu'){step(dt);draw(dt)}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__ww={generate,levelCfg,dailyCfg,CHAPTERS,play,turn,pin,hint,undo,frames(n){for(let i=0;i<n;i++){step(1/30);draw(1/30)}},unlock(){CHAPTERS.forEach((c,ch)=>c.sizes.forEach((_,n)=>stars[`${ch}-${n}`]=1));menu()},
 get s(){return{state,cells,C,R,S,OX,OY,moves,opt,src,time,limit,solved:solved()}}};

/* ---------- portal: its mute button; Esc closes the game from the level menu ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
