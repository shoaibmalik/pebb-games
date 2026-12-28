// Rickshaw Rush (ages 12+). Brought in as written; the only changes are three.js from npm
// instead of a CDN, and the portal hookup (mute button, Esc to stop) at the end.
import * as THREE from 'three';
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0], clamp=THREE.MathUtils.clamp;

/* ---------- renderer, sky, light ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xf0a077,55,190);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,600);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
scene.background=canvasTex(4,512,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#3d3479');s.addColorStop(.28,'#9a5a93');s.addColorStop(.47,'#f08a6c');s.addColorStop(.58,'#ffc98a');s.addColorStop(1,'#ffc98a');g.fillStyle=s;g.fillRect(0,0,w,h)});
scene.add(new THREE.HemisphereLight(0xcfd4ff,0x8a5a44,1.25));
const sun=new THREE.DirectionalLight(0xffc089,2.6);sun.position.set(-18,26,12);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
Object.assign(sun.shadow.camera,{left:-24,right:24,top:30,bottom:-30,near:1,far:90});sun.shadow.bias=-.0006;sun.target.position.set(0,0,-14);scene.add(sun,sun.target);
const disc=new THREE.Mesh(new THREE.CircleGeometry(16,48),new THREE.MeshBasicMaterial({color:0xffe2a0,fog:false}));disc.position.set(34,30,-300);scene.add(disc);

/* ---------- builders ---------- */
const mats={};const M=(c,o={})=>mats[c+JSON.stringify(o)]||(mats[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.8,...o}));
const GEO={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,18),ball:new THREE.IcosahedronGeometry(1,1),cone:new THREE.ConeGeometry(1,1,12)};
function mesh(p,geo,mat,x,y,z,sx=1,sy=1,sz=1,shadow=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;p.add(m);return m}
const box=(p,c,x,y,z,w,h,d,o)=>mesh(p,GEO.box,typeof c==='object'?c:M(c,o),x,y,z,w,h,d);
const cyl=(p,c,x,y,z,r,h,o)=>mesh(p,GEO.cyl,M(c,o),x,y,z,r,h,r);
const ball=(p,c,x,y,z,r)=>mesh(p,GEO.ball,M(c,{flatShading:true}),x,y,z,r,r,r);
function wheel(p,x,y,z,r){const w=new THREE.Group();w.position.set(x,y,z);const t=cyl(w,0x1d1a20,0,0,0,r,r*.55);t.rotation.z=Math.PI/2;const h=cyl(w,0xd9d4c7,0,0,0,r*.45,r*.6,{metalness:.6,roughness:.35});h.rotation.z=Math.PI/2;box(w,0x5a5560,0,0,0,r*.66,r*.14,r*.8);p.add(w);return w}

/* truck-art panel: the look that makes the rickshaw special */
function art(base){return canvasTex(256,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  g.lineWidth=8;g.strokeStyle='#ffc23d';g.strokeRect(6,6,w-12,h-12);g.lineWidth=4;g.strokeStyle='#fff4de';g.strokeRect(16,16,w-32,h-32);
  const cols=['#ffc23d','#0f9d8a','#e23d3d','#fff4de','#3a6df0'];
  const flower=(x,y,r)=>{for(let i=0;i<8;i++){g.fillStyle=cols[i%2?1:0];g.beginPath();g.ellipse(x+Math.cos(i*.785)*r*.65,y+Math.sin(i*.785)*r*.65,r*.45,r*.22,i*.785,0,7);g.fill()}g.fillStyle=cols[3];g.beginPath();g.arc(x,y,r*.28,0,7);g.fill()};
  flower(w/2,h/2,34);flower(52,h/2,20);flower(w-52,h/2,20);
  for(let x=28;x<w-20;x+=18){g.fillStyle=cols[(x/18|0)%5];g.beginPath();g.moveTo(x,20);g.lineTo(x+9,34);g.lineTo(x+18,20);g.fill();g.beginPath();g.arc(x+9,h-24,5,0,7);g.fill()}})}

/* ---------- people: faces, hair and Pakistani / everyday clothing ---------- */
const geos={};const G_=(k,f)=>geos[k]||(geos[k]=f());
const part=(p,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>mesh(p,geo,mat,x,y,z,sx,sy,sz,true);
const sph=(t0=0,t1=Math.PI,p0=0,p1=Math.PI*2)=>G_('s'+[t0,t1,p0,p1],()=>new THREE.SphereGeometry(1,24,18,p0,p1,t0,t1));
const tube=(top,bot,len)=>G_('t'+[top,bot,len],()=>new THREE.CylinderGeometry(top,bot,len,14).translate(0,-len/2,0));
const lathe=pts=>G_('l'+pts,()=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),28));
const cloth=(c,o={})=>M(c,{roughness:.92,side:THREE.DoubleSide,...o});
const fabrics={};
function fabric(base,accent){return fabrics[base+accent]||(fabrics[base+accent]=new THREE.MeshStandardMaterial({roughness:.85,side:THREE.DoubleSide,map:canvasTex(512,256,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle=accent;
  for(let y=22,r=0;y<h-60;y+=34,r++)for(let x=(r%2)*22+8;x<w;x+=44){for(let k=0;k<4;k++){g.beginPath();g.ellipse(x+Math.cos(k*1.57)*4,y+Math.sin(k*1.57)*4,4,2,k*1.57,0,7);g.fill()}}
  g.fillRect(0,h-46,w,6);g.fillRect(0,h-8,w,8);for(let x=0;x<w;x+=24){g.beginPath();g.moveTo(x,h-12);g.lineTo(x+12,h-36);g.lineTo(x+24,h-12);g.fill()}})}))}

const CAST=[
 {name:'Auntie Nasreen',f:1,skin:0xc99272,hair:0x2a1b17,top:'kameez',col:'#8e2448',trim:'#f3d9a4',legs:0xefe3cc,dupatta:'head',veil:0x0f8a7c,bag:0x6b3a22},
 {name:'Uncle Bashir',skin:0xb97f5e,hair:0xb9b4ac,top:'kurta',col:'#c9d0d6',trim:'#8d99a6',legs:0xc9d0d6,vest:0x4a3428,cap:'topi',beard:0xc8c3ba},
 {name:'Student Hamza',skin:0xc48a66,hair:0x17100e,top:'shirt',col:'#2f6fd6',trim:'#dbe8ff',legs:0x2b3a5c,pack:0xd9542f},
 {name:'Doctor Sana',f:1,skin:0xd2a07e,hair:0x1d1310,top:'kameez',col:'#127c84',trim:'#c9f0ee',legs:0x1f2a37,coat:1,steth:1,bun:1},
 {name:'Chef Imran',skin:0xb47a58,hair:0x17100e,top:'shirt',col:'#f4f1ea',trim:'#c8c2b4',legs:0x22202a,cap:'chef',moustache:1,sleeves:1,buttons:1},
 {name:'Teacher Ayesha',f:1,skin:0xc8906c,hair:0x2a1b17,top:'kameez',col:'#5b3a8e',trim:'#e6d4ff',legs:0x2d2440,dupatta:'hijab',veil:0xb79bd8,bag:0x23303f},
 {name:'Tourist Lars',skin:0xecc0a2,hair:0xd9b36a,top:'shirt',col:'#ef8a1f',trim:'#fff4de',legs:0x9c8a5c,shorts:1,cap:'peak',pack:0x2e6b4f,camera:1},
 {name:'Bride Mahnoor',f:1,skin:0xd4a080,hair:0x1d1310,top:'lehenga',col:'#b3122e',trim:'#ffcf4d',legs:0xb3122e,dupatta:'head',veil:0xc81f36,jewels:1,bun:1}];
const DRIVER={skin:0xb47a58,hair:0x17100e,top:'kurta',col:'#2f6f62',trim:'#b8e0d2',legs:0x2f3b3a,cap:'topi',moustache:1,vest:0x2a2430};

function person(p,x,z,L){const g=new THREE.Group();g.position.set(x,0,z);p.add(g);
  const skin=M(L.skin,{roughness:.65}),hair=M(L.hair,{roughness:.7}),top=L.f?fabric(L.col,L.trim):cloth(new THREE.Color(L.col).getHex()),plain=cloth(new THREE.Color(L.col).getHex()),dark=M(0x1a1210),gold=M(0xffcf4d,{metalness:.8,roughness:.3});
  /* legs swing from the hip */
  const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*(L.f?.09:.11),.84,0);g.add(l);const c=cloth(L.legs);
    if(L.shorts){part(l,tube(.11,.09,.36),c,0,0,0);part(l,tube(.072,.055,.42),skin,0,-.34,0)}
    else part(l,L.top==='shirt'?tube(.11,.08,.76):tube(L.f?.12:.135,.068,.76),c,0,0,0);
    part(l,sph(),M(L.f?L.jewels?0xffcf4d:0x7a2f3a:0x3a271d),0,-.79,.05,.075,.052,.14);return l});
  /* body */
  const body=L.top==='kurta'?[[.27,.56],[.245,.85],[.215,1.07],[.255,1.3],[.245,1.39],[.075,1.48]]
    :L.top==='shirt'?[[.205,.83],[.2,1.02],[.25,1.3],[.235,1.39],[.075,1.48]]
    :L.top==='kameez'?[[.36,.54],[.28,.8],[.165,1.08],[.215,1.26],[.2,1.39],[.065,1.48]]
    :[[.16,1.0],[.205,1.24],[.195,1.39],[.065,1.48]];
  part(g,lathe(body),top,0,0,0,1,1,.66);
  if(L.top==='lehenga'){part(g,lathe([[.56,.07],[.43,.36],[.27,.72],[.17,1.02]]),top,0,0,0,1,1,.82);part(g,tube(.172,.172,.05),gold,0,1.03,0,1,1,.68)}
  if(L.vest)part(g,lathe([[.232,.9],[.228,1.07],[.268,1.3],[.257,1.395],[.1,1.465]]),cloth(L.vest),0,0,0,1,1,.69);
  if(L.coat){const w=cloth(0xf6f6f2);part(g,G_('coat',()=>new THREE.LatheGeometry([[.33,.66],[.25,.9],[.19,1.09],[.25,1.27],[.235,1.4],[.1,1.47]].map(([r,y])=>new THREE.Vector2(r,y)),28,.42,Math.PI*2-.84)),w,0,0,0,1,1,.74)}
  if(L.buttons)for(let i=0;i<4;i++)for(const s of[-.05,.05])part(g,sph(),dark,s,1.0+i*.1,.158+(i>1?.012:0),.014,.014,.01);
  if(!L.f&&!L.camera){const t=M(new THREE.Color(L.trim).getHex());for(const k of[-1,1])part(g,GEO.box,t,k*.045,1.435,.11,.085,.032,.02).rotation.z=k*.5;
    if(!L.vest&&!L.buttons){part(g,GEO.box,t,0,1.25,.166,.022,.27,.014);for(let i=0;i<3;i++)part(g,sph(),dark,0,1.17+i*.085,.176,.011,.011,.007)}
    if(L.top==='shirt')part(g,tube(.21,.21,.05),dark,0,.875,0,1,1,.67)}
  if(L.vest)for(let i=0;i<4;i++)part(g,sph(),gold,0,1.05+i*.09,.18,.012,.012,.008);
  /* arms swing from the shoulder */
  const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*(L.f?.225:.265),1.37,0);a.rotation.z=s*(L.f?.2:.13);g.add(a);const sleeve=L.coat?cloth(0xf6f6f2):plain;
    part(a,sph(),sleeve,0,-.01,0,.075,.075,.075);
    if(L.top==='shirt'&&!L.sleeves){part(a,tube(.072,.06,.22),sleeve,0,0,0);part(a,tube(.048,.036,.34),skin,0,-.2,0)}
    else{part(a,tube(.072,L.f?.045:.052,.52),sleeve,0,0,0)}
    part(a,sph(),skin,0,-.57,0,.042,.062,.034);
    if(L.jewels)for(let i=0;i<4;i++)part(a,tube(.052,.052,.018),gold,0,-.4-i*.028,0);return a});
  /* head and face */
  part(g,tube(.062,.068,.12),skin,0,1.57,0);
  part(g,sph(),skin,0,1.66,0,.14,.168,.142);
  for(const s of[-1,1]){part(g,sph(),M(0xffffff,{roughness:.4}),s*.052,1.678,.127,.025,.016,.012);part(g,sph(),dark,s*.052,1.678,.138,.012,.012,.006);
    part(g,GEO.box,hair,s*.055,L.f?1.714:1.71,.133,.055,L.f?.008:.016,.012);part(g,sph(),skin,s*.14,1.66,0,.022,.038,.022)}
  part(g,sph(),skin,0,1.64,.14,.019,.03,.022);
  part(g,sph(),M(L.f?0xb3283c:0x8a4a40,{roughness:.45}),0,1.592,.128,L.f?.04:.043,L.f?.014:.008,.012);
  if(L.moustache||L.beard)part(g,GEO.box,L.beard?M(L.beard):hair,0,1.609,.14,.085,.018,.02);
  if(L.beard){const b=M(L.beard,{roughness:1});part(g,sph(1.95,1.19,.35,2.44),b,0,1.66,.002,.15,.2,.156);part(g,sph(),b,0,1.52,.09,.07,.075,.05)}
  if(!L.dupatta){const h=part(g,sph(0,L.f?1.45:1.3),hair,0,1.678,-.012,.152,.168,.157);h.rotation.x=-.32;
    if(L.f){part(g,sph(.5,2.0,Math.PI*.5+1.15,Math.PI*2-2.3),hair,0,1.665,-.012,.156,.172,.16)}}
  if(L.bun)part(g,sph(),hair,0,1.62,-.17,.085,.085,.075);
  if(L.dupatta){const v=cloth(L.veil);
    part(g,sph(0,.85),hair,0,1.675,0,.148,.172,.15).rotation.x=-.12;
    part(g,sph(0,.72),v,0,1.685,-.02,.172,.19,.178).rotation.x=-.25;
    const wrap=L.dupatta==='hijab';
    part(g,sph(.55,wrap?2.15:1.75,Math.PI*.5+.82,Math.PI*2-1.64),v,0,1.672,-.012,.176,.2,.178);
    if(wrap){part(g,lathe([[.27,1.22],[.2,1.38],[.1,1.52],[.085,1.56]]),v,0,0,0,1,1,.78)}
    else{part(g,G_('drape',()=>new THREE.CylinderGeometry(.19,.34,.9,20,1,true,Math.PI*.62,Math.PI*.76)),v,0,1.15,-.01);
      const e=part(g,GEO.box,v,-.14,1.22,.155,.085,.52,.018);e.rotation.z=-.12;
      part(g,GEO.box,gold,-.17,.97,.165,.09,.025,.02).rotation.z=-.12}}
  if(L.jewels){part(g,sph(),gold,0,1.775,.145,.022,.022,.012);for(const s of[-1,1])part(g,sph(),gold,s*.148,1.605,.02,.024,.038,.024);
    for(let i=-4;i<=4;i++)part(g,sph(),gold,i*.022,1.45-Math.cos(i*.33)*.07,.12+Math.cos(i*.33)*.02,.017,.017,.014);part(g,sph(),gold,.022,1.628,.156,.008,.008,.008)}
  if(L.cap==='topi'){part(g,tube(.128,.148,.085),cloth(0xf1ede2),0,1.86,-.012);part(g,sph(0,1.57),cloth(0xf1ede2),0,1.858,-.012,.128,.035,.128)}
  if(L.cap==='chef'){const w=cloth(0xffffff);part(g,tube(.14,.148,.2),w,0,1.98,-.01);part(g,sph(),w,0,2.0,-.01,.19,.095,.19)}
  if(L.cap==='peak'){const c=cloth(0x1f5fa8);part(g,sph(0,1.45),c,0,1.73,-.005,.162,.14,.165);part(g,GEO.box,c,0,1.755,.19,.17,.018,.13)}
  if(L.steth){const k=M(0x222831,{metalness:.5,roughness:.35});const t=part(g,G_('torus',()=>new THREE.TorusGeometry(.11,.012,8,24,Math.PI)),k,0,1.4,.14);t.rotation.z=Math.PI;part(g,sph(),gold,.11,1.27,.165,.03,.03,.015)}
  if(L.pack){const c=cloth(L.pack);part(g,sph(),c,0,1.14,-.22,.19,.25,.13);for(const s of[-1,1])part(g,GEO.box,c,s*.13,1.24,.15,.035,.36,.018)}
  if(L.camera){part(g,GEO.box,M(0x222228),0,1.1,.19,.15,.1,.07);part(g,tube(.035,.035,.06),M(0x55606e,{metalness:.7}),0,1.1,.28).rotation.x=Math.PI/2;for(const s of[-1,1])part(g,GEO.box,dark,s*.08,1.27,.16,.012,.3,.012).rotation.z=s*.22}
  if(L.bag){const c=cloth(L.bag);part(arms[0],GEO.box,c,-.03,-.73,0,.09,.2,.24);part(arms[0],G_('loop',()=>new THREE.TorusGeometry(.06,.01,6,16,Math.PI)),c,-.03,-.63,0).rotation.y=Math.PI/2}
  g.userData={legs,arms,arm:arms[1],look:L};return g}
function sit(g){g.userData.legs.forEach(l=>l.rotation.set(-1.45,0,0))}

function makeRickshaw(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const back=M(0xffffff,{map:art('#1f4fbf'),roughness:.5}),side=M(0xffffff,{map:art('#c22f3a'),roughness:.5});
  box(body,0xc22f3a,0,.62,.15,1.7,.18,2.3,{roughness:.45});
  box(body,back,0,1.08,1.28,1.72,.78,.12);
  for(const s of[-1,1]){box(body,side,s*.84,.98,.72,.08,.56,1.0);box(body,0xffc23d,s*.8,1.65,1.2,.09,1.25,.09,{metalness:.5,roughness:.35});box(body,0xffc23d,s*.76,1.6,-.45,.09,1.3,.09,{metalness:.5,roughness:.35})}
  box(body,0x0f9d8a,0,2.34,.38,1.86,.16,2.05,{roughness:.45});box(body,0xffc23d,0,2.46,.38,1.5,.1,1.7);
  box(body,M(0xffffff,{map:art('#0f9d8a')}),0,2.12,1.3,1.8,.34,.08);
  for(let i=-4;i<=4;i++){const c=[0xffc23d,0xe23d3d,0xfff4de][(i+4)%3];const f=mesh(body,GEO.cone,M(c),i*.21,2.17,1.4,.08,.2,.04);f.rotation.x=Math.PI;ball(body,c,i*.21,2.55,1.25,.055)}
  box(body,0x6b2430,0,.95,.85,1.5,.2,.55);box(body,0x6b2430,0,1.3,1.12,1.5,.55,.14);
  box(body,0xc22f3a,0,.95,-1.05,.82,.8,.55,{roughness:.45});box(body,0xffc23d,0,1.38,-1.02,.9,.1,.62);
  ball(body,0xfff1b0,0,1.06,-1.38,.17).material=new THREE.MeshStandardMaterial({color:0xfff1b0,emissive:0xffd36b,emissiveIntensity:1.6});
  const tail=new THREE.MeshStandardMaterial({color:0xff4a3d,emissive:0xff2010,emissiveIntensity:.5});for(const s of[-1,1])box(body,tail,s*.66,.66,1.33,.24,.14,.06);
  /* driver */
  const d=person(body,0,-.32,DRIVER);d.position.y=.42;d.scale.setScalar(.88);d.rotation.y=Math.PI;sit(d);d.userData.arms.forEach((a,i)=>a.rotation.set(-1.15,0,(i?-1:1)*.06));box(body,0x2b2430,0,1.5,-.8,.66,.05,.05);
  const wheels=[wheel(g,0,.38,-1.32,.38),wheel(g,-.82,.4,.82,.4),wheel(g,.82,.4,.82,.4)];
  const flame=[];for(const s of[-.4,.4]){const f=mesh(body,GEO.cone,new THREE.MeshBasicMaterial({color:0x7fe9ff,transparent:true,opacity:.85}),s,.55,1.72,.14,.7,.14,false);f.rotation.x=Math.PI/2;f.visible=false;flame.push(f)}
  const seat=new THREE.Group();seat.position.set(0,0,.75);body.add(seat);
  g.userData={body,wheels,flame,tail,seat};return g}

/* traffic */
function makeCar(){const g=new THREE.Group(),c=pick([0xf4f1ea,0x3a6df0,0x8f98a8,0x1f8f5f,0xe0662f]);
  box(g,c,0,.68,0,1.75,.55,3.3,{roughness:.35,metalness:.25});box(g,c,0,1.2,.2,1.55,.55,1.7,{roughness:.35,metalness:.25});box(g,0x24324f,0,1.22,.2,1.58,.38,1.5,{roughness:.15,metalness:.5});
  for(const x of[-.85,.85])for(const z of[-1.1,1.1])wheel(g,x,.36,z,.36);for(const s of[-1,1])box(g,0xd8342c,s*.6,.75,1.66,.3,.16,.05);return{g,w:1.75,d:3.3,v:rnd(7,12)}}
function makeBus(){const g=new THREE.Group(),c=pick([0xe23d3d,0x0f9d8a,0x7a4bd0]);
  box(g,c,0,1.75,0,2.35,2.3,5.6);box(g,0x24324f,0,2.15,0,2.38,.7,5.0,{roughness:.2,metalness:.4});box(g,0xffc23d,0,1.25,0,2.39,.22,5.62);box(g,M(0xffffff,{map:art('#8a2a6b')}),0,1.75,2.84,2.0,1.1,.06);
  box(g,0xfff4de,0,2.98,0,2.1,.16,5.2);for(let i=0;i<5;i++)box(g,pick([0x8a5a32,0x3a6df0,0xe0a030]),rnd(-.6,.6),3.3,-2+i,.8,.5,.7);
  for(const x of[-1.1,1.1])for(const z of[-1.9,1.9])wheel(g,x,.52,z,.52);return{g,w:2.35,d:5.6,v:rnd(5,9)}}
function makeBike(){const g=new THREE.Group();wheel(g,0,.33,-.6,.33);wheel(g,0,.33,.6,.33);box(g,pick([0xe23d3d,0x222222,0x3a6df0]),0,.66,0,.3,.3,1.1);box(g,pick([0xfff4de,0x6fb3e0,0xe0a030]),0,1.25,.1,.46,.66,.32);ball(g,0x2b1638,0,1.76,.05,.24);return{g,w:.62,d:1.6,v:rnd(10,16)}}
function makeCart(){const g=new THREE.Group();box(g,0x9a6b3f,0,.9,.5,1.5,.18,2.0);for(let i=0;i<14;i++)ball(g,pick([0xff9a1f,0xffd23d,0x6bbf3a,0xd8342c]),rnd(-.55,.55),1.15+(i>9?.22:0),rnd(-.2,1.2),.19);
  for(const x of[-.85,.85])wheel(g,x,.55,.7,.55);box(g,0x8a6a58,0,.95,-1.2,.55,.6,1.2);box(g,0x8a6a58,0,1.4,-1.85,.3,.5,.4);for(const x of[-.18,.18])for(const z of[-1.6,-.8])box(g,0x6d5244,x,.35,z,.13,.7,.13);return{g,w:1.7,d:3.6,v:rnd(2.5,4.5)}}

/* ---------- world ---------- */
const ROAD=6.2,SEG=22;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,600),M(0xc9966b));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.06,-200);ground.receiveShadow=true;scene.add(ground);
const roadTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#565064';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${Math.random()*.08})`;g.fillRect(Math.random()*w,Math.random()*h,3,3)}
  g.fillStyle='#fff4de';for(const x of[w/3,w*2/3])for(let y=0;y<h;y+=128)g.fillRect(x-4,y,8,70);g.fillStyle='#ffc23d';g.fillRect(14,0,9,h);g.fillRect(w-23,0,9,h)});
const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.9}),asphalt=M(0x565064);
const roadGeo=new THREE.PlaneGeometry(ROAD*2,SEG);
function flat(p,geo,mat,x,y,z){const m=mesh(p,geo,mat,x,y,z,1,1,1,false);m.rotation.x=-Math.PI/2;return m}
const SIGNS=['CHAI CORNER','MEDINA SWEETS','TAILORS','MOBILE HUB','BOOK DEPOT','FRESH JUICE','BAKERS','SPARE PARTS','CLOTH HOUSE','NAAN & KEBAB','OPTICIANS','FRUIT MART'];
const signMats=SIGNS.map((s,i)=>new THREE.MeshBasicMaterial({map:canvasTex(512,128,(g,w,h)=>{g.fillStyle=['#0f6d62','#a82a3a','#27418f','#6a2a78','#b35a12'][i%5];g.fillRect(0,0,w,h);g.strokeStyle='#ffc23d';g.lineWidth=10;g.strokeRect(9,9,w-18,h-18);g.fillStyle='#fff4de';g.textAlign='center';g.textBaseline='middle';let f=62;do{g.font=`900 ${f}px system-ui,sans-serif`;f-=2}while(g.measureText(s).width>w-70);g.fillText(s,w/2,h/2+3)}),color:0xe8e0d8}));
const winTex=canvasTex(64,64,(g)=>{g.fillStyle='#5a3550';g.fillRect(0,0,64,64);g.fillStyle='#ffd98a';g.fillRect(7,7,50,50);g.fillStyle='#5a3550';g.fillRect(30,7,4,50);g.fillRect(7,30,50,4)});
const winLit=new THREE.MeshBasicMaterial({map:winTex,color:0xf0d0b0}),winDark=M(0x41374f,{roughness:.25,metalness:.4});
function shop(p,side,z,w){
  const h=rnd(4.5,10),depth=4,x=side*(ROAD+3.1+depth/2),face=x-side*depth/2;
  const col=pick([0xf2c48d,0xe98f76,0x86b8ad,0xf4dca0,0xb99ad0,0xd9745a,0xfbeedb,0x8fa9d9]);
  box(p,col,x,h/2,z,depth,h,w-.25).castShadow=false;box(p,0xfff0d8,x,h+.12,z,depth+.3,.24,w-.05).castShadow=false;
  box(p,0x3a2a40,face,1.35,z,.12,2.7,w-1.1);
  const aw=box(p,pick([0xe23d3d,0x0f9d8a,0xffc23d,0x3a6df0]),face-side*.55,2.85,z,1.3,.1,w-.7);aw.rotation.z=side*.28;
  const sg=mesh(p,GEO.box,pick(signMats),face-side*.09,3.55,z,.08,.85,w-1,false);
  for(let y=5;y<h-.7;y+=1.9)for(let k=-1;k<=1;k++){mesh(p,GEO.box,Math.random()<.55?winLit:winDark,face-side*.04,y,z+k*(w/3.4),.06,.95,.75,false);if(k===0&&Math.random()<.4){box(p,0x6b3a52,face-side*.35,y-.65,z,.6,.12,w-1.4);box(p,0x6b3a52,face-side*.62,y-.3,z,.06,.6,w-1.4)}}
  if(Math.random()<.3)cyl(p,0x3f7bbf,x,h+.9,z+rnd(-1,1),.65,1.2);
  if(Math.random()<.18){cyl(p,0xfbeedb,x,h+1.2,z,.5,2.2);mesh(p,GEO.ball,M(0x0f9d8a,{metalness:.3}),x,h+2.5,z,.75,.85,.75)}
  for(let i=0;i<3;i++)if(Math.random()<.5)box(p,pick([0xe0a030,0x8a5a32,0x2f8f6f,0xd8342c]),face-side*.45,.3+rnd(0,.1),z+rnd(-w/3,w/3),.6,.6,.6);
}
const flags=[0xe23d3d,0xffc23d,0x0f9d8a,0x3a6df0,0xfff4de];
function segment(i){
  const g=new THREE.Group();
  flat(g,roadGeo,roadMat,0,0,0);
  for(const s of[-1,1]){box(g,0xd8b79a,s*(ROAD+1.55),.09,0,3.1,.18,SEG).castShadow=false;
    for(let z=-SEG/2;z<SEG/2;z+=2.2)box(g,(Math.round((z+SEG/2)/2.2)%2)?0x2b1638:0xfff4de,s*(ROAD+.14),.13,z+1.1,.28,.27,2.2).castShadow=false;
    let z=-SEG/2;while(z<SEG/2-2){const w=Math.min(rnd(4.5,7.5),SEG/2-z);shop(g,s,z+w/2,w);z+=w}}
  const s=i%2?1:-1;cyl(g,0x4a3b52,s*(ROAD+.7),2.6,-5,.09,5.2);box(g,0x4a3b52,s*(ROAD+.2),5.15,-5,1.1,.08,.08);
  mesh(g,GEO.ball,new THREE.MeshBasicMaterial({color:0xffe6a8}),s*(ROAD-.3),5.0,-5,.22,.22,.22,false);
  cyl(g,0x7a5238,-s*(ROAD+1.2),1,4,.18,2);for(const [dx,dy,dz,r]of[[0,2.7,0,1.05],[.55,2.4,.4,.7],[-.5,2.5,-.3,.75]])ball(g,0x3f8f55,-s*(ROAD+1.2)+dx,dy,4+dz,r);
  if(i%2===0){const n=15;for(let k=0;k<=n;k++){const t=k/n,x=-ROAD-1+t*(ROAD*2+2),y=6.4-Math.sin(t*Math.PI)*.8;const f=mesh(g,GEO.cone,M(flags[k%5],{emissive:flags[k%5],emissiveIntensity:.25}),x,y-.25,2,.26,.5,.05,false);f.rotation.x=Math.PI}}
  return merge(g)}

/* merge a street piece into one mesh per material, so many streets stay fast on phones */
const flatGeos=new Map();
function merge(g){g.updateMatrixWorld(true);const sets=new Map();
  g.traverse(o=>{if(!o.isMesh)return;let base=flatGeos.get(o.geometry);if(!base){base=o.geometry.index?o.geometry.toNonIndexed():o.geometry;flatGeos.set(o.geometry,base)}
    const geo=base.clone().applyMatrix4(o.matrixWorld),key=o.material.uuid+o.castShadow;if(!sets.has(key))sets.set(key,{mat:o.material,cast:o.castShadow,list:[]});sets.get(key).list.push(geo)});
  const out=new THREE.Group();
  for(const {mat,cast,list} of sets.values()){const geo=new THREE.BufferGeometry();
    for(const [name,size] of [['position',3],['normal',3],['uv',2]]){const a=new Float32Array(list.reduce((n,l)=>n+l.attributes.position.count*size,0));let o=0;for(const l of list){a.set(l.attributes[name].array,o);o+=l.attributes.position.count*size}geo.setAttribute(name,new THREE.BufferAttribute(a,size))}
    list.forEach(l=>l.dispose());const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;out.add(m)}
  return out}

function junctionPiece(){const g=new THREE.Group();
  flat(g,roadGeo,asphalt,0,0,0);const side=new THREE.PlaneGeometry(SEG/2-ROAD,ROAD*2);for(const s of[-1,1])flat(g,side,asphalt,s*(ROAD+(SEG/2-ROAD)/2),0,0);
  for(let k=-5;k<=5;k++){for(const z of[-ROAD-.9,ROAD+.9])box(g,0xfff4de,k*1.1,.012,z,.55,.02,1.7).castShadow=false;for(const x of[-ROAD-.9,ROAD+.9])box(g,0xfff4de,x,.012,k*1.1,1.7,.02,.55).castShadow=false}
  const c=SEG/2-ROAD;for(const a of[-1,1])for(const b of[-1,1]){box(g,0xd8b79a,a*(ROAD+c/2),.09,b*(ROAD+c/2),c,.18,c).castShadow=false;
    cyl(g,0x4a3b52,a*(ROAD+.6),2.7,b*(ROAD+.6),.11,5.4);mesh(g,GEO.ball,new THREE.MeshBasicMaterial({color:b>0?0xffe6a8:0x7fe9ff}),a*(ROAD+.6),5.55,b*(ROAD+.6),.26,.26,.26,false)}
  const sign=new THREE.MeshBasicMaterial({map:canvasTex(1024,160,(x,w,h)=>{x.fillStyle='#0f6d62';x.fillRect(0,0,w,h);x.strokeStyle='#ffc23d';x.lineWidth=12;x.strokeRect(10,10,w-20,h-20);x.fillStyle='#fff4de';x.font='900 76px system-ui,sans-serif';x.textBaseline='middle';x.textAlign='left';x.fillText('◀ OLD CITY',44,h/2+4);x.textAlign='right';x.fillText('BAZAAR ▶',w-44,h/2+4)})});
  mesh(g,GEO.box,sign,0,6.3,ROAD+.6,ROAD*2+1.2,1.7,.14,false);
  return merge(g)}

/* ---------- streets: the road you are on, plus side streets at each junction ---------- */
const world=new THREE.Group();scene.add(world);
const pool=Array.from({length:34},(_,i)=>segment(i)),junction=junctionPiece();
let pieces=[],line=[],branches={'-1':[],'1':[]},jn=null,turning=null,sinceJunction=0;
function place(p,x,z,ry){p.position.set(x,0,z);p.rotation.set(0,ry,0);world.add(p);pieces.push(p);return p}
const take=()=>pool.pop();
function release(p){world.remove(p);if(p!==junction)pool.push(p);pieces.splice(pieces.indexOf(p),1);
  line=line.filter(q=>q!==p);for(const k in branches)branches[k]=branches[k].filter(q=>q!==p);if(p===jn)jn=null}
function extend(allowJunction){
  while(line[line.length-1].position.z>-SEG*9){const z=line[line.length-1].position.z-SEG;
    if(allowJunction&&!jn&&sinceJunction>=6){jn=place(junction,0,z,0);line.push(jn);sinceJunction=0;
      for(const d of[-1,1])branches[d]=Array.from({length:6},(_,i)=>place(take(),d*SEG*(i+1),z,Math.PI/2))}
    else{if(!pool.length)break;line.push(place(take(),0,z,0));sinceJunction++}}}
function resetStreets(){[...pieces].forEach(release);jn=turning=null;sinceJunction=2;world.position.set(0,0,0);world.rotation.set(0,0,0);
  line=[place(take(),0,20,0)];extend(false)}
function scroll(move){for(const p of pieces)p.position.z+=move;
  if(jn&&jn.position.z>SEG*1.5){branches={'-1':[],'1':[]};line=line.filter(p=>p!==jn);jn=null}   // drove straight past; side streets fall behind
  for(const p of[...pieces])if(p.position.z>40)release(p)}
resetStreets();

/* ---------- player, rings, coins, particles ---------- */
const rick=makeRickshaw();scene.add(rick);
function makeRing(color){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9});
  const t=new THREE.Mesh(new THREE.TorusGeometry(1.7,.14,10,40),m);t.rotation.x=Math.PI/2;t.position.y=.14;g.add(t);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,7,32,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=3.5;g.add(beam);
  const arrow=new THREE.Mesh(new THREE.ConeGeometry(.55,1,4),m);arrow.rotation.x=Math.PI;arrow.position.y=5;g.add(arrow);g.userData={t,arrow};g.visible=false;scene.add(g);return g}
const pickRing=makeRing(0xffc23d),dropRing=makeRing(0x3dffb0);
const coinGeo=new THREE.CylinderGeometry(.42,.42,.1,20),coinMat=new THREE.MeshStandardMaterial({color:0xffcf3d,metalness:.75,roughness:.25,emissive:0x8a5a00,emissiveIntensity:.55});
const parts=[];const partGeo=new THREE.BoxGeometry(.16,.16,.16);
function burst(x,y,z,color,n=14){const m=new THREE.MeshBasicMaterial({color});for(let i=0;i<n;i++){const p=new THREE.Mesh(partGeo,m);p.position.set(x,y,z);scene.add(p);parts.push({p,v:new THREE.Vector3(rnd(-4,4),rnd(2,7),rnd(-4,4)),t:rnd(.4,.9)})}}
/* speed lines */
const lines=new THREE.Group();const lm=new THREE.MeshBasicMaterial({color:0xfff4de,transparent:true,opacity:.55});for(let i=0;i<36;i++){const l=new THREE.Mesh(GEO.box,lm);l.scale.set(.03,.03,rnd(2,5));l.position.set(rnd(-9,9),rnd(.4,7),rnd(-50,5));lines.add(l)}lines.visible=false;scene.add(lines);

/* ---------- sound ---------- */
let ac,engine,engGain,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  engine=ac.createOscillator();engine.type='sawtooth';engine.frequency.value=45;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;engGain=ac.createGain();engGain.gain.value=0;
  const lfo=ac.createOscillator(),lg=ac.createGain();lfo.type='square';lfo.frequency.value=17;lg.gain.value=9;lfo.connect(lg).connect(engine.frequency);lfo.start();
  engine.connect(f).connect(engGain).connect(ac.destination);engine.start()}
function tone(f,to,d,type='sine',v=.12,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
const sfx={coin(){tone(990,1320,.09,'square',.05);tone(1480,1480,.12,'square',.05,.07)},crash(){tone(160,40,.35,'sawtooth',.25);tone(90,40,.3,'square',.15)},horn(){tone(520,520,.14,'square',.1);tone(410,410,.22,'square',.1,.13)},pick(){[523,659,784].forEach((f,i)=>tone(f,f,.14,'triangle',.14,i*.07))},drop(){[523,659,784,1046].forEach((f,i)=>tone(f,f,.2,'triangle',.16,i*.09))},whoosh(){tone(900,200,.2,'sine',.08)},boost(){tone(200,900,.4,'sawtooth',.08)}};

/* ---------- game ---------- */
const keys={};let back=0,held=0,state='menu',speed=0,x=0,vx=0,time=75,money=0,nitro=.35,dist=0,traffic=[],coins=[],spawnZ=0,coinT=2,job=null,nextPick=60,fares=0,shake=0,inv=0,near=0,boosting=false,popT=0,best=0,paused=false,T=0;
try{best=+localStorage.getItem('rickshawrush')||0}catch(e){}
function pop(s,color='#fff4de'){const p=$('pop');p.textContent=s;p.style.color=color;popT=1.3}
function reset(){busy?.who.removeFromParent();busy=null;strollers.forEach(g=>g.g.removeFromParent());strollers=[];for(const r of[pickRing,dropRing]){scene.add(r);r.visible=false}traffic.forEach(t=>scene.remove(t.g));coins.forEach(c=>scene.remove(c));traffic=[];coins=[];parts.forEach(p=>scene.remove(p.p));parts.length=0;
  if(job?.who)job.who.removeFromParent();rick.userData.seat.clear();pickRing.visible=dropRing.visible=false;
  speed=0;back=0;held=0;x=0;vx=0;time=90;money=0;nitro=.35;dist=0;job=null;nextPick=55;fares=0;boosting=false;resetStreets();inv=0;shake=0;coinT=2;spawnZ=25;near=0;paused=false}
function start(){audio();reset();state='play';$('menu').style.display=$('over').style.display='none';$('hud').style.display='block';
  if(matchMedia('(pointer:coarse)').matches)document.querySelectorAll('.touch').forEach(e=>e.style.display='flex');pop('Press ▲ or ↑ to drive','#ffc23d')}
function end(){state='over';const record=money>best;if(record){best=money;try{localStorage.setItem('rickshawrush',best)}catch(e){}}
  $('result').innerHTML=`You earned <b>Rs ${money}</b> with ${fares} fare${fares===1?'':'s'} over ${(dist/1000).toFixed(1)} km.<br>${record?'A new best shift!':'Best shift: Rs '+best}`;
  $('over').style.display='flex';$('hud').style.display='none';setTimeout(()=>$('again').focus(),50)}
$('go').onclick=$('again').onclick=start;
addEventListener('keydown',e=>{const k={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowDown:'brake',s:'brake',S:'brake',' ':'boost',ArrowUp:'gas',w:'gas',W:'gas'}[e.key];
  if(k){keys[k]=true;if(state==='play')e.preventDefault()}if(e.key==='h'||e.key==='H')honk();if(e.key==='m')muted=!muted;if(e.key==='p'&&state==='play'){paused=!paused;if(paused)pop('Paused')}});
addEventListener('keyup',e=>{const k={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowDown:'brake',s:'brake',S:'brake',' ':'boost',ArrowUp:'gas',w:'gas',W:'gas'}[e.key];if(k)keys[k]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play')paused=true});addEventListener('focus',()=>paused=false);
document.querySelectorAll('[data-k]').forEach(b=>{const set=v=>e=>{e.preventDefault();keys[b.dataset.k]=v;audio()};b.addEventListener('pointerdown',set(true));for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,set(false))});
function honk(){if(state!=='play')return;sfx.horn();for(const t of traffic)if(t.kind!=='bus'&&t.g.position.z<0&&t.g.position.z>-22&&Math.abs(t.g.position.x-x)<1.8)t.tx=clamp(t.g.position.x+(t.g.position.x>0?-3:3),-4.6,4.6)}

let lastName='';const AXIS=new THREE.Vector3(0,1,0),TURN_L=11;
function curve(t,s){const u=1-s,b=[u*u*u,3*u*u*s,3*u*s*s,s*s*s],d=[-3*u*u,3*u*u-6*u*s,6*u*s-3*s*s,3*s*s];
  let px=0,pz=0,tx=0,tz=0;t.pts.forEach(([X,Z],i)=>{px+=b[i]*X;pz+=b[i]*Z;tx+=d[i]*X;tz+=d[i]*Z});return{p:new THREE.Vector3(px,0,pz),a:Math.atan2(tx,-tz)}}
function startTurn(dir){
  const z=jn.position.z,end=clamp(x*.5,-2.5,2.5),pts=[[x,0],[x,z*.55],[dir*TURN_L*.4,z+dir*end],[dir*TURN_L,z+dir*end]];
  const t={dir,s:0,x0:x,end,pts,len:0};let prev=curve(t,0).p;for(let i=1;i<=24;i++){const p=curve(t,i/24).p;t.len+=p.distanceTo(prev);prev=p}
  for(const v of traffic)world.attach(v.g);for(const c of coins)world.attach(c);for(const g of strollers)world.attach(g.g);
  if(pickRing.visible){world.attach(pickRing);world.attach(job.who)}if(dropRing.visible)world.attach(dropRing);
  t.clutter=[...traffic.map(v=>v.g),...coins,...strollers.map(g=>g.g)];traffic=[];coins=[];strollers=[];turning=t;sfx.whoosh();vx=0}
function turnStep(move){const t=turning;t.s=clamp(t.s+move/t.len,0,1);const c=curve(t,t.s);x=t.x0+(t.end-t.x0)*t.s;
  world.rotation.y=c.a;world.position.set(x,0,0).sub(c.p.clone().applyAxisAngle(AXIS,c.a));
  if(t.s>0&&t.s<1)return;
  const done=t.s>=1;if(done){world.updateMatrix();for(const p of pieces)p.applyMatrix4(world.matrix)}
  world.position.set(0,0,0);world.rotation.set(0,0,0);turning=null;
  /* anything still on the old road is left behind */
  t.clutter.forEach(o=>o.removeFromParent());
  if(pickRing.parent===world){scene.add(pickRing);pickRing.visible=false;job?.who.removeFromParent();job=null;nextPick=dist+50}
  if(dropRing.parent===world){scene.add(dropRing);dropRing.visible=false}
  if(!done)return;
  line=[junction,...branches[t.dir].sort((p,q)=>q.position.z-p.position.z)];jn=null;branches={'-1':[],'1':[]};sinceJunction=1;spawnZ=24;coinT=1.5;back=0;
  if(job?.phase==='ride'&&!job.turned){if(t.dir===job.dir){job.turned=true;job.left=rnd(100,150);time+=5;money+=50;sfx.pick();pop('Right street!  +5s','#3dffb0')}else pop('Wrong way! Try the next turn','#ff8a7a')}
  else if(job?.phase==='ride')job.left=Math.max(job.left,90)}

/* ---------- passengers walking in and out ---------- */
let busy=null,strollers=[];
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function walk(g,a,b,k,T){g.position.lerpVectors(a,b,k);g.position.y+=Math.abs(Math.sin(T*11))*.07;g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
  g.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(T*11+i*Math.PI)*.55);g.userData.arms.forEach((a,i)=>a.rotation.set(-Math.sin(T*11+i*Math.PI)*.45,0,(i?1:-1)*.16))}
function still(g){g.userData.legs.forEach(l=>l.rotation.x=0);g.userData.arms.forEach((a,i)=>a.rotation.set(0,0,(i?1:-1)*.16));g.position.y=0}
function board(){const who=job.who,side=Math.sign(who.position.x)||1;
  speed=0;pickRing.visible=false;scene.attach(who);busy={type:'in',t:0,side,who,from:who.position.clone().setY(0),door:V(x+side*1.25,0,.75)}}
function deliver(){const quick=Math.max(0,1-job.t/(job.len/13+12)),fare=Math.round((120+job.len*.5)/10)*10,tip=Math.round(fare*(job.comfort*.5+quick*.5)/10)*10,bonus=Math.round(11+job.comfort*6);
  speed=0;const side=Math.sign(dropRing.position.x)||1,look=job.look;dropRing.visible=false;rick.userData.seat.clear();
  const who=person(scene,x,.75,look);who.position.y=.32;who.scale.setScalar(.85);sit(who);
  busy={type:'out',t:0,side,who,door:V(x+side*1.25,0,.75),to:V(side*7.4,0,-1.2),pay:{fare,tip,bonus}};pop(job.name+': “Stop here, thank you!”')}
function animate(dt){const b=busy;b.t+=dt;const w=b.who;
  if(b.type==='in'){
    if(b.t<1.5)walk(w,b.from,b.door,b.t/1.5,T);
    else{if(!b.hop){b.hop=true;still(w);sfx.coin()}const k=Math.min(1,(b.t-1.5)/.5);w.position.lerpVectors(b.door,V(x,.32,.75),k);w.position.y+=Math.sin(k*Math.PI)*.5;w.scale.setScalar(1-.15*k);w.rotation.y=-b.side*(1.57+1.57*k);w.userData.legs.forEach(l=>l.rotation.x=-1.45*k);
      if(k>=1){rick.userData.seat.add(w);w.position.set(0,.32,0);w.rotation.y=Math.PI;sit(w);busy=null;
        job.who=w;job.phase='ride';job.dir=pick([-1,1]);job.turned=fares%4===3;job.len=240+Math.min(fares*35,200)+rnd(0,80);job.left=job.len;job.comfort=1;job.t=0;time+=12;sfx.pick();burst(x,2.6,0,0xffc23d,22);pop(`${job.name} is aboard  +12s`,'#ffc23d')}}}
  else{
    if(b.t<.5){const k=b.t/.5;w.position.lerpVectors(V(x,.32,.75),b.door,k);w.position.y+=Math.sin(k*Math.PI)*.5;w.scale.setScalar(.85+.15*k);w.rotation.y=b.side*(3.14-1.57*k);w.userData.legs.forEach(l=>l.rotation.x=-1.45*(1-k))}
    else if(b.t<2)walk(w,b.door,b.to,(b.t-.5)/1.5,T);
    else{if(!b.paid){b.paid=true;still(w);w.position.copy(b.to);const{fare,tip,bonus}=b.pay;money+=fare+tip;time+=bonus;fares++;sfx.drop();burst(x,2.6,0,0x3dffb0,40);job=null;nextPick=dist+70;pop(`Rs ${fare} + tip ${tip}   +${bonus}s`,'#3dffb0')}
      w.rotation.y=Math.atan2(x-w.position.x,-w.position.z);w.userData.arm.rotation.set(0,0,2.5+Math.sin(T*10)*.35);
      if(b.t>2.5){strollers.push({g:w});busy=null}}}}

const LANES=[-4.1,0,4.1];
function spawnTraffic(z){
  const lanes=[...LANES].sort(()=>Math.random()-.5),n=Math.random()<Math.min(.55,dist/2500)?2:1;   // always one lane left free
  for(let i=0;i<n;i++){const r=Math.random(),kind=r<.4?'car':r<.62?'bike':r<.82?'bus':'cart';const t={car:makeCar,bike:makeBike,bus:makeBus,cart:makeCart}[kind]();t.kind=kind;
    t.g.position.set(lanes[i]+rnd(-.4,.4),0,z-rnd(0,6));t.tx=t.g.position.x;scene.add(t.g);traffic.push(t)}}
function spawnCoins(){const lane=pick(LANES);for(let i=0;i<6;i++){const c=new THREE.Mesh(coinGeo,coinMat);c.rotation.x=Math.PI/2;c.position.set(lane,.9,-110-i*2.6);c.castShadow=true;scene.add(c);coins.push(c)}}
function newPickup(){const side=pick([-1,1]);pickRing.visible=true;pickRing.position.set(side*4.3,0,-120);
  const look=pick(CAST.filter(c=>c.name!==lastName));lastName=look.name;const who=person(scene,side*6.9,-120,look);job={phase:'wait',who,name:look.name,look}}
const camPos=V(0,4.5,8.2),camLook=V(0,1.5,-8);
function update(dt){
  T+=dt;
  if(state==='play'&&!paused){
    if(!busy)time-=dt;inv-=dt;
    const gas=keys.gas&&!busy,brk=keys.brake&&!busy,was=boosting;boosting=!busy&&keys.boost&&speed>1&&nitro>(was?0:.05);if(boosting){nitro=Math.max(0,nitro-dt*.3);if(!was)sfx.boost()}
    const top=turning?11:Math.min(24,17+dist/500)+(boosting?12:0);
    if(busy){speed=0}
    else if(brk){if(speed>0){speed=Math.max(0,speed-20*dt);held=0}else{held+=dt;if(held>.45)speed=Math.max(-6,speed-7*dt)}}
    else if(gas||boosting){held=0;if(speed<0)speed=Math.min(0,speed+18*dt);else if(speed<top)speed=Math.min(top,speed+(boosting?18:speed<10?9:5)*dt)}
    else{held=0;speed-=Math.sign(speed)*Math.min(Math.abs(speed),(2.5+Math.abs(speed)*.12)*dt)}          // coasting
    if(speed>top)speed=Math.max(top,speed-14*dt);
    if(back>=25&&speed<0)speed=0;
    const steer=busy||turning?0:(keys.right?1:0)-(keys.left?1:0),grip=Math.min(1,Math.abs(speed)/7);
    vx+=(steer*9.5*grip*(speed<0?-.6:1)-vx)*Math.min(1,dt*7);if(!turning)x=clamp(x+vx*dt,-ROAD+1,ROAD-1);
    const move=speed*dt;dist+=move;back=clamp(back-move,0,25);
    if(jn&&!turning&&speed>.5&&jn.position.z>-14&&jn.position.z<-3){const d=keys.left&&x<-.8?-1:keys.right&&x>.8?1:0;if(d)startTurn(d)}
    spawnZ-=move;if(spawnZ<=0&&!turning&&!(jn&&Math.abs(jn.position.z+133)<26)){spawnTraffic(-130);spawnZ=rnd(20,30)-Math.min(6,dist/600)}
    coinT-=dt;if(speed>5&&(coinT-=0)<=0&&!turning&&!(jn&&jn.position.z<-95&&jn.position.z>-160)){spawnCoins();coinT=rnd(3.5,6)}
    if(!job&&!busy&&!turning&&speed>0&&dist>nextPick)newPickup();
    const stopped=Math.abs(speed)<2,inRing=r=>Math.abs(r.position.z)<3&&Math.abs(r.position.x-x)<2.8;
    if(busy)animate(dt);
    else if(job?.phase==='wait'&&!turning){pickRing.position.z+=move;job.who.position.z=pickRing.position.z;job.who.userData.arm.rotation.set(0,0,2.5+Math.sin(T*9)*.3);
      if(stopped&&inRing(pickRing))board();
      else if(pickRing.position.z>30){job.who.removeFromParent();job=null;pickRing.visible=false;nextPick=dist+40;pop('Missed them!')}}
    else if(job?.phase==='ride'){job.t+=dt;if(job.turned)job.left-=move;
      if(job.turned&&job.left<120&&!dropRing.visible&&!turning){dropRing.visible=true;dropRing.position.set(pick([-4.3,4.3]),0,-job.left)}
      if(dropRing.visible&&!turning){dropRing.position.z+=move;if(stopped&&inRing(dropRing))deliver();
        else if(dropRing.position.z>30){job.left=110;dropRing.visible=false;pop('Missed the stop! Next one…')}}}
    for(const g of strollers)g.g.position.z+=move;
    strollers=strollers.filter(g=>g.g.position.z<25||(g.g.removeFromParent(),false));
    for(const t of traffic){const p=t.g.position;const behind=p.z>0&&p.z<(t.d+2.6)/2+7&&Math.abs(p.x-x)<(t.w+1.55)/2+.4;
      if(behind&&speed<t.v&&Math.abs(t.tx-x)<(t.w+1.55)/2+.6)t.tx=clamp(x+(x>0?-3.6:3.6),-4.6,4.6);
      p.z+=(speed-(behind?Math.min(t.v,Math.max(0,speed)):t.v))*dt;p.x+=clamp(t.tx-p.x,-4*dt,4*dt);
      const dx=Math.abs(p.x-x),dz=Math.abs(p.z),hw=(t.w+1.55)/2,hd=(t.d+2.6)/2;
      if(!busy&&inv<=0&&speed>3&&p.z<.8&&dx<hw&&dz<hd){inv=1.2;speed*=.35;shake=1;sfx.crash();burst(x,1,-1,0xffd23d,18);t.tx=clamp(p.x+(p.x>=x?2.6:-2.6),-4.8,4.8);p.z-=1.5;x=clamp(x+(x>p.x?.9:-.9),-ROAD+1,ROAD-1);
        time-=3;if(job?.phase==='ride'){job.comfort=Math.max(0,job.comfort-.34);pop('Careful!  −3s','#ff8a7a')}else pop('Crash!  −3s','#ff8a7a')}
      else if(!t.passed&&p.z>hd){t.passed=true;if(inv<=0&&dx<hw+1.1){near++;nitro=Math.min(1,nitro+.22);money+=20;sfx.whoosh();pop('Close one!  +Rs 20','#7fe9ff')}}}
    traffic=traffic.filter(t=>(t.g.position.z<30&&t.g.position.z>-230)||(scene.remove(t.g),false));
    for(const c of coins){c.position.z+=move;c.rotation.z+=dt*5;if(!c.got&&Math.abs(c.position.z)<1.6&&Math.abs(c.position.x-x)<1.3){c.got=true;money+=10;nitro=Math.min(1,nitro+.035);sfx.coin();burst(c.position.x,1,0,0xffcf3d,5)}}
    coins=coins.filter(c=>(!c.got&&c.position.z<10)||(scene.remove(c),false));
    if(time<=0){time=0;end()}
  }else if(state!=='play'){speed+=((state==='menu'?7:0)-speed)*dt;boosting=false}
  const move=paused?0:speed*dt;
  if(turning)turnStep(move);
  else{scroll(move);extend(state!=='menu')}
  for(const p of parts){p.t-=dt;p.v.y-=18*dt;p.p.position.addScaledVector(p.v,dt);p.p.position.z+=move*.5;if(p.t<=0)scene.remove(p.p)}
  for(let i=parts.length-1;i>=0;i--)if(parts[i].t<=0)parts.splice(i,1);
  for(const r of[pickRing,dropRing]){r.userData.t.scale.setScalar(1+Math.sin(T*6)*.07);r.userData.arrow.position.y=5+Math.sin(T*4)*.4;r.userData.arrow.rotation.y+=dt*3}
  /* rickshaw pose */
  const u=rick.userData;rick.position.x=x;rick.rotation.y=-vx*.028*Math.sign(speed||1)-(turning?turning.dir*Math.sin(turning.s*Math.PI)*.25:0);u.body.rotation.z=vx*.014;u.body.position.y=Math.sin(T*31)*.012*(speed>1?1:0);
  u.wheels.forEach(w=>w.rotation.x-=move*2.4);u.body.position.y-=busy&&Math.abs(busy.t-(busy.type==='in'?2:.2))<.2?.07:0;u.tail.emissiveIntensity=keys.brake?2.4:.5;
  u.flame.forEach(f=>{f.visible=!!boosting;f.scale.y=rnd(.6,1.2)});rick.visible=!(inv>0&&!busy&&Math.sin(T*40)>.3);
  lines.visible=!!boosting;if(boosting)lines.children.forEach(l=>{l.position.z+=80*dt;if(l.position.z>8)l.position.set(rnd(-9,9),rnd(.4,7),-55)});
  /* camera */
  shake=Math.max(0,shake-dt*2.5);
  if(state==='menu'){const a=Math.sin(T*.25)*.7+.5;const r=camera.aspect<1?10.5:7.5;camera.position.set(Math.sin(a)*r,3.2,Math.cos(a)*r);camera.lookAt(0,1.5,-.5)}
  else{const tall=camera.aspect<1;const fov=(tall?78:60)+(boosting?12:0);camera.fov+=(fov-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix();
    const want=busy?V(x+busy.side*.5,3.5,6):V(x*.72,4.5+(tall?.8:0),8.2),look=busy?V(x+busy.side*1.1,1.05,0):V(x*.85,1.5,-8);
    const k=turning?1:1-Math.exp(-dt*(busy?3:6));camPos.lerp(want,k);camLook.lerp(look,k);
    camera.position.copy(camPos);camera.position.x+=rnd(-1,1)*shake*.35;camera.position.y+=rnd(-1,1)*shake*.35;camera.lookAt(camLook)}
  if(engGain){engGain.gain.value=state==='play'&&!paused&&!muted?.035:0;engine.frequency.value=38+Math.abs(speed)*3.3}
  /* hud */
  popT-=dt;const p=$('pop');p.style.opacity=clamp(popT*2,0,1);p.style.top=busy?'27%':'42%';p.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,popT-1.1)*1.6})`;
  if(state==='play'){$('money').textContent='Rs '+money;$('secs').textContent=Math.ceil(time);$('time').classList.toggle('low',time<12);$('kmh').textContent=(speed<-.1?'R ':'')+Math.round(Math.abs(speed)*2.2)+' km/h';
    $('nitro').firstElementChild.style.width=nitro*100+'%';
    const ride=job?.phase==='ride';const side=ride&&!job.turned?(job.dir<0?'LEFT':'RIGHT'):'';
    const tb=$('turn'),ring=pickRing.visible?pickRing:dropRing.visible?dropRing:null,stopHint=!busy&&!turning&&ring&&ring.position.z>-45,near_=!busy&&!turning&&jn&&jn.position.z>-95&&jn.position.z<-3;
    tb.style.display=near_||stopHint?'block':'none';
    if(stopHint){tb.style.background='var(--red)';tb.textContent=ring.position.z>3?'Passed it: hold ▼ to reverse':(ring.position.x>x+2?'Move right ▶ and stop':ring.position.x<x-2?'◀ Move left and stop':'Brake and stop in the ring')}
    else if(near_){tb.style.background=side?'var(--red)':'var(--teal)';tb.textContent=side?(job.dir<0?'◀ Hold LEFT to turn':'Hold RIGHT to turn ▶'):'Junction: hold ◀ or ▶ to turn'}
    $('jobtext').textContent=side?`${job.name}: turn ${side} at the junction`:ride?`Drop ${job.name} · ${Math.max(0,Math.round(job.left))} m`:job?`${job.name} is waiting · ${job.who.position.x>0?'right ▶':'◀ left'}`:'Looking for a passenger…';
    $('prog').style.width=ride&&job.turned?clamp(1-job.left/job.len,0,1)*100+'%':'0';$('comfbar').style.display=ride?'block':'none';if(ride)$('comfort').style.width=job.comfort*100+'%'}
}
let last=performance.now(),slow=0,frames=0;
function loop(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;
  if(!window.HOLD){update(dt);renderer.render(scene,camera);
    if(++frames>60&&raw>.028){if(++slow>90&&ratio>.8){ratio=Math.max(.8,ratio-.25);renderer.setPixelRatio(ratio);slow=0;if(ratio<=.8){renderer.shadowMap.enabled=false;sun.castShadow=false}}}}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__game={cast:CAST,person,lineup(){world.visible=false;rick.visible=false;const gs=CAST.map((L,i)=>person(scene,(i%4-1.5)*.95,i<4?0:1.7,L));gs.forEach((g,i)=>{if(i<4)g.position.y=1.15});camera.fov=34;camera.updateProjectionMatrix();camera.position.set(0,2.5,8.3);camera.lookAt(0,1.45,0);renderer.render(scene,camera)},step(n,d=1/30){for(let i=0;i<n;i++)update(d)},draw(){renderer.render(scene,camera)},keys,get s(){return{busy:!!busy,jz:jn?jn.position.z:null,turning:!!turning,pieces:pieces.length,pool:pool.length,state,x,money,fares,time,nitro,speed,job,traffic,coins,dist}},pickRing,dropRing};

/* ---------- portal: its mute button, and Esc to stop ---------- */
connectPortal((m) => { muted = m; });
