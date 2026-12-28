// Truck Art Studio (ages 12+). Brought in as written; changes: the claude.ai-only download hook is
// removed (a normal download link works here), and the portal hookup (mute, Esc) is at the end.
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const COLORS=['#e63946','#ff7b25','#ffc53d','#fff4da','#7cc947','#1f9d55','#119d8f','#23b5e8','#1d5fd1','#2b2a7c','#7b3fbf','#d63aa0','#ff8fab','#8a4b2a','#8d99ae','#17121f'];
const lum=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255};
const contrast=c=>lum(c)>.55?'#2b2a7c':'#ffc53d';
/* ---------- the truck, facing left, in a 1100 x 620 space ---------- */
const P=d=>new Path2D(d);
const PANELS=[
 {k:'crown',name:'Crown'},
 {k:'cargo',name:'Cargo frame',d:'M350 185 H1045 V478 H350 Z'},
 {k:'panel',name:'Cargo panel',d:'M392 222 H1003 V440 H392 Z'},
 {k:'cab',name:'Cab',d:'M92 470 V290 Q96 236 132 216 Q158 196 214 194 H342 V478 H92 Z'},
 {k:'door',name:'Door',d:'M214 318 H326 V462 H214 Z'},
 {k:'skirt',name:'Lower rail',d:'M350 478 H1045 V512 H350 Z'},
 {k:'bumper',name:'Bumper',d:'M44 470 H342 V522 Q342 532 330 532 H66 Q44 532 44 510 Z'}];
const CROWNS=['M108 198 Q120 120 250 96 Q330 82 372 40 Q412 92 452 112 L456 186 H344 V196 Z','M112 198 Q112 110 232 104 Q262 40 312 104 Q330 74 372 56 Q432 76 456 140 V186 H344 V196 Z','M108 198 V128 L150 90 L192 128 L236 78 L282 128 L330 62 L380 128 L420 92 L456 128 V186 H344 V196 Z'];
const path=(k,t)=>k==='crown'?P(CROWNS[t.crown]):P(PANELS.find(p=>p.k===k).d);
const fresh=()=>({paint:{crown:'#e63946',cargo:'#1d5fd1',panel:'#fff4da',cab:'#1f9d55',door:'#ffc53d',skirt:'#e63946',bumper:'#8d99ae'},border:{},crown:0,hub:0,chains:false,lights:false,flaps:true,reflect:false,stamps:[]});
let D=fresh(),history=[],tab='paint',color='#e63946',border='none',motif='peacock',sel=-1,order=-1,money=0,done=[],garage=[],muted=false,T=0;
try{const s=JSON.parse(localStorage.getItem('truckart')||'{}');money=s.money||0;done=s.done||[];garage=s.garage||[];if(s.current&&s.current.paint)D=s.current}catch(e){}
const persist=()=>{try{localStorage.setItem('truckart',JSON.stringify({money,done,garage,current:D}))}catch(e){}};
const snap=()=>{history.push(JSON.stringify(D));if(history.length>60)history.shift()};

/* ---------- motifs, each drawn about 100 units wide around 0,0 ---------- */
const E=(g,x,y,rx,ry,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,r,0,TAU);g.fill()};
const poly=(g,pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill()};
const MOTIFS={
 peacock:{name:'Peacock',draw(g,c){for(let i=0;i<9;i++){const a=Math.PI*(1.02+i*.12),x=Math.cos(a)*40,y=8+Math.sin(a)*44;g.strokeStyle='#1f9d55';g.lineWidth=7;g.beginPath();g.moveTo(0,16);g.lineTo(x,y);g.stroke();E(g,x,y,10,12,'#119d8f',a+1.57);E(g,x,y,6,7,'#ffc53d');E(g,x,y,3.5,4,'#1d5fd1')}
   E(g,0,22,15,20,'#1d5fd1');g.strokeStyle='#1d5fd1';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(0,14);g.quadraticCurveTo(-10,-4,2,-14);g.stroke();E(g,3,-15,9,8,'#1d5fd1');poly(g,[[10,-17],[21,-13],[10,-11]],'#ff7b25');E(g,5,-17,2,2,'#fff');for(const x of[-6,1,8])E(g,x,-29,2.6,2.6,c);g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();g.moveTo(-6,-28);g.lineTo(1,-22);g.lineTo(1,-29);g.moveTo(1,-22);g.lineTo(8,-28);g.stroke();E(g,0,26,7,10,c)}},
 flower:{name:'Flower',draw(g,c){for(let i=0;i<8;i++){const a=i*TAU/8;E(g,Math.cos(a)*27,Math.sin(a)*27,21,11,c,a)}for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;E(g,Math.cos(a)*18,Math.sin(a)*18,12,7,contrast(c),a)}E(g,0,0,13,13,'#fff4da');E(g,0,0,7,7,'#e63946')}},
 eye:{name:'Watching eye',draw(g,c){poly(g,[[-48,0],[-24,-22],[0,-28],[24,-22],[48,0],[24,22],[0,28],[-24,22]],'#fff4da');g.strokeStyle='#17121f';g.lineWidth=6;g.lineJoin='round';g.stroke();E(g,0,0,21,21,c);E(g,0,0,11,11,'#17121f');E(g,-5,-6,5,5,'#fff');g.beginPath();g.moveTo(-46,-12);g.quadraticCurveTo(0,-52,46,-12);g.stroke()}},
 heart:{name:'Heart',draw(g,c){const h=(s,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,36*s);g.bezierCurveTo(-62*s,-4*s,-34*s,-52*s,0,-20*s);g.bezierCurveTo(34*s,-52*s,62*s,-4*s,0,36*s);g.fill()};h(1,contrast(c));h(.78,c);E(g,-16,-14,7,5,'#fff',-.6)}},
 star:{name:'Star',draw(g,c){const s=(r,col,n)=>{const p=[];for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,q=i%2?r*.5:r;p.push([Math.cos(a)*q,Math.sin(a)*q])}poly(g,p,col)};s(48,c,8);s(28,contrast(c),8);E(g,0,0,8,8,'#fff4da')}},
 moon:{name:'Moon and star',draw(g,c){g.fillStyle=c;g.beginPath();g.arc(-6,0,38,.55,TAU-.55);g.arc(12,0,30,TAU-.75,.75,true);g.fill();const p=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?6:15;p.push([22+Math.cos(a)*q,Math.sin(a)*q])}poly(g,p,c)}},
 hills:{name:'Mountain scene',draw(g){g.save();g.beginPath();g.ellipse(0,0,62,44,0,0,TAU);g.clip();g.fillStyle='#23b5e8';g.fillRect(-62,-44,124,88);E(g,30,-22,10,10,'#ffc53d');poly(g,[[-62,20],[-26,-26],[8,20]],'#5b6c9d');poly(g,[[-38,-10],[-26,-26],[-14,-10],[-22,-13],[-28,-7]],'#fff');poly(g,[[-18,20],[20,-14],[62,20]],'#7386b8');poly(g,[[8,-3],[20,-14],[32,-3],[22,-6]],'#fff');g.fillStyle='#1f9d55';g.fillRect(-62,14,124,30);g.fillStyle='#23b5e8';g.beginPath();g.moveTo(-8,14);g.quadraticCurveTo(14,26,-20,44);g.lineTo(4,44);g.quadraticCurveTo(30,26,2,14);g.fill();for(const x of[-44,-34,36,48]){poly(g,[[x-7,30],[x,8],[x+7,30]],'#0d5c33')}g.restore();g.strokeStyle='#ffc53d';g.lineWidth=6;g.beginPath();g.ellipse(0,0,62,44,0,0,TAU);g.stroke();g.strokeStyle='#e63946';g.lineWidth=2;g.stroke()}},
 fish:{name:'Fish',draw(g,c){poly(g,[[22,0],[48,-24],[40,0],[48,24]],contrast(c));E(g,-6,0,36,21,c);for(let i=0;i<3;i++){g.strokeStyle=contrast(c);g.lineWidth=3.5;g.beginPath();g.arc(-12+i*13,0,13,-1,1);g.stroke()}E(g,-28,-5,7,7,'#fff');E(g,-29,-5,3.5,3.5,'#17121f');poly(g,[[-8,-20],[6,-34],[14,-17]],contrast(c))}},
 parrot:{name:'Parrot',draw(g,c){poly(g,[[6,14],[44,44],[28,46],[-6,26]],'#119d8f');E(g,0,6,18,28,'#1f9d55',-.45);E(g,-10,-24,16,15,'#7cc947');g.fillStyle='#e63946';g.beginPath();g.moveTo(-23,-30);g.quadraticCurveTo(-44,-26,-32,-8);g.quadraticCurveTo(-30,-20,-20,-18);g.fill();E(g,-12,-27,4,4,'#fff');E(g,-13,-27,2,2,'#17121f');E(g,6,8,9,19,c,-.45);g.strokeStyle='#8a4b2a';g.lineWidth=6;g.beginPath();g.moveTo(-36,36);g.lineTo(18,32);g.stroke()}},
 lamp:{name:'Lantern',draw(g,c){g.strokeStyle='#ffc53d';g.lineWidth=4;g.beginPath();g.moveTo(0,-48);g.lineTo(0,-34);g.stroke();poly(g,[[-18,-22],[0,-38],[18,-22]],contrast(c));E(g,0,6,26,30,c);E(g,0,6,14,30,'rgba(255,255,255,.35)');g.fillStyle='#ffc53d';g.fillRect(-20,-24,40,7);g.fillRect(-18,32,36,7);E(g,0,8,7,11,'#fff4da');for(const x of[-10,0,10]){g.fillRect(x-1.5,39,3,9)}}},
 diamond:{name:'Diamond band',draw(g,c){for(const x of[-34,0,34]){poly(g,[[x,-22],[x+17,0],[x,22],[x-17,0]],c);poly(g,[[x,-11],[x+8,0],[x,11],[x-8,0]],contrast(c));E(g,x,0,3,3,'#fff4da')}}},
 vase:{name:'Rose pot',draw(g,c){g.strokeStyle='#1f9d55';g.lineWidth=4;for(const[x,y]of[[-24,-20],[0,-36],[24,-20]]){g.beginPath();g.moveTo(0,12);g.quadraticCurveTo(x*.3,y*.5,x,y);g.stroke();E(g,x*.6-4,y*.4,9,4,'#1f9d55',.6);E(g,x,y,12,12,c);g.strokeStyle='#fff4da';g.lineWidth=2;g.beginPath();g.arc(x,y,6,0,5);g.stroke();g.strokeStyle='#1f9d55';g.lineWidth=4}poly(g,[[-22,8],[22,8],[14,44],[-14,44]],'#ff7b25');g.fillStyle='#ffc53d';g.fillRect(-24,6,48,7);E(g,0,26,7,7,'#1d5fd1')}}};
function textStamp(g,s){g.font='900 46px Georgia,serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(s.text).width;g.lineJoin='round';g.lineWidth=12;g.strokeStyle=contrast(s.c);g.strokeText(s.text,0,0);g.lineWidth=4;g.strokeStyle='#17121f';g.strokeText(s.text,0,0);g.fillStyle=s.c;g.fillText(s.text,0,0);return w}
function drawStamp(g,s){g.save();g.translate(s.x,s.y);g.rotate(s.r);g.scale(s.s*(s.flip?-1:1),s.s);if(s.m==='text'){if(s.flip)g.scale(-1,1);s.w=textStamp(g,s)}else MOTIFS[s.m].draw(g,s.c);g.restore()}

/* ---------- drawing the truck ---------- */
const BORDERS={none:'Plain',dots:'Dots',zig:'Zigzag',diam:'Diamonds',scal:'Scallops',stripe:'Stripes'};
function trim(g,p,kind,base){const c=contrast(base);g.save();g.clip(p);g.lineJoin='round';
  // bands run along the outline; only the inner half shows because of the clip
  if(kind==='dots'){g.strokeStyle=c;g.lineWidth=26;g.lineCap='round';g.setLineDash([.1,22]);g.stroke(p);g.strokeStyle='#e63946'===base?'#fff4da':'#e63946';g.lineWidth=12;g.stroke(p)}
  else if(kind==='zig'){g.strokeStyle=c;g.lineWidth=28;g.setLineDash([9,9]);g.stroke(p);g.strokeStyle='#fff4da';g.lineWidth=12;g.lineDashOffset=9;g.stroke(p)}
  else if(kind==='diam'){g.strokeStyle='#17121f';g.lineWidth=30;g.stroke(p);g.strokeStyle=c;g.lineWidth=24;g.lineCap='round';g.setLineDash([2,24]);g.stroke(p);g.strokeStyle='#fff4da';g.lineWidth=8;g.stroke(p)}
  else if(kind==='scal'){g.strokeStyle=c;g.lineCap='round';g.lineWidth=34;g.setLineDash([.1,30]);g.stroke(p);g.strokeStyle=base;g.lineWidth=12;g.stroke(p)}
  else if(kind==='stripe'){for(const[w,col]of[[34,'#17121f'],[28,c],[20,'#fff4da'],[12,'#e63946'===base?'#1d5fd1':'#e63946']]){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}}
  g.restore()}
function panelFill(g,t,k){const p=path(k,t),base=t.paint[k];g.fillStyle=base;g.fill(p);trim(g,p,t.border[k]||'none',base);
  g.save();g.clip(p);const b={crown:[40,200],cargo:[185,480],panel:[222,440],cab:[194,478],door:[318,462],skirt:[478,512],bumper:[470,532]}[k],gr=g.createLinearGradient(0,b[0],0,b[1]);gr.addColorStop(0,'rgba(255,255,255,.22)');gr.addColorStop(.35,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=gr;g.fill(p);g.restore();
  g.strokeStyle='#17121f';g.lineWidth=3.5;g.stroke(p)}
function wheel(g,x,y,hub,a){E(g,x,y,68,68,'#17121f');E(g,x,y,55,55,'#2c2734');g.save();g.translate(x,y);g.rotate(a);const cols=[['#e63946','#ffc53d'],['#1d5fd1','#fff4da'],['#1f9d55','#ff7b25']][hub];E(g,0,0,40,40,'#cfd5e0');E(g,0,0,33,33,cols[0]);
  if(hub===0)for(let i=0;i<8;i++){const q=i*TAU/8;E(g,Math.cos(q)*19,Math.sin(q)*19,11,6,cols[1],q)}else if(hub===1){const p=[];for(let i=0;i<12;i++){const q=i*TAU/12,r=i%2?12:30;p.push([Math.cos(q)*r,Math.sin(q)*r])}poly(g,p,cols[1])}else for(let i=0;i<3;i++){g.strokeStyle=cols[1];g.lineWidth=7;g.beginPath();g.arc(0,0,27-i*9,i,i+4.4);g.stroke()}
  E(g,0,0,9,9,'#cfd5e0');g.restore()}
function chains(g,x0,x1,y,t,sway){for(let x=x0;x<=x1;x+=19){const s=Math.sin(t*4+x*.05)*sway,len=20+(x/19%2)*9;g.strokeStyle='#cfd5e0';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y+len);g.stroke();for(let i=5;i<len;i+=7)E(g,x+s*i/len,y+i,2.6,3.4,'#e8ecf2');poly(g,[[x+s,y+len-2],[x+s+7,y+len+9],[x+s,y+len+15],[x+s-7,y+len+9]],'#ffc53d')}}
function truck(g,t,time=0,spin=0,sway=1.2,night=false){
  E(g,560,602,520,20,'rgba(0,0,0,.25)');
  g.fillStyle='#2c2734';g.fillRect(120,500,930,40);
  if(t.flaps){for(const x of[1052]){g.fillStyle='#17121f';g.fillRect(x,486,34,104);E(g,x+17,530,11,11,'#e63946');E(g,x+17,530,5,5,'#ffc53d');g.fillStyle='#ffc53d';g.fillRect(x+4,566,26,5)}}
  panelFill(g,t,'crown');panelFill(g,t,'cargo');panelFill(g,t,'panel');panelFill(g,t,'cab');panelFill(g,t,'door');panelFill(g,t,'skirt');
  // windows, grille and mirrors
  const win=P('M128 300 V276 Q132 236 160 226 Q176 218 204 218 V300 Z M218 218 H322 V300 H218 Z');g.fillStyle=night?'#ffe08a':'#a9def0';g.fill(win);g.strokeStyle='#17121f';g.lineWidth=5;g.stroke(win);E(g,268,276,17,19,'#8a5a3a');E(g,268,262,20,12,'#fff4da');g.fillStyle='rgba(255,255,255,.5)';poly(g,[[232,296],[260,224],[276,224],[248,296]],'rgba(255,255,255,.4)');
  g.fillStyle='#cfd5e0';g.fillRect(94,352,44,80);g.fillStyle='#2c2734';for(let i=0;i<6;i++)g.fillRect(99,358+i*12,34,6);
  g.strokeStyle='#cfd5e0';g.lineWidth=6;g.beginPath();g.moveTo(96,290);g.lineTo(62,268);g.stroke();E(g,58,270,12,22,'#cfd5e0');E(g,58,270,7,16,'#8fd3f4');
  g.fillStyle='#cfd5e0';g.fillRect(300,372,16,6);
  panelFill(g,t,'bumper');for(let x=78;x<320;x+=34)E(g,x,501,8,8,x%68?'#e63946':'#ffc53d');
  E(g,108,450,20,20,'#cfd5e0');E(g,108,450,14,14,night?'#fff6c0':'#ffe58a');
  if(night){const gr=g.createLinearGradient(100,450,-200,500);gr.addColorStop(0,'rgba(255,240,170,.55)');gr.addColorStop(1,'rgba(255,240,170,0)');poly(g,[[100,440],[-220,420],[-220,580],[100,462]],gr)}
  g.fillStyle='#2c2734';for(const x of[208,838,986]){g.beginPath();g.arc(x,540,82,Math.PI,TAU);g.fill()}
  for(const x of[208,838,986])wheel(g,x,540,t.hub,spin);
  if(t.reflect)for(let x=372;x<1040;x+=30){poly(g,[[x,487],[x+11,495],[x,503],[x-11,495]],(x/30|0)%2?'#ffc53d':'#fff4da')}
  for(const s of t.stamps)drawStamp(g,s);
  if(t.lights){const cols=['#ff3b3b','#ffd23d','#3dff8f','#3dc8ff'];let i=0;const bulb=(x,y)=>{const c=cols[(i+++(time*5|0))%4];if(night){E(g,x,y,13,13,c+'55')}E(g,x,y,5.5,5.5,c)};for(let x=362;x<=1040;x+=33)bulb(x,185);for(let y=210;y<=470;y+=33)bulb(1045,y);for(let x=130;x<=330;x+=33)bulb(x,194)}
  if(t.chains){chains(g,56,330,532,time,sway*3);chains(g,362,1040,512,time,sway*3)}}

/* ---------- editor canvas ---------- */
const cv=$('c'),g=cv.getContext('2d');let S=1,OX=0,OY=0,CW=0,CH=0;
function resize(){const b=$('view').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);CW=b.width;CH=b.height;cv.width=CW*d;cv.height=CH*d;S=Math.min(CW/1085,CH/600);OX=(CW-1085*S)/2-15*S;OY=(CH-600*S)/2-25*S;g.setTransform(d*S,0,0,d*S,d*OX,d*OY);render()}
function render(){g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.restore();
  g.save();g.setTransform(1,0,0,1,0,0);const gr=g.createLinearGradient(0,0,0,cv.height);gr.addColorStop(0,'#5b3b86');gr.addColorStop(.76,'#c77b8d');gr.addColorStop(.761,'#5a4a63');gr.addColorStop(1,'#382c42');g.fillStyle=gr;g.fillRect(0,0,cv.width,cv.height);g.restore();
  truck(g,D,T,0,.5);const s=D.stamps[sel];if(s&&tab!=='paint'){const r=box(s);g.save();g.translate(s.x,s.y);g.rotate(s.r);g.strokeStyle='#fff';g.lineWidth=3/S;g.setLineDash([8/S,6/S]);g.strokeRect(-r.w/2,-r.h/2,r.w,r.h);g.restore()}}
const box=s=>s.m==='text'?{w:((s.w||200)+24)*s.s,h:66*s.s}:{w:(s.m==='hills'?136:112)*s.s,h:104*s.s};
function hitStamp(x,y){for(let i=D.stamps.length-1;i>=0;i--){const s=D.stamps[i],b=box(s),c=Math.cos(-s.r),n=Math.sin(-s.r),dx=x-s.x,dy=y-s.y,u=dx*c-dy*n,v=dx*n+dy*c;if(Math.abs(u)<Math.max(b.w/2,20/S)&&Math.abs(v)<Math.max(b.h/2,20/S))return i}return-1}
const probe=document.createElement('canvas').getContext('2d');
function hitPanel(x,y){const order_=['door','bumper','panel','skirt','cab','cargo','crown'];return order_.find(k=>probe.isPointInPath(path(k,D),x,y))}
let drag=null;
function world(e){const b=cv.getBoundingClientRect();return{x:(e.clientX-b.left-OX)/S,y:(e.clientY-b.top-OY)/S}}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audio();const p=world(e);
  if(tab==='paint'){const k=hitPanel(p.x,p.y);if(k){if(D.paint[k]!==color||(D.border[k]||'none')!==border){snap();D.paint[k]=color;D.border[k]=border;pop(400);changed()}}return}
  let i=hitStamp(p.x,p.y);
  if(i<0){if(tab==='art'&&hitPanel(p.x,p.y)){snap();D.stamps.push({m:motif,c:color,x:p.x,y:p.y,s:1,r:0,flip:false});i=D.stamps.length-1;pop(620)}else{sel=-1;side();render();return}}else snap();
  sel=i;drag={id:e.pointerId,dx:D.stamps[i].x-p.x,dy:D.stamps[i].y-p.y,moved:false};cv.setPointerCapture(e.pointerId);side();changed()});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=world(e),s=D.stamps[sel];if(!s)return;s.x=clamp(p.x+drag.dx,50,1060);s.y=clamp(p.y+drag.dy,40,560);render()});
for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,()=>{if(drag){drag=null;changed()}});
function changed(){persist();checkOrder();render()}

/* ---------- side panel ---------- */
const TABS={paint:'🎨 Paint',art:'🦚 Art',words:'✍ Words',trim:'✨ Trim'};
function swatches(){return el('div',{className:'sw'},...COLORS.map(c=>{const b=el('button',{className:c===color?'on':''});b.style.background=c;b.ariaLabel='Colour '+c;b.onclick=()=>{color=c;const s=D.stamps[sel];if(s&&tab!=='paint'){snap();s.c=c;changed()}side()};return b}))}
function btn(label,fn,on,off){const b=el('button',{textContent:label,className:on?'on':'',disabled:!!off});b.onclick=fn;return b}
function edit(f){const s=D.stamps[sel];if(!s)return;snap();f(s);pop(500);side();changed()}
function selTools(){const none=!D.stamps[sel];return el('div',{},el('h3',{textContent:'Selected piece'}),el('div',{className:'row'},
  btn('➖',()=>edit(s=>s.s=Math.max(.4,s.s/1.18)),0,none),btn('➕',()=>edit(s=>s.s=Math.min(2.6,s.s*1.18)),0,none),btn('⟳ Turn',()=>edit(s=>s.r+=Math.PI/12),0,none),btn('⇋ Flip',()=>edit(s=>s.flip=!s.flip),0,none),
  btn('👯 Pair',()=>edit(s=>{const x=clamp(2*697.5-s.x,380,1015);D.stamps.push({...s,x:Math.abs(x-s.x)<40?s.x+90:x,flip:!s.flip,r:-s.r})}),0,none),btn('🗑 Remove',()=>edit(()=>{D.stamps.splice(sel,1);sel=-1}),0,none)))}
const PHRASES=['HORN PLEASE','DRIVE SAFE','LOOK WITH LOVE','CITY TRANSPORT','LION HEART','ROAD KING',"MOM'S BLESSING",'SEE YOU SOON'];
function side(){const tabs=$('tabs');tabs.replaceChildren(...Object.entries(TABS).map(([k,v])=>btn(v,()=>{tab=k;side();render()},tab===k)));
  const body=$('body'),top=body.scrollTop;body.replaceChildren();
  if(tab==='paint'){body.append(el('h3',{textContent:'Colour'}),swatches(),el('h3',{textContent:'Border pattern'}),el('div',{className:'row'},...Object.entries(BORDERS).map(([k,v])=>btn(v,()=>{border=k;side()},border===k))),el('p',{className:'tip',textContent:'Now tap any part of the truck: crown, cargo, cab, door, rail or bumper.'}))}
  else if(tab==='art'){const grid=el('div',{className:'grid'},...Object.entries(MOTIFS).map(([k,m])=>{const c=el('canvas',{width:120,height:120}),x=c.getContext('2d');x.translate(60,60);x.scale(.9,.9);m.draw(x,color);const b=btn('',()=>{motif=k;sel=-1;side();render()},motif===k);b.title=b.ariaLabel=m.name;b.append(c);return b}));
    body.append(el('h3',{textContent:MOTIFS[motif].name}),grid,el('p',{className:'tip',textContent:'Tap the truck to place it. Drag pieces to move them.'}),el('h3',{textContent:'Colour'}),swatches(),selTools())}
  else if(tab==='words'){const inp=el('input',{maxLength:24,placeholder:'Type your own words'});
    const add=t=>{t=t.trim();if(!t)return;snap();D.stamps.push({m:'text',text:t,c:color,x:697,y:262+(D.stamps.filter(s=>s.m==='text').length%3)*70,s:1,r:0,flip:false});sel=D.stamps.length-1;pop(620);side();changed()};
    inp.onkeydown=e=>{if(e.key==='Enter')add(inp.value)};
    body.append(el('h3',{textContent:'Signwriting'}),inp,el('div',{className:'row',style:'margin-top:6px'},btn('Paint it on',()=>add(inp.value))),el('h3',{textContent:'Classics'}),el('div',{className:'row'},...PHRASES.map(t=>btn(t,()=>add(t)))),el('h3',{textContent:'Colour'}),swatches(),selTools())}
  else{const t=(k,l)=>btn(l,()=>{snap();D[k]=!D[k];pop(700);side();changed()},D[k]);
    body.append(el('h3',{textContent:'Extras'}),el('div',{className:'row'},t('chains','⛓ Hanging chains'),t('lights','💡 Party lights'),t('reflect','🔶 Reflectors'),t('flaps','Mud flap')),
      el('h3',{textContent:'Crown shape'}),el('div',{className:'row'},...['Sweep','Dome','Peaks'].map((n,i)=>btn(n,()=>{snap();D.crown=i;pop(500);side();changed()},D.crown===i))),
      el('h3',{textContent:'Wheel art'}),el('div',{className:'row'},...['Petals','Star','Swirl'].map((n,i)=>btn(n,()=>{snap();D.hub=i;pop(500);side();changed()},D.hub===i))),
      el('h3',{textContent:'Start over'}),el('div',{className:'row'},btn('🧽 Clean truck',()=>{snap();D=fresh();sel=-1;side();changed()})))}
  body.scrollTop=top}

/* ---------- customer orders ---------- */
const count=m=>D.stamps.filter(s=>s.m===m).length,words=()=>D.stamps.filter(s=>s.m==='text');
const blue=['#23b5e8','#1d5fd1','#2b2a7c'],green=['#7cc947','#1f9d55','#119d8f'];
const borders=()=>Object.values(D.border).filter(b=>b!=='none').length;
const ORDERS=[
 {who:'Sam Carter',line:'My first truck. Make it cheerful!',pay:3000,need:[['A peacock',()=>count('peacock')>=1],['Red cargo frame',()=>D.paint.cargo==='#e63946'],['Hanging chains',()=>D.chains]]},
 {who:'Grandma Rosa',line:'Flowers, the way my garden has them.',pay:4000,need:[['4 flowers',()=>count('flower')>=4],['Green cab',()=>green.includes(D.paint.cab)],['A rose pot',()=>count('vase')>=1],['2 patterned borders',()=>borders()>=2]]},
 {who:'Mr. Chen',line:'No evil eye on my truck, and tell them to honk.',pay:5000,need:[['2 watching eyes',()=>count('eye')>=2],['Words that say HORN',()=>words().some(s=>/horn/i.test(s.text))],['Party lights',()=>D.lights],['Peaks crown',()=>D.crown===2]]},
 {who:'Diego',line:'I drive up north. Bring the mountains with me.',pay:6500,need:[['A mountain scene',()=>count('hills')>=1],['Blue cargo frame',()=>blue.includes(D.paint.cargo)],['2 parrots',()=>count('parrot')>=2],['Reflectors',()=>D.reflect],['Dome crown',()=>D.crown===1]]},
 {who:'Nadia Transport Co.',line:'Our night fleet must shine.',pay:8000,need:[['Moon and star',()=>count('moon')>=1],['3 lanterns',()=>count('lamp')>=3],['Lights and chains',()=>D.lights&&D.chains],['Our name: NADIA',()=>words().some(s=>/nadia/i.test(s.text))],['4 patterned borders',()=>borders()>=4]]},
 {who:'The Silva family',line:'A wedding procession truck. Spare nothing.',pay:12000,need:[['8 different motifs',()=>new Set(D.stamps.filter(s=>s.m!=='text').map(s=>s.m)).size>=8],['A peacock pair',()=>count('peacock')>=2],['2 hearts',()=>count('heart')>=2],['All 7 parts bordered',()=>borders()>=7],['Every extra switched on',()=>D.chains&&D.lights&&D.reflect&&D.flaps],['A line of your own words',()=>words().some(s=>!PHRASES.includes(s.text))]]}];
function showOrders(){$('purse').textContent=`Earned so far: $${money.toLocaleString('en-US')}`;$('list').replaceChildren(...ORDERS.map((o,i)=>{const locked=i>0&&!done[i-1],b=btn('',()=>{order=i;snap();D=fresh();sel=-1;close_();tab='paint';side();checkOrder();resize()},false,locked);
    b.append(`${done[i]?'✅':locked?'🔒':'🚚'} ${o.who} · $${o.pay.toLocaleString('en-US')}`,el('small',{textContent:locked?'Finish the order above first':`“${o.line}”`}));return b}));open_('orders')}
function checkOrder(){const box_=$('order');if(order<0){if(box_.style.display!=='none'){box_.style.display='none';resize()}return}const o=ORDERS[order],ok=o.need.map(n=>n[1]()),all=ok.every(Boolean);
  const was=box_.style.display;box_.style.display='block';box_.replaceChildren(el('div',{textContent:`${o.who}: “${o.line}”`}),...o.need.map((n,i)=>el('span',{className:ok[i]?'ok':'',textContent:(ok[i]?'✓ ':'○ ')+n[0]})),all?btn('Hand over the keys 🔑',deliver):'');
  const h=box_.offsetHeight;if(was!=='block'||h!==box_.dataset.h*1){box_.dataset.h=h;resize()}}
function deliver(){const o=ORDERS[order],first=!done[order];if(first){money+=o.pay;done[order]=true}persist();$('pTitle').textContent=`${o.who} loves it!`;$('pImg').src=picture();$('pText').textContent=first?`You earned $${o.pay.toLocaleString('en-US')}`:'Delivered again, just for the joy of it';$('pNext').style.display=order<ORDERS.length-1?'':'none';open_('paid');[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,'triangle',.13,i*.12))}

/* ---------- pictures and garage ---------- */
function picture(w=1100){const c=el('canvas',{width:w,height:w*.56}),x=c.getContext('2d');x.scale(w/1100,w/1100);const gr=x.createLinearGradient(0,0,0,616);gr.addColorStop(0,'#5b3b86');gr.addColorStop(.8,'#e89a86');gr.addColorStop(.801,'#4a3d54');gr.addColorStop(1,'#2e2438');x.fillStyle=gr;x.fillRect(0,0,1100,616);x.translate(0,4);truck(x,D,0,0,.4);return c.toDataURL(w>600?'image/png':'image/jpeg',.82)}
const open_=id=>{close_();$(id).style.display='flex'},close_=()=>document.querySelectorAll('.over').forEach(o=>o.style.display='none');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=close_);
function saveTruck(){const url=picture();garage.unshift({thumb:picture(440),design:JSON.stringify(D)});garage=garage.slice(0,6);persist();$('sImg').src=url;$('dl').href=url;open_('saved')}
function showGarage(){$('gallery').replaceChildren(...(garage.length?garage.map((t,i)=>el('figure',{},el('img',{src:t.thumb,alt:'Saved truck '+(i+1)}),el('div',{className:'row',style:'justify-content:center;margin-top:6px'},btn('Open',()=>{snap();D=JSON.parse(t.design);sel=-1;order=-1;close_();side();checkOrder();resize()}),btn('Delete',()=>{garage.splice(i,1);persist();showGarage()})))):[el('p',{textContent:'No trucks yet. Press Save to park one here.'})]));open_('garage')}

/* ---------- road show ---------- */
const sc=$('sc'),sg=sc.getContext('2d');let show=false,dist=0,vel=260,night=false,bounce=0,lastBeat=0;
function startShow(){close_();show=true;dist=0;vel=260;night=false;$('show').style.display='block';audio();horn()}
function stopShow(){show=false;$('show').style.display='none';$('speed').classList.remove('on');$('night').classList.remove('on')}
function drawShow(dt){const d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(sc.width!==W*d||sc.height!==H*d){sc.width=W*d;sc.height=H*d}sg.setTransform(d,0,0,d,0,0);dist+=vel*dt;
  const sky=sg.createLinearGradient(0,0,0,H*.75);sky.addColorStop(0,night?'#0b0d2e':'#4aa0e6');sky.addColorStop(1,night?'#3a2a5e':'#ffd59a');sg.fillStyle=sky;sg.fillRect(0,0,W,H);
  if(night){sg.fillStyle='#fff';for(let i=0;i<80;i++){sg.globalAlpha=.3+.6*Math.abs(Math.sin(T+i));sg.fillRect((i*193)%W,(i*71)%(H*.45),2,2)}sg.globalAlpha=1}
  E(sg,W*.8,H*.18,34,34,night?'#e8eeff':'#fff2a8');
  const S2=Math.min(W/1180,H/760),road=H*.78;
  const ridge=(par,amp,base,col,f)=>{sg.fillStyle=col;sg.beginPath();sg.moveTo(0,H);for(let x=0;x<=W+20;x+=18){const u=x-dist*par;sg.lineTo(x,base-Math.abs(Math.sin(u/f))*amp-Math.sin(u/(f*.31))*amp*.25)}sg.lineTo(W,H);sg.fill()};
  ridge(.06,H*.2,road-H*.08,night?'#24244f':'#8a9ac4',210);ridge(.18,H*.09,road-H*.04,night?'#1c2f3a':'#6b9a5a',140);
  sg.fillStyle=night?'#2a2a2f':'#b9905c';sg.fillRect(0,road-H*.07,W,H);
  for(let i=-2;i<W/230+2;i++){const x=i*230+(dist*.55)%230,n=i-Math.floor((dist*.55)/230),y=road-H*.055;if((n%3+3)%3===0){sg.fillStyle=night?'#6a4a58':'#d9735a';sg.fillRect(x,y-44,74,44);sg.fillStyle=night?'#ffd36b':'#fff4da';sg.fillRect(x+10,y-30,18,30);sg.fillStyle='#119d8f';sg.fillRect(x-4,y-52,82,10)}else{sg.fillStyle='#6b4a32';sg.fillRect(x+30,y-30,9,30);E(sg,x+34,y-44,30,24,night?'#123a2a':'#3f8a4a')}}
  sg.fillStyle='#3d3a45';sg.fillRect(0,road,W,H-road);sg.fillStyle='#fff4da';for(let x=dist%130-130;x<W;x+=130)sg.fillRect(x,road+(H-road)*.55,60,6);
  bounce=Math.sin(T*13)*1.6+Math.sin(T*3.1)*1.2;sg.save();sg.translate(W/2-560*S2,road+14*S2-600*S2+bounce*S2);sg.scale(S2,S2);truck(sg,D,T,-dist/(68*S2||1),3.2,night);sg.restore();
  if(vel>400){sg.strokeStyle='rgba(255,255,255,.5)';sg.lineWidth=2;for(let i=0;i<8;i++){const x=(i*311+dist*2)%W,y=H*.35+i*H*.05;sg.beginPath();sg.moveTo(x,y);sg.lineTo(x+70,y);sg.stroke()}}}

/* ---------- sound ---------- */
let ac;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(A)ac=new A()}
function tone(f,to,d,type='triangle',v=.1,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.setValueAtTime(v,t+d*.7);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
const pop=f=>tone(f,f*1.6,.08,'sine',.09);
function horn(){audio();[[523,0],[659,.16],[784,.32],[659,.48],[1046,.64],[784,.86]].forEach(([f,w])=>{tone(f,f,.18,'sawtooth',.055,w);tone(f*1.26,f*1.26,.18,'square',.025,w)})}

/* ---------- wiring ---------- */
$('bOrders').onclick=showOrders;$('free').onclick=()=>{order=-1;close_();checkOrder()};
$('bUndo').onclick=()=>{const s=history.pop();if(!s)return;D=JSON.parse(s);sel=-1;side();changed()};
$('bShow').onclick=$('pShow').onclick=startShow;$('stop').onclick=stopShow;$('horn').onclick=horn;
$('speed').onclick=()=>{vel=vel>400?260:620;$('speed').classList.toggle('on',vel>400)};$('night').onclick=()=>{night=!night;$('night').classList.toggle('on',night)};
$('bSave').onclick=saveTruck;$('bGal').onclick=showGarage;$('pNext').onclick=showOrders;
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(k==='m')muted=!muted;if(k==='escape'){stopShow();close_()}if(k==='z'&&(e.ctrlKey||e.metaKey))$('bUndo').click();if((k==='delete'||k==='backspace')&&D.stamps[sel])edit(()=>{D.stamps.splice(sel,1);sel=-1});if(k==='h'&&show)horn()});
addEventListener('resize',resize);new ResizeObserver(resize).observe($('view'));
side();resize();
let last=performance.now(),acc=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;if(show)drawShow(dt);else if((D.chains||D.lights)&&!window.HOLD){acc+=dt;if(acc>.05){acc=0;render()}}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__ta={get s(){return{D,sel,order,money,done,garage:garage.length,S,OX,OY}},render,ORDERS};

/* ---------- portal: its mute button; Esc closes the game only when no overlay or road show is open ---------- */
connectPortal((m) => { muted = m; }, () => !show && ![...document.querySelectorAll('.over')].some((o) => o.style.display === 'flex'));
