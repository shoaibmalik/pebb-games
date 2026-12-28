// Kite Fight (ages 12+). Brought in as written; the only change is the portal hookup
// (mute button, Esc to stop) at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const cv=$('c'),g=cv.getContext('2d');
let W=1200,H=720,S=1,DPR=1,bg,roofs;

/* ---------- kite designs ---------- */
const DESIGNS=[
 {name:'Rose',cost:0,c:['#ff4f8b','#ffd23d'],p:'split'},
 {name:'Meadow',cost:150,c:['#12a66a','#fff3dc'],p:'quarters'},
 {name:'Sky',cost:350,c:['#2f6fe0','#ffffff'],p:'stripes'},
 {name:'Midnight',cost:600,c:['#2b1a55','#ffc23d'],p:'moon'},
 {name:'Royal',cost:1000,c:['#c8102e','#ffcf4d'],p:'sun'}];
function paintKite(x,d,s){        // diamond patang, centred on 0,0
  const path=()=>{x.beginPath();x.moveTo(0,-s*1.1);x.quadraticCurveTo(s*.55,-s*.6,s,0);x.lineTo(0,s);x.lineTo(-s,0);x.quadraticCurveTo(-s*.55,-s*.6,0,-s*1.1);x.closePath()};
  x.save();path();x.fillStyle=d.c[0];x.fill();x.clip();x.fillStyle=d.c[1];
  if(d.p==='split')x.fillRect(0,-s*1.2,s*1.2,s*2.4);
  if(d.p==='quarters'){x.fillRect(-s,-s*1.2,s,s*1.2);x.fillRect(0,0,s,s)}
  if(d.p==='stripes')for(let i=-1;i<2;i++)x.fillRect(-s,i*s*.6-s*.12,s*2,s*.24);
  if(d.p==='moon'){x.beginPath();x.arc(0,-s*.1,s*.42,0,TAU);x.fill();x.fillStyle=d.c[0];x.beginPath();x.arc(s*.17,-s*.2,s*.36,0,TAU);x.fill()}
  if(d.p==='sun'){for(let i=0;i<12;i++){x.beginPath();x.moveTo(0,-s*.1);x.arc(0,-s*.1,s*.7,i*TAU/12,i*TAU/12+.22);x.fill()}x.beginPath();x.arc(0,-s*.1,s*.24,0,TAU);x.fill()}
  x.restore();
  path();x.lineWidth=Math.max(1.5,s*.055);x.strokeStyle='#24103a';x.stroke();
  x.beginPath();x.moveTo(0,-s*1.1);x.lineTo(0,s);x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.75,s,0);x.lineWidth=Math.max(1,s*.035);x.stroke();
  x.beginPath();x.moveTo(0,s*.82);x.lineTo(s*.34,s*1.34);x.lineTo(-s*.34,s*1.34);x.closePath();x.fillStyle=d.c[1];x.fill();x.stroke()}

/* ---------- sound ---------- */
let ac,noise,windGain,zing,zingGain,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=noise;src.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=380;windGain=ac.createGain();windGain.gain.value=0;src.connect(f).connect(windGain).connect(ac.destination);src.start();
  zing=ac.createOscillator();zing.type='triangle';zing.frequency.value=900;zingGain=ac.createGain();zingGain.gain.value=0;zing.connect(zingGain).connect(ac.destination);zing.start()}
function tone(f,to,d,type='sine',v=.15,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function hiss(d,v,freq,when=0){if(!ac||muted)return;const t=ac.currentTime+when,s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(v,t+d*.15);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(a).connect(ac.destination);s.start(t);s.stop(t+d+.02)}
const sfx={snap(){hiss(.18,.5,3200);tone(1400,200,.2,'square',.1)},cheer(){hiss(1.2,.22,900);for(let i=0;i<6;i++)tone(120,55,.18,'sine',.35,i*.17+(i%2)*.04)},lose(){[392,311,262].forEach((f,i)=>tone(f,f*.97,.3,'triangle',.18,i*.18))},coin(){tone(990,1320,.1,'square',.06);tone(1480,1480,.12,'square',.06,.08)}};

/* ---------- scenery, drawn once per size ---------- */
function layer(){const c=document.createElement('canvas');c.width=Math.ceil(W*S*DPR);c.height=Math.ceil(H*S*DPR);const x=c.getContext('2d');x.scale(S*DPR,S*DPR);return[c,x]}
function makeScenery(){
  let x;[bg,x]=layer();
  const sky=x.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#2f2a6b');sky.addColorStop(.35,'#8a4f96');sky.addColorStop(.62,'#f2806a');sky.addColorStop(.82,'#ffc77e');x.fillStyle=sky;x.fillRect(0,0,W,H);
  const sx=W*.74,sy=H*.6,halo=x.createRadialGradient(sx,sy,20,sx,sy,280);halo.addColorStop(0,'rgba(255,240,190,.9)');halo.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=halo;x.fillRect(0,0,W,H);x.fillStyle='#fff0c0';x.beginPath();x.arc(sx,sy,54,0,TAU);x.fill();
  // far hills and two ranks of city
  x.fillStyle='#b9658a';x.beginPath();x.moveTo(0,H);for(let i=0;i<=W+80;i+=80)x.lineTo(i,H*.69+Math.sin(i*.006)*30+Math.sin(i*.017)*12);x.lineTo(W,H);x.fill();
  const city=(base,col,win,scale)=>{let px=-20;while(px<W){const w=rnd(50,110)*scale,h=rnd(40,130)*scale;x.fillStyle=col;x.fillRect(px,base-h,w,H-base+h);
    if(Math.random()<.2){x.beginPath();x.arc(px+w/2,base-h,w*.3,Math.PI,0);x.fill();x.fillRect(px+w/2-1.5,base-h-w*.3-14,3,14)}
    else if(Math.random()<.15){x.fillRect(px+w*.4,base-h-70*scale,w*.14,70*scale);x.beginPath();x.arc(px+w*.47,base-h-70*scale,w*.1,0,TAU);x.fill()}
    else if(Math.random()<.4){x.fillRect(px+w*.55,base-h-18*scale,w*.3,18*scale)}
    x.fillStyle=win;for(let yy=base-h+12;yy<base+40;yy+=24*scale)for(let xx=px+9;xx<px+w-12;xx+=20*scale)if(Math.random()<.35)x.fillRect(xx,yy,7*scale,10*scale);
    px+=w+rnd(-4,8)}};
  city(H*.77,'#83487c','rgba(255,214,150,.55)',.75);city(H*.84,'#572f62','rgba(255,205,120,.8)',1);
  [roofs,x]=layer();
  let px=-10;const cols=['#c9685a','#3f8f8a','#d99a52','#7d5a9e','#b84a62'];let i=0;
  while(px<W){const w=rnd(150,240),top=H-rnd(62,96),c=cols[i++%5];x.fillStyle=c;x.fillRect(px,top,w,H-top);
    x.fillStyle='rgba(36,16,58,.28)';x.fillRect(px,top+16,w,H-top);x.fillStyle='#fbe6c8';x.fillRect(px-3,top-6,w+6,9);
    for(let k=px+10;k<px+w-8;k+=22){x.fillStyle=c;x.fillRect(k,top-20,9,14);x.fillStyle='#fbe6c8';x.fillRect(k-2,top-23,13,4)}
    for(let k=px+22;k<px+w-36;k+=52){x.fillStyle='#ffd98a';x.fillRect(k,top+30,22,28);x.fillStyle='#24103a';x.fillRect(k+10,top+30,2,28)}
    if(i%2){x.fillStyle='#2f6f9e';x.fillRect(px+w-44,top-44,30,30);x.fillStyle='#24103a';x.fillRect(px+w-44,top-34,30,3)}
    px+=w}
}
function resize(){DPR=Math.min(devicePixelRatio||1,2);S=Math.min(innerWidth/700,innerHeight/720);W=innerWidth/S;H=innerHeight/S;cv.width=innerWidth*DPR;cv.height=innerHeight*DPR;makeScenery()}
addEventListener('resize',()=>{resize();if(me){me.ax=W*.5;me.ay=H-84;rivals.forEach(r=>{r.ax=W*r.fx;r.ay=H-80})}});

/* ---------- game state ---------- */
let state='menu',paused=false,T=0,wind=30,windTo=30,windT=0,me,rivals=[],drifting=[],parts=[],banner=null,coins=0,owned=[0],design=0,lives=3,cuts=0,run=0,level=1,spawnT=0,best=0,respawn=0,shake=0,combo=0;
try{const s=JSON.parse(localStorage.getItem('kitefight')||'{}');coins=s.coins|0;owned=s.owned||[0];design=s.design|0;best=s.best|0}catch(e){}
function save(){try{localStorage.setItem('kitefight',JSON.stringify({coins,owned,design,best}))}catch(e){}}
const RIVALS=[
 {name:'Tommy',d:{c:['#ffb020','#2f6fe0'],p:'quarters'},skill:.2,aggro:.3,speed:.75,shirt:'#2f6fe0'},
 {name:'Mia',d:{c:['#9c4fd6','#ffd23d'],p:'stripes'},skill:.45,aggro:.55,speed:.9,shirt:'#c2408a'},
 {name:'Big Bruno',d:{c:['#e8424a','#24103a'],p:'split'},skill:.35,aggro:.95,speed:.85,shirt:'#b3362f',fav:'pull'},
 {name:'Aiko',d:{c:['#16b3a0','#fff3dc'],p:'moon'},skill:.65,aggro:.6,speed:1.05,shirt:'#0e8c7c'},
 {name:'Master Karim',d:{c:['#f4f1ea','#c8102e'],p:'sun'},skill:.85,aggro:.75,speed:1,shirt:'#e8e2d4'}];
const MULT={pull:{steady:2.3,pull:1,loose:.45},steady:{loose:1.9,steady:1,pull:.55},loose:{pull:2.3,loose:.8,steady:.5}};
const MCOL={pull:'#ff6b72',steady:'#ffd23d',loose:'#4fe8cf'};
function kite(ax,ay,x,y,d){return{ax,ay,x,y,vx:0,vy:0,d,hp:100,mode:'steady',tail:Array.from({length:14},()=>({x,y})),ang:0,safe:2.2,touch:null}}
function spawnRival(){const used=rivals.map(r=>r.info.name),pool=RIVALS.slice(0,Math.min(RIVALS.length,1+level)).filter(r=>!used.includes(r.name));if(!pool.length)return;
  const info=pick(pool),spots=[.1,.9,.26,.74].filter(f=>!rivals.some(r=>r.fx===f)),fx=pick(spots),k=kite(W*fx,H-80,W*fx,H*.6,info.d);
  Object.assign(k,{info,fx,tx:rnd(W*.1,W*.9),ty:rnd(90,H*.4),think:0,hunt:false,grip:1});rivals.push(k)}
function newMine(){me=kite(W*.5,H-84,W*.5,H*.62,DESIGNS[design]);me.grip=100;me.tired=false;input.tx=W*.5;input.ty=H*.3}
function start(){audio();state='play';paused=false;lives=3;cuts=0;run=0;level=1;combo=0;rivals=[];drifting=[];parts=[];spawnT=1;respawn=0;newMine();spawnRival();
  $('menu').style.display=$('over').style.display='none';document.querySelectorAll('.touch').forEach(b=>b.style.display=matchMedia('(pointer:coarse)').matches?'grid':'none');say('Cross their string!','#ffc23d')}
function end(){state='over';const rec=cuts>best;if(rec)best=cuts;save();$('result').innerHTML=`You cut <b>${cuts}</b> kite${cuts===1?'':'s'} and collected <b>${run}</b> coins.<br>${rec?'A new best!':'Best: '+best+' cuts'}`;$('over').style.display='flex';document.querySelectorAll('.touch').forEach(b=>b.style.display='none');setTimeout(()=>$('again').focus(),50)}
function say(text,color,size=54){banner={text,color,size,t:1.5}}
function earn(n){coins+=n;run+=n}
function sparks(x,y,color,n,v=220){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(30,v);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.25,.8),color,r:rnd(1.5,3.5)})}}

/* ---------- strings ---------- */
function ctrl(k){const sag=k.mode==='pull'?14:k.mode==='loose'?130:60;return{x:(k.ax+k.x)/2+wind*(sag/60),y:(k.ay+k.y)/2+sag}}
function pts(k){const c=ctrl(k),a=[],ey=k.y+22;for(let i=0;i<=16;i++){const t=i/16,u=1-t;a.push({x:u*u*k.ax+2*u*t*c.x+t*t*k.x,y:u*u*(k.ay-34)+2*u*t*c.y+t*t*ey})}return a}
function cross(a,b){for(let i=0;i<16;i++)for(let j=0;j<16;j++){const p=a[i],p2=a[i+1],q=b[j],q2=b[j+1],rx=p2.x-p.x,ry=p2.y-p.y,sx=q2.x-q.x,sy=q2.y-q.y,den=rx*sy-ry*sx;if(!den)continue;
  const t=((q.x-p.x)*sy-(q.y-p.y)*sx)/den,u=((q.x-p.x)*ry-(q.y-p.y)*rx)/den;if(t>=0&&t<=1&&u>=0&&u<=1){const x=p.x+rx*t,y=p.y+ry*t;if(y<H-140)return{x,y}}}return null}

/* ---------- movement ---------- */
function fly(k,tx,ty,speed,dt){
  const max=(k.mode==='pull'?460:k.mode==='loose'?170:290)*speed;
  let dx=tx-k.x,dy=ty-k.y;const d=Math.hypot(dx,dy)||1,v=Math.min(max,d*3.2);
  let gx=dx/d*v+wind*(k.mode==='loose'?3:1),gy=dy/d*v+(k.mode==='loose'?38:k.mode==='pull'?-30:0);
  const a=Math.min(1,dt*(k.mode==='pull'?6:3.2));k.vx+=(gx-k.vx)*a;k.vy+=(gy-k.vy)*a;
  k.x=clamp(k.x+k.vx*dt,36,W-36);k.y=clamp(k.y+(k.vy+Math.sin(T*5+k.ax)*9)*dt,54,H*.68);
  k.ang+=(clamp(k.vx/520,-.7,.7)+Math.sin(T*3+k.ax)*.06-k.ang)*Math.min(1,dt*8);
  k.safe=Math.max(0,k.safe-dt);tail(k,dt)}
function tail(k,dt){const s=30;let px=k.x-Math.sin(k.ang)*s*1.3,py=k.y+Math.cos(k.ang)*s*1.3;k.tail[0].x=px;k.tail[0].y=py;
  for(let i=1;i<k.tail.length;i++){const p=k.tail[i],q=k.tail[i-1];p.x+=(wind*1.5+Math.sin(T*9-i*.8)*26)*dt;p.y+=60*dt;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||1;if(d>8){p.x=q.x+dx/d*8;p.y=q.y+dy/d*8}}}
function release(k){drifting.push({x:k.x,y:k.y,vx:wind*2+rnd(-30,30),vy:-20,ang:k.ang,d:k.d,tail:k.tail,t:0,rival:k!==me})}
function cutRival(r){rivals.splice(rivals.indexOf(r),1);release(r);cuts++;combo++;const prize=40+Math.round(r.info.skill*60)+(combo-1)*15;earn(prize);say('CUT LOOSE!','#ffc23d',92);parts.push({txt:`+${prize}`+(combo>1?`  streak ×${combo}`:''),x:r.x,y:r.y,vx:0,vy:-50,t:1.3});sparks(r.x,r.y,'#ffd23d',40,340);sfx.snap();sfx.cheer();
  const nl=1+(cuts/2|0);if(nl>level){level=nl;setTimeout(()=>state==='play'&&say('Level '+level,'#7ff0dc'),1300)}spawnT=1.6}
function cutMe(){release(me);me.gone=true;lives--;combo=0;shake=1;say(lives?'Your string is cut!':'Cut!','#ff8a90');sparks(me.x,me.y,'#ff6b72',30);sfx.snap();sfx.lose();respawn=2}

/* ---------- input ---------- */
const input={tx:600,ty:200,pull:false,loose:false,keys:{},mouseP:false,mouseL:false,tP:false,tL:false,drag:null};
function world(e){return{x:e.clientX/S,y:e.clientY/S}}
cv.addEventListener('pointerdown',e=>{audio();const p=world(e);if(e.pointerType==='mouse'){input.tx=p.x;input.ty=p.y;if(e.button===2)input.mouseL=true;else input.mouseP=true}else{input.drag=e.pointerId;input.tx=p.x;input.ty=p.y-60}});
addEventListener('pointermove',e=>{const p=world(e);if(e.pointerType==='mouse'){input.tx=p.x;input.ty=p.y}else if(e.pointerId===input.drag){input.tx=p.x;input.ty=p.y-60}});
for(const ev of['pointerup','pointercancel'])addEventListener(ev,e=>{if(e.pointerType==='mouse'){if(e.button===2)input.mouseL=false;else input.mouseP=false}if(e.pointerId===input.drag)input.drag=null});
addEventListener('contextmenu',e=>e.preventDefault());
for(const[id,k]of[['bPull','tP'],['bLoose','tL']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();input[k]=true;b.setPointerCapture(e.pointerId)});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>input[k]=false)}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();input.keys[k]=true;if(state==='play'&&(k===' '||k.startsWith('arrow')))e.preventDefault();if(k==='m')muted=!muted;if(k==='p'&&state==='play')paused=!paused});
addEventListener('keyup',e=>input.keys[e.key.toLowerCase()]=false);
addEventListener('blur',()=>{input.keys={};input.mouseP=input.mouseL=input.tP=input.tL=false;if(state==='play')paused=true});addEventListener('focus',()=>paused=false);

/* ---------- update ---------- */
function update(dt){
  T+=dt;windT-=dt;if(windT<0){windT=rnd(3,7);windTo=rnd(20,75)*(Math.random()<.5?-1:1)*(state==='menu'?.6:1)}wind+=(windTo-wind)*dt*.7;
  shake=Math.max(0,shake-dt*3);if(banner&&(banner.t-=dt)<0)banner=null;
  for(const p of parts){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.txt)p.vy+=300*dt}parts=parts.filter(p=>p.t>0);
  for(const k of drifting){k.t+=dt;k.vx+=(wind*2.4-k.vx)*dt;k.vy+=(42-k.vy)*dt*.8;k.x+=k.vx*dt+Math.sin(k.t*3)*40*dt;k.y+=k.vy*dt;k.ang=Math.sin(k.t*2.6)*.9;tail(k,dt);
    if(k.rival&&!k.got&&state==='play'&&!me.gone&&k.t>.5&&Math.hypot(k.x-me.x,k.y-me.y)<52){k.got=true;earn(30);sfx.coin();sparks(k.x,k.y,'#7ff0dc',18);parts.push({txt:'Caught it! +30',x:k.x,y:k.y,vx:0,vy:-50,t:1.2})}}
  drifting=drifting.filter(k=>!k.got&&k.y<H-90&&k.x>-80&&k.x<W+80);
  if(state!=='play'){if(zingGain)zingGain.gain.value=0;return}
  if(respawn>0){respawn-=dt;if(respawn<=0){if(lives>0){newMine();say(lives+(lives===1?' kite left':' kites left'),'#fff3dc')}else{end();return}}}
  /* player */
  let rubbing=false;
  if(!me.gone){
    const k=input.keys,ax=(k.arrowright||k.d?1:0)-(k.arrowleft||k.a?1:0),ay=(k.arrowdown||k.s?1:0)-(k.arrowup||k.w?1:0);
    if(ax||ay){input.tx=clamp(me.x+ax*150,0,W);input.ty=clamp(me.y+ay*150,0,H)}
    const wantP=input.mouseP||input.tP||k[' '],wantL=input.mouseL||input.tL||k.shift||k.z;
    if(me.grip<=0)me.tired=true;if(me.grip>35)me.tired=false;
    me.mode=wantL?'loose':wantP&&!me.tired?'pull':'steady';
    me.grip=clamp(me.grip+(me.mode==='pull'?-30:24)*dt,0,100);
    fly(me,input.tx,input.ty,1,dt)}
  /* rivals */
  spawnT-=dt;const want=Math.min(3,1+(level>1)+(level>3));if(spawnT<=0&&rivals.length<want){spawnRival();spawnT=3}
  for(const r of rivals){const I=r.info;r.think-=dt;
    if(r.think<=0){r.think=lerp(1.0,.28,I.skill)+rnd(0,.25);
      r.hunt=!me.gone&&me.safe<=0&&r.safe<=0&&Math.random()<I.aggro;
      if(r.touch&&!me.gone){const counter={pull:'loose',steady:'pull',loose:'steady'}[me.mode];r.mode=Math.random()<I.skill*.8?counter:(I.fav&&Math.random()<.6?I.fav:pick(['pull','steady','loose']))}
      else r.mode=Math.random()<.12?'loose':'steady';
      if(r.hunt){const t=rnd(.45,.75);r.tx=lerp(me.ax,me.x,t)+(r.fx<.5?1:-1)*rnd(60,190);r.ty=lerp(me.ay,me.y,t)-rnd(60,170)}
      else if(Math.random()<.45){r.tx=rnd(60,W-60);r.ty=rnd(80,H*.45)}}
    fly(r,r.tx,r.ty,I.speed*(.8+Math.min(level,6)*.04),dt)}
  /* where strings touch */
  if(!me.gone){const mine=pts(me);
    for(const r of[...rivals]){const hit=me.safe<=0&&r.safe<=0?cross(mine,pts(r)):null;
      if(hit&&!r.touch)r.think=Math.min(r.think,lerp(.7,.22,r.info.skill));     // reaction time
      r.touch=hit;
      if(!hit){r.hp=Math.min(100,r.hp+8*dt);continue}
      rubbing=true;r.hp-=16*MULT[me.mode][r.mode]*dt;me.hp-=10*MULT[r.mode][me.mode]*(.75+Math.min(level,6)*.07)*dt;
      if(Math.random()<dt*40)sparks(hit.x,hit.y,MCOL[MULT[me.mode][r.mode]>=1?me.mode:r.mode],1,120);
      if(r.hp<=0){cutRival(r);continue}
      if(me.hp<=0){cutMe();break}}
    if(!rubbing)me.hp=Math.min(100,me.hp+9*dt)}
  if(zingGain){zingGain.gain.value=rubbing&&!muted&&!paused?.045:0;zing.frequency.value=me.mode==='pull'?1300+Math.random()*200:me.mode==='loose'?620:900+Math.random()*80;windGain.gain.value=muted||paused?0:.05+Math.abs(wind)*.0011}
}

/* ---------- drawing ---------- */
function text(s,x,y,size,color,align='center'){g.font=`900 ${size}px ui-rounded,system-ui,sans-serif`;g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.18;g.strokeStyle='#24103a';g.strokeText(s,x,y);g.fillStyle=color;g.fillText(s,x,y)}
function bar(x,y,w,v,color){g.fillStyle='rgba(36,16,58,.8)';g.beginPath();g.roundRect(x-2,y-2,w+4,11,6);g.fill();if(v>0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,Math.max(7,w*v),7,4);g.fill()}}
function cloud(x,y,s,a){g.fillStyle=`rgba(255,214,196,${a})`;g.beginPath();for(const[dx,dy,r]of[[0,0,30],[34,-12,38],[74,0,28],[36,8,40]])g.ellipse(x+dx*s,y+dy*s,r*s,r*s*.62,0,0,TAU);g.fill()}
let clouds=Array.from({length:7},()=>({x:rnd(0,1600),y:rnd(50,320),s:rnd(.6,1.5),a:rnd(.14,.34)}));
function string(k){const p=pts(k);g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.lineWidth=2.6;g.strokeStyle='rgba(36,16,58,.55)';g.stroke();g.lineWidth=1.2;g.strokeStyle=k.mode==='pull'?'#ffd0d3':'#fff3dc';g.stroke()}
function drawKite(k,size){const t=k.tail;g.lineCap='round';for(let i=1;i<t.length;i++){g.strokeStyle=k.d.c[i%2];g.lineWidth=7*(1-i/t.length)+2;g.beginPath();g.moveTo(t[i-1].x,t[i-1].y);g.lineTo(t[i].x,t[i].y);g.stroke()}
  g.save();g.translate(k.x,k.y);g.rotate(k.ang);g.shadowColor='rgba(36,16,58,.35)';g.shadowBlur=12;g.shadowOffsetY=6;paintKite(g,k.d,size);g.restore()}
function flyer(x,y,shirt,toX,toY,mode){const a=Math.atan2(toY-(y-34),toX-x),lean=mode==='pull'?-Math.sign(toX-x||1)*5:0;
  g.strokeStyle='#24103a';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(x-8,y);g.lineTo(x-2+lean*.3,y-22);g.lineTo(x+8,y);g.stroke();
  g.strokeStyle=shirt;g.lineWidth=17;g.beginPath();g.moveTo(x+lean*.3,y-22);g.lineTo(x+lean,y-46);g.stroke();
  g.fillStyle='#c68a66';g.beginPath();g.arc(x+lean*1.2,y-62,10,0,TAU);g.fill();g.fillStyle='#24140f';g.beginPath();g.arc(x+lean*1.2,y-66,10,Math.PI,0);g.fill();
  g.strokeStyle=shirt;g.lineWidth=6;g.beginPath();g.moveTo(x+lean,y-42);g.lineTo(x+Math.cos(a)*16,y-34+Math.sin(a)*8);g.stroke();
  g.fillStyle='#ffd23d';g.beginPath();g.arc(x+Math.cos(a)*18,y-34+Math.sin(a)*9,7,0,TAU);g.fill();g.fillStyle='#e8424a';g.fillRect(x+Math.cos(a)*18-9,y-36+Math.sin(a)*9,18,4)}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(S*DPR,0,0,S*DPR,0,0);
  if(shake)g.translate(rnd(-6,6)*shake,rnd(-6,6)*shake);
  for(const c of clouds){c.x+=wind*.0025*c.s;if(c.x>W+120)c.x=-150;if(c.x<-160)c.x=W+100;cloud(c.x,c.y,c.s,c.a)}
  // distant festival kites
  for(let i=0;i<6;i++){g.save();g.translate((i*W/5.3+70+Math.sin(T*.4+i)*40)%W,H*.45+Math.sin(T*.7+i*2)*36+(i%3)*30);g.rotate(Math.sin(T+i)*.25);g.globalAlpha=.55;paintKite(g,DESIGNS[i%5],8);g.restore()}
  g.save();g.setTransform(S*DPR,0,0,S*DPR,0,0);g.drawImage(roofs,0,0,W,H);g.restore();
  // bunting that shows the wind
  for(let i=0;i<W/34;i++){const x=i*34,y=H-34+Math.sin(i*.55)*7,f=clamp(wind/75,-1,1);g.fillStyle=['#e8424a','#ffc23d','#0e9c8c','#2f6fe0','#fff3dc'][i%5];g.beginPath();g.moveTo(x,y);g.lineTo(x+18,y);g.lineTo(x+9+f*14+Math.sin(T*8+i)*3,y+18-Math.abs(f)*5);g.fill()}
  const playing=state==='play';
  if(playing){
    for(const r of rivals){flyer(r.ax,r.ay,r.info.shirt,r.x,r.y,r.mode);string(r)}
    if(!me.gone){flyer(me.ax,me.ay,'#0e9c8c',me.x,me.y,me.mode);string(me)}
  }
  for(const k of drifting)drawKite(k,24);
  if(playing){
    for(const r of rivals){g.globalAlpha=r.safe>0?.6:1;drawKite(r,29);g.globalAlpha=1;text(r.info.name,r.x,r.y-54,15,'#fff3dc');if(r.hp<99.5)bar(r.x-30,r.y-42,60,r.hp/100,'#ff6b72')}
    if(!me.gone){g.globalAlpha=me.safe>0?.65+Math.sin(T*14)*.25:1;drawKite(me,34);g.globalAlpha=1;text('YOU',me.x,me.y-60,15,'#7ff0dc');if(me.hp<99.5)bar(me.x-34,me.y-48,68,me.hp/100,'#4fe8cf')}
    // the duel read-out at each crossing
    for(const r of rivals)if(r.touch&&!me.gone){const{x,y}=r.touch,m=MULT[me.mode][r.mode],o=MULT[r.mode][me.mode],col=m>o?'#7dff9a':m<o?'#ff6b72':'#ffd23d';
      const gr=g.createRadialGradient(x,y,2,x,y,34);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,34+Math.sin(T*30)*4,0,TAU);g.fill();
      text(m>o?'Winning!':m<o?'Change move!':'Even',x,y-40,19,col);text(`${r.info.name}: ${r.mode.toUpperCase()}`,x,y+40,15,MCOL[r.mode])}
  }
  for(const p of parts){g.globalAlpha=Math.min(1,p.t*2);if(p.txt)text(p.txt,p.x,p.y,24,'#ffd23d');else{g.fillStyle=p.color;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill()}g.globalAlpha=1}
  if(playing){
    const narrow=W<900;
    g.fillStyle='rgba(36,16,58,.78)';g.beginPath();g.roundRect(12,12,narrow?148:190,66,16);g.roundRect(W-(narrow?160:202),12,narrow?148:190,66,16);g.fill();
    text(`Cuts ${cuts}`,26,32,22,'#ffc23d','left');text(`Coins ${run}  ·  Lv ${level}`,26,60,15,'#fff3dc','left');
    for(let i=0;i<3;i++){g.save();g.translate(W-(narrow?132:166)+i*(narrow?44:56),40);g.globalAlpha=i<lives?1:.2;paintKite(g,DESIGNS[design],15);g.restore()}g.globalAlpha=1;
    const my=narrow?96:26;text(me.mode.toUpperCase(),W/2,my,28,MCOL[me.mode]);bar(W/2-75,my+22,150,me.grip/100,me.tired?'#8a7f99':'#ff6b72');text(me.tired?'arms tired':'grip',W/2,my+44,13,'#fff3dc');
    const wy=my+66;text(wind>0?'wind ▶'+(Math.abs(wind)>50?'▶':''):(Math.abs(wind)>50?'◀':'')+'◀ wind',W/2,wy,14,'#cfd6ff');
    if(paused)text('Paused',W/2,H/2,60,'#fff3dc')}
  if(banner){const k=1+Math.max(0,banner.t-1.25)*2;g.globalAlpha=Math.min(1,banner.t*2.5);text(banner.text,W/2,H*.36,Math.min(banner.size,W/9)*k,banner.color);g.globalAlpha=1}
  if(state==='menu'){for(let i=0;i<2;i++){const k=demo[i];fly(k,W*(.16+i*.68)+Math.sin(T*.7+i*3)*90,H*.24+Math.sin(T*1.1+i)*80,.6,1/60);string(k);drawKite(k,34)}}
}
/* ---------- shop ---------- */
function shop(){const box=$('shop');box.innerHTML='';DESIGNS.forEach((d,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');c.width=88;c.height=104;const x=c.getContext('2d');x.translate(44,44);paintKite(x,d,34);
  b.className=i===design?'on':'';b.append(c,document.createTextNode(owned.includes(i)?d.name:`${d.cost} coins`));b.setAttribute('aria-label',d.name+(owned.includes(i)?'':`, costs ${d.cost} coins`));
  b.onclick=()=>{if(!owned.includes(i)){if(coins<d.cost){b.lastChild.textContent=`need ${d.cost-coins} more`;return}coins-=d.cost;owned.push(i);audio();sfx.coin()}design=i;save();shop()};box.append(b)});
  const n=document.createElement('p');n.style.cssText='width:100%';n.textContent=`Your coins: ${coins}  ·  Best: ${best} cuts`;box.append(n)}
$('go').onclick=$('again').onclick=start;$('home').onclick=()=>{state='menu';$('over').style.display='none';$('menu').style.display='flex';drifting=[];parts=[];banner=null;shop()};
resize();shop();
const demo=[kite(W*.12,H-80,W*.2,H*.3,DESIGNS[0]),kite(W*.88,H-80,W*.8,H*.3,DESIGNS[4])];
let last=performance.now();
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;if(!window.HOLD){if(!paused)update(dt);draw()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__kf={step(n,dt=1/60){for(let i=0;i<n;i++)update(dt)},draw,input,pts,cross,get s(){return{state,me,rivals,cuts,lives,level,run,drifting}}};

/* ---------- portal: its mute button, and Esc to stop ---------- */
connectPortal((m) => { muted = m; });
