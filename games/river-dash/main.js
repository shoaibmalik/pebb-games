// River Dash (ages 12+). Brought in as written; changes: three.js from npm instead of a CDN, and the
// portal hookup at the end.
import * as THREE from 'three';
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,TAU=Math.PI*2;
function seeded(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const RIVERS=[
 {name:'Green Valley',note:'Gentle bends',seed:7,len:1700,bend:1,width:15,rocks:34,logs:12,ramps:5,skill:[.93,.975,1.02],
  sky:['#3d84d6','#9fd0f0','#eaf6ff'],fog:0xcfe8f5,water:[0x0b6f86,0x2fc0b5],sand:0xd9c48a,land:0x5fa33f,land2:0x3f7f34,hill:0x6f9a8a,tree:0x2f7d3a,sun:0xfff2d0,cap:false},
 {name:'Red Canyon',note:'Tight and rocky',seed:19,len:1900,bend:1.45,width:13,rocks:60,logs:16,ramps:6,skill:[.99,1.035,1.075],
  sky:['#5a4ea8','#f08a6c','#ffd79a'],fog:0xf0b88c,water:[0x1d5c6b,0x55a99a],sand:0xd59a63,land:0xb9623c,land2:0x8f432f,hill:0x9b4f45,tree:0x54763a,sun:0xffc089,cap:false},
 {name:'Frozen Gorge',note:'Narrow, fast rivals',seed:31,len:2100,bend:1.6,width:12,rocks:72,logs:20,ramps:7,skill:[1.03,1.075,1.115],
  sky:['#1b2a5e','#5c7fc0','#cfe4ff'],fog:0xb7cdea,water:[0x0c3f66,0x3f8fc0],sand:0xdfeaf5,land:0xeef4fb,land2:0xc7d6ea,hill:0x8aa0c4,tree:0x2b5f56,sun:0xdfe8ff,cap:true}];

/* ---------- renderer ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);renderer.domElement.className='gl';
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,900);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

const mats={};const M=(c,o={})=>mats[c+JSON.stringify(o)]||(mats[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}));
const box=new THREE.BoxGeometry(1,1,1),ball=new THREE.IcosahedronGeometry(1,1),sph=new THREE.SphereGeometry(1,16,12);
function mesh(p,geo,mat,x,y,z,sx=1,sy=1,sz=1,cast=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=cast;p.add(m);return m}

/* ---------- course ---------- */
let scene,R,cx,hw,obstacles=[],ramps=[],cans=[],waterMat,sun;
const slopeAt=s=>(cx(s+2)-cx(s-2))/4;
function ribbon(s0,s1,step,cols,fn,mat){const n=Math.ceil((s1-s0)/step),pos=[],col=[],uv=[],idx=[],c=new THREE.Color();
  for(let i=0;i<=n;i++){const s=s0+i*step;for(let j=0;j<cols;j++){const v=fn(s,j);pos.push(v.x,v.y,-s);c.set(v.c??0xffffff);col.push(c.r,c.g,c.b);uv.push(j/(cols-1),s)}}
  for(let i=0;i<n;i++)for(let j=0;j<cols-1;j++){const a=i*cols+j,b=a+1,d=a+cols,e=d+1;idx.push(a,b,d,b,e,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m}
function buildRiver(cfg){
  if(scene)scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh&&o.geometry!==box&&o.geometry!==ball&&o.geometry!==sph)o.geometry.dispose()});
  R=cfg;const r=seeded(cfg.seed),rr=(a,b)=>a+r()*(b-a),p1=rr(0,6),p2=rr(0,6),p3=rr(0,6);
  cx=s=>{const ease=clamp((s-20)/120,0,1);return ease*cfg.bend*(Math.sin(s/95+p1)*20+Math.sin(s/47+p2)*7)};
  hw=s=>cfg.width+Math.sin(s/71+p3)*2.4+(s<60?3:0);
  scene=new THREE.Scene();scene.fog=new THREE.Fog(cfg.fog,90,330);
  const sky=document.createElement('canvas');sky.width=4;sky.height=256;const k=sky.getContext('2d'),gr=k.createLinearGradient(0,0,0,256);gr.addColorStop(0,cfg.sky[0]);gr.addColorStop(.36,cfg.sky[1]);gr.addColorStop(.52,cfg.sky[2]);k.fillStyle=gr;k.fillRect(0,0,4,256);
  const tex=new THREE.CanvasTexture(sky);tex.colorSpace=THREE.SRGBColorSpace;scene.background=tex;
  scene.add(new THREE.HemisphereLight(0xdcecff,cfg.land2,1.5));sun=new THREE.DirectionalLight(cfg.sun,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-30,right:30,top:40,bottom:-30,near:1,far:120});sun.shadow.bias=-.001;scene.add(sun,sun.target);
  const end=cfg.len+360;
  waterMat=new THREE.ShaderMaterial({fog:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{t:{value:0},deep:{value:new THREE.Color(cfg.water[0])},light:{value:new THREE.Color(cfg.water[1])},skyc:{value:new THREE.Color(cfg.sky[2])}}]),
    vertexShader:`varying vec2 vUv;varying vec3 vW;uniform float t;
      #include <fog_pars_vertex>
      void main(){vUv=uv;vec3 p=position;p.y+=sin(p.x*.6+t*2.2)*.08+sin(p.z*.45+t*2.8)*.1;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float t;uniform vec3 deep,light,skyc;
      #include <fog_pars_fragment>
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vW.xz;float a=n(p*.35+vec2(t*.5,t*1.6)),b=n(p*.9-vec2(t*.9,-t*2.4));
        float edge=abs(vUv.x-.5)*2.;vec3 c=mix(deep,light,clamp(a*.7+b*.3-.15+edge*.35,0.,1.));
        vec3 view=normalize(cameraPosition-vW);c=mix(c,skyc,pow(1.-max(view.y,0.),3.)*.55);
        c+=vec3(1.)*smoothstep(.72,.86,b*.6+a*.4)*.35;
        float foam=smoothstep(.93,1.06,edge+n(p*1.3+vec2(0,t*3.))*.16);c=mix(c,vec3(.95,.98,1.),foam*.85);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  ribbon(-40,end,3,9,(s,j)=>({x:cx(s)+(j/8*2-1)*hw(s),y:0}),waterMat);
  const bankMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true,side:THREE.DoubleSide});
  const bumps=(s,o)=>Math.sin(s*.11+o)*Math.sin(s*.037+o*2);
  for(const d of[-1,1]){
    const off=[0,1.6,4,10,24,46,90],hy=[-1,.5,cfg.cap?3.2:1.6,cfg.cap?6:2.6,4,11,30],col=[cfg.sand,cfg.sand,cfg.land2,cfg.land,cfg.land,cfg.land2,cfg.hill];
    ribbon(-40,end,5,7,(s,j)=>{const jj=d<0?6-j:j;return{x:cx(s)+d*(hw(s)-.3+off[jj]+(jj>2?bumps(s,jj+d)*2.5:0)),y:hy[jj]+(jj>2?Math.abs(bumps(s*1.7,jj*3+d))*(jj>4?9:1.6):0),c:col[jj]}},bankMat)}
  // trees and boulders on the banks
  const trees=900,trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.22,.32,1.6,6),M(0x6b4a32),trees),crownG=cfg.cap?new THREE.ConeGeometry(1.5,4,7):new THREE.IcosahedronGeometry(1.6,0),
    crown=new THREE.InstancedMesh(crownG,M(cfg.tree,{flatShading:true}),trees),caps=cfg.cap?new THREE.InstancedMesh(new THREE.ConeGeometry(.85,1.7,7),M(0xffffff,{flatShading:true}),trees):null,D=new THREE.Object3D(),C=new THREE.Color();
  for(let i=0;i<trees;i++){const s=rr(-30,end),d=r()<.5?-1:1,o=rr(3,26),x=cx(s)+d*(hw(s)+o),y=o<4?1.4:o<10?(cfg.cap?4.5:2.2):(cfg.cap?5.2:3.2),sc=rr(.7,1.5);
    D.position.set(x,y+.6*sc,-s);D.scale.setScalar(sc);D.rotation.y=rr(0,6);D.updateMatrix();trunk.setMatrixAt(i,D.matrix);
    D.position.y=y+(cfg.cap?3:2.4)*sc;D.updateMatrix();crown.setMatrixAt(i,D.matrix);C.set(cfg.tree).offsetHSL(rr(-.03,.03),0,rr(-.06,.08));crown.setColorAt(i,C);
    if(caps){D.position.y=y+4.2*sc;D.updateMatrix();caps.setMatrixAt(i,D.matrix)}}
  crown.material=M(0xffffff,{flatShading:true});scene.add(trunk,crown);if(caps)scene.add(caps);
  const rocksB=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),M(cfg.cap?0xa9b8cc:cfg.seed===19?0xa8553a:0x8d948a,{flatShading:true}),300);
  for(let i=0;i<300;i++){const s=rr(-30,end),d=r()<.5?-1:1;D.position.set(cx(s)+d*(hw(s)+rr(0,3)),rr(0,1),-s);D.scale.set(rr(.6,2.2),rr(.5,cfg.seed===19?3.5:1.6),rr(.6,2.2));D.rotation.set(rr(0,3),rr(0,3),0);D.updateMatrix();rocksB.setMatrixAt(i,D.matrix)}scene.add(rocksB);
  // obstacles, ramps and fuel
  obstacles=[];ramps=[];cans=[];
  for(let i=0;i<cfg.ramps;i++){const s=200+i*(cfg.len-330)/cfg.ramps+rr(-20,20),u=rr(-.45,.45)*hw(s);ramps.push({s,u})}
  const free=(s,u)=>!ramps.some(q=>s>q.s-30&&s<q.s+45&&Math.abs(u-q.u)<6)&&!obstacles.some(q=>Math.abs(q.s-s)<14);
  const rockM=M(cfg.cap?0xcfe2f5:0x6f756f,{flatShading:true});
  for(let kind=0;kind<2;kind++)for(let i=0,made=0;i<1500&&made<(kind?cfg.logs:cfg.rocks);i++){const s=rr(130,cfg.len-60),u=rr(-.78,.78)*hw(s);if(!free(s,u))continue;made++;
    const g=new THREE.Group();g.position.set(cx(s)+u,0,-s);
    if(kind){const l=mesh(g,new THREE.CylinderGeometry(.6,.7,6,10),M(0x8a5a34),0,.15,0);l.rotation.z=Math.PI/2;for(const e of[-3.02,3.02]){const c=mesh(g,new THREE.CylinderGeometry(.55,.55,.08,10),M(0xd9b27a),e,.15,0);c.rotation.z=Math.PI/2}g.rotation.y=rr(-.35,.35);obstacles.push({s,u,hx:3.2,hz:.8,g,log:true})}
    else{const sc=rr(1,1.9);const a=mesh(g,new THREE.DodecahedronGeometry(sc,0),rockM,0,.25,0);a.rotation.set(rr(0,3),rr(0,3),0);mesh(g,new THREE.DodecahedronGeometry(sc*.55,0),rockM,sc*.9,0,sc*.4);const f=mesh(g,new THREE.TorusGeometry(sc*1.25,.16,5,18),M(0xffffff,{transparent:true,opacity:.7}),.2,.08,0,1,1,1,false);f.rotation.x=Math.PI/2;obstacles.push({s,u,hx:sc*1.15,hz:sc,g})}
    scene.add(g)}
  const wedge=new THREE.BufferGeometry();{const v=[-3,0,3,3,0,3,3,2,-3,-3,0,3,3,2,-3,-3,2,-3, -3,0,3,-3,2,-3,-3,0,-3, 3,0,3,3,0,-3,3,2,-3, -3,0,-3,-3,2,-3,3,2,-3,-3,0,-3,3,2,-3,3,0,-3];wedge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));wedge.computeVertexNormals()}
  for(const q of ramps){const g=new THREE.Group();g.position.set(cx(q.s)+q.u,0,-q.s);const w=mesh(g,wedge,M(0xf2a63a,{side:THREE.DoubleSide}),0,0,0);w.receiveShadow=true;
    for(let i=0;i<3;i++){const a=mesh(g,box,M(0xffffff),0,.45+i*.6,1.6-i*1.8,2.6,.06,.45,false);a.rotation.x=.32}for(const d of[-3.1,3.1])mesh(g,box,M(0x8a3d2a),d,.9,0,.25,.5,6.6).rotation.x=.32;scene.add(g)}
  for(let i=0;i<cfg.len/85;i++){const s=120+i*85+rr(-20,20),u=rr(-.6,.6)*hw(s);if(obstacles.some(q=>Math.abs(q.s-s)<9&&Math.abs(q.u-u)<5))continue;
    const g=new THREE.Group();g.position.set(cx(s)+u,1,-s);mesh(g,box,M(0xff3d55,{emissive:0x8a0a20,emissiveIntensity:.6}),0,0,0,.9,1.2,.6);mesh(g,box,M(0xffd23d,{emissive:0x8a5a00}),0,.72,0,.5,.25,.35);mesh(g,new THREE.TorusGeometry(1.2,.08,8,24),new THREE.MeshBasicMaterial({color:0x7fffe9}),0,0,0,1,1,1,false);scene.add(g);cans.push({s,u,g})}
  // start and finish gates
  for(const[s,label]of[[8,'START'],[cfg.len,'FINISH']]){const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');for(let i=0;i<32;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#10202c':'#fff';x.fillRect(i*32,j*32,32,32)}x.fillStyle='#ff5a4e';x.fillRect(300,12,424,104);x.fillStyle='#fff';x.font='italic 900 82px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(label,512,68);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const w=hw(s)*2+2;mesh(scene,box,new THREE.MeshBasicMaterial({map:t}),cx(s),7.5,-s,w,w/10,.3,false);for(const d of[-1,1])mesh(scene,box,M(0xff5a4e),cx(s)+d*w/2,3.5,-s,.6,8,.6)}
  initFoam()
}

/* ---------- boats ---------- */
function boat(hull,trim){const g=new THREE.Group(),b=new THREE.Group();g.add(b);
  const shape=new THREE.Shape();shape.moveTo(-1.1,-1.8);shape.lineTo(1.1,-1.8);shape.lineTo(1.15,.4);shape.quadraticCurveTo(.9,2,0,2.7);shape.quadraticCurveTo(-.9,2,-1.15,.4);shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.45,bevelEnabled:true,bevelThickness:.2,bevelSize:.18,bevelSegments:2});geo.rotateX(-Math.PI/2);
  mesh(b,geo,M(hull,{roughness:.28,metalness:.2}),0,.1,0);
  mesh(b,box,M(trim,{roughness:.3}),0,.8,-.9,.34,.06,2.4);for(const s of[-1,1])mesh(b,box,M(trim),s*1.22,.5,.3,.1,.16,2.6);
  const glass=mesh(b,box,M(0x9fe6ff,{transparent:true,opacity:.55,roughness:.05,metalness:.5}),0,1.02,-.35,1.3,.5,.08);glass.rotation.x=.5;
  mesh(b,box,M(0x26323e),0,.86,.55,1.4,.14,.9);
  mesh(b,box,M(trim),0,1.25,.45,.6,.65,.4);mesh(b,sph,M(0xc98b62),0,1.8,.42,.23,.25,.23);mesh(b,sph,M(hull,{roughness:.25}),0,1.9,.45,.29,.24,.3);
  for(const s of[-1,1]){const a=mesh(b,box,M(0xc98b62),s*.36,1.22,.08,.13,.13,.7);a.rotation.x=.25}
  mesh(b,box,M(0x1c252e,{metalness:.6,roughness:.3}),0,.85,2.05,.55,.65,.5);mesh(b,box,M(hull),0,1.2,2.05,.6,.16,.55);mesh(b,box,M(0x9aa6b0),0,.3,2.15,.14,.7,.14);
  const flame=[];for(const s of[-.6,.6]){const f=mesh(b,new THREE.ConeGeometry(.2,1.4,10),new THREE.MeshBasicMaterial({color:0x7fe9ff,transparent:true,opacity:.85}),s,.55,2.7,1,1,1,false);f.rotation.x=Math.PI/2;f.visible=false;flame.push(f)}
  g.userData={b,flame};return g}

/* ---------- foam, spray and wake ---------- */
let foam,foamI=0;const foamData=[],NF=700,D=new THREE.Object3D();
function initFoam(){foam=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false}),NF);foam.frustumCulled=false;foamData.length=0;for(let i=0;i<NF;i++){foamData.push({t:0});D.scale.setScalar(0);D.updateMatrix();foam.setMatrixAt(i,D.matrix)}scene.add(foam)}
function puff(x,y,z,vx,vy,vz,size,life){const p=foamData[foamI=(foamI+1)%NF];Object.assign(p,{x,y,z,vx,vy,vz,size,life,t:life})}
function foamStep(dt){for(let i=0;i<NF;i++){const p=foamData[i];if(p.t<=0&&!p.live)continue;p.t-=dt;p.live=p.t>0;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=(p.y>.15?14:0)*dt;if(p.y<.08){p.y=.08;p.vy=0}
  const k=p.live?p.t/p.life:0,s=p.size*(1.7-k)*Math.min(1,k*2);D.position.set(p.x,p.y,p.z);D.rotation.set(0,0,0);D.scale.set(s,s*(p.y<.2?.18:.8),s);D.updateMatrix();foam.setMatrixAt(i,D.matrix)}foam.instanceMatrix.needsUpdate=true}

/* ---------- sound ---------- */
let ac,noise,eng,engG,wash,washG,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start();
  wash=ac.createBufferSource();wash.buffer=noise;wash.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=900;washG=ac.createGain();washG.gain.value=0;wash.connect(b).connect(washG).connect(ac.destination);wash.start()}
function tone(f,to,d,type='triangle',v=.12,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function splash(v){if(!ac||muted)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;f.type='lowpass';f.frequency.value=1600;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+.6);s.connect(f).connect(a).connect(ac.destination);s.start(t);s.stop(t+.62)}

/* ---------- race ---------- */
const BOATS=[{name:'Kiran',hull:0x8a4fd0,trim:0xffd23d},{name:'Omar',hull:0x1f9d55,trim:0xffffff},{name:'Sasha',hull:0xf08a1f,trim:0x14324a}];
let state='menu',paused=false,racers=[],me,clock=0,count=0,T=0,ri=0,msg={t:0},shake=0,finishT=0,best={},stars={},order=[];
try{const s=JSON.parse(localStorage.getItem('riverdash')||'{}');best=s.best||{};stars=s.stars||{}}catch(e){}
const save=()=>{try{localStorage.setItem('riverdash',JSON.stringify({best,stars}))}catch(e){}};
const keys={},touch=matchMedia('(pointer:coarse)').matches;
const fmt=s=>`${s/60|0}:${(s%60).toFixed(1).padStart(4,'0')}`,ordinal=n=>n+['th','st','nd','rd'][n<4?n:0];
function say(t,c='#f4fbff',d=1.3){msg={t:d,text:t,c}}
function racer(info,s,u,bot){const m=boat(info.hull,info.trim);scene.add(m);return{name:info.name,m,s,x:cx(s)+u,u,h:0,v:0,y:0,vy:0,air:false,spin:0,boost:0,nitro:.4,bot,skill:bot?R.skill[BOATS.indexOf(info)]:1,hit:0,done:0,color:info.hull,tu:u,think:0,roll:0}}
function load(i){ri=i;buildRiver(RIVERS[i]);racers=[...BOATS.map((b,k)=>racer(b,[14,6,14][k],[-7,-2.5,3][k],true)),me=racer({name:'You',hull:0xe8323c,trim:0xffffff},6,7,false)];order=[...racers];
  $('prog').innerHTML=racers.map(r=>`<b style="background:#${r.color.toString(16).padStart(6,'0')};bottom:0"></b>`).join('');racers.forEach((r,k)=>r.dot=$('prog').children[k]);pose(1);placeCamera(1)}
function start(){audio();load(ri);state='race';paused=false;clock=0;count=3.6;finishT=0;msg={t:0};for(const k in keys)delete keys[k];$('menu').style.display=$('end').style.display='none';$('hud').style.display='block';if(touch)document.querySelectorAll('.pad').forEach(p=>p.style.display='flex')}
function botThink(r){r.think=.12;const h=hw(r.s+20);let bestU=r.tu,bestScore=-1e9;
  for(let u=-h+2.5;u<=h-2.5;u+=1.5){let sc=-Math.abs(u-r.u)*.35;
    for(const o of obstacles){const d=o.s-r.s;if(d>-1&&d<34&&Math.abs(o.u-u)<o.hx+1.6)sc-=(40-d)*1.2}
    for(const q of ramps){const d=q.s-r.s;if(d>0&&d<50&&Math.abs(q.u-u)<2.4)sc+=7}
    for(const c of cans)if(c.g.visible){const d=c.s-r.s;if(d>0&&d<36&&Math.abs(c.u-u)<1.6)sc+=4}
    sc-=Math.abs(u)*.05+Math.random()*(1.02-r.skill)*40;if(sc>bestScore){bestScore=sc;bestU=u}}
  r.tu=bestU}
function drive(r,dt){
  let steer,gas,brake,boost;
  const river=Math.atan(slopeAt(r.s));
  if(r.bot||r.done){if((r.think-=dt)<0)botThink(r);const ahead=12+r.v*.3,want=Math.atan2(cx(r.s+ahead)+r.tu-r.x,ahead);steer=clamp((want-r.h)*3.4,-1,1);gas=true;brake=false;boost=r.nitro>.45||r.boost>0}
  else{steer=(keys.right?1:0)-(keys.left?1:0);brake=!!keys.brake;gas=touch?!brake:!!keys.gas;boost=!!keys.boost}
  if(boost&&r.nitro>0&&r.boost<=0&&!brake&&(r.nitro>.3)){r.nitro-=.3;r.boost=1.5;if(r===me){say('BOOST!','#7fffe9',.7);tone(180,900,.45,'sawtooth',.09)}}
  r.boost=Math.max(0,r.boost-dt);r.hit=Math.max(0,r.hit-dt);
  const gap=(me.s-r.s),band=r.bot?clamp(1+gap*.0007,.95,1.06):1,top=(r.boost>0?45:33)*r.skill*band;
  if(!r.air){if(brake)r.v=Math.max(6,r.v-28*dt);else if(gas||r.boost>0){if(r.v<top)r.v=Math.min(top,r.v+(r.boost>0?30:13)*dt);else r.v=Math.max(top,r.v-9*dt)}else r.v=Math.max(0,r.v-7*dt);
    r.h+=steer*1.55*dt*clamp(r.v/12,0,1);r.h=clamp(r.h,river-1.05,river+1.05)}
  else r.spin+=steer*7.2*dt;
  r.roll=lerp(r.roll,r.air?0:-steer*.32,Math.min(1,dt*7));
  const ps=r.s;r.s+=Math.cos(r.h)*r.v*dt;r.x+=Math.sin(r.h)*r.v*dt;r.u=r.x-cx(r.s);
  const lim=hw(r.s)-1.4;if(Math.abs(r.u)>lim){const d=Math.sign(r.u);r.u=d*lim;r.x=cx(r.s)+r.u;r.h=lerp(r.h,river-d*.12,Math.min(1,dt*9));r.v*=1-dt*1.6;if(r===me&&r.v>15){shake=Math.max(shake,.3);puff(r.x+d,0.4,-r.s,-d*4,5,rnd(-3,3),.4,.5)}}
  // ramps and flight
  for(const q of ramps)if(!r.air&&ps<q.s+2.6&&r.s>=q.s+2.6&&Math.abs(r.u-q.u)<3.6&&r.v>12){r.air=true;r.y=2;r.vy=6+r.v*.17;r.spin=0;if(r===me){say('Hold ◀ or ▶ to spin!','#ffd23d',.8);tone(300,800,.3)}if(r.bot)r.trick=Math.random()<r.skill-.5?(Math.random()<.5?-1:1):0}
  if(r.air){if(r.bot&&r.trick){r.spin+=r.trick*7.2*dt;if(Math.abs(r.spin)>=TAU){r.spin=TAU*r.trick;r.trick=0}}
    r.vy-=20*dt;r.y+=r.vy*dt;
    if(r.y<=0){r.y=0;r.air=false;const turns=Math.round(r.spin/TAU),off=Math.abs(r.spin-turns*TAU);
      for(let i=0;i<24;i++)puff(r.x+rnd(-1.5,1.5),.3,-r.s+rnd(-2,2),rnd(-9,9),rnd(3,10),rnd(-12,-2),rnd(.25,.6),rnd(.4,.9));
      if(off>.9){r.v*=.55;if(r===me){say('Bad landing!','#ff8a7f');shake=.8}}else if(turns){r.boost=1.2+Math.abs(turns)*.5;r.nitro=Math.min(1,r.nitro+.25*Math.abs(turns));if(r===me){say(`${Math.abs(turns)*360}° SPIN!`,'#ffd23d');[523,784,1046].forEach((f,i)=>tone(f,f,.18,'triangle',.14,i*.08))}}
      r.spin=0;if(r===me)splash(.3)}}
  // rocks, logs and fuel
  else{for(const o of obstacles){const ds=r.s-o.s,du=r.u-o.u;if(r.hit<=0&&Math.abs(du)<o.hx+.9&&Math.abs(ds)<o.hz+1.8){r.hit=1;r.v*=o.log?.5:.38;r.boost=0;const d=Math.sign(du)||1;r.x+=d*(o.hx+1-Math.abs(du))*.9;r.h=river+d*.25;
        for(let i=0;i<16;i++)puff(r.x,.5,-r.s,rnd(-8,8),rnd(4,10),rnd(-8,8),rnd(.25,.55),.7);if(r===me){say(o.log?'Log!':'Rock!','#ff8a7f',.8);shake=1;splash(.4);tone(120,40,.3,'square',.2)}}}}
  for(const c of cans)if(c.g.visible&&Math.abs(r.s-c.s)<2.4&&Math.abs(r.u-c.u)<2.2&&r.y<3){if(r===me){c.g.visible=false;r.nitro=Math.min(1,r.nitro+.34);tone(880,1760,.15)}else r.nitro=Math.min(1,r.nitro+.2*dt*10)}
  // wake
  if(!r.air&&r.v>5){const bx=r.x-Math.sin(r.h)*2.4,bz=-r.s+Math.cos(r.h)*2.4,n=r.v*dt*.8;for(let i=0;i<n+Math.random();i++){const d=i%2?1:-1;puff(bx+Math.cos(r.h)*d*.7,.12,bz+Math.sin(r.h)*d*.7,Math.cos(r.h)*d*rnd(1.5,4),i%5?0:rnd(1,3),Math.sin(r.h)*d*3,rnd(.1,.24),rnd(.45,.9))}}
  if(r.s>=R.len&&!r.done){r.done=clock;if(r===me)finish()}
}
function finish(){const place=racers.filter(r=>r.done&&r!==me).length+1;finishT=2.6;say(place===1?'YOU WIN!':`Finished ${ordinal(place)}`,'#ffd23d',2.6);[523,659,784,1046].forEach((f,i)=>tone(f,f,.22,'triangle',.14,i*.11));
  const st=place===1?3:place===2?2:place===3?1:0;if(st>(stars[R.name]||0))stars[R.name]=st;if(!best[R.name]||me.done<best[R.name])best[R.name]=me.done;save()}
function results(){state='end';const place=order.indexOf(me)+1;$('eTitle').textContent=place===1?'🏆 You win!':`You finished ${ordinal(place)}`;
  $('eTable').innerHTML=order.map((r,i)=>`<tr class="${r===me?'me':''}"><td>${i+1}</td><td>${r.name}</td><td>${r.done?fmt(r.done):'still racing'}</td></tr>`).join('');
  $('end').style.display='flex';$('hud').style.display='none';document.querySelectorAll('.pad').forEach(p=>p.style.display='none');setTimeout(()=>$('again').focus(),50)}
function pose(dt){for(const r of racers){const u=r.m.userData;r.m.position.set(r.x,r.y+Math.sin(T*9+r.s*.3)*.06,-r.s);r.m.rotation.y=-r.h-r.spin;u.b.rotation.z=r.roll;u.b.rotation.x=r.air?clamp(r.vy*.03,-.3,.35):r.v*.0028+(r.boost>0?.06:0);
  u.flame.forEach(f=>{f.visible=r.boost>0;f.scale.y=rnd(.7,1.3)});r.m.visible=!(r.hit>0&&Math.sin(T*40)>.4)}
  for(const c of cans){c.g.rotation.y+=dt*2.4;c.g.position.y=1.1+Math.sin(T*3+c.s)*.25}
  for(const o of obstacles)if(o.log)o.g.position.y=Math.sin(T*2+o.s)*.14}
const camP=new THREE.Vector3(),camL=new THREE.Vector3();
function placeCamera(dt){
  if(state==='menu'){const s=40+((T*5)%200);camera.position.set(cx(s)+Math.sin(T*.2)*7,6.5,-s);camera.lookAt(cx(s+30),1,-s-30);sun.position.set(cx(s)-20,35,-s+10);sun.target.position.set(cx(s),0,-s-15);return}
  const a=Math.atan(slopeAt(me.s))*.5+me.h*.5,tall=camera.aspect<1,dist=tall?11.5:9,want=new THREE.Vector3(me.x-Math.sin(a)*dist,(tall?6.2:4.6)+me.y*.55,-me.s+Math.cos(a)*dist),look=new THREE.Vector3(me.x+Math.sin(a)*9,1.4+me.y*.7,-me.s-Math.cos(a)*9);
  const k=1-Math.exp(-dt*9);camP.lerp(want,k);camL.lerp(look,k);if(camP.distanceTo(want)>30){camP.copy(want);camL.copy(look)}
  camera.position.copy(camP);camera.position.x+=rnd(-.4,.4)*shake;camera.position.y+=rnd(-.4,.4)*shake;camera.lookAt(camL);
  const fov=(tall?80:64)+(me.boost>0?14:0);camera.fov+=(fov-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix();
  sun.position.set(me.x-20,35,-me.s+10);sun.target.position.set(me.x,0,-me.s-15)}
function update(dt){
  T+=dt;waterMat.uniforms.t.value=T;msg.t-=dt;shake=Math.max(0,shake-dt*2);
  if(state==='race'||state==='end'){
    if(count>0){const b=Math.ceil(count);count-=dt;if(Math.ceil(count)<b&&count<3){if(count>0){say(String(Math.ceil(count)),'#ffd23d',.8);tone(440,440,.18,'square',.08)}else{say('GO!','#7dff9a',.8);tone(880,880,.4,'square',.09)}}}
    else{clock+=dt;for(const r of racers)drive(r,dt);
      for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=racers[i],b=racers[j],dx=b.x-a.x,ds=b.s-a.s,d=Math.hypot(dx,ds);if(d<2.8&&d>0&&!a.air&&!b.air){const p=(2.8-d)/2;a.x-=dx/d*p;b.x+=dx/d*p;a.s-=ds/d*p*.5;b.s+=ds/d*p*.5;if(a===me||b===me)shake=Math.max(shake,.25)}}
      order=[...racers].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.s-a.s);
      if(state==='race'&&finishT>0&&(finishT-=dt)<=0)results()}}
  pose(dt);foamStep(dt);placeCamera(dt);
  const on=state==='race'&&!paused&&!muted;if(engG){engG.gain.value=on?.03:0;eng.frequency.value=48+me.v*3.2+Math.sin(T*30)*3;washG.gain.value=on&&!me.air?me.v*.0016:0}
  if(state==='race'){$('pos').textContent=ordinal(order.indexOf(me)+1);$('tm').textContent=fmt(me.done||clock);$('kmh').textContent=Math.round(me.v*3.6)+' km/h';$('bar').firstElementChild.style.width=me.nitro*100+'%';
    for(const r of racers)r.dot.style.bottom=clamp(r.s/R.len,0,1)*100+'%';
    const p=$('pop');p.style.opacity=clamp(msg.t*3,0,1);p.textContent=paused?'PAUSED':msg.text||'';if(paused)p.style.opacity=1;p.style.color=msg.c||'#fff';p.style.fontSize=(msg.text||'').length>12?'clamp(18px,4.5vmin,36px)':''}
}

/* ---------- menu and input ---------- */
function menu(){state='menu';$('end').style.display='none';$('hud').style.display='none';$('menu').style.display='flex';document.querySelectorAll('.pad').forEach(p=>p.style.display='none');choices();load(ri)}
function choices(){const b=$('rivers');b.innerHTML='';RIVERS.forEach((r,i)=>{const locked=i>0&&!stars[RIVERS[i-1].name],el=document.createElement('button');el.className='river'+(i===ri?' on':'');el.disabled=locked;el.textContent=r.name;const s=document.createElement('small');s.textContent=locked?'🔒 Finish top 3 before':stars[r.name]?'★'.repeat(stars[r.name])+'☆'.repeat(3-stars[r.name])+(best[r.name]?'  '+fmt(best[r.name]):''):r.note;el.append(s);el.onclick=()=>{ri=i;load(i);choices()};b.append(el)})}
$('go').onclick=$('again').onclick=start;$('back').onclick=menu;
const MAP={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake',' ':'boost',Shift:'boost'};
addEventListener('keydown',e=>{const k=MAP[e.key.length===1?e.key.toLowerCase():e.key];if(k&&state==='race'){keys[k]=true;e.preventDefault()}if(e.key==='m')muted=!muted;if(e.key==='p'&&state==='race')paused=!paused;if(e.key==='Escape'&&state!=='menu')menu()});
addEventListener('keyup',e=>{const k=MAP[e.key.length===1?e.key.toLowerCase():e.key];if(k)keys[k]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='race')paused=true});addEventListener('focus',()=>paused=false);
document.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();keys[b.dataset.k]=true;b.setPointerCapture(e.pointerId);audio()});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys[b.dataset.k]=false)});

choices();load(0);
let last=performance.now(),slow=0;
function loop(now){const raw=(now-last)/1000,dt=Math.min(.04,raw);last=now;
  if(!window.HOLD){if(!paused)update(dt);else{$('pop').textContent='PAUSED';$('pop').style.opacity=1;if(engG){engG.gain.value=0;washG.gain.value=0}}renderer.render(scene,camera);
    if(raw>.028&&T>3){if(++slow>90&&ratio>.8){ratio-=.25;renderer.setPixelRatio(ratio);slow=0;if(ratio<=.8)renderer.shadowMap.enabled=false}}}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__rd={step(n,dt=1/30){for(let i=0;i<n;i++)update(dt)},draw(){renderer.render(scene,camera)},keys,unlock(){for(const r of RIVERS)stars[r.name]=1;choices()},pick(i){ri=i;load(i);choices()},get s(){return{state,me,racers,clock,place:order.indexOf(me)+1,obstacles,ramps,cans,hw,cx,R}}};

/* ---------- portal: its mute button; Esc closes the game from the river menu ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu');
