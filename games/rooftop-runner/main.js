// Rooftop Runner (ages 12+). Brought in as written; changes: mixed English names for the runners and
// levels, three more levels (Harbour Morning, Festival Night, Sunrise Sprint), and the Pebblish kit (loading, how to
// play, saved progress, pause, music and sound switches, results) at the end.
import { createKit } from '../_shared/kit';
import meta from './game.json';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2,pick=a=>a[Math.random()*a.length|0];
const LEVELS=[
 {name:'Old Town',note:'Golden evening',len:600,v0:330,v1:440,sky:['#3b6fc4','#f2a65e','#ffd990'],far:'#b9708a',mid:'#8a4a70',orb:'#fff0a8',walls:['#c96f4a','#d99a5b','#b5583f','#e0b070'],gap:[80,190],night:false},
 {name:'Harbour Morning',note:'Bright and breezy',len:720,v0:350,v1:460,sky:['#4f9be0','#9fd3ef','#fff1c9'],far:'#7aa3b8',mid:'#56798f',orb:'#fffbe0',walls:['#d9895a','#5f9aa8','#e3b46a','#b8664e'],gap:[90,205],night:false},
 {name:'Market Lights',note:'Dusk, wider lanes',len:850,v0:370,v1:490,sky:['#1c1d55','#6a3d86','#e8786a'],far:'#4a2f6b',mid:'#2f2152',orb:'#ffe2c0',walls:['#8d4a63','#6e5a8c','#a85e52','#4f6c8a'],gap:[100,230],night:true},
 {name:'Monsoon Night',note:'Rain, fast and slippery',len:1100,v0:410,v1:545,sky:['#070d24','#17294a','#3a5672'],far:'#132443',mid:'#0d1a33',orb:'#dbe8ff',walls:['#3f5470','#55406a','#38605c','#5f4650'],gap:[120,260],night:true,rain:true},
 {name:'Festival Night',note:'Fast, with fireworks',len:1350,v0:430,v1:575,sky:['#0b0a2e','#3a1d63','#b14a7a'],far:'#2c1a52',mid:'#1c1238',orb:'#ffd9f0',walls:['#7a3f6b','#3f5c8a','#8a4a3a','#2f6a64'],gap:[125,270],night:true},
 {name:'Sunrise Sprint',note:'The longest chase',len:1600,v0:450,v1:600,sky:['#2b3f8f','#e7837a','#ffd59a'],far:'#a0607e',mid:'#6d3a68',orb:'#fff4c2',walls:['#b5583f','#5f9aa8','#d99a5b','#6e5a8c'],gap:[130,275],night:false},
 {name:'Endless',note:'How far can you go?',len:Infinity,v0:350,v1:600,sky:['#1f4f9a','#e0698a','#ffc27a'],far:'#8e4f82',mid:'#5c3166',orb:'#fff0b8',walls:['#c96f4a','#6e5a8c','#38807a','#d99a5b'],gap:[90,240],night:true}];
const WHO=[{name:'Max',top:'#1d9e8f',leg:'#f4ead2',hair:'#2a1c18',girl:false},{name:'Aisha',top:'#e8486a',leg:'#4b3a8c',hair:'#241610',girl:true}];
const cv=$('c'),g=cv.getContext('2d');let VW,VH,DPR,S,W;const H=720;
function resize(){DPR=Math.min(devicePixelRatio||1,2);VW=innerWidth;VH=innerHeight;cv.width=VW*DPR;cv.height=VH*DPR;cv.style.width=VW+'px';cv.style.height=VH+'px';S=Math.min(VH/H,VW/780);W=VW/S}
addEventListener('resize',resize);resize();

let L,li=0,wi=0,state='menu',paused=false,T=0,camX=0,camY=0,roofs=[],coins=[],items=[],fx=[],P,msg={t:0},shake=0,endT=0,score=0,got=0,musicOn=true,sfxOn=true,dist=0,gen;
const ENDLESS=LEVELS.length-1,stars=n=>kit.mission(n)?.stars||0,best=n=>kit.mission(n)?.best||0;
const say=(t,c='#fff6e4',d=1.2)=>msg={t:d,text:t,c};
const speed=()=>{const k=L.len===Infinity?Math.min(1,dist/1500):dist/L.len;return L.v0+(L.v1-L.v0)*clamp(k,0,1)};

/* ---------- building the city ---------- */
function facade(w,col,seed){const c=document.createElement('canvas'),h=520;c.width=Math.ceil(w);c.height=h;const x=c.getContext('2d');let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle=col;x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.12)';for(let y=14;y<h;y+=14)for(let bx=(y/14%2)*18;bx<w;bx+=36){x.fillRect(bx,y,34,2);x.fillRect(bx,y-12,2,12)}
  const lit=L.night?.55:.2;for(let y=56;y<h-60;y+=104)for(let bx=26;bx<w-62;bx+=92){const on=r()<lit;x.fillStyle='rgba(40,20,30,.55)';x.beginPath();x.roundRect(bx-5,y-5,52,70,[24,24,3,3]);x.fill();
    x.fillStyle=on?'#ffd36b':pick(['#2d5f73','#35506a','#3f7a6a']);x.beginPath();x.roundRect(bx,y,42,60,[20,20,1,1]);x.fill();x.strokeStyle='rgba(30,15,20,.7)';x.lineWidth=3;x.beginPath();x.moveTo(bx+21,y);x.lineTo(bx+21,y+60);x.moveTo(bx,y+30);x.lineTo(bx+42,y+30);x.stroke();
    if(r()<.3){x.fillStyle=pick(['#e8486a','#1d9e8f','#f0a63a']);x.fillRect(bx-8,y+60,58,7);for(let i=0;i<7;i++)x.fillRect(bx-6+i*9,y+67,3,14)}}
  x.fillStyle='rgba(255,240,215,.85)';x.fillRect(0,0,w,14);x.fillStyle='rgba(0,0,0,.28)';x.fillRect(0,14,w,7);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,0,6,h);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(w-10,0,10,h);return c}
function addRoof(x,y,w,plain){const r={x,y,w,img:facade(w,pick(L.walls),1+(Math.random()*1e8|0)),obs:[],deco:Math.random()};roofs.push(r);return r}
function extend(){while(gen.x<camX+W+900){const v=speed(),m=dist+(gen.x-camX)/40;
    if(L.len!==Infinity&&m>L.len+6){if(!gen.final){addRoof(gen.x+90,gen.y,2600,true);gen.x+=2700;gen.final=true}else{addRoof(gen.x,gen.y,900,true);gen.x+=900}continue}
    const gap=clamp(rnd(L.gap[0],L.gap[1]),0,v*.52),ny=clamp(gen.y+rnd(-85,100),420,590),up=gen.y-ny,w=rnd(800,1550),x=gen.x+gap-(up>50?20:0),r=addRoof(x,ny,w);
    // obstacles spaced so each can be cleared before the next
    let ox=x+v*.95;while(ox<x+w-v*.55){const k=pick(['tank','ac','line','ac','tank','dish','line']);const o={k,x:ox,y:ny,w:k==='line'?110:k==='tank'?64:k==='dish'?46:52,h:k==='tank'?76:k==='dish'?52:38,hit:false};r.obs.push(o);
      if(Math.random()<.75){const n=k==='line'?3:5;for(let i=0;i<n;i++){const t=i/(n-1);coins.push(k==='line'?{x:ox+10+t*o.w,y:ny-28}:{x:ox+o.w/2-v*.2+t*v*.4,y:ny-o.h-34-Math.sin(t*Math.PI)*72})}}
      ox+=o.w+v*rnd(.88,1.25)}
    if(!r.obs.length&&Math.random()<.8)for(let i=0;i<6;i++)coins.push({x:x+w*.3+i*44,y:ny-40});
    if(Math.random()<.5)for(let i=1;i<5;i++)coins.push({x:gen.x+(x-gen.x)*i/5,y:Math.min(gen.y,ny)-80-Math.sin(i/5*Math.PI)*60});
    if(Math.random()<.13)items.push({x:x+w*.55,y:ny-150,k:pick(['magnet','shield','heart','magnet','shield'])});
    gen.x=x+w;gen.y=ny}
  roofs=roofs.filter(r=>r.x+r.w>camX-300);coins=coins.filter(c=>c.x>camX-60&&!c.got);items=items.filter(c=>c.x>camX-60&&!c.got)}

function reset(){L=LEVELS[li];roofs=[];coins=[];items=[];fx=[];camX=0;camY=0;dist=0;score=0;got=0;endT=0;gen={x:-200,y:540,final:false};addRoof(-200,540,1400,true);gen.x=1200;
  P={x:200,y:540,vy:0,ground:true,jumps:0,slide:0,hold:false,hearts:3,inv:0,mag:0,shield:false,dead:false,coy:0,buf:0,phase:0,climb:0,caught:false};extend()}
function start(){audio();reset();state='run';paused=false;$('menu').style.display='none';$('hud').style.display='block';if(matchMedia('(pointer:coarse)').matches)$('touch').style.display='flex';say('Catch that kite!','#ffc53d',1.6)}

/* ---------- sound ---------- */
let ac,noise,rainG,beat=0,nextNote=0;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise;s.loop=true;f.type='highpass';f.frequency.value=2500;rainG=ac.createGain();rainG.gain.value=0;s.connect(f).connect(rainG).connect(ac.destination);s.start()}
function tone(f,to,d,type='triangle',v=.1,when=0,mus=false){if(!ac||!(mus?musicOn:sfxOn))return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function music(){if(!ac||!musicOn||state!=='run'||paused){nextNote=0;return}if(!nextNote)nextNote=ac.currentTime+.05;const step=30/(speed()*.3);
  while(nextNote<ac.currentTime+.12){const w=nextNote-ac.currentTime,i=beat++%16;if([0,3,6,8,11,14].includes(i))tone(i%8?150:110,55,.14,'sine',.16,w,true);if(i%4===2)tone(320,200,.06,'square',.035,w,true);
    const tune=[392,0,440,494,0,587,0,494,440,0,392,0,330,0,294,0];if(tune[i])tone(tune[i],tune[i],.13,'triangle',.035,w,true);nextNote+=step}}

/* ---------- play ---------- */
function jump(){if(state!=='run'||paused||P.dead||P.caught)return;P.hold=true;P.buf=.13}
function release(){P.hold=false;if(P.vy<-330)P.vy=-330}
function slide(){if(state!=='run'||paused||P.dead||P.caught)return;if(P.ground){P.slide=.62;tone(240,90,.2,'sawtooth',.06)}else{P.vy=Math.max(P.vy,900);P.slide=.45}}
function dust(x,y,n,c='#e8d9c0'){for(let i=0;i<n;i++)fx.push({x:x+rnd(-12,12),y:y+rnd(-4,2),vx:rnd(-130,40),vy:rnd(-110,-10),t:rnd(.25,.55),l:.55,r:rnd(3,8),c,g:200})}
function hurt(why){if(P.inv>0)return;if(window.LOG)window.LOG.push([why,why==="fall"?null:window.HK,Math.round(P.x),Math.round(P.y),P.ground,P.slide>0,P.jumps,Math.round(P.vy),roofs.filter(r=>r.x+r.w>P.x-500&&r.x<P.x+300).map(r=>[Math.round(r.x-P.x),Math.round(r.w),Math.round(r.y),r.obs.map(o=>o.k+":"+Math.round(o.x-P.x))])]);if(P.shield&&why!=='fall'){P.shield=false;P.inv=1;say('Shield broke!','#7fe9ff');tone(500,200,.25);return}
  P.hearts--;P.inv=1.5;shake=1;tone(180,45,.35,'square',.16);if(P.hearts<=0){P.dead=true;endT=1.4;say(why==='fall'?'Down in the lane!':'Ouch!','#ff8f96',1.4)}else say(why==='fall'?'Missed the roof!':'Ouch!','#ff8f96',.9)}
function finish(win){state='end';$('hud').style.display='none';const endless=li===ENDLESS,st=win?1+(P.hearts>=2?1:0)+(P.hearts>=3?1:0):endless?(dist>=1500?3:dist>=900?2:dist>=400?1:0):0,next=win&&li+1<ENDLESS?li+1:-1;
  kit.results({win:win||endless,mission:L.name,title:win?'🪁 Kite caught!':endless?`${Math.round(dist)} m run`:'The kite got away',score,stars:st,facts:[`${Math.round(dist)} m`,`${got} coins`,`${P.hearts} ❤️ left`],
    again:start,menu:toMenu,next:next<0?undefined:()=>{li=next;start()}})}
function update(dt){T+=dt;msg.t-=dt;shake=Math.max(0,shake-dt*2.5);
  for(let i=fx.length-1;i>=0;i--){const p=fx[i];p.t-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t<=0)fx.splice(i,1)}
  if(state==='menu'){camX+=60*dt;extend();return}
  if(state!=='run')return;
  if(P.dead){endT-=dt;P.vy+=2200*dt;P.y+=P.vy*dt;if(endT<=0)finish(false);return}
  if(P.caught){endT-=dt;P.vy+=2200*dt;P.y+=P.vy*dt;const r=roofs.find(r=>P.x>r.x&&P.x<r.x+r.w);if(r&&P.y>r.y){P.y=r.y;P.vy=0;P.ground=true}if(Math.random()<.4)fx.push({x:P.x+rnd(-200,200),y:P.y-rnd(150,320),vx:rnd(-30,30),vy:rnd(30,90),t:1.2,l:1.2,r:rnd(3,6),c:pick(['#ffc53d','#ee5260','#17a99a','#fff']),g:60});if(endT<=0)finish(true);return}
  const v=P.climb>0?speed()*.35:speed();P.inv-=dt;P.mag-=dt;P.slide-=dt;P.climb-=dt;P.buf-=dt;P.coy-=dt;
  if(P.buf>0){if(P.ground||P.coy>0){P.vy=-830;P.ground=false;P.coy=0;P.jumps=1;P.buf=0;P.slide=0;tone(300,620,.16);dust(P.x,P.y,6)}else if(P.jumps<2){P.vy=-730;P.jumps=2;P.buf=0;P.slide=0;tone(440,880,.16);dust(P.x,P.y,7,'#ffffff')}}
  const px=P.x,py=P.y;P.x+=v*dt;dist+=v*dt/40;P.vy+=2200*dt;P.y+=P.vy*dt;P.phase+=v*dt/46;
  const was=P.ground;P.ground=false;
  for(const r of roofs){if(P.x+14>r.x&&P.x-14<r.x+r.w){
      if(P.vy>=0&&py<=r.y+2&&P.y>=r.y){if(!was&&P.vy>500){dust(P.x,r.y,9);tone(140,70,.09,'sine',.12)}P.y=r.y;P.vy=0;P.ground=true;P.jumps=0}
      else if(P.y>r.y+2&&px+14<=r.x){ // hit the wall of the next building
        if(P.y-r.y<58){P.y=r.y;P.vy=0;P.ground=true;P.jumps=0;P.climb=.22;say('Scramble!','#ffc53d',.6);tone(200,500,.2)}
        else P.x=r.x-15}}}
  if(was&&!P.ground&&P.vy>=0){P.coy=.11;if(!P.jumps)P.jumps=1}
  if(P.ground&&P.slide>0&&Math.random()<.6)dust(P.x-20,P.y,1);
  if(P.y>H+160+camY){hurt('fall');if(!P.dead){const r=roofs.find(r=>r.x>P.x-40)||roofs[roofs.length-1];P.x=r.x+40;P.y=r.y-260;P.vy=0;P.jumps=1;for(const o of r.obs)if(o.x<P.x+v*1.1)o.hit=true}}
  const tall=P.slide>0?36:84;
  for(const r of roofs)for(const o of r.obs){if(o.hit||P.x+12<o.x||P.x-12>o.x+o.w)continue;const top=o.k==='line'?o.y-150:o.y-o.h,bot=o.k==='line'?o.y-50:o.y;
    if(P.y-tall<bot&&P.y>top+6){o.hit=true;window.HK=o.k;hurt("hit");for(let i=0;i<10;i++)fx.push({x:P.x,y:P.y-40,vx:rnd(-200,200),vy:rnd(-260,-40),t:.6,l:.6,r:rnd(3,7),c:o.k==='line'?'#f4ead2':'#c7ccd6',g:700})}}
  const cy=P.y-tall/2;
  for(const c of coins){const d=Math.hypot(c.x-P.x,c.y-cy);if(P.mag>0&&d<230){c.x+=(P.x+v*dt-c.x)*Math.min(1,dt*12);c.y+=(cy-c.y)*Math.min(1,dt*12)}if(!c.got&&d<46){c.got=true;got++;tone(988,1319,.08,'triangle',.07);fx.push({x:c.x,y:c.y,vx:0,vy:-60,t:.3,l:.3,r:10,c:'#fff3b0',g:0})}}
  for(const it of items)if(!it.got&&Math.hypot(it.x-P.x,it.y-cy)<60){it.got=true;if(it.k==='magnet'){P.mag=9;say('Coin magnet!','#ffc53d')}else if(it.k==='shield'){P.shield=true;say('Shield!','#7fe9ff')}else{P.hearts=Math.min(3,P.hearts+1);say('+1 heart','#ff8f96')}[523,784,1046].forEach((f,i)=>tone(f,f,.14,'triangle',.11,i*.07))}
  camX=P.x-Math.min(W*.27,330);camY+=(clamp((P.y-520)*.45,-90,40)-camY)*Math.min(1,dt*4);
  score=Math.round(dist)+got*10;
  if(L.len!==Infinity&&dist>=L.len){P.caught=true;endT=2.2;P.vy=-760;P.ground=false;P.slide=0;say('Got it!','#ffc53d',2.2);[523,659,784,1046].forEach((f,i)=>tone(f,f,.25,'triangle',.13,i*.12))}
  extend()}

/* ---------- drawing ---------- */
function skyline(par,base,col,seed,domes){g.fillStyle=col;const off=camX*par,step=130,first=Math.floor(off/step);
  for(let i=first-1;i<first+W/step+2;i++){const h=Math.abs(Math.sin(i*12.9898+seed)*43758.5453)%1,h2=Math.abs(Math.sin(i*4.1+seed*2)*9631.7)%1,x=i*step-off,w=step+4,top=base-h*120-camY*par;
    g.fillRect(x,top,w,H);
    if(domes&&h2<.22){g.beginPath();g.arc(x+65,top,38,Math.PI,TAU);g.fill();g.fillRect(x+63,top-56,4,20);if(h2<.09){for(const mx of[x+8,x+112]){g.fillRect(mx,top-130,11,135);g.beginPath();g.arc(mx+5.5,top-130,10,Math.PI,TAU);g.fill();g.fillRect(mx-4,top-100,19,5)}}}
    else if(h2>.72){g.fillRect(x+30,top-26,40,26);g.fillRect(x+34,top-34,32,8)}
    if(!domes&&L.night){g.fillStyle='rgba(255,211,107,.55)';for(let k=0;k<5;k++)if((h*97+k*31)%1>.5||(i+k)%3===0)g.fillRect(x+18+(k%3)*36,top+24+(k/3|0)*46,12,18);g.fillStyle=col}}}
function kite(x,y,s,t){g.save();g.translate(x,y);g.rotate(Math.sin(t*2.2)*.22);g.scale(s,s);g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1.5;g.beginPath();g.moveTo(0,20);for(let i=1;i<14;i++)g.lineTo(-i*7+Math.sin(t*5-i*.7)*7,20+i*9);g.stroke();
  const q=(a,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,0);a.forEach(p=>g.lineTo(...p));g.fill()};q([[0,-34],[30,0]],'#ee5260');q([[30,0],[0,26]],'#ffc53d');q([[0,26],[-30,0]],'#17a99a');q([[-30,0],[0,-34]],'#fff6e4');
  g.strokeStyle='#5a2c2c';g.lineWidth=2;g.beginPath();g.moveTo(0,-34);g.lineTo(0,26);g.moveTo(-30,0);g.quadraticCurveTo(0,-20,30,0);g.stroke();g.fillStyle='#ee5260';g.beginPath();g.moveTo(0,24);g.lineTo(-11,38);g.lineTo(11,38);g.fill();g.restore()}
function obstacle(o){const x=o.x,y=o.y;g.save();g.translate(x,y);
  if(o.k==='tank'){g.fillStyle='#4a3a2e';g.fillRect(8,-18,6,18);g.fillRect(o.w-14,-18,6,18);const gr=g.createLinearGradient(0,0,o.w,0);gr.addColorStop(0,'#3b4456');gr.addColorStop(.35,'#8c99b0');gr.addColorStop(1,'#323a4a');g.fillStyle=gr;g.beginPath();g.roundRect(0,-o.h,o.w,o.h-16,9);g.fill();g.fillStyle='rgba(255,255,255,.25)';for(let i=1;i<3;i++)g.fillRect(0,-o.h+i*19,o.w,3);g.fillStyle='#2b3140';g.fillRect(o.w/2-10,-o.h-6,20,7)}
  else if(o.k==='ac'){g.fillStyle='#d8dbe2';g.beginPath();g.roundRect(0,-o.h,o.w,o.h,5);g.fill();g.strokeStyle='#7d8494';g.lineWidth=2;g.beginPath();g.arc(o.w*.64,-o.h/2,13,0,TAU);g.stroke();for(let i=0;i<4;i++){g.beginPath();const a=T*9+i*TAU/4;g.moveTo(o.w*.64,-o.h/2);g.lineTo(o.w*.64+Math.cos(a)*11,-o.h/2+Math.sin(a)*11);g.stroke()}g.fillStyle='#7d8494';for(let i=0;i<4;i++)g.fillRect(6,-o.h+8+i*7,16,3)}
  else if(o.k==='dish'){g.strokeStyle='#8e95a4';g.lineWidth=5;g.beginPath();g.moveTo(o.w/2,0);g.lineTo(o.w/2,-26);g.stroke();g.fillStyle='#e9ebf0';g.beginPath();g.ellipse(o.w/2-4,-33,16,24,-.6,0,TAU);g.fill();g.strokeStyle='#666d7c';g.lineWidth=2.5;g.beginPath();g.moveTo(o.w/2-4,-33);g.lineTo(o.w-2,-46);g.stroke();g.fillStyle='#ee5260';g.beginPath();g.arc(o.w-2,-46,4,0,TAU);g.fill()}
  else{g.fillStyle='#5a4233';g.fillRect(-4,-158,7,158);g.fillRect(o.w-3,-158,7,158);g.strokeStyle='#eee';g.lineWidth=2;g.beginPath();g.moveTo(0,-150);g.quadraticCurveTo(o.w/2,-134,o.w,-150);g.stroke();
    const cols=['#ee5260','#f4ead2','#17a99a','#ffc53d'];for(let i=0;i<4;i++){const cx=5+i*26,ty=-146+Math.sin((i+.5)/4*Math.PI)*8,sw=Math.sin(T*3+i+x)*4;g.fillStyle=cols[(i+(x|0))%4];g.beginPath();g.moveTo(cx,ty);g.lineTo(cx+23,ty);g.lineTo(cx+23+sw,-52-(i%2)*8);g.quadraticCurveTo(cx+11+sw,-44-(i%2)*8,cx+sw,-52-(i%2)*8);g.fill();g.fillStyle='rgba(0,0,0,.15)';g.fillRect(cx,ty,23,6)}}
  g.restore()}
function roofDeco(r){const x=r.x+r.w-90,y=r.y;if(r.deco<.3){g.fillStyle='#a5533c';for(const d of[0,30]){g.beginPath();g.moveTo(x+d,y);g.lineTo(x+d-4,y-20);g.lineTo(x+d+18,y-20);g.lineTo(x+d+14,y);g.fill()}g.fillStyle='#3f9a52';for(const d of[7,37]){g.beginPath();g.arc(x+d,y-28,11,0,TAU);g.arc(x+d+9,y-24,8,0,TAU);g.fill()}}
  else if(r.deco<.5){g.fillStyle='#3a2b38';for(let i=0;i<3;i++){const px=r.x+40+i*26;g.beginPath();g.ellipse(px,y-7,9,6,0,0,TAU);g.arc(px+7,y-13,4,0,TAU);g.fill()}}
  else if(r.deco<.62){g.fillStyle='#8a5a3a';g.fillRect(x,y-22,56,5);g.fillRect(x+3,y-18,4,18);g.fillRect(x+49,y-18,4,18);g.fillStyle='#d9b27a';for(let i=0;i<5;i++)g.fillRect(x+4+i*10,y-25,6,4)}}
function limb(x,y,a,b,l1,l2,w,c){const kx=x+Math.sin(a)*l1,ky=y+Math.cos(a)*l1,fx_=kx+Math.sin(a+b)*l2,fy=ky+Math.cos(a+b)*l2;g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(x,y);g.lineTo(kx,ky);g.lineTo(fx_,fy);g.stroke();return[fx_,fy]}
function runner(){const c=WHO[wi],x=P.x,y=P.y;g.save();g.translate(x,y);if(P.inv>0&&!P.dead&&Math.sin(T*34)>.2)g.globalAlpha=.35;if(P.dead)g.rotate(-1.2);
  const sl=P.slide>0&&P.ground,air=!P.ground,p=P.phase,skin='#c98a62';
  if(P.ground){g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(0,1,26,5,0,0,TAU);g.fill()}
  // slide: body flipped so the head leads, facing the way they run (the head itself is not mirrored)
  if(sl){g.translate(0,-12);g.save();g.scale(-1,1);limb(-4,0,1.45,.1,22,22,10,c.leg);limb(2,2,1.2,.9,22,22,10,c.leg);g.strokeStyle=c.top;g.lineWidth=20;g.lineCap='round';g.beginPath();g.moveTo(-4,0);g.lineTo(-30,-10);g.stroke();limb(-22,-8,-1.9,-.5,16,15,7,skin);g.restore();head(44,-18,c)}
  else{const hipY=-40+(air?0:Math.abs(Math.cos(p))*-4),lean=.2;
    const legs=air?(P.vy<0?[[.9,-1.6],[-.3,-1.1]]:[[.55,-.5],[-.45,-.7]]):[0,1].map(i=>{const q=p+i*Math.PI;return[Math.sin(q)*.95,-.25-Math.max(0,Math.cos(q))*1.45]});
    const arm=i=>air?-2.2+i*.6:Math.sin(p+i*Math.PI+Math.PI)*1.05;
    limb(8,hipY-30,arm(1),1.3,17,16,7,'#a86f4e');
    const[ax,ay]=limb(0,hipY,legs[1][0],legs[1][1],21,21,10,shade(c.leg));g.fillStyle='#3a2418';g.beginPath();g.ellipse(ax+3,ay,8,4.5,0,0,TAU);g.fill();
    const[bx,by]=limb(0,hipY,legs[0][0],legs[0][1],21,21,10,c.leg);g.beginPath();g.ellipse(bx+3,by,8,4.5,0,0,TAU);g.fill();
    // long shirt, with a tail that flaps behind
    const flap=Math.sin(T*14)*4+(air?6:0);g.fillStyle=c.top;g.beginPath();g.moveTo(2,hipY-36);g.lineTo(15,hipY-33);g.lineTo(11,hipY+(c.girl?12:8));g.lineTo(-13-flap,hipY+(c.girl?8:4)-flap*.5);g.lineTo(-6,hipY-33);g.closePath();g.fill();
    g.fillStyle='rgba(255,255,255,.3)';g.fillRect(3,hipY-32,3,18);
    if(c.girl){g.strokeStyle='#ffc53d';g.lineWidth=7;g.beginPath();g.moveTo(10,hipY-32);g.quadraticCurveTo(-8,hipY-26,-32-flap,hipY-34+Math.sin(T*9)*7);g.stroke()}
    limb(4,hipY-29,arm(0),1.3,17,16,7,skin);head(8+lean*6,hipY-47,c)}
  g.restore();g.save();g.translate(x,y-(P.slide>0?22:44));if(P.shield){g.strokeStyle='rgba(127,233,255,.85)';g.lineWidth=4;g.fillStyle='rgba(127,233,255,.14)';g.beginPath();g.arc(0,0,54,0,TAU);g.fill();g.stroke()}
  if(P.mag>0){g.strokeStyle=`rgba(255,197,61,${.3+Math.sin(T*9)*.2})`;g.lineWidth=2;g.beginPath();g.arc(0,0,62+Math.sin(T*6)*5,0,TAU);g.stroke()}g.restore()}
const shade=c=>c==='#f4ead2'?'#cfc4ab':'#372a68';
function head(x,y,c){g.fillStyle='#c98a62';g.beginPath();g.arc(x,y,11.5,0,TAU);g.fill();g.fillStyle=c.hair;g.beginPath();g.arc(x-1,y-2,12,Math.PI*.8,TAU*.98);g.fill();if(c.girl){g.lineWidth=7;g.strokeStyle=c.hair;g.beginPath();g.moveTo(x-9,y);g.quadraticCurveTo(x-22,y+4,x-27,y+14+Math.sin(T*10)*4);g.stroke()}g.fillStyle='#1d1020';g.beginPath();g.arc(x+5,y-1,1.8,0,TAU);g.fill()}
function draw(){const l=L;g.setTransform(DPR,0,0,DPR,0,0);const sky=g.createLinearGradient(0,0,0,VH);sky.addColorStop(0,l.sky[0]);sky.addColorStop(.6,l.sky[1]);sky.addColorStop(1,l.sky[2]);g.fillStyle=sky;g.fillRect(0,0,VW,VH);
  g.setTransform(DPR*S,0,0,DPR*S,0,0);const top=VH/S-H;g.translate(rnd(-8,8)*shake,top+rnd(-8,8)*shake);
  if(l.night){g.fillStyle='#fff';for(let i=0;i<70;i++){const x=(i*197.3-camX*.02)%(W+40),y=(i*71.7)%320-top*.6;g.globalAlpha=.25+.5*Math.abs(Math.sin(T+i));g.fillRect(x<0?x+W+40:x,y,2,2)}g.globalAlpha=1}
  g.save();g.shadowColor=l.orb;g.shadowBlur=50;g.fillStyle=l.orb;g.beginPath();g.arc(W*.78,150-top*.4,l.night?34:52,0,TAU);g.fill();g.restore();
  for(let i=0;i<4;i++){const x=((i*420-camX*.05+T*6)%(W+300)+W+300)%(W+300)-150;kiteSmall(x,120+(i*67)%160-top*.3,['#ee5260','#17a99a','#ffc53d','#fff'][i],i)}
  skyline(.12,430,l.far,3,true);skyline(.3,520,l.mid,8,false);
  g.translate(-camX,-camY);
  for(const r of roofs){if(r.x>camX+W+50)continue;g.drawImage(r.img,r.x,r.y);g.fillStyle='rgba(20,10,30,.4)';g.fillRect(r.x,r.y+520,r.w,200);roofDeco(r);r.obs.forEach(obstacle)}
  for(const c of coins){if(c.x>camX+W+30)continue;const s=Math.abs(Math.cos(T*5+c.x*.02));g.fillStyle='#c98a12';g.beginPath();g.ellipse(c.x,c.y,11*s+2,12,0,0,TAU);g.fill();g.fillStyle='#ffd84a';g.beginPath();g.ellipse(c.x,c.y,8*s+1,9,0,0,TAU);g.fill()}
  for(const it of items){const y=it.y+Math.sin(T*4)*6;g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(it.x,y,20,0,TAU);g.fill();g.font='22px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText({magnet:'🧲',shield:'🛡️',heart:'❤️'}[it.k],it.x,y+1)}
  if(state!=='menu'){const left=l.len===Infinity?900:(l.len-dist)*40,near=clamp(1-left/1800,0,1);
    const kx=P.caught?P.x+30:camX+W*(.86-near*.25)+Math.sin(T*.9)*24,ky=P.caught?P.y-115:(190-top*.3+camY)*(1-near)+(P.y-190)*near+Math.sin(T*1.7)*22;kite(kx,ky,.75+near*.35,T);runner()}
  for(const p of fx){g.globalAlpha=clamp(p.t/p.l*1.6,0,1);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r*(.5+p.t/p.l*.5),0,TAU);g.fill()}g.globalAlpha=1;
  g.setTransform(DPR,0,0,DPR,0,0);
  if(l.rain){g.strokeStyle='rgba(190,215,255,.4)';g.lineWidth=1.3;g.beginPath();for(let i=0;i<170;i++){const x=(i*91.7-T*260+i*i*3.1)%(VW+100),y=(i*53.3+T*900)%(VH+60)-30,xx=x<0?x+VW+100:x;g.moveTo(xx,y);g.lineTo(xx-6,y+22)}g.stroke();if(Math.sin(T*.7)>.995){g.fillStyle='rgba(220,235,255,.35)';g.fillRect(0,0,VW,VH)}}}
function kiteSmall(x,y,c,i){g.save();g.translate(x,y+Math.sin(T+i*2)*14);g.rotate(Math.sin(T*1.3+i)*.3);g.fillStyle=c;g.globalAlpha=.8;g.beginPath();g.moveTo(0,-11);g.lineTo(9,0);g.lineTo(0,9);g.lineTo(-9,0);g.fill();g.restore()}
function hud(){if(state!=='run')return;$('hearts').textContent='❤️'.repeat(P.hearts)+'🖤'.repeat(3-P.hearts);$('score').innerHTML=`🪙 ${got}<small>score ${score}</small>`;
  const d=$('dist');d.firstChild.textContent=L.len===Infinity?`${Math.round(dist)} m · best ${best(L.name)}`:`${Math.max(0,Math.ceil(L.len-dist))} m to the kite`;$('track').style.display=L.len===Infinity?'none':'';$('track').firstChild.style.width=clamp(dist/L.len,0,1)*100+'%';
  const s=$('say');s.textContent=msg.text||'';s.style.opacity=clamp(msg.t*3,0,1);s.style.color=msg.c||'#fff'}

/* ---------- menu and input ---------- */
function choices(){const a=$('levels');a.innerHTML='';LEVELS.forEach((l,i)=>{const locked=i>0&&i<ENDLESS&&!kit.done(LEVELS[i-1].name),b=document.createElement('button');b.className=i===li?'on':'';b.disabled=locked;b.textContent=l.name;const s=document.createElement('small');
    s.textContent=locked?'🔒 Catch the one before':l.len===Infinity?(best(l.name)?`Best ${best(l.name)}`:l.note):stars(l.name)?'★'.repeat(stars(l.name))+'☆'.repeat(3-stars(l.name)):l.note;b.append(s);b.onclick=()=>{li=i;reset();choices()};a.append(b)});
  const w=$('who');w.innerHTML='';WHO.forEach((c,i)=>{const b=document.createElement('button');b.className=i===wi?'on':'';b.textContent=c.name;b.onclick=()=>{wi=i;choices()};w.append(b)})}
function toMenu(){state='menu';paused=false;$('hud').style.display='none';$('menu').style.display='flex';reset();choices();$('go').focus()}
$('go').onclick=()=>kit.play(start);
// Esc and P (pause) and M (mute) are the kit's; Esc on the end screen goes back to the menu
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state!=='run')return;
  if(k===' '||k==='arrowup'||k==='w'){e.preventDefault();if(!e.repeat)jump()}if(k==='arrowdown'||k==='s'){e.preventDefault();if(!e.repeat)slide()}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k===' '||k==='arrowup'||k==='w')release()});
const touches={};
cv.addEventListener('pointerdown',e=>{e.preventDefault();audio();const s=e.clientX<VW/2&&e.pointerType!=='mouse';touches[e.pointerId]={y:e.clientY,s};s?slide():jump()});
cv.addEventListener('pointermove',e=>{const t=touches[e.pointerId];if(t&&!t.s&&e.clientY-t.y>45){t.s=true;slide()}});
for(const ev of['pointerup','pointercancel'])addEventListener(ev,e=>{const t=touches[e.pointerId];if(t&&!t.s)release();delete touches[e.pointerId]});

reset();
let last=performance.now(),acc=0;const DT=1/60;
function loop(now){acc+=Math.min(.1,(now-last)/1000);last=now;if(!window.HOLD){while(acc>=DT){if(!paused)update(DT);acc-=DT}draw();hud();music();if(rainG)rainG.gain.value=L.rain&&state==='run'&&!paused&&sfxOn?.05:0}else acc=0;requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__rr={step(n){for(let i=0;i<n;i++)update(DT)},draw(){draw();hud()},jump,slide,release,unlock(){for(const l of LEVELS.slice(0,ENDLESS))kit.record(l.name,true,1);choices()},choose(i){li=i;reset();choices()},get s(){return{state,P,roofs,coins,dist,score,got,v:speed(),len:L.len}}};

/* ---------- the Pebblish kit ---------- */
var kit=createKit(meta,{
  missions:LEVELS.slice(0,ENDLESS).map(l=>({id:l.name,name:l.name})),
  isPlaying:()=>state==='run',canExit:()=>state==='menu',
  onPause:p=>{paused=p},onRestart:start,onQuit:toMenu,
  onAudio:a=>{musicOn=a.music;sfxOn=a.sfx},
  legacy(){const o=JSON.parse(localStorage.getItem('rooftop')||'null');if(!o)return;const m={};for(const l of LEVELS)if(o.done?.[l.name]||o.best?.[l.name])m[l.name]={stars:o.done?.[l.name]||0,best:o.best?.[l.name]||0};return{missions:m}}});
choices();kit.ready();
