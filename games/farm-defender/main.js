// Farm Defender (ages 12+). Brought in as written; changes: the drum shout is in English, and the
// portal hookup is at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const T=80,COLS=16,ROWS=10,WW=COLS*T,WH=ROWS*T;
function seeded(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- data ---------- */
const DEF={
 sling:{name:'Slingshot',cost:60,range:200,rate:.7,dmg:14,air:true,ground:true,desc:'Steady shots at anything, in the air or on foot.'},
 dog:{name:'Guard dog',cost:90,range:120,rate:.42,dmg:17,ground:true,desc:'Bites fast. Cannot reach birds.'},
 water:{name:'Sprinkler',cost:70,range:140,rate:1,dmg:3,ground:true,slow:.5,desc:'Soaks and slows everything on foot.'},
 crow:{name:'Scarecrow',cost:80,range:165,rate:.9,dmg:13,air:true,slow:.65,desc:'Terrifies birds. No use against animals.'},
 boom:{name:'Fire cracker',cost:140,range:190,rate:1.8,dmg:42,air:true,ground:true,splash:85,desc:'Slow, loud, and hits a whole group.'}};
const KEYS=Object.keys(DEF);
const FOE={
 goat:{name:'Stray goat',hp:46,spd:58,gold:7,bite:1,r:19},
 monkey:{name:'Monkey',hp:34,spd:100,gold:8,bite:1,r:17},
 bird:{name:'Crow',hp:26,spd:78,gold:6,bite:1,r:14,air:true},
 boar:{name:'Wild boar',hp:190,spd:42,gold:18,bite:2,r:25},
 thief:{name:'Thief',hp:900,spd:36,gold:90,bite:6,r:22}};
const MAPS=[
 {name:'Riverside Field',note:'One long path',gold:240,waves:10,paths:[[[-1,2],[3,2],[3,7],[7,7],[7,2],[11,2],[11,6],[14,6]]],seed:5},
 {name:'Orchard Crossing',note:'Two paths meet',gold:280,waves:12,paths:[[[-1,1],[5,1],[5,5],[10,5],[10,3],[14,3],[14,6]],[[2,10],[2,7],[5,7],[5,5],[10,5],[10,3],[14,3],[14,6]]],seed:11},
 {name:'Night Raid',note:'Short paths, many raiders',gold:320,waves:14,night:true,paths:[[[-1,3],[6,3],[6,6],[14,6]],[[9,-1],[9,3],[12,3],[12,6],[14,6]]],seed:23}];
const FARM={x:14.5*T,y:6.5*T};

/* ---------- sound ---------- */
let ac,noise,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function tone(f,to,d,type='sine',v=.1,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function hiss(d,v,f){if(!ac||muted)return;const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(a).connect(ac.destination);s.start(t);s.stop(t+d)}
let lastS={};function sfx(k){const n=performance.now();if(n-(lastS[k]||0)<70)return;lastS[k]=n;
 ({sling:()=>tone(520,240,.06,'triangle',.05),dog:()=>{tone(300,170,.08,'sawtooth',.05)},water:()=>hiss(.15,.04,3000),crow:()=>tone(160,120,.08,'sine',.04),boom:()=>{hiss(.35,.25,500);tone(130,40,.3,'square',.12)},
  place:()=>{tone(200,100,.12,'square',.08);hiss(.1,.08,900)},coin:()=>tone(900,1300,.07,'square',.03),leak:()=>tone(300,90,.35,'sawtooth',.12),drum:()=>{for(let i=0;i<10;i++)tone(i%3?170:110,50,.14,'sine',.3,i*.11)},wave:()=>{tone(392,392,.16,'triangle',.12);tone(523,523,.22,'triangle',.12,.16)}})[k]()}

/* ---------- drawing helpers ---------- */
function E(x,cx,cy,rx,ry,c,a=0){x.fillStyle=c;x.beginPath();x.ellipse(cx,cy,rx,ry,a,0,TAU);x.fill()}
function R(x,a,b,w,h,r,c){x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
function L(x,c,w,...p){x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()}

function drawDefender(x,type,lv,aim=0,kick=0,t=0){
  E(x,4,20,30,13,'rgba(20,30,10,.3)');
  // base shows the level
  E(x,0,14,30,17,lv>2?'#d9a521':lv>1?'#aab4bd':'#8a6a44');E(x,0,11,26,14,lv>2?'#ffd24a':lv>1?'#d6dde3':'#b08a5a');
  const flip=Math.cos(aim)<0?-1:1;
  if(type==='sling'){x.save();x.scale(flip,1);L(x,'#3a2a5a',8,-7,12,-4,-4);L(x,'#3a2a5a',8,7,12,4,-4);R(x,-11,-22,22,22,8,'#e5533d');E(x,0,-30,11,11,'#c98b62');E(x,-1,-35,12,7,'#2a1a12');E(x,4,-30,1.8,1.8,'#2a1a12');
    L(x,'#c98b62',5,4,-14,18,-18);L(x,'#6b4426',4,19,-8,19,-20,14,-28);L(x,'#6b4426',4,19,-20,25,-28);L(x,'#222',2,14,-28,8-kick*6,-20,25,-28);x.restore()}
  if(type==='dog'){x.save();x.scale(flip,1);const b=Math.sin(t*6)*2+kick*9;x.translate(b,-kick*4);R(x,-20,-9,32,18,9,'#b5702f');for(const k of[-15,-5,5,9])L(x,'#8a5220',5,k,4,k+(kick>0?4:0),15);E(x,15,-14,13,12,'#c27d38');E(x,24,-10,8,6,'#e0a866');E(x,28,-12,3,3,'#1a1008');E(x,18,-18,2.2,2.5,'#1a1008');E(x,7,-22,5,10,'#7a4418',-.5);L(x,'#b5702f',6,-19,-4,-27,-15+Math.sin(t*12)*4);R(x,6,-6,9,5,2,'#e5533d');x.restore()}
  if(type==='water'){R(x,-9,-8,18,20,5,'#5b7f95');R(x,-5,-22,10,16,3,'#7fa6bd');x.save();x.translate(0,-22);x.rotate(t*5);L(x,'#c9d8e0',6,-18,0,18,0);E(x,-19,0,4,4,'#3d5968');E(x,19,0,4,4,'#3d5968');x.restore();for(let i=0;i<6;i++){const a=t*5+(i%2)*Math.PI,d=22+((t*60+i*9)%26);E(x,Math.cos(a)*d,-22+Math.sin(a)*d*.55,3,3,'#9fe3ff')}}
  if(type==='crow'){const s=Math.sin(t*3)*.08+kick*.35;x.save();x.rotate(s);L(x,'#6b4426',6,0,16,0,-22);L(x,'#6b4426',5,-27,-15,27,-15);R(x,-13,-20,26,24,5,'#3b6fc4');R(x,-13,-8,26,4,1,'#e8b84a');for(const k of[-27,27])for(let i=-1;i<2;i++)L(x,'#e8c35a',2,k,-15,k+Math.sign(k)*7,-15+i*5);E(x,0,-30,11,11,'#e8c98a');L(x,'#2a1c12',2,-6,-33,-2,-29);L(x,'#2a1c12',2,-2,-33,-6,-29);L(x,'#2a1c12',2,2,-33,6,-29);L(x,'#2a1c12',2,6,-33,2,-29);E(x,0,-39,18,5,'#c8912f');R(x,-9,-50,18,12,5,'#c8912f');x.restore()}
  if(type==='boom'){R(x,-22,-4,44,18,5,'#8a4a2a');R(x,-22,0,44,4,0,'#5a2f1a');for(let i=0;i<3;i++){const k=-14+i*14;x.save();x.translate(k,-4);x.rotate((i-1)*.22);R(x,-5,-22+kick*8,10,22,3,['#e5533d','#3f9b4f','#8a4fd0'][i]);x.fillStyle='#ffd24a';x.beginPath();x.moveTo(-6,-22+kick*8);x.lineTo(0,-34+kick*8);x.lineTo(6,-22+kick*8);x.fill();x.restore()}if(Math.sin(t*9)>.3)E(x,16,-20,3,3,'#fff2a0')}}
function drawFoe(x,f,t){
  const d=f.dir<0?-1:1,w=Math.sin(f.walk*9);
  if(f.type==='bird'){E(x,0,34,12,5,'rgba(20,30,10,.25)');x.save();x.scale(d,1);const flap=Math.sin(t*16+f.id)*13;E(x,-2,-flap*.5-4,8,11+Math.abs(flap)*.4,'#2b2b3a',-.5);E(x,0,0,15,9,'#1d1d28');E(x,13,-5,8,8,'#1d1d28');E(x,15,-7,2.4,2.4,'#fff');x.fillStyle='#ffb02e';x.beginPath();x.moveTo(19,-6);x.lineTo(29,-3);x.lineTo(19,-1);x.fill();x.fillStyle='#1d1d28';x.beginPath();x.moveTo(-12,0);x.lineTo(-27,-6);x.lineTo(-27,7);x.fill();E(x,1,-flap*.35,9,5+Math.abs(flap)*.3,'#3a3a52',.3);x.restore();return}
  E(x,2,17,f.r*1.15,f.r*.45,'rgba(20,30,10,.3)');x.save();x.scale(d,1);x.translate(0,-Math.abs(w)*2.5);
  const legs=(c,wd,xs,len)=>xs.forEach((k,i)=>L(x,c,wd,k,2,k+(i%2?w:-w)*6,len));
  if(f.type==='goat'){legs('#5a4a3c',5,[-13,-6,7,13],17);E(x,-1,-4,21,13,'#efe6d6');E(x,-9,-7,9,7,'#8a6a4a');E(x,19,-14,10,9,'#efe6d6');E(x,27,-10,6,5,'#d8c8b0');E(x,21,-16,2,2,'#1a1008');L(x,'#7a6a55',4,16,-21,9,-30);L(x,'#7a6a55',4,20,-22,16,-32);E(x,11,-13,7,3,'#c9b89c',.6);L(x,'#efe6d6',5,-21,-8,-26,-16)}
  if(f.type==='monkey'){L(x,'#6b4a32',5,-10,0,-24,-4,-27,-18,-19,-22);legs('#6b4a32',6,[-8,8],16);E(x,0,-4,13,14,'#8a6040');E(x,2,0,7,8,'#d8b08a');L(x,'#8a6040',6,4,-8,17,2+w*5);E(x,7,-21,11,11,'#8a6040');E(x,10,-19,7,7,'#e8c49c');E(x,0,-24,5,5,'#d8a878');E(x,9,-21,1.8,1.8,'#1a1008');E(x,15,-21,1.8,1.8,'#1a1008')}
  if(f.type==='boar'){legs('#2f2320',7,[-17,-7,8,17],19);E(x,-2,-6,28,19,'#5a4038');for(let i=-18;i<14;i+=6)L(x,'#2f2320',3,i,-22,i+3,-29);E(x,23,-5,15,13,'#4a332c');E(x,36,0,7,7,'#c88a7a');L(x,'#fff4d8',4,28,4,36,8,40,-1);E(x,27,-11,2.4,2.4,'#ff6a4a');E(x,17,-18,5,8,'#3a2822',-.4)}
  if(f.type==='thief'){legs('#1f1a26',8,[-7,7],20);R(x,-15,-24,30,30,10,'#46394f');E(x,-17,-12,15,17,'#b08a52');L(x,'#7a5a30',3,-22,-27,-12,-25);E(x,2,-33,12,12,'#c98b62');R(x,-10,-37,25,8,3,'#1f1a26');E(x,8,-33,2,2,'#fff');E(x,2,-44,14,7,'#e5533d');L(x,'#c98b62',6,8,-14,20,-6)}
  x.restore()}

/* ---------- ground painted once per map ---------- */
let map,ground=document.createElement('canvas'),blocked=new Set(),paths=[];
const key=(c,r)=>c+','+r;
function buildMap(m){
  map=m;ground.width=WW;ground.height=WH;const x=ground.getContext('2d'),r=seeded(m.seed),rr=(a,b)=>a+r()*(b-a);blocked=new Set();
  paths=m.paths.map(p=>p.map(([c,q])=>({x:(c+.5)*T,y:(q+.5)*T})));
  for(const p of m.paths)for(let i=1;i<p.length;i++){let[a,b]=p[i-1];const[c,d]=p[i];blocked.add(key(a,b));while(a!==c||b!==d){a+=Math.sign(c-a);b+=Math.sign(d-b);blocked.add(key(a,b))}}
  for(let c=0;c<COLS;c++)for(let q=0;q<ROWS;q++){x.fillStyle=(c+q)%2?'#7cba4a':'#76b345';x.fillRect(c*T,q*T,T,T)}
  for(let i=0;i<2600;i++){const px=rr(0,WW),py=rr(0,WH);L(x,r()<.5?'#5f9c38':'#93ce5c',2,px,py,px+rr(-3,3),py-rr(4,9))}
  for(const p of paths){const pl=p.flatMap(a=>[a.x,a.y]);L(x,'#8a6436',66,...pl);L(x,'#c8a06a',56,...pl);L(x,'#d6b27e',30,...pl)}
  for(let i=0;i<900;i++){const p=paths[(r()*paths.length)|0],k=(r()*(p.length-1))|0,t=r(),a=p[k],b=p[k+1];E(x,a.x+(b.x-a.x)*t+rr(-22,22),a.y+(b.y-a.y)*t+rr(-22,22),rr(1.5,4),rr(1,3),r()<.5?'#a57c4a':'#e8cc9c')}
  // the farm: crop beds and house
  for(const[c,q]of[[13,7],[14,7],[15,7],[13,8],[14,8],[15,8],[15,5],[15,6],[14,6],[14,5]])blocked.add(key(c,q));
  for(const[c,q,kind]of[[13,7,0],[14,7,1],[15,7,0],[13,8,1],[14,8,0],[15,8,2],[15,6,2]]){R(x,c*T+4,q*T+4,T-8,T-8,10,'#8a5a34');for(let i=0;i<4;i++){L(x,'#6f4526',8,c*T+10,q*T+16+i*16,c*T+70,q*T+16+i*16);for(let k=0;k<5;k++){const px=c*T+16+k*13,py=q*T+14+i*16;if(kind===0){L(x,'#c99a20',3,px,py+6,px,py-6);E(x,px,py-8,3,6,'#ffd24a')}else if(kind===1){E(x,px,py,7,6,'#4f9a3a');E(x,px,py-1,4,3,'#8fd05c')}else{E(x,px,py,6,6,'#3f8a30');E(x,px+1,py,3.5,3.5,'#e5533d')}}}}
  const hx=15*T+40,hy=5*T+30;E(x,hx+6,hy+34,48,16,'rgba(20,30,10,.3)');R(x,hx-34,hy-12,68,46,4,'#e8c99a');x.fillStyle='#b5502f';x.beginPath();x.moveTo(hx-44,hy-10);x.lineTo(hx,hy-44);x.lineTo(hx+44,hy-10);x.fill();R(x,hx-9,hy+8,18,26,3,'#6b4426');R(x,hx+14,hy-2,14,14,2,'#7fd0e8');
  // fence around the beds
  for(let px=13*T;px<=WW;px+=20){R(x,px-3,9*T-4,6,18,2,'#d8b98a')}L(x,'#d8b98a',4,13*T,9*T+2,WW,9*T+2);
  // trees, rocks, pond and flowers on a few empty tiles
  const free=[];for(let c=0;c<COLS;c++)for(let q=0;q<ROWS;q++)if(!blocked.has(key(c,q)))free.push([c,q]);
  let placed=0;while(placed<13&&free.length){const[c,q]=free.splice((r()*free.length)|0,1)[0];blocked.add(key(c,q));const px=(c+.5)*T,py=(q+.5)*T;
    if(placed===0){E(x,px,py,36,28,'#c9b080');E(x,px,py,30,22,'#4aa7c9');E(x,px-7,py-6,14,8,'#7fcbe0')}else if(placed<4){E(x,px+4,py+12,24,11,'rgba(20,30,10,.25)');E(x,px,py+4,24,18,'#8f948c');E(x,px-7,py-3,11,8,'#b4b9b0')}
    else{E(x,px+9,py+20,32,14,'rgba(20,30,10,.3)');R(x,px-5,py,10,24,3,'#7a5030');for(const[dx,dy,s,cl]of[[0,-12,28,'#2f7d3a'],[-17,0,19,'#388c42'],[17,-2,20,'#3f9a48'],[2,-22,18,'#56ad52']])E(x,px+dx,py+dy,s,s*.9,cl);if(map.seed===11)for(let i=0;i<6;i++)E(x,px+rr(-22,22),py+rr(-26,6),4,4,'#ff9a2e')}placed++}
  for(let i=0;i<70;i++){const px=rr(0,WW),py=rr(0,WH);if(!blocked.has(key(px/T|0,py/T|0)))for(let k=0;k<3;k++){const fx=px+rr(-9,9),fy=py+rr(-7,7);E(x,fx,fy,3,3,['#fff','#ffd24a','#ff8fb0'][i%3]);E(x,fx,fy,1,1,'#a06a10')}}
}

/* ---------- game ---------- */
let state='menu',mi=0,gold=0,lives=20,wave=0,towers=[],foes=[],shots=[],parts=[],queue=[],time=0,speed=1,paused=false,pick=null,sel=null,hover=null,drumCd=0,stun=0,shake=0,msg=null,nid=1,stars={},active=false;
try{stars=JSON.parse(localStorage.getItem('farmdefender')||'{}')}catch(e){}
function say(t,c='#fff4d8',d=1.8){msg={t,c,d}}
function waveList(n){const q=[],add=(type,count,gap)=>{for(let i=0;i<count;i++)q.push({type,gap})},night=mi===2;
  add('goat',4+n,.85);if(n>=2)add('monkey',Math.round(n*.9),.55);if(n>=3)add('bird',Math.round(n*(night?1.3:1)),.6);if(n>=5)add('boar',Math.floor((n-3)/2)+(night?1:0),1.6);
  if(n%3===0)q.sort(()=>Math.random()-.5);if(n===map.waves){add('thief',mi+1,3.5)}return q}
function startGame(i){audio();mi=i;buildMap(MAPS[i]);state='play';gold=map.gold;lives=20;wave=0;towers=[];foes=[];shots=[];parts=[];queue=[];speed=1;paused=false;pick='sling';sel=null;drumCd=0;stun=0;active=false;
  $('menu').style.display=$('end').style.display='none';say('Place your defenders, then start the wave','#ffd24a',4);ui();resize()}
function nextWave(){if(state!=='play'||queue.length||wave>=map.waves)return;audio();if(foes.length){const b=15+wave*2;gold+=b;say(`Called early  +${b}`,'#ffd24a')}else say(wave+1===map.waves?'Final wave! Watch for the thief':`Wave ${wave+1}`,'#fff4d8');
  wave++;queue=waveList(wave);active=true;sfx('wave');queue.t=0;time=0;spawnT=.3;ui()}
let spawnT=0;
function spawn(type){const F=FOE[type],n=wave-1,hp=F.hp*(1+.2*n+.024*n*n)*[1,1.35,1.35][mi],f={id:nid++,type,hp,max:hp,r:F.r,walk:rnd(0,9),slow:1,slowT:0,dir:1,prog:0};
  if(F.air){const s=Math.random();f.x=s<.6?-30:rnd(T*2,WW*.6);f.y=s<.6?rnd(40,WH-40):(Math.random()<.5?-30:WH+30);f.tx=FARM.x+rnd(-60,60);f.ty=FARM.y+rnd(-40,90)}
  else{f.path=paths[(Math.random()*paths.length)|0];f.x=f.path[0].x;f.y=f.path[0].y+rnd(-9,9);f.i=1;f.off=rnd(-12,12)}foes.push(f)}
function drum(){if(state!=='play'||drumCd>0||!foes.length)return;drumCd=35;stun=3;shake=1;sfx('drum');say('BOOM! Everyone freezes','#ffd24a');for(const f of foes){f.hp-=25+wave*5;burst(f.x,f.y,'#ffd24a',5)}}
function burst(x,y,c,n,v=160){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(30,v);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,t:rnd(.25,.7),c,r:rnd(2,4.5)})}}
function stats(t){const d=DEF[t.type],m=[1,1.75,2.9][t.lv-1];return{range:d.range*(1+(t.lv-1)*.12),dmg:d.dmg*m,rate:d.rate*(1-(t.lv-1)*.08),splash:d.splash?d.splash*(1+(t.lv-1)*.15):0,slow:d.slow?d.slow-(t.lv-1)*.08:0}}
const upCost=t=>Math.round(DEF[t.type].cost*(t.lv===1?.9:1.6)),refund=t=>Math.round(t.spent*.7);
const canHit=(d,f)=>FOE[f.type].air?d.air:d.ground;
function place(c,q,type){const d=DEF[type];if(state!=='play'||c<0||q<0||c>=COLS||q>=ROWS||blocked.has(key(c,q))||towers.some(t=>t.c===c&&t.q===q)||gold<d.cost)return false;
  gold-=d.cost;towers.push({type,c,q,x:(c+.5)*T,y:(q+.5)*T,lv:1,cd:0,aim:0,kick:0,spent:d.cost});burst((c+.5)*T,(q+.5)*T+16,'#c8a06a',14,100);sfx('place');ui();return true}
function upgrade(t){if(t.lv>=3||gold<upCost(t))return false;gold-=upCost(t);t.spent+=upCost(t);t.lv++;burst(t.x,t.y,'#ffd24a',18);sfx('place');ui();return true}
function sell(t){gold+=refund(t);towers.splice(towers.indexOf(t),1);sel=null;sfx('coin');ui()}
function hurt(f,dmg){f.hp-=dmg}
function update(dt){
  if(state!=='play')return;time+=dt;drumCd=Math.max(0,drumCd-dt);stun=Math.max(0,stun-dt);shake=Math.max(0,shake-dt*1.4);if(msg&&(msg.d-=dt)<0)msg=null;
  if(queue.length){spawnT-=dt;if(spawnT<=0){const n=queue.shift();spawn(n.type);spawnT=n.gap*Math.max(.55,1-wave*.025)}}
  for(const f of foes){const F=FOE[f.type];if((f.slowT-=dt)<=0)f.slow=1;const s=stun>0?0:F.spd*f.slow*dt;f.walk+=s/60;
    let tx,ty;if(F.air){tx=f.tx;ty=f.ty}else{const p=f.path[f.i];tx=p.x+f.off;ty=p.y+f.off*.5}
    const dx=tx-f.x,dy=ty-f.y,d=Math.hypot(dx,dy);if(Math.abs(dx)>1)f.dir=Math.sign(dx);
    if(d<=s+1){if(F.air||++f.i>=f.path.length){f.leak=true}}else{f.x+=dx/d*s;f.y+=dy/d*s;f.prog+=s}}
  for(const t of towers){const d=DEF[t.type],s=stats(t);t.cd-=dt;t.kick=Math.max(0,t.kick-dt*5);
    const inR=foes.filter(f=>f.hp>0&&canHit(d,f)&&dist(t,f)<=s.range);if(!inR.length)continue;
    // aim at whoever is closest to the crops
    const target=inR.reduce((a,b)=>Math.hypot(a.x-FARM.x,a.y-FARM.y)<Math.hypot(b.x-FARM.x,b.y-FARM.y)?a:b);t.aim=Math.atan2(target.y-t.y,target.x-t.x);
    if(t.cd>0)continue;t.cd=s.rate;t.kick=1;sfx(t.type);
    if(t.type==='sling')shots.push({x:t.x+Math.cos(t.aim)*20,y:t.y-24,f:target,v:620,dmg:s.dmg,kind:'stone'});
    else if(t.type==='boom')shots.push({x:t.x,y:t.y-30,f:target,v:330,dmg:s.dmg,splash:s.splash,kind:'rocket',air:d.air,ground:d.ground});
    else if(t.type==='dog'){hurt(target,s.dmg);burst(target.x,target.y-6,'#fff',4,90)}
    else{for(const f of inR){hurt(f,s.dmg);f.slow=s.slow;f.slowT=1.1;if(t.type==='water')burst(f.x,f.y-8,'#9fe3ff',3,60)}if(t.type==='crow')parts.push({ring:true,x:t.x,y:t.y,t:.45,max:s.range})}}
  for(const p of shots){const f=p.f,dx=f.x-p.x,dy=f.y-8-p.y,d=Math.hypot(dx,dy),s=p.v*dt;p.a=Math.atan2(dy,dx);
    if(d<=s+8){p.done=true;if(p.splash){for(const o of foes)if(Math.hypot(o.x-f.x,o.y-f.y)<p.splash)hurt(o,p.dmg);burst(f.x,f.y,'#ffd24a',16,240);burst(f.x,f.y,'#e5533d',12,190);burst(f.x,f.y,'#8a4fd0',8,160);parts.push({ring:true,x:f.x,y:f.y,t:.3,max:p.splash,c:'255,210,74'});shake=Math.max(shake,.25)}else{hurt(f,p.dmg);burst(f.x,f.y-8,'#e8d9b8',3,70)}}
    else{p.x+=dx/d*s;p.y+=dy/d*s;if(p.splash)parts.push({x:p.x,y:p.y,vx:rnd(-20,20),vy:rnd(-20,20),t:.25,c:'#ffb02e',r:3})}}
  shots=shots.filter(p=>!p.done);
  for(const f of foes){const F=FOE[f.type];if(f.hp<=0&&!f.gone){f.gone=true;gold+=F.gold;burst(f.x,f.y,F.air?'#2b2b3a':'#e8d9b8',12);parts.push({txt:'+'+F.gold,x:f.x,y:f.y-20,vx:0,vy:-40,t:.8});sfx('coin')}
    else if(f.leak&&!f.gone){f.gone=true;lives-=F.bite;shake=.6;sfx('leak');burst(f.x,f.y,'#ffd24a',14);parts.push({txt:'−'+F.bite,x:f.x,y:f.y-20,vx:0,vy:-40,t:1,c:'#ff7a66'})}}
  foes=foes.filter(f=>!f.gone);
  for(const p of parts){p.t-=dt;if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.txt)p.vy+=260*dt}}parts=parts.filter(p=>p.t>0);
  if(lives<=0){lives=0;finish(false)}
  else if(active&&!queue.length&&!foes.length){active=false;const b=25+wave*5;gold+=b;if(wave>=map.waves)finish(true);else say(`Wave cleared  +${b}`,'#b6f29a')}
  ui()
}
function finish(won){state='over';const s=won?(lives>=18?3:lives>=10?2:1):0;if(s>(stars[mi]||0)){stars[mi]=s;try{localStorage.setItem('farmdefender',JSON.stringify(stars))}catch(e){}}
  $('eTitle').textContent=won?'Harvest saved! '+'★'.repeat(s)+'☆'.repeat(3-s):'The raiders got your crops';
  $('eText').textContent=won?`You held ${map.name} with ${lives} of 20 crops left.`:`You reached wave ${wave} of ${map.waves}. Try a sprinkler on a corner, and upgrade before buying more.`;
  $('eNext').textContent=won&&mi<2?'Next farm':'Play again';$('eNext').onclick=()=>startGame(won&&mi<2?mi+1:mi);setTimeout(()=>{if(state!=='over')return;$('end').style.display='flex';$('eNext').focus()},700);ui()}

/* ---------- interface ---------- */
let cache='';
function ui(){
  const k=[state,gold,lives,wave,queue.length>0,foes.length>0,Math.ceil(drumCd),speed,paused,pick,sel&&towers.indexOf(sel),sel&&sel.lv].join();if(k===cache||!map)return;cache=k;
  $('sLives').textContent='🌾 '+lives;$('sGold').textContent='🪙 '+gold;$('sWave').textContent=`Wave ${wave}/${map.waves}`;
  const w=$('bWave');w.disabled=state!=='play'||queue.length>0||wave>=map.waves;w.textContent=wave===0?'Start wave':foes.length&&!queue.length?`Call early +${15+wave*2}`:'Next wave';
  $('bDrum').disabled=drumCd>0||!foes.length;$('bDrum').textContent=drumCd>0?`🥁 ${Math.ceil(drumCd)}s`:'🥁 Drum';$('bSpeed').textContent=speed+'×';$('bPause').textContent=paused?'▶':'⏸';
  document.querySelectorAll('.tw').forEach(b=>{b.classList.toggle('on',b.dataset.t===pick);b.classList.toggle('poor',gold<DEF[b.dataset.t].cost)});
  const info=$('info');if(sel){const d=DEF[sel.type];info.style.display='flex';info.classList.toggle('top',sel.q>6);info.innerHTML=`<span>${d.name} · level ${sel.lv}</span>`;
    const u=document.createElement('button');u.className='go';u.textContent=sel.lv<3?`Upgrade ${upCost(sel)}`:'Max level';u.disabled=sel.lv>=3||gold<upCost(sel);u.onpointerdown=e=>{e.preventDefault();upgrade(sel)};
    const s=document.createElement('button');s.className='hot';s.textContent=`Sell +${refund(sel)}`;s.onpointerdown=e=>{e.preventDefault();sell(sel)};info.append(u,s)}else info.style.display='none'}
function choose(t){pick=t;sel=null;say(`${DEF[t].name}: ${DEF[t].desc}`,'#fff4d8',2.6);ui()}
KEYS.forEach((k,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');b.className='tw';b.dataset.t=k;c.width=c.height=88;const x=c.getContext('2d');x.translate(44,56);x.scale(1.1,1.1);drawDefender(x,k,1,0,0,.4);
  b.append(c);b.insertAdjacentHTML('beforeend',`<span>${DEF[k].name}</span><small>${DEF[k].cost}</small>`);b.onclick=()=>choose(k);b.title=DEF[k].desc;$('shop').append(b)});
$('bWave').onclick=nextWave;$('bDrum').onclick=drum;$('bSpeed').onclick=()=>{speed=speed%3+1;ui()};$('bPause').onclick=()=>{paused=!paused;ui()};$('bMenu').onclick=$('eMenu').onclick=menu;
function menu(){state='menu';$('end').style.display='none';$('menu').style.display='flex';sel=null;maps();ui()}
function maps(){const box=$('maps');box.innerHTML='';MAPS.forEach((m,i)=>{const locked=i>0&&!stars[i-1],b=document.createElement('button'),c=document.createElement('canvas');b.className='map';c.width=288;c.height=180;
  buildMap(m);const x=c.getContext('2d');x.drawImage(ground,0,0,288,180);if(m.night){x.fillStyle='rgba(20,30,90,.45)';x.fillRect(0,0,288,180)}
  b.disabled=locked;b.append(c,m.name);const s=document.createElement('small');s.textContent=locked?'🔒 Win the farm before':stars[i]?'★'.repeat(stars[i])+'☆'.repeat(3-stars[i]):m.note;b.append(s);b.onclick=()=>startGame(i);box.append(b)})}

/* ---------- input ---------- */
const cv=$('c'),g=cv.getContext('2d');let S=1,ox=0,oy=0,DPR=1;
function resize(){const r=$('stage').getBoundingClientRect();DPR=Math.min(devicePixelRatio||1,2);cv.width=r.width*DPR;cv.height=r.height*DPR;S=Math.min(r.width/WW,r.height/WH);ox=(r.width-WW*S)/2;oy=(r.height-WH*S)/2}
new ResizeObserver(resize).observe($('stage'));
const cell=e=>{const r=cv.getBoundingClientRect();return{c:Math.floor((e.clientX-r.left-ox)/S/T),q:Math.floor((e.clientY-r.top-oy)/S/T),touch:e.pointerType==='touch'}};
cv.addEventListener('pointermove',e=>hover=cell(e));cv.addEventListener('pointerleave',()=>hover=null);
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;audio();const h=cell(e);const t=towers.find(t=>t.c===h.c&&t.q===h.q);
  if(e.button===2){pick=null;sel=null}else if(t){sel=sel===t?null:t;if(sel)pick=null}else if(sel){sel=null}else if(pick){if(!place(h.c,h.q,pick))say(gold<DEF[pick].cost?'Not enough coins':'You cannot build there','#ff9a86',1.2)}ui()});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='m')muted=!muted;if(state!=='play')return;if('12345'.includes(k)&&k)choose(KEYS[+k-1]);if(k===' '){e.preventDefault();nextWave()}if(k==='d')drum();if(k==='f'){speed=speed%3+1}if(k==='p')paused=!paused;if(k==='escape'){pick=null;sel=null}ui()});
addEventListener('blur',()=>{if(state==='play'){paused=true;ui()}});

/* ---------- render ---------- */
let clock=0;
function text(s,x,y,size,c){g.font=`900 ${size}px ui-rounded,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.2;g.strokeStyle='#2a1c12';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function ring(x,y,r,ok=true){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=ok?'rgba(255,255,255,.14)':'rgba(229,83,61,.22)';g.fill();g.setLineDash([10,8]);g.lineWidth=3;g.strokeStyle=ok?'#fff4d8':'#ff7a66';g.stroke();g.setLineDash([])}
function draw(){
  g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle='#3c6b33';g.fillRect(0,0,cv.width,cv.height);if(!map)return;
  g.translate(ox+(shake?rnd(-5,5)*shake:0),oy+(shake?rnd(-5,5)*shake:0));g.scale(S,S);g.drawImage(ground,0,0);
  if(pick&&state==='play')for(let c=0;c<COLS;c++)for(let q=0;q<ROWS;q++)if(!blocked.has(key(c,q))&&!towers.some(t=>t.c===c&&t.q===q)){g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=2;g.strokeRect(c*T+6,q*T+6,T-12,T-12)}
  if(sel)ring(sel.x,sel.y,stats(sel).range);
  if(hover&&pick&&!sel&&!hover.touch&&hover.c>=0&&hover.q>=0&&hover.c<COLS&&hover.q<ROWS){const x=(hover.c+.5)*T,y=(hover.q+.5)*T,ok=!blocked.has(key(hover.c,hover.q))&&!towers.some(t=>t.c===hover.c&&t.q===hover.q);ring(x,y,DEF[pick].range,ok);if(ok){g.save();g.globalAlpha=.65;g.translate(x,y);drawDefender(g,pick,1,0,0,clock);g.restore()}}
  // draw from back to front
  const list=[...towers.map(t=>({y:t.y,f:()=>{g.save();g.translate(t.x,t.y);drawDefender(g,t.type,t.lv,t.aim,t.kick,clock);g.restore();for(let i=0;i<t.lv;i++)E(g,t.x-10+i*10,t.y+31,3.5,3.5,'#ffd24a')}})),
    ...foes.filter(f=>!FOE[f.type].air).map(f=>({y:f.y,f:()=>{g.save();g.translate(f.x,f.y);drawFoe(g,f,clock);g.restore()}}))].sort((a,b)=>a.y-b.y);
  list.forEach(o=>o.f());
  for(const f of foes)if(FOE[f.type].air){g.save();g.translate(f.x,f.y-22);drawFoe(g,f,clock);g.restore()}
  for(const f of foes){const up=FOE[f.type].air?48:f.type==='thief'?62:42;if(f.hp<f.max){R(g,f.x-22,f.y-up,44,7,3,'#2a1c12');R(g,f.x-21,f.y-up+1,42*clamp(f.hp/f.max,0,1),5,2,f.hp/f.max>.5?'#7ddc5a':f.hp/f.max>.25?'#ffc53d':'#e5533d')}if(f.slow<1)E(g,f.x+24,f.y-up+3,4,6,'#9fe3ff')}
  for(const p of shots){g.save();g.translate(p.x,p.y);g.rotate(p.a||0);if(p.kind==='stone'){E(g,0,0,6,5,'#5a5a62');L(g,'rgba(255,255,255,.5)',3,-16,0,-7,0)}else{R(g,-10,-4,18,8,3,'#e5533d');E(g,-13,0,6,4,'#ffd24a')}g.restore()}
  for(const p of parts){if(p.ring){g.beginPath();g.arc(p.x,p.y,p.max*(1-p.t/(p.c?.3:.45))+8,0,TAU);g.lineWidth=5;g.strokeStyle=`rgba(${p.c||'200,170,255'},${p.t*1.8})`;g.stroke()}else{g.globalAlpha=Math.min(1,p.t*3);if(p.txt)text(p.txt,p.x,p.y,22,p.c||'#ffd24a');else E(g,p.x,p.y,p.r,p.r,p.c);g.globalAlpha=1}}
  // the day passes as the waves go by
  const day=map.night?1:wave/map.waves;g.fillStyle=map.night?'rgba(20,28,100,.34)':`rgba(255,120,40,${Math.max(0,day-.4)*.28})`;g.fillRect(0,0,WW,WH);
  if(map.night)for(const[x,y]of[[FARM.x,FARM.y],...towers.map(t=>[t.x,t.y])]){const l=g.createRadialGradient(x,y,4,x,y,110);l.addColorStop(0,'rgba(255,200,110,.22)');l.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=l;g.fillRect(x-110,y-110,220,220)}
  if(stun>0){g.fillStyle=`rgba(255,220,120,${.1+Math.sin(clock*20)*.05})`;g.fillRect(0,0,WW,WH)}
  if(msg&&state==='play'){g.globalAlpha=Math.min(1,msg.d*2.5);text(msg.t,WW/2,44,msg.t.length>40?28:36,msg.c);g.globalAlpha=1}
  if(paused&&state==='play')text('PAUSED',WW/2,WH/2,90,'#fff4d8')
}
maps();buildMap(MAPS[0]);ui();resize();
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!window.HOLD){clock+=paused?0:dt;if(!paused)for(let i=0;i<speed;i++)update(dt);if(state!=='menu')draw()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__fd={step(n,dt=1/30){for(let i=0;i<n;i++){update(dt);clock+=dt}},draw,place,upgrade,nextWave,drum,DEF,stats,unlock(){stars={0:1,1:1,2:1};maps()},get s(){return{state,gold,lives,wave,towers,foes,queue:queue.length,blocked,paths,drumCd,waves:map.waves}}};

/* ---------- portal: its mute button; Esc closes the game from the farm map (in play, Esc clears the selection) ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
