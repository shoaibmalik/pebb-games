// Cannon Crew (ages 12+). Brought in as written; changes: mixed English crew names, and the portal
// hookup at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
const W=1800,H=900,SEA=850,G=520,DT=1/60,N=W/3|0,STEP=3;
const cv=$('c'),g=cv.getContext('2d');let VW,VH,DPR;
function resize(){DPR=Math.min(devicePixelRatio||1,2);VW=innerWidth;VH=innerHeight;cv.width=VW*DPR;cv.height=VH*DPR;cv.style.width=VW+'px';cv.style.height=VH+'px'}addEventListener('resize',resize);resize();
const MAPS=[
 {name:'Green Hills',sky:['#4aa3ff','#bfe6ff'],far:'#7fc3a0',near:'#57a878',top:'#66c34a',soil:['#9a6a3f','#5d3b27'],sun:'#fff3b0',base:600,amp:[110,60,18],deco:'tree',wind:30},
 {name:'Desert Dunes',sky:['#f0785a','#ffd49a'],far:'#d98a63',near:'#c06f4d',top:'#f2c568',soil:['#d69a50','#8a5a30'],sun:'#ffe27a',base:620,amp:[130,50,10],deco:'cactus',wind:45},
 {name:'Snow Peaks',sky:['#1f2a63','#7d9bd6'],far:'#93a8d0',near:'#6b84b5',top:'#f4f9ff',soil:['#8a9bbd','#414f73'],sun:'#e8eeff',base:590,amp:[170,85,20],deco:'pine',wind:60}];
const WEAPONS=[
 {k:'ball',icon:'⚫',name:'Ball',ammo:99,r:52,dmg:42},
 {k:'split',icon:'✳️',name:'Cluster',ammo:2,r:36,dmg:22},
 {k:'bomb',icon:'💣',name:'Big one',ammo:1,r:96,dmg:66},
 {k:'bounce',icon:'🟢',name:'Bouncer',ammo:3,r:58,dmg:46},
 {k:'drill',icon:'🔩',name:'Digger',ammo:2,r:46,dmg:34}];
const NAMES=[['Jack','Priya','Sarge'],['Rocky','Mimi','Captain']];
const LEVELS=[{name:'Easy bot',ang:7,pow:7,learn:.8},{name:'Medium bot',ang:3.6,pow:3.6,learn:.65},{name:'Hard bot',ang:1.4,pow:1.4,learn:.5},{name:'2 players',pvp:true}];
let mapI=0,level=1,state='menu',hgt=new Float32Array(N),M,crews=[],turn=0,team=0,next=[0,0],shells=[],parts=[],texts=[],crates=[],deco=[],wind=0,ammo,wi=0,T=0,msg={t:0},shake=0,wait=0,over=false,overview=false,drag=null,bot=null,muted=false,cam={x:W/2,y:H/2,z:1},flash=0,shots=0,turnsPlayed=0,clouds=[];
const gh=x=>{const i=clamp(x/STEP,0,N-1.001),a=i|0;return hgt[a]+(hgt[a+1]-hgt[a])*(i-a)};
const solid=(x,y)=>x>=0&&x<W&&y>=gh(x);
const cur=()=>crews[turn];
const isBot=()=>team===1&&!LEVELS[level].pvp;

/* ---------- terrain ---------- */
const land=document.createElement('canvas');land.width=W;land.height=H;const lg=land.getContext('2d');
function paintLand(){lg.clearRect(0,0,W,H);const path=()=>{lg.beginPath();lg.moveTo(0,H);for(let i=0;i<N;i++)lg.lineTo(i*STEP,hgt[i]);lg.lineTo(W,hgt[N-1]);lg.lineTo(W,H);lg.closePath()};
  const gr=lg.createLinearGradient(0,380,0,H);gr.addColorStop(0,M.soil[0]);gr.addColorStop(1,M.soil[1]);path();lg.fillStyle=gr;lg.fill();
  lg.save();path();lg.clip();let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<900;i++){const x=r()*W,y=300+r()*600,d=3+r()*9;lg.fillStyle=r()<.5?'rgba(0,0,0,.13)':'rgba(255,255,255,.09)';lg.beginPath();lg.ellipse(x,y,d,d*.65,r()*3,0,TAU);lg.fill()}
  lg.lineJoin='round';lg.beginPath();for(let i=0;i<N;i++)lg.lineTo(i*STEP,hgt[i]+4);lg.strokeStyle=M.top;lg.lineWidth=26;lg.stroke();lg.strokeStyle='rgba(255,255,255,.35)';lg.lineWidth=6;lg.stroke();lg.restore()}
function genLand(){for(let tries=0;tries<60;tries++){const p=[rnd(0,9),rnd(0,9),rnd(0,9)];for(let i=0;i<N;i++){const x=i*STEP,edge=Math.max(0,1-Math.min(x,W-x)/150);
      hgt[i]=clamp(M.base+M.amp[0]*Math.sin(x/250+p[0])+M.amp[1]*Math.sin(x/103+p[1])+M.amp[2]*Math.sin(x/37+p[2])+edge*edge*260,300,SEA+40)}
    let ok=true;for(const c of[.1,.24,.38,.62,.76,.9])if(gh(W*c)>SEA-70)ok=false;if(ok)break}}
function carve(x,y,r){for(let i=Math.max(0,(x-r)/STEP|0);i<=Math.min(N-1,Math.ceil((x+r)/STEP));i++){const dx=i*STEP-x,q=r*r-dx*dx;if(q<=0)continue;const d=Math.sqrt(q),top=y-d,bot=y+d;
    if(hgt[i]<bot)hgt[i]+=bot-Math.max(hgt[i],top)}
  paintLand();lg.save();lg.globalCompositeOperation='source-atop';lg.strokeStyle='rgba(20,10,10,.4)';lg.lineWidth=12;lg.beginPath();lg.arc(x,y,r+3,0,TAU);lg.stroke();lg.restore()}

/* ---------- setup ---------- */
function newGame(){M=MAPS[mapI];genLand();paintLand();crews=[];const spots=[[.1,.24,.38],[.9,.76,.62]];
  for(let i=0;i<3;i++)for(let t=0;t<2;t++){const x=W*spots[t][i]+rnd(-40,40);crews.push({t,name:NAMES[t][i],x,y:gh(x),vy:0,hp:100,show:100,a:t?135:45,p:55,dead:false,air:false,fall:0,hurt:0,recoil:0})}
  ammo=[WEAPONS.map(w=>w.ammo),WEAPONS.map(w=>w.ammo)];shells=[];parts=[];texts=[];crates=[];next=[0,0];over=false;overview=false;drag=null;bot=null;shots=0;turnsPlayed=0;err=null;
  deco=[];for(let i=0;i<34;i++){const x=rnd(30,W-30);deco.push({x,s:rnd(.6,1.25),dead:false})}
  clouds=[];for(let i=0;i<8;i++)clouds.push({x:rnd(0,W),y:rnd(40,260),s:rnd(.6,1.6)});
  team=1;cam={x:W/2,y:H/2,z:Math.min(VW/W,VH/H)};nextTurn()}
function alive(t){return crews.filter(c=>c.t===t&&!c.dead)}
function say(t,c='#fff7e6',d=1.6){msg={t:d,text:t,c}}
function nextTurn(){if(checkOver())return;team^=1;const list=crews.filter(c=>c.t===team);let c;do{c=list[next[team]%3];next[team]++}while(c.dead);turn=crews.indexOf(c);
  turnsPlayed++;wind=Math.round(rnd(-M.wind,M.wind)*Math.min(1,.35+turnsPlayed*.09));c.fuel=90;overview=false;drag=null;
  if(ammo[team][wi]<=0||isBot())wi=0;
  if(turnsPlayed>2&&Math.random()<.28&&crates.length<2)crates.push({x:rnd(120,W-120),y:-30,kind:Math.random()<.5?'hp':'ammo'});
  state='aim';say(isBot()?`${c.name}'s turn`:`${c.name}, take aim!`,team?'#8fc0ff':'#ff9aa2',1.4);bot=isBot()?{t:.9,plan:null}:null;hud()}
function checkOver(){const a=alive(0).length,b=alive(1).length;if(a&&b)return false;over=true;state='over';const pvp=LEVELS[level].pvp;
  $('eTitle').textContent=!a&&!b?'It’s a draw!':a?(pvp?'Red crew wins!':'🏆 You win!'):(pvp?'Blue crew wins!':'The bot wins');
  $('eSub').textContent=`${shots} shots fired · ${a||b} of 3 left standing`;
  setTimeout(()=>{if(state!=='over')return;$('end').style.display='flex';$('hud').style.display='none'},1500);
  if(a&&(!b))[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,'triangle',.14,i*.12));else tone(300,90,.8,'sawtooth',.1);return true}

/* ---------- ballistics (shared by shells, preview and bot) ---------- */
const muzzle=(c,a)=>{const r=a*Math.PI/180;return[c.x+Math.cos(r)*30,c.y-20-Math.sin(r)*30]};
function launch(c,a,p){const r=a*Math.PI/180,v=p*11.5,[x,y]=muzzle(c,a);return{x,y,vx:Math.cos(r)*v,vy:-Math.sin(r)*v}}
function advance(s,w){s.vx+=w*3*DT;s.vy+=G*DT;s.x+=s.vx*DT;s.y+=s.vy*DT}
function hitCrew(s,owner,age){for(const c of crews)if(!c.dead&&(c!==owner||age>.25)&&Math.hypot(s.x-c.x,s.y-(c.y-14))<19)return c;return null}

/* ---------- firing and damage ---------- */
function fire(){const c=cur();if(state!=='aim'||c.air)return;const w=WEAPONS[wi];if(ammo[team][wi]<=0)return;if(w.ammo<99)ammo[team][wi]--;shots++;
  shells=[{...launch(c,c.a,c.p),w,age:0,bounces:0,owner:c,trail:[]}];state='fly';c.recoil=1;drag=null;overview=false;
  const[mx,my]=muzzle(c,c.a);for(let i=0;i<14;i++)parts.push({x:mx,y:my,vx:Math.cos(c.a*Math.PI/180)*rnd(40,220)+rnd(-40,40),vy:-Math.sin(c.a*Math.PI/180)*rnd(40,220)+rnd(-40,40),t:.6,l:.6,r:rnd(4,10),c:'#e8e2d8',g:-30});
  boom(.25,900);tone(180,50,.25,'square',.12);hud()}
function damage(c,d){if(c.dead||d<1)return;d=Math.round(d);c.hp=Math.max(0,c.hp-d);c.hurt=.6;texts.push({x:c.x,y:c.y-50,t:1.3,s:'-'+d,c:'#fff'});if(c.hp<=0)kill(c)}
function kill(c){if(c.dead)return;c.dead=true;c.hp=0;say(`${c.name} is out!`,'#ffc43d');for(let i=0;i<26;i++)parts.push({x:c.x,y:c.y-14,vx:rnd(-200,200),vy:rnd(-340,-40),t:1.1,l:1.1,r:rnd(3,7),c:i%2?(c.t?'#3d8bff':'#ef4e5a'):'#fff7e6',g:600})}
function explode(x,y,r,dmg){carve(x,y,r);shake=Math.min(1.4,r/55);flash=r>80?.5:.18;boom(r/120,500);
  for(const c of crews){if(c.dead)continue;const d=Math.hypot(c.x-x,c.y-14-y);if(d<r+20){damage(c,dmg*clamp(1.15-d/(r+20),0,1));c.vy=-Math.max(0,140*(1-d/(r+20)));c.air=true;c.fall=c.y}}
  for(const t of deco)if(Math.abs(t.x-x)<r)t.dead=true;
  parts.push({x,y,vx:0,vy:0,t:.35,l:.35,r:r,c:'ring',g:0});
  for(let i=0;i<r*.7;i++){const a=rnd(0,TAU),v=rnd(30,r*5);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,t:rnd(.4,1.1),l:1.1,r:rnd(3,9),c:i%3===0?M.soil[0]:i%3===1?'#ffb02e':'#ff6a3d',g:700})}
  for(let i=0;i<r*.2;i++)parts.push({x:x+rnd(-r,r)*.6,y:y+rnd(-r,r)*.5,vx:rnd(-25,25),vy:rnd(-60,-15),t:rnd(.8,1.6),l:1.6,r:rnd(12,26),c:'smoke',g:-14})}
function shellStep(s){const w=s.w;s.age+=DT;
  if(s.drilling){s.x+=s.dx;s.y+=s.dy;s.drilling-=DT;carve(s.x,s.y,13);parts.push({x:s.x,y:s.y,vx:rnd(-90,90),vy:rnd(-160,-20),t:.5,l:.5,r:4,c:M.soil[0],g:600});
    if(s.drilling<=0||hitCrew(s,s.owner,1)){explode(s.x,s.y,w.r,w.dmg);return false}return true}
  advance(s,wind);s.trail.push(s.x,s.y);if(s.trail.length>40)s.trail.splice(0,2);
  if(w.k==='split'&&!s.child&&s.vy>=0){for(let i=-2;i<=2;i++)shells.push({x:s.x,y:s.y,vx:s.vx+i*55,vy:s.vy-Math.abs(i)*8,w,age:1,bounces:0,owner:s.owner,trail:[],child:true});tone(700,1200,.15);return false}
  if(s.x<-200||s.x>W+200)return false;
  if(s.y>SEA){for(let i=0;i<20;i++)parts.push({x:s.x,y:SEA,vx:rnd(-90,90),vy:rnd(-360,-60),t:.8,l:.8,r:rnd(3,7),c:'#cdefff',g:800});boom(.2,1800);return false}
  if(w.k==='bounce'&&s.age>4){explode(s.x,s.y,w.r,w.dmg);return false}
  const c=hitCrew(s,s.owner,s.age);
  if(c||solid(s.x,s.y)){
    if(w.k==='bounce'&&!c&&s.bounces<3){s.bounces++;const m=(gh(s.x+6)-gh(s.x-6))/12,l=Math.hypot(m,1),nx=m/l,ny=-1/l,d=s.vx*nx+s.vy*ny;s.vx=(s.vx-2*d*nx)*.66;s.vy=(s.vy-2*d*ny)*.66;s.y=gh(s.x)-3;tone(420,260,.1,'sine',.12);if(Math.hypot(s.vx,s.vy)>60)return true}
    if(w.k==='drill'&&!c){const v=Math.hypot(s.vx,s.vy)||1;s.drilling=.55;s.dx=s.vx/v*4;s.dy=Math.abs(s.vy/v)*4+1;return true}
    explode(s.x,s.y,w.r,w.dmg);return false}
  return true}

/* ---------- bot ---------- */
let err=null;
function botPlan(){const me=cur(),lv=LEVELS[level];
  const options=[0];if(ammo[team][2]>0&&alive(team^1).some(c=>c.hp>45))options.push(2);if(ammo[team][3]>0)options.push(3);if(ammo[team][1]>0)options.push(1);if(ammo[team][4]>0)options.push(4);
  let best={score:-1e9};
  for(let a=12;a<=168;a+=3)for(let p=18;p<=100;p+=3){const s=launch(me,a,p);let age=0,hit=null;
    for(let i=0;i<420;i++){advance(s,wind);age+=DT;hit=hitCrew(s,me,age);if(hit||solid(s.x,s.y)||s.y>SEA||s.x<-200||s.x>W+200)break}
    if(!(hit||solid(s.x,s.y)))continue;
    let score=-1e9,near=1e9;for(const c of alive(team^1))near=Math.min(near,Math.hypot(c.x-s.x,c.y-14-s.y));
    for(const k of options){const w=WEAPONS[k];let v=-near*.01-(k?3:0);
      for(const c of crews){if(c.dead)continue;const d=Math.hypot(c.x-s.x,c.y-14-s.y);if(d<w.r+20){const dm=Math.min(c.hp,w.dmg*clamp(1.15-d/(w.r+20),0,1)),val=dm+(dm>=c.hp?35:0);v+=c.t===team?-val*1.6:val}}
      if(k===1)v*=.8;if(k===4&&hit)v-=10;if(v>score){score=v;var bk=k}}
    if(score>best.score)best={score,a,p,k:bk}}
  if(best.a===undefined)best={a:135,p:60,k:0};
  if(!err)err={a:rnd(-1,1),p:rnd(-1,1)};else{err.a=err.a*lv.learn+rnd(-.4,.4);err.p=err.p*lv.learn+rnd(-.4,.4)}
  return{a:clamp(best.a+err.a*lv.ang,5,175),p:clamp(best.p+err.p*lv.pow,10,100),k:best.k}}

/* ---------- sound ---------- */
let ac,noise;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function tone(f,to,d,type='triangle',v=.12,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function boom(s,f){if(!ac||muted)return;const t=ac.currentTime,src=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain();src.buffer=noise;fl.type='lowpass';fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(60,t+.7);a.gain.setValueAtTime(Math.min(.6,.2+s*.4),t);a.gain.exponentialRampToValueAtTime(.001,t+.3+s*.6);src.connect(fl).connect(a).connect(ac.destination);src.start(t);src.stop(t+1)}

/* ---------- update ---------- */
function move(c,d,dt){if(state!=='aim'||c.air||c.fuel<=0)return;const nx=clamp(c.x+d*60*dt,14,W-14),dy=gh(nx)-c.y;if(dy<-Math.abs(nx-c.x)*2.4-1)return;c.fuel=Math.max(0,c.fuel-Math.abs(nx-c.x));c.x=nx;if(dy>14){c.air=true;c.fall=c.y}else c.y=gh(nx)}
const held={};
function update(dt){T+=dt;msg.t-=dt;shake=Math.max(0,shake-dt*2);flash=Math.max(0,flash-dt*2);
  for(const c of clouds){c.x+=wind*dt*.5+4*dt;if(c.x>W+150)c.x=-150;if(c.x<-150)c.x=W+150}
  if(state==='menu')return;
  for(const c of crews){c.hurt-=dt;c.recoil=Math.max(0,c.recoil-dt*4);c.show+=(c.hp-c.show)*Math.min(1,dt*4);
    if(c.dead)continue;const gy=gh(c.x);
    if(!c.air&&gy>c.y+2){c.air=true;c.fall=c.y;c.vy=0}
    if(c.air){c.vy+=G*1.4*dt;c.y+=c.vy*dt;if(c.vy>0&&c.y>=gh(c.x)){c.y=gh(c.x);c.air=false;c.vy=0;const drop=c.y-c.fall;if(drop>55)damage(c,(drop-55)*.22)}}
    if(c.y>SEA+8){say(`${c.name} fell in the water!`,'#8fe3ff');kill(c)}
    for(let i=crates.length-1;i>=0;i--){const k=crates[i];if(Math.abs(k.x-c.x)<28&&Math.abs(k.y-(c.y-12))<34){if(k.kind==='hp'){const n=Math.min(30,100-c.hp);c.hp+=n;texts.push({x:c.x,y:c.y-50,t:1.3,s:'+'+n+' health',c:'#8dff9a'})}else{const w=1+(Math.random()*4|0);ammo[c.t][w]++;texts.push({x:c.x,y:c.y-50,t:1.3,s:'+1 '+WEAPONS[w].name,c:'#ffc43d'})}tone(660,1320,.2);crates.splice(i,1);hud()}}}
  for(let i=crates.length-1;i>=0;i--){const k=crates[i];const gy=gh(k.x)-13;if(k.y<gy)k.y=Math.min(gy,k.y+90*dt);else k.y=Math.min(gy,k.y+400*dt)+0;if(k.y>SEA)crates.splice(i,1)}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t<=0)parts.splice(i,1)}
  for(let i=texts.length-1;i>=0;i--){const t=texts[i];t.t-=dt;t.y-=34*dt;if(t.t<=0)texts.splice(i,1)}
  const c=cur();
  if(state==='aim'){if(c.dead){state='settle';wait=1}
    else if(bot){bot.t-=dt;if(!bot.plan){if(bot.t<=0&&!c.air){
          if(!alive(team^1).length)return;
          bot.plan=botPlan();wi=bot.plan.k;bot.t=.5;hud()}}
      else{c.a+=clamp(bot.plan.a-c.a,-80*dt,80*dt);c.p+=clamp(bot.plan.p-c.p,-60*dt,60*dt);hud();if(Math.abs(c.a-bot.plan.a)<.5&&Math.abs(c.p-bot.plan.p)<.5&&(bot.t-=dt)<=0){c.a=bot.plan.a;c.p=bot.plan.p;fire();bot=null}}}
    else{if(held.a){c.a=clamp(c.a+held.a*(held.ta>.35?45:12)*dt,0,180);held.ta=(held.ta||0)+dt}else held.ta=0;
      if(held.p){c.p=clamp(c.p+held.p*(held.tp>.35?40:10)*dt,10,100);held.tp=(held.tp||0)+dt}else held.tp=0;
      if(held.m)move(c,held.m,dt);hud()}}
  else if(state==='fly'){const n=shells.length;for(let k=0;k<1;k++){for(let i=shells.length-1;i>=0;i--)if(!shellStep(shells[i]))shells.splice(i,1)}
    if(!shells.length){state='settle';wait=1.3;hud()}}
  else if(state==='settle'){wait-=dt;if(wait<=0&&!crews.some(c=>c.air&&!c.dead)){nextTurn()}}}

/* ---------- camera ---------- */
function camStep(dt){const fit=Math.min(VW/W,VH/H),z=overview||state==='menu'?(state==='menu'?Math.max(VW/W,VH/H):fit):fit>=.55?fit:Math.max(fit,Math.min(VH/H,VW/760));
  let fx=W/2,fy=H/2;if(state!=='menu'&&!overview){const s=shells[0];if(s){fx=s.x;fy=s.y}else if(crews[turn]){fx=crews[turn].x+(crews[turn].t?-1:1)*150;fy=crews[turn].y}}
  const k=1-Math.exp(-dt*5),hw=VW/z/2,hh=VH/z/2;cam.z+=(z-cam.z)*k;
  fx=hw*2>=W?W/2:clamp(fx,hw,W-hw);const ch=state==='menu'?0:$('ctl').offsetHeight,bottom=H+(ch?Math.max(0,ch+12-(H-SEA)*cam.z)/cam.z:0);fy=hh*2>=bottom?bottom-hh:clamp(fy,hh,bottom-hh);
  cam.x+=(fx-cam.x)*k;cam.y+=(fy-cam.y)*k}

/* ---------- drawing ---------- */
function cloud(x,y,s){g.fillStyle='rgba(255,255,255,.75)';g.beginPath();for(const[a,b,r]of[[0,0,30],[34,-12,38],[74,2,28],[36,10,32]]){g.moveTo(x+(a+r)*s,y+b*s);g.arc(x+a*s,y+b*s,r*s,0,TAU)}g.fill()}
function hills(base,amp,col,par,f){const off=(cam.x-W/2)*par;g.fillStyle=col;g.beginPath();g.moveTo(-1200,1400);for(let x=-1200;x<=W+1200;x+=30)g.lineTo(x,base+Math.sin((x-off)/f)*amp+Math.sin((x-off)/(f*.37))*amp*.35);g.lineTo(W+1200,1400);g.fill()}
function drawDeco(t){if(t.dead)return;const y=gh(t.x);if(y>SEA-10)return;g.save();g.translate(t.x,y+3);g.scale(t.s,t.s);
  if(M.deco==='cactus'){g.strokeStyle='#3f8a52';g.lineCap='round';g.lineWidth=11;g.beginPath();g.moveTo(0,0);g.lineTo(0,-46);g.moveTo(0,-22);g.lineTo(-15,-22);g.lineTo(-15,-36);g.moveTo(0,-28);g.lineTo(14,-28);g.lineTo(14,-42);g.stroke()}
  else{g.fillStyle='#6b4a32';g.fillRect(-4,-18,8,19);if(M.deco==='pine'){for(let i=0;i<3;i++){g.fillStyle='#2c6353';g.beginPath();g.moveTo(-24+i*5,-14-i*15);g.lineTo(0,-44-i*15);g.lineTo(24-i*5,-14-i*15);g.fill()}g.fillStyle='#fff';g.beginPath();g.moveTo(-6,-67);g.lineTo(0,-75);g.lineTo(6,-67);g.fill()}
    else{for(const[a,b,r,c]of[[-11,-28,15,'#3e9a44'],[11,-30,15,'#48a94c'],[0,-42,18,'#55bb56']]){g.fillStyle=c;g.beginPath();g.arc(a,b,r,0,TAU);g.fill()}}}g.restore()}
function drawCrew(c,i){if(c.dead){const y=gh(c.x);if(y<SEA){g.fillStyle='#d8d3e8';g.beginPath();g.roundRect(c.x-11,y-26,22,28,[11,11,2,2]);g.fill();g.fillStyle='#8a83a6';g.fillRect(c.x-2,y-21,4,14);g.fillRect(c.x-6,y-17,12,4)}return}
  const col=c.t?'#3d8bff':'#ef4e5a',dark=c.t?'#2358ad':'#a82c3c',active=i===turn&&state!=='over';
  g.save();g.translate(c.x,c.y);
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(0,1,24,5,0,0,TAU);g.fill();
  const r=c.a*Math.PI/180;g.save();g.translate(0,-20);g.rotate(-r);const back=c.recoil*9;g.fillStyle='#2e2b3d';g.beginPath();g.roundRect(-8-back,-8,40,16,5);g.fill();g.fillStyle='#55506e';g.fillRect(24-back,-9.5,8,19);g.fillRect(-4-back,-8,5,16);g.restore();
  // gunner
  const face=c.a>90?-1:1,hx=-face*19;g.fillStyle=col;g.beginPath();g.roundRect(hx-8,-24,16,23,6);g.fill();g.fillStyle='#e0a878';g.beginPath();g.arc(hx,-31,8.5,0,TAU);g.fill();g.fillStyle=dark;g.beginPath();g.arc(hx,-33,9,Math.PI,TAU);g.fill();g.fillRect(hx-2+face*6,-34,7,3);
  g.fillStyle=c.hurt>0?'#fff':'#1b1430';g.beginPath();g.arc(hx+face*3.5,-31,c.hurt>0?2.6:1.6,0,TAU);g.fill();
  g.fillStyle=col;g.beginPath();g.roundRect(-16,-18,32,12,4);g.fill();
  for(const x of[-11,11]){g.fillStyle='#6b4a32';g.beginPath();g.arc(x,-7,8,0,TAU);g.fill();g.fillStyle='#c99a5e';g.beginPath();g.arc(x,-7,3,0,TAU);g.fill()}
  // health and name
  g.fillStyle='rgba(27,20,48,.75)';g.beginPath();g.roundRect(-30,-66,60,22,7);g.fill();g.fillStyle='rgba(255,255,255,.2)';g.fillRect(-25,-51,50,4);g.fillStyle=c.show>45?'#7ee26b':c.show>20?'#ffc43d':'#ff6a5a';g.fillRect(-25,-51,50*c.show/100,4);
  g.fillStyle='#fff';g.font='900 11px system-ui';g.textAlign='center';g.fillText(c.name,0,-55);
  if(active){g.fillStyle='#ffc43d';const b=Math.sin(T*6)*4;g.beginPath();g.moveTo(-9,-84+b);g.lineTo(9,-84+b);g.lineTo(0,-72+b);g.fill()}
  g.restore()}
function preview(c){const s=launch(c,c.a,c.p);g.fillStyle='#fff';for(let i=1;i<=30;i++){advance(s,0);if(solid(s.x,s.y))break;if(i%3===0){g.globalAlpha=1-i/34;g.beginPath();g.arc(s.x,s.y,4,0,TAU);g.fill()}}g.globalAlpha=1}
function draw(){const m=M||MAPS[mapI];g.setTransform(DPR,0,0,DPR,0,0);
  const sky=g.createLinearGradient(0,0,0,VH);sky.addColorStop(0,m.sky[0]);sky.addColorStop(1,m.sky[1]);g.fillStyle=sky;g.fillRect(0,0,VW,VH);
  g.translate(VW/2,VH/2);g.scale(cam.z,cam.z);g.translate(-cam.x+rnd(-9,9)*shake,-cam.y+rnd(-9,9)*shake);
  g.save();g.shadowColor=m.sun;g.shadowBlur=60;g.fillStyle=m.sun;g.beginPath();g.arc(W*.78+(cam.x-W/2)*.6,140,48,0,TAU);g.fill();g.restore();
  for(const c of clouds)cloud(c.x,c.y,c.s);
  hills(520,60,m.far,.4,210);hills(640,50,m.near,.2,160);
  for(const t of deco)drawDeco(t);
  g.drawImage(land,0,0);
  crews.forEach(drawCrew);
  for(const k of crates){const gy=gh(k.x)-13;if(k.y<gy-2){g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(k.x-13,k.y-10);g.lineTo(k.x,k.y-42);g.lineTo(k.x+13,k.y-10);g.stroke();g.fillStyle='#ff7a59';g.beginPath();g.arc(k.x,k.y-40,22,Math.PI,TAU);g.fill()}
    g.fillStyle='#b9834a';g.beginPath();g.roundRect(k.x-14,k.y-14,28,28,4);g.fill();g.strokeStyle='#6b4a32';g.lineWidth=3;g.stroke();g.fillStyle=k.kind==='hp'?'#e8334a':'#2e2b3d';if(k.kind==='hp'){g.fillRect(k.x-3,k.y-9,6,18);g.fillRect(k.x-9,k.y-3,18,6)}else{g.font='900 18px system-ui';g.textAlign='center';g.fillText('★',k.x,k.y+6)}}
  if(state==='aim'&&!bot&&crews[turn]&&!cur().air)preview(cur());
  for(const s of shells){for(let i=0;i<s.trail.length;i+=2){g.fillStyle=`rgba(255,255,255,${i/s.trail.length*.55})`;g.beginPath();g.arc(s.trail[i],s.trail[i+1],2+i/s.trail.length*4,0,TAU);g.fill()}
    const r=s.w.k==='bomb'?13:s.child?5:8;g.fillStyle=s.w.k==='bounce'?'#3fc46b':s.w.k==='drill'?'#b9c2d4':'#242033';g.beginPath();g.arc(s.x,s.y,r,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(s.x-r*.3,s.y-r*.3,r*.28,0,TAU);g.fill();
    if(s.w.k==='bomb'){g.fillStyle='#ffb02e';g.beginPath();g.arc(s.x+rnd(-3,3),s.y-r-4,4,0,TAU);g.fill()}
    if(s.y<cam.y-VH/cam.z/2){const top=cam.y-VH/cam.z/2+90;g.fillStyle='#fff';g.beginPath();g.moveTo(s.x-10,top);g.lineTo(s.x,top-14);g.lineTo(s.x+10,top);g.fill()}}
  for(const p of parts){const k=clamp(p.t/p.l,0,1);if(p.c==='ring'){g.fillStyle=`rgba(255,240,180,${k})`;g.beginPath();g.arc(p.x,p.y,p.r*(1.15-k*.6),0,TAU);g.fill()}
    else if(p.c==='smoke'){g.fillStyle=`rgba(70,60,80,${k*.35})`;g.beginPath();g.arc(p.x,p.y,p.r*(1.6-k),0,TAU);g.fill()}
    else{g.globalAlpha=Math.min(1,k*2);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r*(.4+k*.6),0,TAU);g.fill();g.globalAlpha=1}}
  g.fillStyle='rgba(30,120,200,.82)';g.beginPath();g.moveTo(-1200,1500);for(let x=-1200;x<=W+1200;x+=20)g.lineTo(x,SEA+Math.sin(x/45+T*2.4)*6);g.lineTo(W+1200,1500);g.fill();
  g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=4;g.beginPath();for(let x=-1200;x<=W+1200;x+=20)g.lineTo(x,SEA+Math.sin(x/45+T*2.4)*6);g.stroke();
  g.textAlign='center';g.font='900 26px system-ui';for(const t of texts){g.lineWidth=5;g.strokeStyle='#1b1430';g.globalAlpha=Math.min(1,t.t*2);g.strokeText(t.s,t.x,t.y);g.fillStyle=t.c;g.fillText(t.s,t.x,t.y);g.globalAlpha=1}
  g.setTransform(DPR,0,0,DPR,0,0);if(flash>0){g.fillStyle=`rgba(255,240,200,${flash*.5})`;g.fillRect(0,0,VW,VH)}
  if(drag&&drag.on){g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=3;g.setLineDash([6,6]);g.beginPath();g.moveTo(drag.x,drag.y);g.lineTo(drag.cx,drag.cy);g.stroke();g.setLineDash([]);g.beginPath();g.arc(drag.x,drag.y,9,0,TAU);g.stroke()}}

/* ---------- HUD ---------- */
function hud(){if(!crews.length||state==='menu')return;const c=cur(),mine=state==='aim'&&!bot;
  for(const t of[0,1]){const el=$('t'+t),hp=crews.filter(x=>x.t===t).reduce((a,b)=>a+b.hp,0);el.querySelector('span').textContent=LEVELS[level].pvp?(t?'Blue crew':'Red crew'):(t?LEVELS[level].name:'Your crew');el.querySelector('i').style.width=hp/3+'%'}
  const n=Math.ceil(Math.abs(wind)/12);$('wind').innerHTML=`<small style="opacity:.7">WIND</small><br>${wind===0?'calm':wind>0?'▶'.repeat(n)+' '+wind:(-wind)+' '+'◀'.repeat(n)}`;
  $('ang').textContent=Math.round(c.a)+'°';$('pow').textContent=Math.round(c.p);$('fuel').textContent=Math.round(c.fuel||0);
  [...$('weap').children].forEach((b,i)=>{const a=ammo[team][i];b.classList.toggle('on',i===wi);b.disabled=!mine||a<=0;b.lastChild.textContent=a>=99?b.dataset.n:`${b.dataset.n} ×${a}`});
  for(const b of document.querySelectorAll('#mL,#mR,[data-a],[data-p],#fire'))b.disabled=!mine}
function pick(i){if(state==='aim'&&!bot&&ammo[team][i]>0){wi=i;hud()}}
WEAPONS.forEach((w,i)=>{const b=document.createElement('button');b.className='w';b.dataset.n=w.name;b.append(w.icon);b.append(document.createElement('small'));b.onclick=()=>pick(i);$('weap').append(b)});

/* ---------- menu and input ---------- */
function choices(){for(const[id,list,get,set]of[['maps',MAPS,()=>mapI,i=>{mapI=i;preview0()}],['modes',LEVELS,()=>level,i=>level=i]]){const box=$(id);box.innerHTML='';list.forEach((o,i)=>{const b=document.createElement('button');b.className='opt'+(get()===i?' on':'');b.textContent=o.name;b.onclick=()=>{set(i);choices()};box.append(b)})}}
function preview0(){M=MAPS[mapI];genLand();paintLand();crews=[];deco=[];for(let i=0;i<34;i++)deco.push({x:rnd(30,W-30),s:rnd(.6,1.25)});clouds=[];for(let i=0;i<8;i++)clouds.push({x:rnd(0,W),y:rnd(40,260),s:rnd(.6,1.6)});shells=[];parts=[];texts=[];crates=[];wind=10}
function start(){audio();$('menu').style.display=$('end').style.display='none';$('hud').style.display='block';newGame()}
function toMenu(){state='menu';$('hud').style.display=$('end').style.display='none';$('menu').style.display='flex';preview0()}
$('go').onclick=$('again').onclick=start;$('back').onclick=toMenu;$('fire').onclick=()=>{if(!bot)fire()};$('view').onclick=()=>overview=!overview;
for(const b of document.querySelectorAll('[data-a],[data-p],#mL,#mR')){const key=b.dataset.a?'a':b.dataset.p?'p':'m',v=key==='m'?(b.id==='mL'?-1:1):+(b.dataset.a||b.dataset.p);
  b.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(state!=='aim'||bot)return;held[key]=v;const c=cur();if(key==='a')c.a=clamp(c.a+v,0,180);if(key==='p')c.p=clamp(c.p+v,10,100);b.setPointerCapture(e.pointerId)});
  for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held[key]=0)}
cv.addEventListener('pointerdown',e=>{if(state!=='aim'||bot)return;audio();drag={x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,on:false,id:e.pointerId};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.cx=e.clientX;drag.cy=e.clientY;const dx=drag.x-e.clientX,dy=e.clientY-drag.y,d=Math.hypot(dx,dy);drag.on=d>14;if(!drag.on)return;
  const c=cur(),max=Math.min(VW,VH)*.42;let a=Math.atan2(dy,dx)*180/Math.PI;if(a<0)a=a<-90?180:0;c.a=a;c.p=clamp(d/max*100,10,100);hud()});
cv.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id){const go=drag.on;drag=null;if(go&&state==='aim'&&!bot)fire()}});
cv.addEventListener('pointercancel',()=>drag=null);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='m'){muted=!muted;return}if(k==='escape'&&state!=='menu'){toMenu();return}if(state==='menu'||state==='over')return;if(k==='v'){overview=!overview;return}
  if(state!=='aim'||bot)return;if(k===' '){e.preventDefault();if(!e.repeat)fire();return}if(k>='1'&&k<='5'){pick(+k-1);return}
  const map={arrowleft:['a',1],arrowright:['a',-1],arrowup:['p',1],arrowdown:['p',-1],a:['m',-1],d:['m',1]}[k];if(!map)return;e.preventDefault();const[key,v]=map;if(!e.repeat){const c=cur();if(key==='a')c.a=clamp(c.a+v,0,180);if(key==='p')c.p=clamp(c.p+v,10,100)}held[key]=v});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='arrowright')held.a=0;if(k==='arrowup'||k==='arrowdown')held.p=0;if(k==='a'||k==='d')held.m=0});
addEventListener('blur',()=>{held.a=held.p=held.m=0;drag=null});

choices();preview0();
let last=performance.now(),acc=0;
function loop(now){acc+=Math.min(.1,(now-last)/1000);last=now;if(!window.HOLD){while(acc>=DT){update(DT);acc-=DT}camStep(1/60);draw()}else acc=0;requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__cc={step(n){for(let i=0;i<n;i++){update(DT);if(i%3===0)camStep(DT*3)}},draw(){camStep(.05);draw()},fire,botPlan,pick,set(a,p,k){const c=cur();c.a=a;c.p=p;wi=k},autoplay(){if(state==='aim'&&!bot)bot={t:.1,plan:null}},choose(m,l){mapI=m;level=l},get s(){return{state,team,turn,crews,wind,shots,turnsPlayed,ammo,crates,overview}}};

/* ---------- portal: its mute button; Esc closes the game from the battle menu ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
