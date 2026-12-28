// Driving Test Simulator (ages 12+). Brought in as written; changes: three.js from npm instead of a
// CDN, and the portal hookup at the end.
import * as THREE from 'three';
import { connectPortal } from '../_shared/portal';
/* ---------- courses. Metres; x east, y north; heading clockwise from north. ---------- */
const WB=2.45,MAXST=35*Math.PI/180,CAR={w:1.65,front:3.1,rear:.7},D2R=Math.PI/180;
// a leg is a list of [signed length, curvature] pieces; + curvature turns right, negative length drives backwards
const S=l=>[l,0],A=(r,deg,dir=1)=>[dir*r*Math.abs(deg)*D2R,Math.sign(deg)/r];
function trace(pose,pieces){let{x,y,h}=pose;const pts=[{x,y,h,k:pieces[0][1],s:0}];let s=0;
  for(const[len,k]of pieces){const n=Math.max(1,Math.ceil(Math.abs(len)/.25)),d=len/n;for(let i=0;i<n;i++){const hm=h+k*d/2;x+=Math.sin(hm)*d;y+=Math.cos(hm)*d;h+=k*d;s+=Math.abs(d);pts.push({x,y,h,k,s})}}
  return pts}
const pose=(x,y,h=0)=>({x,y,h:h*D2R});
function makeLegs(start,legs){let p=start;return legs.map(([dir,pieces,say])=>{const pts=trace(p,pieces),e=pts[pts.length-1];p={x:e.x,y:e.y,h:e.h};return{dir,pts,say}})}
const offset=(p,o)=>({x:p.x+Math.cos(p.h)*o,y:p.y-Math.sin(p.h)*o,h:p.h});   // o metres to the right
/* cones and painted lines along both sides of a corridor */
function corridor(c,pts,hw,gap=2.2){for(const side of[-1,1]){let last=-99,line=[];
  for(const p of pts){const q=offset(p,hw*side),clear=pts.every(o=>Math.abs(o.s-p.s)<hw*3.2||Math.hypot(o.x-q.x,o.y-q.y)>hw-.15);
    if(!clear){if(line.length>1)c.lines.push([line,'#f5c518']);line=[];continue}
    line.push([q.x,q.y]);if(p.s-last>=gap){const t=offset(p,(hw+.18)*side);c.cones.push([t.x,t.y]);last=p.s}}
  if(line.length>1)c.lines.push([line,'#f5c518'])}}
const rect=(x0,y0,x1,y1,col='#ffffff')=>[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]],col];
function shape(name,sub,brief,legs,hw,time,extra={}){return{name,sub,brief,time,build(){const c={legs:makeLegs(pose(0,0),legs),hw,cones:[],lines:[],cars:[],boxes:[],start:pose(0,0),limit:20,...extra};
  corridor(c,c.legs[0].pts,hw);return c}}}
const L_OUT=[S(16),A(7,90),S(12)],L_BACK=[[-12,0],[-7*Math.PI/2,1/7],[-16,0]];
const COURSES=[
 shape('First Drive','Moving off and stopping','Belt on, start the engine, select D and follow the lane. Stop inside the box at the end.',[[1,[S(18),A(11,90),S(8),A(11,-90),S(14)],'Stop in the box']],2.1,120),
 shape('L Track','Forward, then reverse','Drive the L forward, stop, then reverse the whole way back without touching a cone.',[[1,L_OUT,'Stop at the end'],[-1,L_BACK,'Stop in the start box']],2.35,180),
 shape('S Bend','Smooth steering','Two half circles. Look far ahead and turn the wheel gently.',[[1,[S(5),A(9,-180),A(9,180),S(5)],'Stop after the second bend']],2.1,150),
 shape('Question Mark','Long curve control','Follow the question mark shape. Hold a steady steering angle round the big curve.',[[1,[S(12),A(8,55),A(9,-235),S(3)],'Stop at the end']],2.1,150),
 {name:'Parallel Park',sub:'Reverse beside the kerb',time:120,brief:'Keep left. Pull up beside the front car, select R, turn full left, then full right, and finish straight inside the bay.',build(){
  const R=4.8,th=Math.acos(1-2.3/(2*R))/D2R,y0=18,ys=y0+.7+2*R*Math.sin(th*D2R);
  const c={legs:makeLegs(pose(0,4),[[1,[S(ys-4)],'Stop beside the white car'],[-1,[A(R,-th,-1),A(R,th,-1),[-.7,0]],'Stop inside the bay']]),hw:0,cones:[],lines:[],cars:[],boxes:[],start:pose(0,4),limit:20};
  c.cars=[[-2.3,y0-.7-.9-1.9,0,0xc23b32],[-2.3,y0+CAR.front+2.6+1.9,0,0xf2f2f2],[-2.3,y0+14.6,0,0x333c48]];
  c.boxes=[[-3.4,y0-1.6,-1.05,y0+5.6]];c.park={box:c.boxes[0],h:0,maxX:-1.9};c.lines=[rect(...c.boxes[0]),[[[-3.5,-4],[-3.5,48]],'#f5c518'],[[[2.6,-4],[2.6,48]],'#ffffff']];
  c.walls=[[-3.6,-6,-3.6,50],[3,-6,3,50]];return c}},
 {name:'Garage Park',sub:'Reverse into a bay',time:120,brief:'Drive past the bay, select R, turn full left until the car is square, straighten and back in.',build(){
  const R=4,ys=22,yb=ys-R,c={legs:makeLegs(pose(0,4),[[1,[S(ys-4)],'Stop past the bay'],[-1,[A(R,-90,-1),[-2.3,0]],'Stop inside the bay']]),hw:0,cones:[],lines:[],cars:[],boxes:[],start:pose(0,4),limit:20};
  c.boxes=[[-7.4,yb-1.5,-2.2,yb+1.5]];c.park={box:c.boxes[0],h:90*D2R};c.lines=[rect(...c.boxes[0]),[[[2.8,-2],[2.8,36]],'#ffffff']];
  c.cars=[[-4.4,yb+2.9,90*D2R,0x2f6bd1],[-4.4,yb-2.9,90*D2R,0xf0a020]];
  for(let x=-2.3;x>=-7.3;x-=1.25)c.cones.push([x,yb+1.62],[x,yb-1.62]);c.cones.push([-7.6,yb],[-7.6,yb+1],[-7.6,yb-1]);c.walls=[[3.2,-4,3.2,38]];return c}},
 {name:'Town Road Test',sub:'Signals, signs and roundabout',time:240,brief:'Keep left. Obey the zebra crossing, traffic light, stop sign and roundabout. Indicate left before every left turn. Limit 30.',build(){
  const RA=[A(10,-35),A(12,70),A(10,-35)],run=2*10*Math.sin(35*D2R)+2*12*Math.sin(35*D2R),half=(64-run)/2;
  const legs=makeLegs(pose(8,0,90),[[1,[S(64),A(7,-90),S(44),A(7,-90),S(half),...RA,S(half),A(7,-90),S(44),A(7,-90),S(14)],'Pull up in the box']]);
  const c={legs,hw:0,road:true,cones:[],lines:[],cars:[],boxes:[],start:pose(8,0,90),limit:30},p=legs[0].pts;
  const at=s=>p.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a),arc=7*Math.PI/2,ra=10*35*D2R*2+12*70*D2R;
  c.zebra=at(36);c.stop=at(64+arc+44+arc+half+ra+half+arc+26);c.light=at(64+arc+30);
  c.turns=[64,64+arc+44,64+arc+44+arc+2*half+ra,64+arc+44+arc+2*half+ra+arc+44];
  const rm=at(64+arc+44+arc+half+ra/2);c.island={...offset(rm,4.6),r:2.8};c.yield=at(64+arc+44+arc+half-2);
  const e=p[p.length-1];c.boxes=[[e.x-2.5,e.y-1.3,e.x+3.6,e.y+1.3]];c.lines=[rect(...c.boxes[0])];return c}},
];
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),TAU=Math.PI*2;
const coarse=matchMedia('(pointer:coarse)').matches;if(coarse)document.body.classList.add('coarse');
const V=(x,y,h=0)=>new THREE.Vector3(x,h,-y);
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(12345);
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,rx=1,ry=1){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
/* ---------- renderer, sky light, ground ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.1,900),back=new THREE.PerspectiveCamera(48,3,.1,200);
let ratio=Math.min(devicePixelRatio||1,coarse?1.25:1.6);
function resize(){renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?76:58;camera.updateProjectionMatrix()}addEventListener('resize',resize);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.80,.83,.82),vec3(.22,.45,.72),pow(h,.55));float s=max(dot(n,normalize(vec3(.45,.62,.35))),0.);c+=vec3(1.,.82,.55)*(pow(s,600.)*6.+pow(s,8.)*.18);if(n.y<0.)c=mix(c,vec3(.25,.24,.2),min(-n.y*6.,1.));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(600,32,16),skyMat));
{const p=new THREE.PMREMGenerator(renderer),e=new THREE.Scene();e.add(new THREE.Mesh(new THREE.SphereGeometry(100,32,16),skyMat));scene.environment=p.fromScene(e,.02).texture;p.dispose()}
scene.environmentIntensity=.75;scene.fog=new THREE.Fog(0xd3dbd9,90,480);
const sun=new THREE.DirectionalLight(0xffefd4,2.4);sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?1024:2048);Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:140});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target,new THREE.HemisphereLight(0xcfe0ff,0x6b6046,.55));
const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...o});
function mesh(geo,mat,x,y,h,parent=scene,cast=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,h,-y);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const noise=(base,dots,n,size=256)=>canvas(size,size,g=>{g.fillStyle=base;g.fillRect(0,0,size,size);for(let i=0;i<n;i++){g.fillStyle=dots[rnd()*dots.length|0];const s=1+rnd()*2;g.fillRect(rnd()*size,rnd()*size,s,s)}});
const grassTex=tex(noise('#6f8f4a',['#648544','#7b9b52','#5d7c3f','#86a35a','#758f48'],9000),140,140);
const asphalt=noise('#53565a',['#484b4f','#5e6266','#3f4245','#6b6e72'],14000);
const flat=(w,d,mat,x,y,h)=>{const m=mesh(new THREE.PlaneGeometry(w,d),mat,x,y,h,scene,false);m.rotation.x=-Math.PI/2;return m};
flat(900,900,M(0xffffff,{map:grassTex,roughness:1}),0,0,-.02);
/* ---------- cars ---------- */
function profile(points,width,mat,bevel=.09){const sh=new THREE.Shape();points.forEach((p,i)=>i?(p.length===4?sh.quadraticCurveTo(...p):sh.lineTo(...p)):sh.moveTo(...p));
  const g=new THREE.ExtrudeGeometry(sh,{depth:width-bevel*2,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:14});
  g.translate(0,0,-(width-bevel*2)/2);g.rotateY(Math.PI/2);// cars lean in towards the roof and round off at both ends
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=-p.getZ(i),up=Math.max(0,y-.86),ends=Math.max(0,z-2.45)*.17+Math.max(0,-.1-z)*.14,sill=Math.max(0,.5-y)*.12;p.setX(i,x*(1-up*.3-ends-sill))}g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
// model space: rear axle at origin, nose towards -z, wheels on y=0
function makeCar(color){const car=new THREE.Group(),shell=new THREE.Group(),paint=new THREE.MeshPhysicalMaterial({color,roughness:.32,metalness:.55,clearcoat:1,clearcoatRoughness:.08}),
  glass=new THREE.MeshPhysicalMaterial({color:0x0d151d,roughness:.04,metalness:.35,transparent:true,opacity:.88}),dark=M(0x15171a,{roughness:.6}),chrome=M(0xd5d9dd,{metalness:1,roughness:.22});
  const body=profile([[-.66,.34],[-.7,.78,-.55,.86],[.3,.93],[2.05,.9],[2.7,.84,3.0,.7],[3.12,.55,3.08,.34],[2.82,.3],[2.8,.66,2.45,.67],[2.1,.66,2.08,.3],[.38,.3],[.36,.66,0,.67],[-.36,.66,-.38,.3]],1.65,paint);car.add(body);
  const cab=profile([[-.42,.9],[.12,1.42,.55,1.47],[1.25,1.49,1.6,1.4],[2.2,.9]],1.46,glass,.07);shell.add(cab);
  const roof=profile([[.1,1.41],[.3,1.5,.6,1.52],[1.25,1.54,1.62,1.42],[1.54,1.39],[1.2,1.46,.6,1.45],[.22,1.39]],1.5,paint,.04);shell.add(roof);
  for(const s of[-1,1]){const pil=(z0,y0,z1,y1,t)=>{const l=Math.hypot(z1-z0,y1-y0),m=new THREE.Mesh(box(.05,l,t),paint);const x0=.735*(1-Math.max(0,y0-.86)*.3),x1=.735*(1-Math.max(0,y1-.86)*.3);m.position.set(s*(x0+x1)/2,(y0+y1)/2,-(z0+z1)/2);m.rotation.set(-Math.atan2(z1-z0,y1-y0),0,s*(x0-x1)/(y1-y0),'ZXY');shell.add(m)};
    pil(2.18,.9,1.6,1.42,.07);pil(.98,.9,.98,1.47,.09);pil(-.36,.9,.2,1.42,.2);
    const mir=new THREE.Mesh(box(.2,.13,.1),paint);mir.position.set(s*.94,1.0,-2.02);car.add(mir);const hd=new THREE.Mesh(box(.16,.035,.05),chrome);for(const z of[.55,1.35]){const h=hd.clone();h.position.set(s*.84,.76,-z);car.add(h)}}
  car.add(shell);
  const lampMat=(c,e)=>M(c,{emissive:e,emissiveIntensity:0,roughness:.2});const head=lampMat(0xf4f8ff,0xfff3c8),tail=lampMat(0x8c1515,0xff2414),ind=[lampMat(0xb86a10,0xff9a10),lampMat(0xb86a10,0xff9a10)],rev=lampMat(0xdddddd,0xffffff);
  const lamp=(w,h,mat,x,y,z)=>{const m=new THREE.Mesh(box(w,h,.06),mat);m.position.set(x,y,-z);car.add(m);return m};
  for(const s of[-1,1]){lamp(.34,.13,head,s*.52,.62,3.1);lamp(.3,.15,tail,s*.54,.72,-.7);lamp(.13,.11,ind[(s+1)/2],s*.77,.62,3.07);lamp(.13,.1,ind[(s+1)/2],s*.76,.57,-.7);lamp(.12,.08,rev,s*.34,.54,-.71)}
  lamp(.55,.16,dark,0,.52,3.11);lamp(1.1,.03,chrome,0,.8,-.66);lamp(.3,.05,tail,0,.88,-.56);lamp(.46,.12,M(0xf2f2ea),0,.56,-.72);lamp(1.5,.14,dark,0,.34,3.06);lamp(1.5,.14,dark,0,.34,-.66);
  const wheels=[],front=[];for(const z of[0,WB])for(const s of[-1,1]){const pivot=new THREE.Group(),spin=new THREE.Group();pivot.position.set(s*.74,.31,-z);
    const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.22,28),dark);tyre.rotation.z=Math.PI/2;tyre.castShadow=true;spin.add(tyre);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.235,20),chrome);rim.rotation.z=Math.PI/2;spin.add(rim);
    for(let k=0;k<5;k++){const sp=new THREE.Mesh(box(.02,.34,.05),dark);sp.position.x=s*.12;sp.rotation.x=k*TAU/10*2;spin.add(sp)}
    pivot.add(spin);car.add(pivot);wheels.push(spin);if(z)front.push(pivot)}
  car.userData={shell,body,head,tail,ind,rev,wheels,front};return car}
const me=makeCar(0x1f6fb2);scene.add(me);
/* inside view: dashboard, wheel and pillars; right-hand drive, as traffic keeps left */
const cockpit=new THREE.Group(),wheel3d=new THREE.Group();me.add(cockpit);cockpit.visible=false;
{const dash=M(0x23272d,{roughness:.75}),trim=M(0x14161a);const add=(g,m,x,y,z,rx=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y+.11,-z);o.rotation.x=rx;cockpit.add(o);return o};
  add(box(1.55,.2,.42),dash,0,.86,1.93);add(box(1.55,.03,.5),trim,0,.97,1.95);add(box(.36,.1,.16),dash,.38,1.0,1.82);add(box(.17,.09,.03),M(0x0a1822,{emissive:0x1b5a7a,emissiveIntensity:.5}),-.02,.92,1.71);
  for(const s of[-1,1]){const l=Math.hypot(.62,.54),p=add(box(.07,l,.07),trim,s*.74,1.19,1.9);p.rotation.x=Math.PI/2-Math.atan2(.54,.62)}
  add(box(1.55,.06,.12),trim,0,1.47,1.57);add(box(.3,.09,.03),trim,0,1.37,1.6);
  wheel3d.add(new THREE.Mesh(new THREE.TorusGeometry(.19,.028,10,36),trim));for(const a of[0,2.1,4.2]){const sp=new THREE.Mesh(box(.03,.19,.02),trim);sp.position.set(Math.sin(a+Math.PI)*.095,Math.cos(a+Math.PI)*.095,0);sp.rotation.z=-a-Math.PI;wheel3d.add(sp)}
  wheel3d.position.set(.38,1.02,-1.62);cockpit.add(wheel3d)}
/* ---------- scenery built per course ---------- */
let world=new THREE.Group(),C=null,cones=[],solids=[],lightBulbs=[],walker=null,guideLine=null;
const coneGeo=new THREE.ConeGeometry(.17,.55,14),coneMat=M(0xff6a13,{roughness:.5}),bandMat=M(0xf7f7f7,{roughness:.4});
function cone(x,y){const g=new THREE.Group();g.position.set(x,0,-y);const c=new THREE.Mesh(coneGeo,coneMat);c.position.y=.3;c.castShadow=true;g.add(c);const b=new THREE.Mesh(new THREE.CylinderGeometry(.084,.108,.09,14),bandMat);b.position.y=.33;g.add(b);const f=new THREE.Mesh(box(.38,.04,.38),coneMat);f.position.y=.02;g.add(f);world.add(g);cones.push({x,y,g,down:0})}
function ribbon(pts,w,mat,h){const pos=[],uv=[],idx=[];let d=0;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2,[x,y]=pts[i];if(i)d+=Math.hypot(x-pts[i-1][0],y-pts[i-1][1]);
    pos.push(x+nx,h,-(y+ny),x-nx,h,-(y-ny));uv.push(0,d/6,w/6,d/6);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;world.add(m);return m}
const roadMat=()=>M(0xffffff,{map:tex(asphalt),roughness:.92,side:THREE.DoubleSide});
const paintMat=c=>M(c,{roughness:.6,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
function sign(x,y,h,draw){const post=mesh(new THREE.CylinderGeometry(.05,.05,2.2,8),M(0x8a9096,{metalness:.8,roughness:.4}),x,y,1.1,world);const t=tex(canvas(128,128,draw));const f=mesh(new THREE.PlaneGeometry(.8,.8),M(0xffffff,{map:t,transparent:true,roughness:.5,side:THREE.DoubleSide,emissive:0x222222}),x,y,2.3,world);f.rotation.y=Math.PI-h;return f}
const inBounds=(x,y,r)=>C.legs.every(l=>l.pts.every((p,i)=>i%6||Math.hypot(p.x-x,p.y-y)>r))&&C.cars.every(c=>Math.hypot(c[0]-x,c[1]-y)>r*.7);
function scenery(minX,maxX,minY,maxY){
  const trunk=new THREE.CylinderGeometry(.14,.2,1.6,7),crown=new THREE.IcosahedronGeometry(1.5,1),spots=[];
  for(let n=0;n<900&&spots.length<170;n++){const x=lerp(minX-55,maxX+55,rnd()),y=lerp(minY-55,maxY+55,rnd());if(inBounds(x,y,11)&&!(x>minX-8&&x<maxX+8&&y>minY-8&&y<maxY+8&&!C.road))spots.push([x,y,.7+rnd()*.7])}
  const t=new THREE.InstancedMesh(trunk,M(0x6d5138),spots.length),k=new THREE.InstancedMesh(crown,M(0xffffff,{flatShading:true}),spots.length),o=new THREE.Object3D(),col=new THREE.Color();
  spots.forEach(([x,y,s],i)=>{o.position.set(x,.8*s,-y);o.scale.setScalar(s);o.updateMatrix();t.setMatrixAt(i,o.matrix);o.position.y=2.3*s;o.scale.set(s,s*1.15,s);o.rotation.y=rnd()*6;o.updateMatrix();k.setMatrixAt(i,o.matrix);k.setColorAt(i,col.setHSL(.24+rnd()*.07,.42,.27+rnd()*.11))});
  t.castShadow=k.castShadow=true;world.add(t,k);
  const wins=['#d8c3a0','#c9d0d6','#d9a28a','#b9c7a6','#e8ddc8'].map(c=>tex(canvas(128,128,g=>{g.fillStyle=c;g.fillRect(0,0,128,128);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle='#f4efe4';g.fillRect(i*32+7,j*32+7,19,21);g.fillStyle=rnd()<.5?'#35506a':'#52708c';g.fillRect(i*32+9,j*32+9,15,17)}})));
  for(let n=0,made=0;n<700&&made<34;n++){const x=lerp(minX-70,maxX+70,rnd()),y=lerp(minY-70,maxY+70,rnd()),w=6+rnd()*7,d=6+rnd()*7,h=3.4+(rnd()<.25?6:rnd()*3);
    if(!inBounds(x,y,19)||(x>minX-22&&x<maxX+22&&y>minY-22&&y<maxY+22&&!C.road)||spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<8))continue;made++;
    const t2=wins[made%5].clone();t2.needsUpdate=true;t2.repeat.set(Math.round(w/4),Math.round(h/3.4));const side=M(0xffffff,{map:t2}),top=M(0x8d6e5e);mesh(box(w,h,d),[side,side,top,top,side,side],x,y,h/2,world)}}
function buildCourse(i){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==coneGeo)o.geometry.dispose()});world=new THREE.Group();scene.add(world);cones=[];solids=[];lightBulbs=[];walker=null;
  C=COURSES[i].build();const all=C.legs.flatMap(l=>l.pts),xs=all.map(p=>p.x).concat(C.cars.map(c=>c[0])),ys=all.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  if(C.road){const p=C.legs[0].pts.map(p=>{const q=offset(p,1.75);return[q.x,q.y]});
    ribbon(p,8.6,M(0xb9b6ad,{side:THREE.DoubleSide}),.004);ribbon(p,7.2,roadMat(),.012);
    for(const o of[-1.6,5.1])ribbon(C.legs[0].pts.map(p=>{const q=offset(p,o);return[q.x,q.y]}),.12,paintMat(0xf0f0ea),.02);
    for(let s=0;s<p.length-8;s+=16)ribbon(p.slice(s,s+9),.13,paintMat(0xf5c518),.022);
  }else{const w=maxX-minX+24,d=maxY-minY+18;const t=tex(asphalt,w/6,d/6);flat(w,d,M(0xffffff,{map:t,roughness:.93}),(minX+maxX)/2,(minY+maxY)/2,.004).removeFromParent();
    const g=mesh(new THREE.PlaneGeometry(w,d),M(0xffffff,{map:t,roughness:.93}),(minX+maxX)/2,(minY+maxY)/2,.008,world,false);g.rotation.x=-Math.PI/2;
    for(let x=minX-12;x<=maxX+12;x+=3)for(const y of[minY-9.3,maxY+9.3])mesh(box(3,.34,.3),M((x/3|0)%2?0xf2f2f2:0x222222),x,y,.17,world);
    for(let y=minY-9;y<=maxY+9;y+=3)for(const x of[minX-12.3,maxX+12.3])mesh(box(.3,.34,3),M((y/3|0)%2?0xf2f2f2:0x222222),x,y,.17,world)
    // the edge of the yard is solid, so the car cannot drive off it
    for(const y of[minY-9.3,maxY+9.3])solids.push({x:(minX+maxX)/2,y,h:Math.PI/2,w:.3,l:maxX-minX+24.6});for(const x of[minX-12.3,maxX+12.3])solids.push({x,y:(minY+maxY)/2,h:0,w:.3,l:maxY-minY+18.6})}
  for(const[line,col]of C.lines)ribbon(line,.14,paintMat(col),.024);
  for(const[x,y]of C.cones)cone(x,y);
  for(const[x,y,h,col]of C.cars){const c=makeCar(col);c.position.set(x-Math.sin(h)*1.2,0,-(y-Math.cos(h)*1.2));c.rotation.y=-h;world.add(c);solids.push({x,y,h,w:CAR.w,l:3.8})}
  for(const[x0,y0,x1,y1]of C.walls||[]){const l=Math.hypot(x1-x0,y1-y0);mesh(box(.25,.22,l),M(0xd9d9d0),(x0+x1)/2,(y0+y1)/2,.11,world);solids.push({x:(x0+x1)/2,y:(y0+y1)/2,h:0,w:.25,l})}
  // start and finish gates
  const fin=C.legs[C.legs.length-1],e=fin.pts[fin.pts.length-1];
  if(!C.park){const c=offset(e,0),fx=Math.sin(e.h)*fin.dir,fy=Math.cos(e.h)*fin.dir;
    if(!C.road){const cx=e.x+Math.sin(e.h)*1.2,cy=e.y+Math.cos(e.h)*1.2,pt=(a,b)=>[cx+Math.sin(e.h)*a+Math.cos(e.h)*b,cy+Math.cos(e.h)*a-Math.sin(e.h)*b];ribbon([pt(-2.3,-1.3),pt(2.3,-1.3),pt(2.3,1.3),pt(-2.3,1.3),pt(-2.3,-1.3)],.14,paintMat(0xffffff),.026)}}
  if(C.road){const bar=(p,w,along,col,h=.028)=>{const c=offset(p,0),m=mesh(new THREE.PlaneGeometry(w,along),paintMat(col),c.x,c.y,h,world,false);m.rotation.set(-Math.PI/2,0,-p.h);return m};
    const z=C.zebra;for(let k=-1.25;k<=4.75;k+=1){const q=offset(z,k);bar(q,.5,2.6,0xf4f4ee)}bar(offset({...z,x:z.x-Math.sin(z.h)*2.4,y:z.y-Math.cos(z.h)*2.4},0),3.4,.3,0xf4f4ee);
    walker=new THREE.Group();const b=mesh(new THREE.CapsuleGeometry(.22,.6,6,12),M(0xc2453a),0,0,.85,walker);mesh(new THREE.SphereGeometry(.17,16,12),M(0xc99a74),0,0,1.55,walker);for(const s of[-.11,.11])mesh(box(.15,.55,.18),M(0x2b3a55),s,0,.28,walker);world.add(walker);
    const l=C.light;bar(l,3.4,.3,0xf4f4ee);{const q=offset({...l,x:l.x+Math.sin(l.h)*1.2,y:l.y+Math.cos(l.h)*1.2},-2.6);mesh(new THREE.CylinderGeometry(.09,.09,3.4,10),M(0x3a4046,{metalness:.7}),q.x,q.y,1.7,world);const h=mesh(box(.42,1.15,.35),M(0x15171a),q.x,q.y,3.6,world);h.rotation.y=-l.h;
      for(let k=0;k<3;k++){const m=M(0x222222,{emissive:[0xff2a1a,0xffb31a,0x23e04a][k],emissiveIntensity:0});const s=mesh(new THREE.SphereGeometry(.13,16,12),m,q.x-Math.sin(l.h)*.2,q.y-Math.cos(l.h)*.2,3.95-k*.34,world,false);lightBulbs.push(m)}}
    bar(C.stop,3.4,.4,0xf4f4ee);{const q=offset(C.stop,-2.5);sign(q.x,q.y,C.stop.h,g=>{g.fillStyle='#c8201a';g.beginPath();for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;g.lineTo(64+62*Math.cos(a),64+62*Math.sin(a))}g.fill();g.fillStyle='#fff';g.font='bold 40px system-ui';g.textAlign='center';g.fillText('STOP',64,78)})}
    for(const s of[8,100]){const p=C.legs[0].pts.find(p=>p.s>=s),q=offset(p,-2.5);sign(q.x,q.y,p.h,g=>{g.fillStyle='#fff';g.beginPath();g.arc(64,64,60,0,TAU);g.fill();g.strokeStyle='#d1261d';g.lineWidth=14;g.stroke();g.fillStyle='#111';g.font='bold 58px system-ui';g.textAlign='center';g.fillText('30',64,85)})}
    const is=C.island;mesh(new THREE.CylinderGeometry(is.r,is.r+.15,.35,36),M(0xd8d4c8),is.x,is.y,.17,world);mesh(new THREE.CylinderGeometry(is.r-.4,is.r-.4,.2,32),M(0x5e8b3c),is.x,is.y,.42,world);mesh(new THREE.IcosahedronGeometry(1,1),M(0x477a34,{flatShading:true}),is.x,is.y,1.2,world);
    ribbon(Array.from({length:49},(_,k)=>[is.x+Math.cos(k/48*TAU)*(is.r+5.6),is.y+Math.sin(k/48*TAU)*(is.r+5.6)]),.1,paintMat(0xf0f0ea),.019)}
  scenery(minX,maxX,minY,maxY);
  guideLine=new THREE.Group();world.add(guideLine)}
/* ---------- the car ---------- */
let st=null,mode='learn',course=0,state='menu',view=0,mock=null;
const inp={steer:0,gas:0,brake:0},key={},pad={gas:0,brake:0,wheel:false};
function begin(i,m){course=i;mode=m;buildCourse(i);const s=C.start;
  st={x:s.x,y:s.y,h:s.h,v:0,wheel:0,gear:'P',engine:false,belt:false,hand:true,ind:0,leg:0,at:0,score:100,time:0,faults:[],cool:{},stopped:0,walk:-1,crossed:false,light:'green',lightT:0,done:false,flag:{},horn:false,cam:null};
  inp.steer=inp.gas=inp.brake=0;pad.gas=pad.brake=0;state='run';view=C.park?2:0;document.body.classList.add('run');for(const id of['menu','brief','end','pause'])$(id).style.display='none';drawGuide();say(mode==='learn'?'Follow the gold tip and the blue arrows':`${COURSES[i].name}. Test started`,2.5)}
let msgT=0;function say(t,d=2.5){$('msg').textContent=t;msgT=d}
function fault(key,pts,text,gap=3){if(st.cool[key]>st.time)return;st.cool[key]=st.time+gap;st.score=Math.max(0,st.score-pts);const f=st.faults.find(f=>f.t===text);f?(f.n++,f.p+=pts):st.faults.push({t:text,n:1,p:pts});say(`✖ ${text}  −${pts}`,2.2);beep(180,.25,'sawtooth')}
function corners(){const f=Math.sin(st.h),g=Math.cos(st.h),r=Math.cos(st.h),q=-Math.sin(st.h),hw=CAR.w/2,p=(a,b)=>[st.x+f*a+r*b,st.y+g*a+q*b];
  return[p(CAR.front,-hw),p(CAR.front,hw),p(1.2,hw),p(-CAR.rear,hw),p(-CAR.rear,-hw),p(1.2,-hw),p(CAR.front,0),p(-CAR.rear,0)]}
const inRect=(px,py,o,pad=0)=>{const dx=px-o.x,dy=py-o.y,a=dx*Math.sin(o.h)+dy*Math.cos(o.h),b=dx*Math.cos(o.h)-dy*Math.sin(o.h);return Math.abs(a)<o.l/2+pad&&Math.abs(b)<o.w/2+pad};
function setGear(g){if(!st||state!=='run'||st.gear===g)return;if(!st.engine)return say('Start the engine first');if(Math.abs(st.v)>.4)return say('Stop fully before changing gear');if(g!=='P'&&!inp.brake&&!pad.brake&&!st.hand)st.v=0;st.gear=g;beep(500,.06)}
function act(a){if(!st||state!=='run')return;
  if(a==='belt'){st.belt=!st.belt;beep(st.belt?900:400,.05)}
  else if(a==='engine'){if(Math.abs(st.v)>.4)return say('Stop before switching off');st.engine=!st.engine;if(!st.engine)st.gear='P';beep(st.engine?120:80,.4,'sawtooth')}
  else if(a==='hand'){st.hand=!st.hand;beep(300,.08)}
  else if(a==='left'||a==='right'){const d=a==='left'?-1:1;st.ind=st.ind===d?0:d;st.flag.steered=false}
  else if(a==='view'){view=(view+1)%3}
  else if(a==='horn'){beep(420,.35,'square');beep(350,.35,'square')}
  else if('PRD'.includes(a))setGear(a)}
/* where the guide wants the wheel: -1..1, the same rule draws the gold mark on the wheel */
function guideSteer(){const leg=C.legs[st.leg],pts=leg.pts,i=st.at,look=leg.dir>0?clamp(2.2+Math.abs(st.v)*.35,2.2,5):1.3;let j=i;while(j<pts.length-1&&pts[j].s-pts[i].s<look)j++;
  const t=pts[j],n=pts[i],p=pts[Math.min(pts.length-1,i+(leg.dir<0?1:4))];
  if(leg.dir>0){let tx=t.x,ty=t.y;if(j===pts.length-1){const more=look-(t.s-n.s);tx+=Math.sin(t.h)*more;ty+=Math.cos(t.h)*more}
    const a=wrap(Math.atan2(tx-st.x,ty-st.y)-st.h),d=Math.max(1,Math.hypot(tx-st.x,ty-st.y));return clamp(Math.atan(2*WB*Math.sin(a)/d)/MAXST,-1,1)}
  // reversing: follow the planned lock, corrected for heading and sideways error
  const lat=(st.x-n.x)*Math.cos(n.h)-(st.y-n.y)*Math.sin(n.h),herr=wrap(st.h-n.h),k=p.k+herr*.55-lat*.22;return clamp(Math.atan(k*WB)/MAXST,-1,1)}
function drawGuide(){if(!guideLine)return;guideLine.clear();if(mode!=='learn')return;const leg=C.legs[st.leg];
  const mat=new THREE.MeshBasicMaterial({color:leg.dir>0?0x35d0ff:0xffb31a,transparent:true,opacity:.75,depthWrite:false}),shape=new THREE.ConeGeometry(.22,.55,3);shape.rotateX(-Math.PI/2);shape.scale(1,.15,1);
  const off=C.road?0:0;for(let s=1,i=0;i<leg.pts.length;i++){const p=leg.pts[i];if(p.s<s)continue;s+=1.6;const m=new THREE.Mesh(shape,mat);const q=offset(p,off);m.position.set(q.x+Math.sin(p.h)*1.2,.06,-(q.y+Math.cos(p.h)*1.2));m.rotation.y=-(p.h+(leg.dir<0?Math.PI:0));guideLine.add(m)}
  const e=leg.pts[leg.pts.length-1],ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.07,8,32),new THREE.MeshBasicMaterial({color:0x4dff88}));ring.position.set(e.x,.1,-e.y);ring.rotation.x=Math.PI/2;guideLine.add(ring)}
function step(dt){if(state!=='run')return;st.time+=dt;
  // controls
  const sens=1.5*dt;if(key.left)inp.steer=clamp(inp.steer-sens,-1,1);if(key.right)inp.steer=clamp(inp.steer+sens,-1,1);
  if(!key.left&&!key.right&&!pad.wheel&&Math.abs(st.v)>.3){const r=dt*clamp(Math.abs(st.v)*.16,0,.9);inp.steer=Math.abs(inp.steer)<r?0:inp.steer-Math.sign(inp.steer)*r}
  inp.gas=lerp(inp.gas,key.gas||pad.gas?1:0,Math.min(1,dt*3));inp.brake=key.brake||pad.brake?1:0;
  st.wheel+=clamp(inp.steer-st.wheel,-dt*1.9,dt*1.9);const delta=st.wheel*MAXST;
  // motion: an automatic gearbox that creeps like a real one
  const dir=st.gear==='D'?1:st.gear==='R'?-1:0;let sp=st.v*(dir||Math.sign(st.v)||1),acc=0;
  if(st.engine&&dir){const top=dir<0?2.2:C.road?14:6,creep=dir<0?.75:1.15;acc=inp.gas>.02?inp.gas*(dir<0?1.3:2.2)*Math.max(0,1-sp/top):sp<creep?.9:-.5}else acc=-.6;
  if(inp.brake)acc=-6;if(st.hand)acc=-9;sp+=acc*dt;if(acc<0&&sp<0)sp=0;st.v=sp*(dir||Math.sign(st.v)||1);if(st.gear==='P')st.v=0;
  if(st.hand&&inp.gas>.5&&dir)say('Release the handbrake',.5);if(!st.engine&&(key.gas||pad.gas))say('Start the engine first',.5);
  const hm=st.h+st.v*Math.tan(delta)/WB*dt/2;st.x+=Math.sin(hm)*st.v*dt;st.y+=Math.cos(hm)*st.v*dt;st.h+=st.v*Math.tan(delta)/WB*dt;
  if(st.ind){if(st.wheel*st.ind>.35)st.flag.steered=true;else if(st.flag.steered&&Math.abs(st.wheel)<.06)st.ind=0}
  rules(dt)}
function rules(dt){const leg=C.legs[st.leg],pts=leg.pts,moving=Math.abs(st.v)>.25;
  // nearest point ahead on this leg
  let best=st.at,bd=1e9;for(let i=Math.max(0,st.at-6);i<Math.min(pts.length,st.at+24);i++){const d=Math.hypot(pts[i].x-st.x,pts[i].y-st.y);if(d<bd){bd=d;best=i}}st.at=best;const s=pts[best].s,end=pts[pts.length-1],cs=corners();
  if(moving&&!st.belt)fault('belt',10,'Seat belt not fastened',999);
  for(const c of cones)if(!c.down&&cs.some(([x,y])=>Math.hypot(x-c.x,y-c.y)<.2)){c.down=.01;fault('cone'+cones.indexOf(c),8,'Touched a cone',99)}
  for(const o of solids)if(cs.some(([x,y])=>inRect(x,y,o))){st.v*=-.2;st.x-=Math.sin(st.h)*(leg.dir*.06);st.y-=Math.cos(st.h)*(leg.dir*.06);fault('hit',25,o.w<.5?'Hit the kerb':'Hit a parked car',2)}
  if(C.hw){const near=([x,y])=>{let m=1e9;for(const p of pts){const d=(p.x-x)**2+(p.y-y)**2;if(d<m)m=d}return Math.sqrt(m)};
    const last=pts.length-1,extra=[...Array(12)].map((_,k)=>{const a=pts[0],b=pts[last],t=k*.45;return[[a.x-Math.sin(a.h)*t,a.y-Math.cos(a.h)*t],[b.x+Math.sin(b.h)*t,b.y+Math.cos(b.h)*t]]}).flat();
    if(moving&&cs.some(c=>near(c)>C.hw+.12&&!extra.some(([x,y])=>Math.hypot(x-c[0],y-c[1])<C.hw)))fault('line',5,'Crossed the yellow line',3)}
  if(C.road){const p=pts[best],cx=st.x+Math.sin(st.h)*1.2,cy=st.y+Math.cos(st.h)*1.2;let m=1e9,lat=0;for(let i=Math.max(0,best-10);i<Math.min(pts.length,best+24);i++){const q=pts[i],d=Math.hypot(q.x-cx,q.y-cy);if(d<m){m=d;lat=(cx-q.x)*Math.cos(q.h)-(cy-q.y)*Math.sin(q.h)}}
    if(moving&&m>1.15)fault('lane',7,lat>0?'Drifted over the centre line':'Too close to the kerb',4);
    if(Math.abs(st.v)*3.6>C.limit+3)fault('speed',7,'Over the 30 limit',5);
    for(const t of C.turns)if(s>t+1&&s<t+3&&st.ind!==-1&&!st.flag['t'+t]){st.flag['t'+t]=1;fault('ind'+t,6,'No left indicator before the turn',0)}else if(s>t-2&&st.ind===-1)st.flag['t'+t]=1;
    const front=s+CAR.front,passed=(p,id)=>{if(!st.flag[id]&&front>p.s&&s<p.s+4){st.flag[id]=1;return true}return false};
    const z=C.zebra;if(st.walk<0&&s>z.s-20&&s<z.s)st.walk=0;if(st.walk>=0&&st.walk<1)st.walk=Math.min(1,st.walk+dt/6.5);
    if(passed({s:z.s-1.4},'zebra')&&st.walk>=0&&st.walk<.92)fault('zeb',30,'Did not stop for the pedestrian',9);
    const l=C.light;if(!st.flag.lit&&s>l.s-22){st.flag.lit=1;st.lightT=0}if(st.flag.lit){st.lightT+=dt;st.light=st.lightT<1.2?'amber':st.lightT<9?'red':'green'}
    if(passed(l,'light')&&st.light==='red')fault('red',40,'Drove through a red light',9);
    if(Math.abs(st.v)<.12&&front>C.stop.s-2.5&&front<C.stop.s+.3)st.flag.halted=1;if(passed({s:C.stop.s+.4},'stop')&&!st.flag.halted)fault('stop',20,'Did not stop at the STOP sign',9);
    if(s>C.yield.s-8&&s<C.yield.s&&Math.abs(st.v)*3.6>22)fault('yield',8,'Too fast into the roundabout',8)}
  // end of a leg: stopped at the green ring
  const left=end.s-s,dist=Math.hypot(end.x-st.x,end.y-st.y),final=st.leg===C.legs.length-1;
  st.stopped=Math.abs(st.v)<.12?st.stopped+dt:0;
  if(st.stopped>.7){
    if(final&&C.park){const[x0,y0,x1,y1]=C.park.box,inside=cs.every(([x,y])=>x>=x0&&x<=x1&&y>=y0&&y<=y1),off=Math.abs(wrap(st.h-C.park.h))/D2R;
      if(inside&&off<7)return finish(true,off>3?'Parked, a little crooked':'Parked neatly inside the lines');if(left<.6&&!inside)say('Not fully inside the bay. Pull forward and try again',.3);else if(inside)say('Inside the bay, now straighten the car',.3)}
    else if(left<1.4&&dist<1.7&&1){if(!final){st.leg++;st.at=0;st.stopped=0;drawGuide();say(C.legs[st.leg].dir<0?'Good. Now select R and reverse':'Good. Select D and carry on',3);beep(880,.2)}else finish(true,'Course complete')}}
  if(C.park&&!final&&st.stopped>.7&&dist<.7){st.leg++;st.at=0;st.stopped=0;drawGuide();say('Good position. Select R',3);beep(880,.2)}
  if(!C.park&&!C.road&&bd>7)fault('lost',15,'Left the course',6);
  if(st.time>COURSES[course].time)finish(false,'Time is up')}
const stars=()=>{try{return JSON.parse(localStorage.getItem('drivestars')||'{}')}catch{return{}}};
function finish(completed,why){state='over';const pass=completed&&st.score>=80,n=pass?(st.score>=95?3:st.score>=88?2:1):0;
  if(pass&&mode==='test'){const s=stars();s[course]=Math.max(s[course]||0,n);try{localStorage.setItem('drivestars',JSON.stringify(s))}catch{}}
  beep(pass?660:200,.5);if(pass)beep(990,.5);
  if(mock&&pass)mock.i++;const nx=mock?(pass&&mock.i<mock.list.length?mock.list[mock.i]:null):(course<COURSES.length-1?course+1:null);
  $('end').innerHTML=`<h2 class="${pass?'ok':'no'}">${mock&&pass&&nx===null?'Mock test passed':pass?'Passed':'Not passed yet'}</h2><p>${why} · score <b>${st.score}</b>/100 · ${Math.round(st.time)} s${mode==='test'&&pass?' · '+'★'.repeat(n):''}</p>
   <ul>${st.faults.map(f=>`<li>${f.t}${f.n>1?' ×'+f.n:''} <b>−${f.p}</b></li>`).join('')||'<li>No faults. Clean drive.</li>'}</ul><div class="row">${pass&&nx!==null?`<button class="big" data-a="next" data-i="${nx}">Next: ${COURSES[nx].name}</button>`:''}<button class="${pass?'':'big'}" data-a="again">Try again</button><button data-a="menu">Menu</button></div>`;
  $('end').style.display='flex'}
/* ---------- sound ---------- */
let ac=null,eng=null,engG=null,muted=false;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=260;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start()}catch{}}
function beep(f,d=.1,type='triangle'){if(!ac||muted)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
/* ---------- drawing ---------- */
const predict=[-1,1].map(()=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:30},()=>new THREE.Vector3())),new THREE.LineBasicMaterial({color:0x6dff9a,transparent:true,opacity:.9}));l.frustumCulled=false;scene.add(l);return l});
let blink=0,camPos=new THREE.Vector3(),camH=0;
function render(dt){if(!st){renderer.render(scene,camera);return}blink+=dt;const f=Math.sin(st.h),g=Math.cos(st.h),u=me.userData;
  me.position.set(st.x,0,-st.y);me.rotation.y=-st.h;for(const w of u.front)w.rotation.y=-st.wheel*MAXST;for(const w of u.wheels)w.rotation.x-=st.v*dt/.31;
  const on=Math.floor(blink*2.6)%2===0;u.ind[0].emissiveIntensity=st.ind===-1&&on?3:0;u.ind[1].emissiveIntensity=st.ind===1&&on?3:0;u.tail.emissiveIntensity=inp.brake?2.5:0;u.rev.emissiveIntensity=st.gear==='R'?2:0;u.head.emissiveIntensity=st.engine?.9:0;
  if(st.ind&&Math.floor((blink-dt)*5.2)!==Math.floor(blink*5.2)&&state==='run')beep(on?1100:800,.03,'square');
  for(const c of cones)if(c.down&&c.down<1){c.down=Math.min(1,c.down+dt*4);c.g.rotation.z=c.down*1.5;c.g.position.y=c.down*.12}
  if(walker){const z=C.zebra,k=st.walk<0?0:st.walk,q=offset(z,lerp(-3.4,7,k));walker.position.set(q.x,0,-q.y);walker.rotation.y=-z.h-Math.PI/2;walker.position.y=k>0&&k<1?Math.abs(Math.sin(k*40))*.05:0}
  lightBulbs.forEach((m,k)=>m.emissiveIntensity=k===({red:0,amber:1,green:2})[st.light]?3:0);
  if(guideLine)guideLine.visible=mode==='learn';
  // where the wheels will go
  const dir=st.gear==='R'?-1:1,show=mode==='learn'&&st.engine&&(st.gear==='R'||st.gear==='D'),k=Math.tan(st.wheel*MAXST)/WB;
  predict.forEach((l,n)=>{l.visible=show;if(!show)return;const side=n?1:-1,a=l.geometry.attributes.position;let x=st.x,y=st.y,h=st.h;const off=dir>0?CAR.front:-CAR.rear;
    for(let i=0;i<30;i++){const px=x+Math.sin(h)*off+Math.cos(h)*side*.82,py=y+Math.cos(h)*off-Math.sin(h)*side*.82;a.setXYZ(i,px,.08,-py);const d=.17*dir;x+=Math.sin(h)*d;y+=Math.cos(h)*d;h+=k*d}a.needsUpdate=true;l.material.color.set(dir<0?0xffc53d:0x6dff9a)});
  wheel3d.rotation.z=-st.wheel*2.6;cockpit.visible=view===1;u.shell.visible=view!==1;
  const cx=st.x+f*1.2,cy=st.y+g*1.2;camH+=wrap(st.h-camH)*Math.min(1,dt*3.5);
  if(view===0){const want=V(cx-Math.sin(camH)*7.6,cy-Math.cos(camH)*7.6,3.9);camPos.lerp(want,camPos.distanceTo(want)>30?1:Math.min(1,dt*6));camera.position.copy(camPos);camera.up.set(0,1,0);camera.lookAt(V(cx+Math.sin(camH)*3,cy+Math.cos(camH)*3,.6))}
  else if(view===1){const p=(a,b,h)=>V(st.x+f*a+g*b,st.y+g*a-f*b,h);camera.position.copy(p(.95,.38,1.39));camera.up.set(0,1,0);camera.lookAt(p(5,.3+st.wheel*.9,.86))}
  else{const hh=C.road?camH:C.start.h,height=C.road?30:camera.aspect<1?34:24;camera.position.copy(V(cx-Math.sin(hh)*.01,cy-Math.cos(hh)*.01,height));camera.up.set(Math.sin(hh),0,-Math.cos(hh));camera.lookAt(V(cx,cy,0))}
  sun.position.set(cx+22,34,-cy+17);sun.target.position.set(cx,0,-cy);
  renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.render(scene,camera);
  // rear mirror, or a reversing camera when in R
  const mir=$('mirror'),need=state==='run'&&(view===1||st.gear==='R');mir.style.display=need?'block':'none';
  if(need){const r=mir.getBoundingClientRect(),p=(a,h)=>V(st.x+f*a,st.y+g*a,h),rev=st.gear==='R';back.position.copy(p(rev?-.75:.6,rev?1.15:1.35));back.up.set(0,1,0);back.lookAt(p(-8,rev?-.6:.9));back.aspect=r.width/r.height;back.fov=rev?62:34;back.updateProjectionMatrix();
    mir.firstChild.textContent=rev?'REAR CAMERA':'MIRROR';const vis=[me.visible];me.visible=false;renderer.setScissorTest(true);renderer.setViewport(r.left,innerHeight-r.bottom,r.width,r.height);renderer.setScissor(r.left,innerHeight-r.bottom,r.width,r.height);
    renderer.render(scene,back);me.visible=vis[0];renderer.setScissorTest(false)}}
/* ---------- screen: dashboard and coach ---------- */
function inBay(){const[x0,y0,x1,y1]=C.park.box;return Math.abs(wrap(st.h-C.park.h))<7*D2R&&corners().every(([x,y])=>x>=x0&&x<=x1&&y>=y0&&y<=y1)}
function coach(){const leg=C.legs[st.leg],pts=leg.pts,i=st.at,s=pts[i].s,end=pts[pts.length-1],left=end.s-s,want=leg.dir>0?'D':'R';
  if(!st.belt)return['belt','Fasten your seat belt'];if(!st.engine)return['engine','Start the engine'];
  if(st.gear!==want&&!(C.park&&st.gear==='D'&&want==='R'&&Math.abs(st.v)>.2))return Math.abs(st.v)>.4?['brake','Brake and stop']:[want,`Hold the brake and select ${want}`];
  if(st.hand)return['hand','Release the handbrake'];
  const goal=Math.hypot(end.x-st.x,end.y-st.y);
  const bay=C.park&&st.leg===C.legs.length-1;
  if(bay){if(inBay())return['brake','Stop, you are in the bay'];if(left<.2)return['brake','Not in yet. Select D, pull forward and try again']}
  else if(left<1&&goal<1.9)return['brake','Stop here'];
  if(C.road){const front=s+CAR.front;if(st.walk>=0&&st.walk<.92&&front>C.zebra.s-12&&front<C.zebra.s)return['brake','Pedestrian crossing. Stop'];
    if(st.light!=='green'&&front>C.light.s-12&&front<C.light.s+.4)return['brake','Red light. Stop before the line'];
    if(!st.flag.halted&&front>C.stop.s-11&&front<C.stop.s+.4)return front<C.stop.s-2.2&&Math.abs(st.v)<1.5?['gas','Creep up to the STOP line']:['brake','STOP sign. Come to a full stop'];
    if(C.turns.some(t=>s>t-16&&s<t)&&st.ind!==-1)return['left','Signal left now'];
    if(s>C.yield.s-14&&s<C.yield.s)return['brake','Roundabout ahead. Slow down, keep left'];
    if(Math.abs(st.v)*3.6>C.limit-2)return['brake','Ease off. Limit 30']}
  if(left<4&&Math.abs(st.v)>1.2)return['brake','Slow down, the stop is close'];
  const gs=guideSteer();if(Math.abs(gs-st.wheel)>.16){const a=Math.abs(gs),how=a<.12?'Straighten the wheel':`Turn ${gs<0?'left':'right'}: ${a>.8?'full lock':a>.42?'about half':'a little'}`;return['wheel',how+(Math.abs(st.v)<.2?', then move':'')]}
  if(Math.abs(st.v)<.2)return['gas',leg.dir<0?'Ease off the brake and creep back':'Ease off the brake and go'];
  return null}
const BTN=[['belt','K','BELT'],['engine','I','ENGINE'],['hand',' ','H-BRAKE'],['left','Q','◀'],['right','E','▶'],['horn','H','HORN'],['view','C','VIEW']];
function hud(){if(!st)return;const tip=mode==='learn'&&state==='run'?coach():null;
  $('speed').textContent=Math.round(Math.abs(st.v)*3.6);$('limit').textContent=C.limit;$('score').textContent=st.score;const left=Math.max(0,COURSES[course].time-st.time);$('time').textContent=`${left/60|0}:${String(left%60|0).padStart(2,'0')}`;
  $('name').textContent=`${COURSES[course].name} · ${mode==='learn'?'Practice':mock?'Mock test':'Test'}`;
  $('wheel').style.transform=`rotate(${st.wheel*450}deg)`;const gm=$('gmark');gm.style.display=mode==='learn'&&state==='run'?'block':'none';if(mode==='learn')gm.style.transform=`rotate(${guideSteer()*450}deg)`;
  const on={belt:st.belt,engine:st.engine,hand:st.hand,left:st.ind===-1,right:st.ind===1,view:false,horn:false};
  for(const b of document.querySelectorAll('[data-c]')){const c=b.dataset.c;b.classList.toggle('on',!!(on[c]||c===st.gear));b.classList.toggle('hot',!!tip&&tip[0]===c)}
  $('brake').classList.toggle('hot',!!tip&&tip[0]==='brake');$('gas').classList.toggle('hot',!!tip&&tip[0]==='gas');$('wheelbox').classList.toggle('hot',!!tip&&tip[0]==='wheel');
  const el=$('tip');if(!tip){el.style.display='none';return}el.textContent=tip[1];el.style.display='block';
  const t=document.querySelector(`[data-c="${tip[0]}"]`)||$(tip[0]==='wheel'?'wheelbox':tip[0]),r=t.getBoundingClientRect(),w=el.offsetWidth,x=clamp(r.left+r.width/2,w/2+6,innerWidth-w/2-6);
  el.style.left=x-w/2+'px';el.style.top=r.top-el.offsetHeight-11+'px';el.style.setProperty('--ax',r.left+r.width/2-(x-w/2)+'px')}
/* ---------- menus ---------- */
function menu(){state='menu';mock=null;document.body.classList.remove('run');for(const id of['brief','end','pause'])$(id).style.display='none';$('mirror').style.display='none';$('tip').style.display='none';$('msg').textContent='';
  const s=stars();$('list').innerHTML=COURSES.map((c,i)=>`<button data-a="pick" data-i="${i}"><b>${i+1}. ${c.name}</b><small>${c.sub}</small><em>${'★'.repeat(s[i]||0)}${'☆'.repeat(3-(s[i]||0))}</em></button>`).join('');$('menu').style.display='flex'}
function brief(i){const c=COURSES[i];$('brief').innerHTML=`<h2>${i+1}. ${c.name}</h2><p>${c.brief}</p><p class="dim">Practice shows the route, a gold mark on the wheel and tips on the next control. The test hides them all. Pass mark 80 out of 100.</p>
  <div class="row"><button class="big" data-a="learn" data-i="${i}">Practice with guides</button><button data-a="test" data-i="${i}">Take the test</button><button data-a="menu">Back</button></div>`;$('menu').style.display='none';$('brief').style.display='flex'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;audio();const a=b.dataset.a,i=+b.dataset.i;
  if(a==='pick')brief(i);else if(a==='learn'||a==='test'){mock=null;begin(i,a)}else if(a==='menu')menu();else if(a==='again'){if(mock){mock.i=0;begin(mock.list[0],'test')}else begin(course,mode)}else if(a==='next'){begin(i,mode)}else if(a==='mock'){mock={list:[1,4,5,6],i:0};begin(1,'test')}
  else if(a==='resume'){state='run';$('pause').style.display='none'}});
for(const b of document.querySelectorAll('[data-c]'))b.addEventListener('click',()=>{audio();act(b.dataset.c);b.blur()});
for(const[id,k]of[['gas','gas'],['brake','brake']]){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();audio();el.setPointerCapture(e.pointerId);pad[k]=1;el.classList.add('down')});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{pad[k]=0;el.classList.remove('down')})}
{const el=$('wheelbox');let last=null,turn=0;const ang=e=>{const r=el.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))};
  el.addEventListener('pointerdown',e=>{e.preventDefault();audio();el.setPointerCapture(e.pointerId);pad.wheel=true;last=ang(e);turn=inp.steer*450});
  el.addEventListener('pointermove',e=>{if(!pad.wheel)return;const a=ang(e);turn=clamp(turn+wrap(a-last)/D2R,-450,450);last=a;inp.steer=turn/450});
  for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>pad.wheel=false);el.addEventListener('dblclick',()=>inp.steer=0)}
const KEYS={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'gas',w:'gas',arrowdown:'brake',s:'brake'};
const keyOf=e=>/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=keyOf(e);if(KEYS[k]){key[KEYS[k]]=true;e.preventDefault();audio();return}if(e.repeat)return;
  if(k===' ')e.preventDefault();const b=BTN.find(b=>b[1].toLowerCase()===k);if(b)return act(b[0]);
  if(k==='r'||k==='f'||k==='n')setGear(k==='f'?'D':k==='r'?'R':'P');if(k==='x')inp.steer=0;if(k==='m')muted=!muted;
  if((k==='p'||k==='escape')&&(state==='run'||state==='pause')){state=state==='run'?'pause':'run';$('pause').style.display=state==='pause'?'flex':'none'}});
addEventListener('keyup',e=>{const k=KEYS[keyOf(e)];if(k)key[k]=false});
addEventListener('blur',()=>{for(const k in key)key[k]=false;pad.gas=pad.brake=0;pad.wheel=false});
$('keys').innerHTML=BTN.map(([c,k,l])=>`<button data-c="${c}">${l}<kbd>${k===' '?'␣':k}</kbd></button>`).join('');
for(const b of $('keys').children)b.addEventListener('click',()=>{audio();act(b.dataset.c);b.blur()});
let prev=performance.now(),slow=0,frames=0;
function loop(now){requestAnimationFrame(loop);const real=(now-prev)/1000,dt=Math.min(real,.1);prev=now;if(window.HOLD)return;
  if(state==='run'){for(let left=dt;left>1e-4;left-=1/60)step(Math.min(left,1/60))}
  if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';
  if(st){hud();if(engG){const on=st.engine&&state==='run'&&!muted;engG.gain.value=on?.035+inp.gas*.03:0;eng.frequency.value=45+Math.abs(st.v)*9+inp.gas*25}}
  render(dt);slow+=real;if(++frames===60){if(slow/60>.028&&ratio>.7){ratio-=.2;resize()}slow=frames=0}}
resize();buildCourse(6);camera.position.set(36,26,30);camera.lookAt(36,0,-28);menu();requestAnimationFrame(loop);
window.__dt={begin,step,render,hud,coach,act,guideSteer,inp,key,pad,finish,COURSES,renderer,get st(){return st},get C(){return C},get state(){return state},setView:v=>view=v};

/* ---------- portal: its mute button; Esc closes the game from the course menu or the result ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu' || state === 'over');
