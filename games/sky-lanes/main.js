// Sky Lanes (ages 12+). Brought in as written; the only change is the portal hookup at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const TYPES={jet:{col:'#ef5350',speed:52,r:19,name:'Jet'},prop:{col:'#ffc53d',speed:40,r:17,name:'Prop plane'},heli:{col:'#3d9bff',speed:32,r:16,name:'Helicopter'},sea:{col:'#3fd17a',speed:38,r:17,name:'Seaplane'}};
const FIELDS=[
 {name:'City Airport',note:'Jets and props',types:['jet','prop'],goal:12,every:8.5,style:'city'},
 {name:'Island Base',note:'Add helicopters',types:['jet','prop','heli'],goal:18,every:7.5,style:'island'},
 {name:'Night Harbour',note:'Four kinds, plus storms',types:['jet','prop','heli','sea'],goal:25,every:7,style:'night',storms:2}];
const cv=$('c'),g=cv.getContext('2d');let VW,VH,DPR,S=1,W,H;
let F,fi=0,state='menu',planes=[],ports=[],storms=[],pending=[],fx=[],score=0,lives=3,T=0,play=0,spawnT=0,paused=false,slow=false,fast=false,slowLeft=10,draw_=null,msg={t:0},shake=0,muted=false,stars={},best={},bg=document.createElement('canvas'),nextId=1,endT=0;
try{const s=JSON.parse(localStorage.getItem('skylanes')||'{}');stars=s.stars||{};best=s.best||{}}catch(e){}
const save=()=>{try{localStorage.setItem('skylanes',JSON.stringify({stars,best}))}catch(e){}};
const say=(t,c='#f7fbff',d=2)=>msg={t:d,text:t,c};

/* ---------- airfield layout, in units where the short side is 640 ---------- */
function layout(){const tall=H>W,cx=W/2,cy=H/2,P=(u,v)=>tall?{x:cx+v,y:cy+u}:{x:cx+u,y:cy+v},A=a=>tall?Math.PI/2-a:a;
  const all={jet:{...P(-150,-70),a:A(0),len:300,wid:44},prop:{...P(130,90),a:A(Math.PI),len:250,wid:36},heli:{...P(175,-175),a:0,len:0,wid:66,any:true},sea:{...P(-200,190),a:A(0),len:190,wid:40}};
  ports=F.types.map(k=>({k,...all[k]}))}
function paintBg(){const d=DPR*S;bg.width=Math.round(W*d);bg.height=Math.round(H*d);const b=bg.getContext('2d');b.setTransform(d,0,0,d,0,0);let s=42;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const st=F.style,night=st==='night';
  const clear=(x,y)=>ports.every(p=>{const ex=p.x+Math.cos(p.a)*p.len,ey=p.y+Math.sin(p.a)*p.len,dx=ex-p.x,dy=ey-p.y,t=clamp(((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-p.x-dx*t,y-p.y-dy*t)>75});
  const blob=(x,y,rx,ry,col)=>{b.fillStyle=col;b.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,k=1+.09*Math.sin(a*3+x)+.06*Math.sin(a*7+y);b.lineTo(x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k)}b.fill()};
  if(st==='city'){b.fillStyle='#78b45a';b.fillRect(0,0,W,H);for(let i=0;i<70;i++){b.fillStyle=['#86bf62','#6aa850','#a7bd5c','#8fae55'][r()*4|0];b.save();b.translate(r()*W,r()*H);b.rotate(.25);b.fillRect(0,0,60+r()*100,40+r()*70);b.restore()}
    b.strokeStyle='#cbbf9c';b.lineWidth=14;b.lineCap='round';for(let i=0;i<3;i++){b.beginPath();b.moveTo(0,r()*H);b.bezierCurveTo(W*.3,r()*H,W*.7,r()*H,W,r()*H);b.stroke()}}
  else{b.fillStyle=night?'#0b2038':'#2b93c4';b.fillRect(0,0,W,H);b.strokeStyle=night?'rgba(120,170,230,.16)':'rgba(255,255,255,.22)';b.lineWidth=2;for(let i=0;i<260;i++){const x=r()*W,y=r()*H;b.beginPath();b.arc(x,y,8+r()*8,.2*Math.PI,.8*Math.PI);b.stroke()}
    const cx=W/2,cy=H/2;blob(cx,cy,W*.4,H*.38,night?'#2a3a4c':'#ecd9a0');blob(cx,cy,W*.36,H*.34,night?'#1e3b33':'#6fae55')}
  // houses and trees, kept clear of the runways
  for(let i=0;i<420;i++){const x=r()*W,y=r()*H;if(!clear(x,y))continue;if(st!=='city'&&Math.hypot((x-W/2)/(W*.33),(y-H/2)/(H*.31))>1)continue;const k=r();
    b.fillStyle='rgba(0,0,0,.22)';b.beginPath();b.ellipse(x+5,y+6,9,8,0,0,TAU);b.fill();
    if(k<.72){b.fillStyle=night?'#14302a':['#3f8a3e','#4f9c46','#357c3a'][r()*3|0];b.beginPath();b.arc(x,y,6+r()*5,0,TAU);b.fill();b.fillStyle='rgba(255,255,255,.14)';b.beginPath();b.arc(x-2,y-2,3,0,TAU);b.fill()}
    else{b.save();b.translate(x,y);b.rotate(r()<.5?0:Math.PI/2);b.fillStyle=night?'#4a4660':['#d9664f','#e8b25a','#7f8fb5','#efe6d2'][r()*4|0];b.fillRect(-10,-7,20,14);b.fillStyle='rgba(0,0,0,.2)';b.fillRect(-10,0,20,7);b.restore();if(night&&r()<.7){b.fillStyle='#ffd36b';b.fillRect(x-4,y-2,3,3);b.fillRect(x+2,y-2,3,3)}}}
  for(const p of ports){const c=TYPES[p.k].col;b.save();b.translate(p.x,p.y);b.rotate(p.a);
    if(p.k==='heli'){b.fillStyle='#59616d';b.beginPath();b.arc(0,0,p.wid/2+7,0,TAU);b.fill();b.strokeStyle=c;b.lineWidth=6;b.beginPath();b.arc(0,0,p.wid/2,0,TAU);b.stroke();b.fillStyle='#fff';b.font='900 30px system-ui';b.textAlign='center';b.textBaseline='middle';b.fillText('H',0,1)}
    else{if(p.k==='sea'){b.fillStyle=night?'#123456':'#3aa9d8';b.beginPath();b.roundRect(-26,-p.wid/2-8,p.len+52,p.wid+16,30);b.fill();b.fillStyle=c;for(let x=0;x<=p.len;x+=32)for(const y of[-p.wid/2,p.wid/2]){b.beginPath();b.arc(x,y,4.5,0,TAU);b.fill()}}
      else{b.fillStyle=st==='city'?'#9aa08a':'#8a9079';b.beginPath();b.roundRect(-14,-p.wid/2-7,p.len+28,p.wid+14,9);b.fill();b.fillStyle='#50545e';b.fillRect(0,-p.wid/2,p.len,p.wid);b.strokeStyle='#fff';b.lineWidth=2.5;b.setLineDash([18,14]);b.beginPath();b.moveTo(46,0);b.lineTo(p.len-12,0);b.stroke();b.setLineDash([]);
        b.fillStyle=c;b.fillRect(0,-p.wid/2,9,p.wid);b.fillRect(0,-p.wid/2-3,p.len,3);b.fillRect(0,p.wid/2,p.len,3);
        if(night){b.fillStyle='#ffe9a0';for(let x=20;x<p.len;x+=34)for(const y of[-p.wid/2-6,p.wid/2+6]){b.beginPath();b.arc(x,y,2,0,TAU);b.fill()}}}}
    b.restore()}
  if(night){b.fillStyle='rgba(8,14,40,.18)';b.fillRect(0,0,W,H)}}
function resize(){DPR=Math.min(devicePixelRatio||1,2);VW=innerWidth;VH=innerHeight;cv.width=VW*DPR;cv.height=VH*DPR;cv.style.width=VW+'px';cv.style.height=VH+'px';
  const oW=W,oH=H;S=Math.min(Math.min(VW,VH)/600,Math.max(VW,VH)/820);S=Math.max(S,.55);W=VW/S;H=VH/S;
  if(F){layout();paintBg();if(oW){const fx_=W/oW,fy=H/oH;for(const p of planes){p.x*=fx_;p.y*=fy;p.path=[];p.land=null}draw_=null}}}
addEventListener('resize',resize);

/* ---------- game ---------- */
function load(i){fi=i;F=FIELDS[i];layout();paintBg();planes=[];pending=[];fx=[];storms=[];draw_=null;score=0;lives=3;play=0;spawnT=1.2;slow=fast=paused=false;slowLeft=10;endT=0;
  for(let k=0;k<(F.storms||0);k++)storms.push({x:W*(k?.15:.85),y:H*(k?.8:.25),vx:rnd(6,11)*(k?1:-1),vy:rnd(3,7)*(k?-1:1),r:52})}
function start(){audio();load(fi);state='run';$('menu').style.display=$('end').style.display='none';$('hud').style.display='block';say(`Land ${F.goal} to win the airfield`,'#ffc53d',2.6);buttons()}
function spawn(){const type=F.types[Math.random()*F.types.length|0];let best_=null,bd=-1;
  for(let t=0;t<14;t++){const side=Math.random()*4|0,x=side===0?-30:side===1?W+30:rnd(W*.12,W*.88),y=side===2?-30:side===3?H+30:rnd(H*.14,H*.86);
    let d=1e9;for(const o of[...planes,...pending])d=Math.min(d,Math.hypot(o.x-x,o.y-y));if(d>bd){bd=d;best_={x,y}}}
  const{x,y}=best_,h=Math.atan2(H/2+rnd(-H*.25,H*.25)-y,W/2+rnd(-W*.25,W*.25)-x);pending.push({type,x,y,h,t:2});tone(880,880,.1,'sine',.08);tone(1100,1100,.12,'sine',.08,.14)}
function addPlane(p){planes.push({id:nextId++,type:p.type,x:p.x,y:p.y,h:p.h,path:[],land:null,landing:0,near:false,inside:false,z:1})}
function crash(a,b){lives--;shake=1;for(const p of[a,b]){for(let i=0;i<26;i++)fx.push({x:p.x,y:p.y,vx:rnd(-90,90),vy:rnd(-90,90),t:rnd(.5,1.2),l:1.2,r:rnd(4,11),c:i%3?(i%2?'#ffb02e':'#ff5a36'):'#5a5560'});planes.splice(planes.indexOf(p),1)}
  if(draw_&&(draw_.p===a||draw_.p===b))draw_=null;tone(160,35,.7,'sawtooth',.2);say('Collision!','#ff8a80');if(lives<=0){state='ending';endT=1.6}}
function win(){const g3=[F.goal,Math.round(F.goal*1.6),Math.round(F.goal*2.4)],st=g3.filter(n=>score>=n).length;return st}
function finish(){state='end';const st=win();if(st>(stars[F.name]||0))stars[F.name]=st;const rec=score>(best[F.name]||0);if(rec)best[F.name]=score;save();
  $('eTitle').textContent=st?`Tower report  ${'★'.repeat(st)}${'☆'.repeat(3-st)}`:'Too close for comfort';$('eSub').textContent=`${score} aircraft landed${rec&&score?' · new best!':''}${st?'':` · you need ${F.goal} for a star`}`;$('end').style.display='flex';$('hud').style.display='none';setTimeout(()=>$('again').focus(),50)}
function landed(p){score++;planes.splice(planes.indexOf(p),1);tone(660,990,.14,'triangle',.12);tone(990,1320,.14,'triangle',.1,.1);fx.push({x:p.x,y:p.y,vx:0,vy:-30,t:1,l:1,text:'+1',c:TYPES[p.type].col});
  if(score===F.goal){say('Airfield won! Keep going for more stars','#8dff9a',3);[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,'triangle',.13,i*.12));if(!stars[F.name]){stars[F.name]=1;save()}}}
function update(dt){T+=dt;msg.t-=dt;shake=Math.max(0,shake-dt*2.5);
  for(let i=fx.length-1;i>=0;i--){const p=fx[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t<=0)fx.splice(i,1)}
  if(state==='ending'){endT-=dt;if(endT<=0)finish();return}
  if(state!=='run'||paused)return;
  if(slow){slowLeft-=dt;if(slowLeft<=0){slow=false;slowLeft=0;buttons()}}else slowLeft=Math.min(10,slowLeft+dt*.25);
  const k=slow?.4:fast?2:1;dt*=k;play+=dt;
  // traffic gets busier the longer the tower is open
  spawnT-=dt;if(spawnT<=0){const busy=planes.length+pending.length,cap=Math.min(9,3+Math.floor(play/35));if(busy<cap){spawn();spawnT=Math.max(3.4,F.every-play/28)*rnd(.8,1.2)}else spawnT=1}
  for(let i=pending.length-1;i>=0;i--){pending[i].t-=dt;if(pending[i].t<=0){addPlane(pending[i]);pending.splice(i,1)}}
  for(const s of storms){s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.x<s.r||s.x>W-s.r)s.vx*=-1;if(s.y<s.r||s.y>H-s.r)s.vy*=-1;s.x=clamp(s.x,s.r,W-s.r);s.y=clamp(s.y,s.r,H-s.r)}
  for(let i=planes.length-1;i>=0;i--){const p=planes[i],t=TYPES[p.type];
    if(p.landing){p.landing+=dt;const port=p.land;if(port.any){p.z=Math.max(.6,1-p.landing*.28);if(p.landing>1.5)landed(p)}else{const v=t.speed*Math.max(.35,1-p.landing*.18);p.h=port.a;p.x+=Math.cos(p.h)*v*dt;p.y+=Math.sin(p.h)*v*dt;p.z=Math.max(.68,1-p.landing*.2);if((p.x-port.x)*Math.cos(port.a)+(p.y-port.y)*Math.sin(port.a)>port.len*.6)landed(p)}continue}
    let step=t.speed*(p.inside?1:1.5)*dt;
    while(p.path.length&&step>0){const q=p.path[0],d=dist(p,q);if(d<=step){step-=d;if(d>.01)p.h=Math.atan2(q.y-p.y,q.x-p.x);p.x=q.x;p.y=q.y;p.path.shift();if(!p.path.length&&p.land){p.landing=.001}}
      else{p.h=Math.atan2(q.y-p.y,q.x-p.x);p.x+=(q.x-p.x)/d*step;p.y+=(q.y-p.y)/d*step;step=0}}
    if(step>0&&!p.landing){p.x+=Math.cos(p.h)*step;p.y+=Math.sin(p.h)*step}
    if(p.x>26&&p.x<W-26&&p.y>26&&p.y<H-26)p.inside=true;
    else if(p.inside&&!p.path.length){const out=(p.x<24&&Math.cos(p.h)<0)||(p.x>W-24&&Math.cos(p.h)>0),outY=(p.y<24&&Math.sin(p.h)<0)||(p.y>H-24&&Math.sin(p.h)>0);if(out)p.h=Math.PI-p.h;if(outY)p.h=-p.h}
    for(const s of storms)if(dist(p,s)<s.r*.8&&p.inside){p.wet=(p.wet||0)+dt;if(p.path.length&&!p.shook){p.path=[];p.land=null;p.shook=true;if(draw_&&draw_.p===p)draw_=null;say('Storm knocked a plane off its path','#b9c9ff');tone(200,80,.4,'sawtooth',.09)}p.h+=Math.sin(T*7+p.id)*dt*.9}else if(dist(p,s)>s.r*1.2)p.shook=false}
  for(const p of planes)p.near=false;
  for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){const a=planes[i],b=planes[j];if(!a||!b||a.landing||b.landing||!a.inside||!b.inside)continue;const d=dist(a,b),min=(TYPES[a.type].r+TYPES[b.type].r)*.8;
      if(d<min){crash(a,b);return}if(d<min+46){a.near=b.near=true;if(Math.random()<dt*4)tone(1400,1400,.07,'square',.04)}}}

/* ---------- drawing paths ---------- */
const pos=e=>({x:e.clientX/S,y:e.clientY/S});
function beginPath_(q,id){let pick=null,bd=Math.max(40,30/S);for(const p of planes)if(!p.landing){const d=dist(p,q);if(d<bd){bd=d;pick=p}}if(!pick)return false;pick.path=[];pick.land=null;draw_={p:pick,id};tone(520,700,.07,'sine',.09);return true}
function extendPath(q){const d=draw_;if(!d||d.locked)return;const p=d.p;if(!planes.includes(p)){draw_=null;return}
  const last=p.path.length?p.path[p.path.length-1]:p,len=dist(last,q);if(len<9)return;
  const n=Math.ceil(len/11),from={x:last.x,y:last.y};
  for(let i=1;i<=n;i++){const pt={x:from.x+(q.x-from.x)*i/n,y:from.y+(q.y-from.y)*i/n};if(p.path.length<400)p.path.push(pt);
    const port=ports.find(o=>o.k===p.type);
    if(port&&dist(pt,port)<(port.any?30:26)){const back=p.path.length>4?p.path[p.path.length-5]:p,heading=Math.atan2(pt.y-back.y,pt.x-back.x);
      if(port.any||Math.abs(angDiff(heading,port.a))<1.15){p.path.push({x:port.x,y:port.y});p.land=port;d.locked=true;tone(700,1400,.18,'triangle',.14);return}}}}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(state!=='run'||draw_)return;if(beginPath_(pos(e),e.pointerId))cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(draw_&&e.pointerId===draw_.id)extendPath(pos(e))});
for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,e=>{if(draw_&&e.pointerId===draw_.id)draw_=null});

/* ---------- sound ---------- */
let ac;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(A)ac=new A()}
function tone(f,to,d,type='triangle',v=.1,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}

/* ---------- rendering ---------- */
function craft(type,col){g.lineJoin='round';g.strokeStyle='rgba(10,20,35,.75)';g.lineWidth=1.6;
  const poly=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();g.stroke()};
  const body=(rx,ry,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.fill();g.stroke()};
  if(type==='jet'){poly([[6,-4],[-9,-22],[-15,-22],[-6,-3],[-6,3],[-15,22],[-9,22],[6,4]],col);poly([[-14,-2],[-22,-10],[-25,-10],[-21,0],[-25,10],[-22,10],[-14,2]],col);body(23,5.5,'#f4f7fb');g.fillStyle=col;g.fillRect(-18,-1.5,26,3)}
  else if(type==='prop'){poly([[7,-20],[-2,-21],[-4,21],[5,20]],col);poly([[-13,-9],[-19,-9],[-19,9],[-13,9]],col);body(19,6,'#f4f7fb');g.fillStyle=col;g.fillRect(8,-5,7,10);g.strokeStyle='rgba(230,240,255,.85)';g.lineWidth=2.5;const s=Math.sin(T*40)*11;g.beginPath();g.moveTo(20,-s);g.lineTo(20,s);g.stroke()}
  else if(type==='sea'){for(const y of[-11,11]){g.fillStyle='#c9d2de';g.beginPath();g.roundRect(-13,y-3.5,30,7,3.5);g.fill();g.stroke()}poly([[5,-21],[-5,-21],[-5,21],[5,21]],col);poly([[-14,-9],[-20,-9],[-20,9],[-14,9]],col);body(18,6.5,'#f4f7fb');const s=Math.sin(T*40)*10;g.strokeStyle='#eef';g.lineWidth=2.5;g.beginPath();g.moveTo(19,-s);g.lineTo(19,s);g.stroke()}
  else{g.strokeStyle='#d8e0ea';g.lineWidth=2;for(const y of[-11,11]){g.beginPath();g.moveTo(-8,y);g.lineTo(11,y);g.stroke()}g.strokeStyle='rgba(10,20,35,.75)';g.lineWidth=1.6;poly([[-8,-3],[-24,-1.5],[-24,1.5],[-8,3]],col);body(13,9,col);g.fillStyle='#cfeaff';g.beginPath();g.ellipse(6,0,5,6,0,0,TAU);g.fill();
    g.save();g.rotate(T*18);g.strokeStyle='rgba(235,245,255,.9)';g.lineWidth=3;g.beginPath();g.moveTo(-22,0);g.lineTo(22,0);g.moveTo(0,-22);g.lineTo(0,22);g.stroke();g.restore();g.fillStyle='#223';g.beginPath();g.arc(0,0,3,0,TAU);g.fill()}}
function render(){g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(DPR*S,0,0,DPR*S,0,0);g.save();g.translate(rnd(-5,5)*shake,rnd(-5,5)*shake);
  // approach arrows
  for(const p of ports){if(p.any)continue;const c=TYPES[p.type||p.k].col,hot=draw_&&draw_.p.type===p.k;g.save();g.translate(p.x,p.y);g.rotate(p.a);for(let i=0;i<3;i++){const x=-58+i*18+((T*24)%18);g.globalAlpha=hot?1:.6;g.strokeStyle=c;g.lineWidth=hot?5:3.5;g.beginPath();g.moveTo(x,-10);g.lineTo(x+9,0);g.lineTo(x,10);g.stroke()}g.restore()}g.globalAlpha=1;
  if(draw_){const p=ports.find(o=>o.k===draw_.p.type);if(p){g.strokeStyle=TYPES[p.k].col;g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,34+Math.sin(T*8)*5,0,TAU);g.stroke()}}
  for(const p of planes)if(p.path.length){g.strokeStyle=p.land?TYPES[p.type].col:'rgba(255,255,255,.9)';g.lineWidth=p.land?4.5:3;g.setLineDash(p.land?[]:[9,8]);g.lineDashOffset=-T*30;g.lineCap='round';g.beginPath();g.moveTo(p.x,p.y);for(const q of p.path)g.lineTo(q.x,q.y);g.stroke();g.setLineDash([])}
  for(const p of planes){const t=TYPES[p.type];g.save();g.translate(p.x+16*p.z*(p.landing?Math.max(0,1-p.landing):1),p.y+22*p.z*(p.landing?Math.max(0,1-p.landing):1));g.rotate(p.h);g.scale(p.z*.92,p.z*.92);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,0,21,6,0,0,TAU);g.ellipse(0,0,6,19,0,0,TAU);g.fill();g.restore()}
  for(const p of planes){const t=TYPES[p.type];if(p.near){g.fillStyle=`rgba(255,60,50,${.22+.18*Math.sin(T*16)})`;g.strokeStyle='#ff4036';g.lineWidth=2.5;g.beginPath();g.arc(p.x,p.y,34,0,TAU);g.fill();g.stroke()}
    else if(!p.land&&!p.path.length){g.strokeStyle=t.col;g.globalAlpha=.55;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,29,0,TAU);g.stroke();g.globalAlpha=1}
    g.save();g.translate(p.x,p.y);g.rotate(p.h);g.scale(p.z,p.z);craft(p.type,t.col);g.restore()}
  for(const s of storms){g.save();g.translate(s.x,s.y);for(let i=0;i<7;i++){const a=i*.9+T*.3;g.fillStyle='rgba(70,82,120,.55)';g.beginPath();g.arc(Math.cos(a)*s.r*.45,Math.sin(a*1.3)*s.r*.3,s.r*.5,0,TAU);g.fill()}if(Math.sin(T*6+s.r+s.vx)>.9){g.strokeStyle='#fff3a0';g.lineWidth=3;g.beginPath();g.moveTo(4,-14);g.lineTo(-7,4);g.lineTo(3,4);g.lineTo(-5,22);g.stroke()}g.restore()}
  for(const p of pending){const x=clamp(p.x,28,W-28),y=clamp(p.y,70,H-70),c=TYPES[p.type].col,k=1+Math.sin(T*12)*.12;g.save();g.translate(x,y);g.scale(k,k);g.fillStyle='rgba(16,36,58,.85)';g.beginPath();g.arc(0,0,18,0,TAU);g.fill();g.strokeStyle=c;g.lineWidth=3.5;g.stroke();g.fillStyle=c;g.font='900 22px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('!',0,1);g.restore()}
  for(const p of fx){g.globalAlpha=clamp(p.t/p.l*1.5,0,1);g.fillStyle=p.c;if(p.text){g.font='900 26px system-ui';g.textAlign='center';g.fillText(p.text,p.x,p.y)}else{g.beginPath();g.arc(p.x,p.y,p.r*(1.5-p.t/p.l),0,TAU);g.fill()}}g.globalAlpha=1;g.restore()}
function hud(){if(state!=='run'&&state!=='ending')return;$('landed').innerHTML=`<small>LANDED</small>✈ ${score}${score<F.goal?' / '+F.goal:' ★'}`;$('lives').innerHTML='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(3-Math.max(0,lives));
  $('slow').textContent=`🐢 ${Math.ceil(slowLeft)}`;const s=$('say');s.textContent=paused?'Paused · you can still draw paths':msg.text||'';s.style.opacity=paused?1:clamp(msg.t*3,0,1);s.style.color=paused?'#fff':msg.c}
function buttons(){$('slow').classList.toggle('on',slow);$('fast').classList.toggle('on',fast);$('pause').classList.toggle('on',paused);$('pause').textContent=paused?'▶':'⏸'}

/* ---------- menu and input ---------- */
function choices(){const a=$('fields');a.innerHTML='';FIELDS.forEach((f,i)=>{const locked=i>0&&!stars[FIELDS[i-1].name],b=document.createElement('button');b.className=i===fi?'on':'';b.disabled=locked;b.textContent=f.name;const s=document.createElement('small'),st=stars[f.name]||0;
    s.textContent=locked?'🔒 Win the one before':st?'★'.repeat(st)+'☆'.repeat(3-st)+(best[f.name]?` · best ${best[f.name]}`:''):f.note;b.append(s);b.onclick=()=>{load(i);choices()};a.append(b)})}
function toMenu(){state='menu';$('hud').style.display=$('end').style.display='none';$('menu').style.display='flex';load(fi);choices()}
function toggle(k){if(state!=='run')return;if(k==='slow'){slow=!slow&&slowLeft>1;fast=false}if(k==='fast'){fast=!fast;slow=false}if(k==='pause')paused=!paused;buttons()}
$('go').onclick=$('again').onclick=start;$('back').onclick=$('quit').onclick=toMenu;for(const k of['slow','fast','pause'])$(k).onclick=()=>toggle(k);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='m'){muted=!muted;return}if(state==='menu')return;if(k==='escape')toMenu();if(k==='s')toggle('slow');if(k==='f')toggle('fast');if(k===' '||k==='p'){e.preventDefault();if(e.target.tagName!=='BUTTON'||k==='p')toggle('pause')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run'){paused=true;buttons()}});
F=FIELDS[0];resize();load(0);choices();
let last=performance.now();
function loop(now){const dt=Math.min(.04,(now-last)/1000);last=now;if(!window.HOLD){update(dt);render();hud()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__sl={step(n){for(let i=0;i<n;i++)update(1/30)},draw(){render();hud()},choose(i){load(i);choices()},unlock(){for(const f of FIELDS)stars[f.name]=1;choices()},
 // used for testing: draw a path through the given points exactly as a finger would
 route(id,pts){const p=planes.find(p=>p.id===id);if(!p||p.landing)return false;draw_=null;beginPath_({x:p.x,y:p.y},-1);if(!draw_)return false;draw_.p.path=[];draw_.p=p;p.path=[];p.land=null;for(const q of pts)extendPath(q);const ok=!!p.land;draw_=null;return ok},
 get s(){return{state,score,lives,planes,ports,pending,storms,W,H,S,play}}};

/* ---------- portal: its mute button; Esc closes the game from the airfield menu ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
