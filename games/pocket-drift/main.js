// Pocket Drift (ages 12+). Brought in as written; changes: a mixed set of rival names, the "Truck Art"
// paint is called "Festival", and the portal hookup is at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const cv=$('c'),g=cv.getContext('2d');
const N=600,HALF=82,WALL=HALF+95,LAPS=3,WW=2800,WH=2000;
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- tracks ---------- */
const TRACKS=[
 {name:'Village Loop',note:'Wide and friendly',ground:'#6fae4e',dot:['#5f9c41','#80c05c'],road:'#55525f',dust:'#c9a06a',theme:'village',
  pts:[[400,420],[1100,300],[1800,360],[2350,520],[2420,1050],[2150,1500],[1550,1620],[1150,1350],[760,1600],[380,1400],[300,900]]},
 {name:'Desert Twist',note:'Tight corners',ground:'#e3b56d',dot:['#d3a35c','#efc881'],road:'#6a5a55',dust:'#f0d09a',theme:'desert',
  pts:[[380,350],[950,330],[1250,700],[1650,720],[1900,320],[2400,400],[2450,900],[2000,1050],[2420,1450],[2150,1700],[1500,1500],[900,1720],[380,1580],[620,1080],[300,750]]},
 {name:'Snow Pass',note:'Slippery ice',ground:'#e8eef7',dot:['#d6e0ee','#f8fbff'],road:'#6b7487',dust:'#ffffff',theme:'snow',ice:true,
  pts:[[420,500],[900,280],[1400,520],[1950,300],[2430,620],[2200,1000],[2450,1420],[2000,1720],[1500,1380],[1050,1700],[450,1550],[320,1050]]}];
function spline(p){const out=[],n=p.length;for(let i=0;i<N;i++){const u=i/N*n,k=u|0,t=u-k,a=p[(k+n-1)%n],b=p[k%n],c=p[(k+1)%n],d=p[(k+2)%n],t2=t*t,t3=t2*t;
  const f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);out.push({x:f(0),y:f(1)})}
  // even spacing
  const L=[0];for(let i=1;i<=N;i++){const a=out[i-1],b=out[i%N];L[i]=L[i-1]+Math.hypot(b.x-a.x,b.y-a.y)}
  const res=[];let j=0;for(let i=0;i<N;i++){const s=L[N]*i/N;while(L[j+1]<s)j++;const a=out[j],b=out[(j+1)%N],t=(s-L[j])/(L[j+1]-L[j]||1);res.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})}
  for(let i=0;i<N;i++){const a=res[(i+N-2)%N],b=res[(i+2)%N],p0=res[i];p0.a=Math.atan2(b.y-a.y,b.x-a.x);p0.nx=-Math.sin(p0.a);p0.ny=Math.cos(p0.a)}
  for(let i=0;i<N;i++)res[i].curv=wrapA(res[(i+5)%N].a-res[(i+N-5)%N].a);
  return res}

let track,line,ground,gx,pads=[];
function path(x){x.beginPath();line.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath()}
function nearRoad(px,py,d){for(let i=0;i<N;i+=4){const p=line[i];if((p.x-px)**2+(p.y-py)**2<d*d)return true}return false}
function buildTrack(t){
  track=t;line=spline(t.pts);ground=ground||document.createElement('canvas');ground.width=WW;ground.height=WH;gx=ground.getContext('2d');const x=gx,R=mulberry(t.name.length*97),r=(a,b)=>a+R()*(b-a);
  x.fillStyle=t.ground;x.fillRect(0,0,WW,WH);
  for(let i=0;i<5000;i++){x.fillStyle=t.dot[i&1];x.beginPath();x.ellipse(r(0,WW),r(0,WH),r(3,12),r(2,6),r(0,3),0,TAU);x.fill()}
  if(t.theme==='village')for(let i=0;i<26;i++){const px=r(80,WW-300),py=r(80,WH-250),w=r(140,260),h=r(110,200);if(nearRoad(px+w/2,py+h/2,Math.hypot(w,h)/2+HALF+20))continue;
    const c=[['#d9b84a','#c7a43a'],['#8cc152','#74a83f'],['#a9794f','#916541']][i%3];x.fillStyle=c[0];x.fillRect(px,py,w,h);x.fillStyle=c[1];for(let k=8;k<h;k+=18)x.fillRect(px+6,py+k,w-12,7)}
  // run-off, kerbs, road
  x.lineJoin=x.lineCap='round';path(x);x.lineWidth=HALF*2+64;x.strokeStyle=t.theme==='snow'?'#cbd7ea':t.theme==='desert'?'#cf9d58':'#b98f5f';x.stroke();
  x.lineWidth=HALF*2+20;x.strokeStyle='#fff5df';x.stroke();x.setLineDash([30,30]);x.strokeStyle='#e5484d';x.stroke();x.setLineDash([]);
  x.lineWidth=HALF*2;x.strokeStyle=t.road;x.stroke();
  for(let i=0;i<9000;i++){const p=line[(R()*N)|0],o=r(-HALF+4,HALF-4);x.fillStyle=R()<.5?'rgba(0,0,0,.12)':'rgba(255,255,255,.08)';x.fillRect(p.x+p.nx*o+r(-6,6),p.y+p.ny*o+r(-6,6),3,3)}
  if(t.ice)for(let i=0;i<40;i++){const p=line[(R()*N)|0];x.fillStyle='rgba(190,225,255,.35)';x.beginPath();x.ellipse(p.x+r(-40,40),p.y+r(-40,40),r(20,46),r(10,22),p.a,0,TAU);x.fill()}
  path(x);x.lineWidth=4;x.setLineDash([26,30]);x.strokeStyle='rgba(255,245,223,.65)';x.stroke();x.setLineDash([]);
  // start line
  const s=line[0];x.save();x.translate(s.x,s.y);x.rotate(s.a);for(let i=0;i<10;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#1c1830':'#fff';x.fillRect(j*14-14,-HALF+i*HALF/5,14,HALF/5)}x.restore();
  // boost pads
  pads=[90,260,430].map(i=>({i,...line[i]}));for(const p of pads){x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle='rgba(14,165,147,.9)';x.beginPath();x.roundRect(-34,-34,68,68,12);x.fill();x.strokeStyle='#baffef';x.lineWidth=8;for(const k of[-18,2]){x.beginPath();x.moveTo(k,-20);x.lineTo(k+18,0);x.lineTo(k,20);x.stroke()}x.restore()}
  scenery(x,R,r)}
function shadowBlob(x,px,py,rx,ry){x.fillStyle='rgba(28,24,48,.25)';x.beginPath();x.ellipse(px+rx*.45,py+ry*.55,rx,ry,0,0,TAU);x.fill()}
function disc(x,px,py,rad,c){x.fillStyle=c;x.beginPath();x.arc(px,py,rad,0,TAU);x.fill()}
function scenery(x,R,r){const t=track.theme;
  const place=(count,size,draw)=>{for(let i=0,done=0;i<count*6&&done<count;i++){const px=r(60,WW-60),py=r(60,WH-60);if(nearRoad(px,py,HALF+40+size))continue;draw(px,py);done++}};
  const house=(px,py,wall,roof)=>{const w=r(80,120),h=r(60,90);x.fillStyle='rgba(28,24,48,.25)';x.fillRect(px-w/2+16,py-h/2+18,w,h);x.fillStyle=wall;x.fillRect(px-w/2,py-h/2,w,h);x.fillStyle=roof;x.fillRect(px-w/2+8,py-h/2+8,w-16,h-16);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(px-w/2+8,py-h/2+8,w-16,(h-16)/2);x.fillStyle='#1c1830';x.fillRect(px-w/2+16,py-h/2+16,14,14)};
  const tree=(px,py,c1,c2)=>{const s=r(22,36);shadowBlob(x,px,py,s,s*.8);disc(x,px,py,s,c1);for(let k=0;k<5;k++)disc(x,px+r(-s,s)*.5,py+r(-s,s)*.5,s*.45,k%2?c2:c1);disc(x,px-s*.3,py-s*.3,s*.25,'rgba(255,255,255,.18)')};
  const pine=(px,py)=>{const s=r(24,38);shadowBlob(x,px,py,s,s*.8);for(const[k,c]of[[1,'#1f5c4a'],[.7,'#2b7a5e'],[.4,'#fff']]){x.fillStyle=c;x.beginPath();for(let i=0;i<14;i++){const a=i*TAU/14,d=s*k*(i%2?.62:1);x.lineTo(px+Math.cos(a)*d,py+Math.sin(a)*d)}x.fill()}};
  if(t==='village'){place(3,110,(px,py)=>{disc(x,px,py,95,'#c9b080');disc(x,px,py,80,'#4aa7c9');disc(x,px-20,py-20,40,'#63bcda')});place(16,70,(px,py)=>house(px,py,'#e9cfa4',['#c25b44','#d8873f','#8f5a8a','#3f8f8a'][(R()*4)|0]));place(130,36,(px,py)=>tree(px,py,'#2f7d3f','#3f9a4c'));place(60,8,(px,py)=>{disc(x,px,py,6,['#fff','#ffd23d','#ff7aa8'][(R()*3)|0])})}
  if(t==='desert'){place(12,70,(px,py)=>house(px,py,'#d9a066','#b9774a'));place(70,30,(px,py)=>{const s=r(14,26);shadowBlob(x,px,py,s,s*.7);x.strokeStyle='#3f8f55';x.lineCap='round';x.lineWidth=s*.55;x.beginPath();x.moveTo(px,py-s);x.lineTo(px,py+s);x.moveTo(px-s*.8,py-s*.3);x.lineTo(px-s*.8,py+s*.2);x.lineTo(px,py+s*.2);x.moveTo(px+s*.8,py-s*.6);x.lineTo(px+s*.8,py);x.lineTo(px,py);x.stroke()});place(90,26,(px,py)=>{const s=r(10,30);shadowBlob(x,px,py,s,s*.7);x.fillStyle='#a8714a';x.beginPath();for(let i=0;i<7;i++){const a=i*TAU/7,d=s*r(.7,1.1);x.lineTo(px+Math.cos(a)*d,py+Math.sin(a)*d*.8)}x.fill();disc(x,px-s*.25,py-s*.25,s*.3,'#c08a5e')})}
  if(t==='snow'){place(10,70,(px,py)=>house(px,py,'#8a5a44','#f4f8ff'));place(170,38,pine);place(25,26,(px,py)=>{shadowBlob(x,px,py,18,14);disc(x,px,py,18,'#fff');disc(x,px,py-12,12,'#fff');disc(x,px,py-20,8,'#fff');disc(x,px,py-19,2.5,'#ef8a1f')})}
}

/* ---------- cars ---------- */
const PAINT=[{name:'Chili',c:'#ef4444',s:'#fff5df'},{name:'Mango',c:'#ffb020',s:'#1c1830'},{name:'Peacock',c:'#0ea593',s:'#ffd23d'},{name:'Festival',c:'#3b5bdb',s:'#ff5fa2'}];
const BOTS=[{name:'Zara',skill:.87,off:-34},{name:'Luca',skill:.92,off:28},{name:'Max',skill:.965,off:0}];
function drawCar(x,c,steer=0){x.fillStyle='#17131f';for(const[px,py,a]of[[-15,-15,0],[-15,15,0],[14,-15,steer],[14,15,steer]]){x.save();x.translate(px,py);x.rotate(a*.45);x.beginPath();x.roundRect(-7,-4.5,14,9,3);x.fill();x.restore()}
  x.fillStyle=c.c;x.beginPath();x.roundRect(-24,-14,48,28,9);x.fill();x.lineWidth=2;x.strokeStyle='#1c1830';x.stroke();
  x.fillStyle=c.s;x.fillRect(-23,-3.5,46,7);if(c.name==='Festival'){for(let k=-18;k<20;k+=9){disc(x,k,-9,2.6,'#ffd23d');disc(x,k,9,2.6,'#3df0c0')}}
  x.fillStyle='#24324f';x.beginPath();x.roundRect(-9,-11,21,22,6);x.fill();x.fillStyle=c.c;x.beginPath();x.roundRect(-7,-9,12,18,4);x.fill();x.fillStyle='#9fd8ff';x.fillRect(7,-9,4,18);
  x.fillStyle='#fff6b8';x.fillRect(21,-11,4,6);x.fillRect(21,5,4,6);x.fillStyle='#ff5548';x.fillRect(-25,-11,3,6);x.fillRect(-25,5,3,6)}

/* ---------- sound ---------- */
let ac,eng,engG,skid,skidG,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=600;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start();
  const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;skid=ac.createBufferSource();skid.buffer=b;skid.loop=true;const s=ac.createBiquadFilter();s.type='bandpass';s.frequency.value=1500;s.Q.value=3;skidG=ac.createGain();skidG.gain.value=0;skid.connect(s).connect(skidG).connect(ac.destination);skid.start()}
function tone(f,to,d,type='square',v=.08,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}

/* ---------- race ---------- */
let state='menu',paused=false,cars=[],me,parts=[],clock=0,count=0,T=0,cam={x:1400,y:1000},msg=null,shake=0,cup=null,trackI=0,paintI=0,best={},finishT=0,lapStart=0,order=[];
try{const s=JSON.parse(localStorage.getItem('pocketdrift')||'{}');best=s.best||{};paintI=s.paint|0;trackI=s.track|0}catch(e){}
const save=()=>{try{localStorage.setItem('pocketdrift',JSON.stringify({best,paint:paintI,track:trackI}))}catch(e){}};
const keys={};
function say(t,color='#fff5df',size=56,d=1.2){msg={t,color,size,d}}
function makeCar(i,paint,bot){const idx=(N-8-i*7)%N,p=line[idx],o=i%2?34:-34;
  return{x:p.x+p.nx*o,y:p.y+p.ny*o,a:p.a,vx:0,vy:0,idx,prog:idx-N,paint,bot,steer:0,drift:0,charge:0,boost:0,lap:0,done:0,off:false,padT:0}}
function startRace(){audio();buildTrack(TRACKS[trackI]);parts=[];msg=null;const paints=PAINT.filter((p,i)=>i!==paintI);
  me=makeCar(3,PAINT[paintI],null);cars=[...BOTS.map((b,i)=>makeCar(i,paints[i],b)),me];order=[...cars];cam={x:me.x,y:me.y};clock=0;count=3.6;finishT=0;lapStart=0;state='race';paused=false;
  $('menu').style.display=$('results').style.display='none';for(const k in keys)delete keys[k];if(touch)document.querySelectorAll('.pad').forEach(p=>p.style.display='flex')}
const touch=matchMedia('(pointer:coarse)').matches;
const fmt=s=>`${s/60|0}:${(s%60).toFixed(2).padStart(5,'0')}`;

function drive(c,dt,gas,brake,steer,drift){
  const p=line[c.idx],v=Math.hypot(c.vx,c.vy),fx=Math.cos(c.a),fy=Math.sin(c.a);let vf=c.vx*fx+c.vy*fy,vl=-c.vx*fy+c.vy*fx;
  c.steer+=(steer-c.steer)*Math.min(1,dt*10);
  // start / end a drift
  if(drift&&!c.drift&&steer&&vf>170){c.drift=Math.sign(steer);c.charge=0}
  if(c.drift&&(!drift||vf<120)){const lv=c.charge>1.7?3:c.charge>1?2:c.charge>.4?1:0;if(lv&&vf>=120){c.boost=[0,.8,1.3,2][lv];if(c===me){say(['','Boost!','Super boost!','Ultra boost!'][lv],['','#7fd4ff','#ffb020','#d68bff'][lv],40,.8);tone(200,900,.35,'sawtooth',.09)}}c.drift=0;c.charge=0}
  const top=(c.boost>0?600:430)*(c.off?.55:1)*(c.bot?c.bot.skill*rubber(c):1);
  if(gas&&vf<top)vf=Math.min(top,vf+(c.boost>0?600:vf<200?330:200)*dt);
  if(brake)vf=Math.max(-130,vf-(vf>0?520:180)*dt);
  if(!gas&&!brake)vf-=Math.sign(vf)*Math.min(Math.abs(vf),90*dt);
  if(vf>top)vf=Math.max(top,vf-(c.off?600:220)*dt);
  let turn=c.steer*2.9*clamp(Math.abs(vf)/140,0,1)*(vf<0?-1:1);
  if(c.drift){turn=c.drift*(1.9+c.steer*c.drift*1.3);c.charge+=dt*(1+Math.max(0,c.steer*c.drift)*.6)}
  c.a+=turn*dt;
  const grip=c.drift?2.2:track.ice?3.6:9;vl*=Math.exp(-grip*dt);
  const nx=Math.cos(c.a),ny=Math.sin(c.a),k=c.drift?.55:1;
  // carry momentum: blend the old direction toward the new one
  const wx=fx*vf-fy*vl,wy=fy*vf+fx*vl,tx=nx*vf-ny*vl*k,ty=ny*vf+nx*vl*k,m=c.drift?Math.min(1,dt*3.2):Math.min(1,dt*(track.ice?5:14));
  c.vx=wx+(tx-wx)*m;c.vy=wy+(ty-wy)*m;
  c.x+=c.vx*dt;c.y+=c.vy*dt;c.boost=Math.max(0,c.boost-dt);c.padT=Math.max(0,c.padT-dt);
  // where on the track
  let bi=c.idx,bd=1e12;for(let i=-20;i<=20;i++){const j=(c.idx+i+N)%N,q=line[j],d=(c.x-q.x)**2+(c.y-q.y)**2;if(d<bd){bd=d;bi=j}}
  let d=bi-c.idx;if(d>N/2)d-=N;if(d<-N/2)d+=N;c.prog+=d;c.idx=bi;const q=line[bi],side=(c.x-q.x)*q.nx+(c.y-q.y)*q.ny;
  c.off=Math.abs(side)>HALF+8;
  if(Math.abs(side)>WALL){const ex=(Math.abs(side)-WALL)*Math.sign(side);c.x-=q.nx*ex;c.y-=q.ny*ex;const vn=c.vx*q.nx+c.vy*q.ny;c.vx-=q.nx*vn*1.4;c.vy-=q.ny*vn*1.4;c.vx*=.9;c.vy*=.9;c.drift=0;if(c===me&&v>200){shake=.6;tone(120,50,.2,'square',.15)}}
  c.x=clamp(c.x,30,WW-30);c.y=clamp(c.y,30,WH-30);
  for(const pd of pads)if(!c.padT&&Math.hypot(c.x-pd.x,c.y-pd.y)<48){c.boost=Math.max(c.boost,.9);c.padT=1;const s=Math.max(Math.hypot(c.vx,c.vy),480);c.vx=Math.cos(c.a)*s;c.vy=Math.sin(c.a)*s;if(c===me){say('Speed pad!','#7ff0dc',34,.6);tone(400,1200,.25,'triangle',.12)}}
}
function rubber(c){const gap=(me.prog-c.prog)/N;return clamp(1+gap*.22,.93,1.07)}
function botInput(c){const v=Math.hypot(c.vx,c.vy),look=Math.round(7+v*.026),q=line[(c.idx+look)%N];
  const o=c.bot.off+Math.sin(T*.7+c.bot.off)*14,want=Math.atan2(q.y+q.ny*o-c.y,q.x+q.nx*o-c.x),err=wrapA(want-c.a);
  let sharp=0;for(let i=4;i<34;i+=4)sharp=Math.max(sharp,Math.abs(line[(c.idx+i)%N].curv));
  const limit=clamp((track.ice?580:640)-sharp*300,240,640),drift=Math.abs(line[(c.idx+8)%N].curv)>.42&&v>250&&(c.drift?c.charge<1.4:Math.abs(err)>.12);
  return[v<limit,v>limit+90,clamp(err*3,-1,1),drift]}

function puff(x,y,color,size,life,vx=0,vy=0){if(parts.length<260)parts.push({x,y,color,size,t:life,life,vx:vx+rnd(-25,25),vy:vy+rnd(-25,25)})}
function update(dt){
  T+=dt;if(msg&&(msg.d-=dt)<0)msg=null;shake=Math.max(0,shake-dt*2);
  for(const p of parts){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.t>0);
  if(state!=='race'){quiet();return}
  if(count>0){const b=Math.ceil(count);count-=dt;if(Math.ceil(count)<b&&count<3){if(count>0){tone(440,440,.18);say(String(Math.ceil(count)),'#ffc23d',120,.8)}else{tone(880,880,.4);say('GO!','#7dff9a',120,.8)}}quiet();return}
  clock+=dt;
  for(const c of cars){
    let gas,brake,steer,drift;
    if(c.bot||c.done)[gas,brake,steer,drift]=botInput(c.bot?c:{...c,bot:{off:0},__:0});
    else{steer=(keys.right?1:0)-(keys.left?1:0);brake=!!keys.brake;gas=touch?!brake:!!keys.gas;drift=!!keys.drift}
    drive(c,dt,gas,brake,steer,drift);
    const sp=Math.hypot(c.vx,c.vy),fx=Math.cos(c.a),fy=Math.sin(c.a),bx=c.x-fx*18,by=c.y-fy*18;
    if(c.drift){gx.fillStyle=track.ice?'rgba(90,110,150,.22)':'rgba(20,14,30,.26)';for(const s of[-13,13]){gx.beginPath();gx.arc(bx-fy*s,by+fx*s,3.6,0,TAU);gx.fill()}
      const col=c.charge>1.7?'#d68bff':c.charge>1?'#ffb020':c.charge>.4?'#7fd4ff':null;if(col)for(const s of[-14,14])puff(bx-fy*s,by+fx*s,col,3.5,.25,-fx*120,-fy*120);if(Math.random()<dt*30)puff(bx,by,'rgba(255,255,255,.5)',9,.5)}
    if(c.off&&sp>80&&Math.random()<dt*40)puff(bx,by,track.dust,9,.6);
    if(c.boost>0)puff(c.x-fx*27,c.y-fy*27,Math.random()<.5?'#ffd23d':'#ff6b35',7,.22,-fx*160,-fy*160);
    const lap=Math.floor(c.prog/N)+1;
    if(lap>c.lap){c.lap=lap;
      if(c===me&&lap>1&&!c.done){const lt=clock-lapStart,key=track.name;lapStart=clock;if(!best[key]||lt<best[key]){best[key]=lt;save();say('Best lap! '+fmt(lt),'#7dff9a',38,1.6)}else if(lap===LAPS)say('Final lap!','#ffc23d',52,1.4)}
      if(lap>LAPS&&!c.done){c.done=clock;if(c===me){finishT=2.4;const place=cars.filter(o=>o.done&&o!==me).length+1;say(place===1?'YOU WIN!':`Finished ${ordinal(place)}`,'#ffc23d',76,2.4);[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,'triangle',.14,i*.11))}}}}
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<38&&d>0){const push=(38-d)/2,ux=dx/d,uy=dy/d;a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push;
    const rel=(b.vx-a.vx)*ux+(b.vy-a.vy)*uy;if(rel<0){a.vx+=ux*rel*.5;a.vy+=uy*rel*.5;b.vx-=ux*rel*.5;b.vy-=uy*rel*.5;if((a===me||b===me)&&rel<-60){shake=.35;tone(160,80,.12,'square',.1)}}}}
  order=[...cars].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.prog-a.prog);
  if(finishT>0&&(finishT-=dt)<=0)results();
  if(engG&&!muted&&!paused){const sp=Math.hypot(me.vx,me.vy);eng.frequency.value=55+sp*.32+(sp%110)*.25;engG.gain.value=.028;skidG.gain.value=me.drift?.05:0}else quiet()
}
function quiet(){if(engG){engG.gain.value=0;skidG.gain.value=0}}
const ordinal=n=>n+['th','st','nd','rd'][n<4?n:0];
function results(){state='results';quiet();document.querySelectorAll('.pad').forEach(p=>p.style.display='none');const pts=[10,6,3,1];
  let rows=order.map((c,i)=>({name:c.bot?c.bot.name:'You',me:!c.bot,time:c.done?fmt(c.done):'—',pts:pts[i]}));
  const place=order.indexOf(me)+1;
  if(cup){rows.forEach(r=>cup.pts[r.name]=(cup.pts[r.name]||0)+r.pts);const last=cup.round===2;
    if(last)rows=Object.entries(cup.pts).sort((a,b)=>b[1]-a[1]||(a[0]==='You'?-1:1)).map(([name,p])=>({name,me:name==='You',time:p+' pts'}));else rows.forEach(r=>r.time=`+${r.pts}  (${cup.pts[r.name]} pts)`);
    $('rtitle').textContent=last?(rows[0].me?'🏆 Cup winner!':'Cup over'):`Race ${cup.round+1} of 3: ${ordinal(place)}`;$('next').textContent=last?'New cup':'Next race'}
  else{$('rtitle').textContent=place===1?'🏁 You win!':`You finished ${ordinal(place)}`;$('next').textContent='Race again'}
  $('rtable').innerHTML=rows.map((r,i)=>`<tr class="${r.me?'me':''}"><td>${i+1}</td><td>${r.name}</td><td>${r.time}</td></tr>`).join('');
  $('rnote').textContent=best[track.name]?`Your best lap on ${track.name}: ${fmt(best[track.name])}`:'';$('results').style.display='flex';setTimeout(()=>$('next').focus(),50)}
function menu(){state='menu';cup=null;quiet();$('results').style.display='none';$('menu').style.display='flex';document.querySelectorAll('.pad').forEach(p=>p.style.display='none');buildTrack(TRACKS[trackI]);cars=[];parts=[];msg=null;choices()}
$('race').onclick=()=>{cup=null;startRace()};
$('cup').onclick=()=>{cup={round:0,pts:{}};trackI=0;startRace()};
$('next').onclick=()=>{if(cup){if(cup.round===2){cup={round:0,pts:{}};trackI=0}else trackI=++cup.round}startRace()};
$('back').onclick=menu;

/* ---------- menu choices ---------- */
function choices(){const T_=$('tracks'),C=$('cars');T_.innerHTML=C.innerHTML='';
  TRACKS.forEach((t,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');c.width=112;c.height=80;const x=c.getContext('2d');x.scale(.04,.04);const l=spline(t.pts);x.beginPath();l.forEach((p,k)=>k?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath();x.lineJoin='round';x.lineWidth=190;x.strokeStyle=t.ground;x.stroke();x.lineWidth=70;x.strokeStyle='#fff5df';x.stroke();
    b.className='card'+(i===trackI?' on':'');const s=document.createElement('small');s.textContent=best[t.name]?'Best '+fmt(best[t.name]):t.note;b.append(c,t.name,s);b.onclick=()=>{trackI=i;save();buildTrack(t);choices()};T_.append(b)});
  PAINT.forEach((p,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');c.width=72;c.height=48;const x=c.getContext('2d');x.translate(36,24);x.scale(1.3,1.3);drawCar(x,p);b.className='card'+(i===paintI?' on':'');b.style.minWidth='82px';b.append(c,p.name);b.onclick=()=>{paintI=i;save();choices()};C.append(b)})}

/* ---------- input ---------- */
const MAP={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake',' ':'drift',Shift:'drift'};
addEventListener('keydown',e=>{const k=MAP[e.key.length===1?e.key.toLowerCase():e.key];if(k&&state==='race'){keys[k]=true;e.preventDefault()}if(e.key==='m')muted=!muted;if(e.key==='p'&&state==='race')paused=!paused;if(e.key==='Escape'&&state!=='menu')menu()});
addEventListener('keyup',e=>{const k=MAP[e.key.length===1?e.key.toLowerCase():e.key];if(k)keys[k]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='race'){paused=true;quiet()}});addEventListener('focus',()=>paused=false);
document.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();keys[b.dataset.k]=true;b.setPointerCapture(e.pointerId);audio()});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys[b.dataset.k]=false)});
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- drawing ---------- */
let W,H,DPR,S;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;S=clamp(Math.min(W,H)/760,.5,1.6)}addEventListener('resize',resize);
function text(s,x,y,size,color,align='center'){g.font=`italic 900 ${size}px ui-rounded,system-ui,sans-serif`;g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.2;g.strokeStyle='#1c1830';g.strokeText(s,x,y);g.fillStyle=color;g.fillText(s,x,y)}
function draw(dt=1/60){
  g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle=track.ground;g.fillRect(0,0,W,H);
  let z=S;
  if(state==='menu'){z=Math.max(W/WW,H/WH)*1.25;cam.x=WW/2+Math.sin(T*.15)*250;cam.y=WH/2+Math.cos(T*.12)*150}
  else{const k=1-Math.exp(-dt*7);cam.x+=(me.x+me.vx*.32-cam.x)*k;cam.y+=(me.y+me.vy*.32-cam.y)*k;cam.x=clamp(cam.x,W/z/2,Math.max(W/z/2,WW-W/z/2));cam.y=clamp(cam.y,H/z/2,Math.max(H/z/2,WH-H/z/2))}
  g.save();g.translate(W/2+(shake?rnd(-8,8)*shake:0),H/2+(shake?rnd(-8,8)*shake:0));g.scale(z,z);g.translate(-cam.x,-cam.y);
  g.drawImage(ground,0,0);
  for(const c of cars){g.save();g.translate(c.x+7,c.y+9);g.rotate(c.a);g.fillStyle='rgba(28,24,48,.3)';g.beginPath();g.roundRect(-25,-16,50,32,10);g.fill();g.restore()}
  for(const p of parts){g.globalAlpha=p.t/p.life;g.fillStyle=p.color;g.beginPath();g.arc(p.x,p.y,p.size*(1.6-p.t/p.life*.6),0,TAU);g.fill()}g.globalAlpha=1;
  for(const c of cars){g.save();g.translate(c.x,c.y);g.rotate(c.a);drawCar(g,c.paint,c.steer);g.restore();
    if(c===me){g.fillStyle='#ffc23d';g.strokeStyle='#1c1830';g.lineWidth=3;g.beginPath();g.moveTo(c.x,c.y-32);g.lineTo(c.x-10,c.y-48);g.lineTo(c.x+10,c.y-48);g.closePath();g.fill();g.stroke()}else text(c.bot.name,c.x,c.y-34,15,'#fff5df')}
  g.restore();
  if(state==='race'){const place=order.indexOf(me)+1,small=W<600,f=small?.75:1;
    g.fillStyle='rgba(28,24,48,.75)';g.beginPath();g.roundRect(10,10,150*f,86*f,14);g.fill();
    text(ordinal(place),22,38*f+2,42*f,place===1?'#ffc23d':'#fff5df','left');text(`Lap ${clamp(me.lap,1,LAPS)}/${LAPS}`,22,75*f+2,19*f,'#fff5df','left');
    text(fmt(clock),W/2,28,small?22:28,'#fff5df');if(best[track.name])text('best '+fmt(best[track.name]),W/2,54,14,'#bfe9e2');
    // minimap
    const mw=small?110:170,mh=mw*WH/WW,mx=W-mw-10,my=10,k=mw/WW;g.fillStyle='rgba(28,24,48,.7)';g.beginPath();g.roundRect(mx,my,mw,mh,12);g.fill();
    g.save();g.translate(mx,my);g.scale(k,k);path(g);g.lineJoin='round';g.lineWidth=90;g.strokeStyle='rgba(255,245,223,.55)';g.stroke();for(const c of cars){g.fillStyle=c.paint.c;g.strokeStyle=c===me?'#fff':'#1c1830';g.lineWidth=22;g.beginPath();g.arc(c.x,c.y,c===me?75:58,0,TAU);g.fill();g.stroke()}g.restore();
    if(me.drift){const lv=me.charge>1.7?3:me.charge>1?2:me.charge>.4?1:0,col=['#fff5df','#7fd4ff','#ffb020','#d68bff'][lv],bw=180,by=H-(touch?150:50);g.fillStyle='rgba(28,24,48,.8)';g.beginPath();g.roundRect(W/2-bw/2-3,by-3,bw+6,20,10);g.fill();g.fillStyle=col;g.beginPath();g.roundRect(W/2-bw/2,by,bw*clamp(me.charge/1.7,.06,1),14,7);g.fill();text('DRIFT',W/2,by-16,16,col)}
    const tn=line[me.idx];if(Math.cos(me.a-tn.a)<-.35&&Math.hypot(me.vx,me.vy)>60)text('WRONG WAY',W/2,H*.22,40,'#ff6b72');
    if(!touch&&count<=0&&clock<4&&!keys.gas)text('Hold ↑ to drive',W/2,H*.7,28,'#ffc23d');
    if(paused)text('PAUSED',W/2,H/2,60,'#fff5df')}
  if(msg&&state==='race')text(msg.t,W/2,H*.33,Math.min(msg.size,W/8),msg.color)
}
resize();buildTrack(TRACKS[trackI]);choices();
let last=performance.now();
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;if(!window.HOLD){if(!paused)update(dt);draw(dt)}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__pd={step(n,dt=1/60){for(let i=0;i<n;i++){update(dt);if(i%3===0&&state==='race'){const k=1-Math.exp(-dt*21);cam.x+=(me.x+me.vx*.32-cam.x)*k;cam.y+=(me.y+me.vy*.32-cam.y)*k}}},draw,keys,setTrack(i){trackI=i},get s(){return{state,me,cars,clock,place:order.indexOf(me)+1,line}}};

/* ---------- portal: its mute button; Esc closes the game from the start menu ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
