// Falcon Valley (ages 12+). Brought in as written; changes: three.js from npm instead of a CDN, and
// the portal hookup at the end.
import * as THREE from 'three';
import { connectPortal } from '../_shared/portal';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function seeded(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* =================== WORLD DATA (metres; x east, y north) =================== */
const SIZE=5000;
const PEAKS=[{n:'Eagle Peak',x:650,y:4400,h:860,r:720},{n:'Twin Horn',x:1650,y:4720,h:640,r:560},{n:'Old Man Ridge',x:330,y:3350,h:560,r:600},{n:'North Saddle',x:2850,y:4850,h:380,r:620},{n:'Mast Hill',x:4550,y:4480,h:300,r:640},{n:'Wind Ridge',x:4900,y:1400,h:190,r:520}];
const RIVER=[[2080,5000],[2180,4350],[2450,3750],[2200,3050],[2050,2500],[2500,1980],[3050,1650],[3450,1200],[3620,650],[4050,0]];
const STREAM=[[1300,2150],[1550,2230],[1800,2330],[2055,2480]];
const LAKE={x:900,y:2100,rx:470,ry:310,h:60};
const PONDS=[{x:3850,y:3550,rx:110,ry:75},{x:4130,y:3720,rx:75,ry:55},{x:1750,y:1180,rx:120,ry:80}];
/* runways: a = threshold to land on / start from, b = far end. elevations in metres */
const STRIPS=[
 {id:'SHB',name:'Central Airport',a:[1450,720],b:[2900,720],w:45,ha:32,hb:32,surface:'Asphalt, lit',use:'Home base. Both directions.',both:true},
 {id:'SUN',name:'Sunflower Farm Strip',a:[420,330],b:[710,832],w:28,ha:36,hb:36,surface:'Grass',use:'Short and soft. Both directions.',both:true},
 {id:'EGL',name:'Eagle Shelf',a:[1560,3520],b:[1220,3810],w:22,ha:300,hb:335,surface:'Gravel, sloped',use:'One way: land uphill, take off downhill.',both:false},
 {id:'LAK',name:'Mirror Lake Water Lane',a:[600,2100],b:[1200,2100],w:60,ha:60,hb:60,surface:'Water',use:'Seaplanes only.',both:true}];
const CITY={x0:3150,y0:2050,x1:4600,y1:3150,h:45};
const HOSPITAL=[3420,2900],STADIUM=[4300,2300],DOWNTOWN=[3900,2650],VILLAGE=[1000,720],CHIEF=[4320,880];
const ROADS=[[[0,1050],[700,1000],[1100,830],[1350,950],[2000,990],[2900,1000],[3250,1500],[3300,2050],[3450,2650],[4600,2650],[5000,2750]],[[1100,830],[900,1500],[1500,1750],[2300,2200],[3150,2450]],[[2900,1000],[3900,930],[4500,900]]];
const RAIL=[[0,150],[900,170],[2400,260],[3600,420],[4400,1500],[4750,2600],[5000,3600]];
const FORESTS=[[1500,2900,420,300],[3700,4100,650,420],[4350,3900,420,320],[2850,3500,300,380],[350,1500,300,420],[2300,1400,260,200],[550,2750,420,230],[4700,400,320,300]];
const MASTS=[{n:'Radio mast',x:4550,y:4480,h:60},{n:'Control tower',x:2050,y:840,h:30},{n:'Grain silo',x:930,y:640,h:25}];
const TURBINES=[[4760,1150],[4800,1400],[4770,1650],[4830,1900]];
const POWERLINE=[[0,2900],[1200,2550],[2100,2150],[3150,1900]];
/* ---------- terrain height: the game can reuse this exact function ---------- */
const segDist=(x,y,p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],t=clamp(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy),0,1);return[Math.hypot(x-p[0]-dx*t,y-p[1]-dy*t),t]};
const lineDist=(x,y,l)=>{let d=1e9;for(let i=1;i<l.length;i++)d=Math.min(d,segDist(x,y,l[i-1],l[i])[0]);return d};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=smooth(x-i),fy=smooth(y-j);return lerp(lerp(hash(i,j),hash(i+1,j),fx),lerp(hash(i,j+1),hash(i+1,j+1),fx),fy)}
function height(x,y){let h=30+noise(x/420,y/420)*16+noise(x/130,y/130)*5,m=0;
  for(const p of PEAKS){const d=Math.hypot(x-p.x,y-p.y)/p.r;if(d<1.6){const k=Math.exp(-d*d*2.3),ridge=1+.34*(noise(x/170,y/170)-.5)+.18*(noise(x/60,y/60)-.5);m=Math.max(m,(p.h-30)*k*ridge)}}
  h+=m;
  // river valley and stream
  const rd=lineDist(x,y,RIVER);h=lerp(Math.min(h,22+rd*.12),h,smooth((rd-60)/520));
  const le=Math.hypot((x-LAKE.x)/LAKE.rx,(y-LAKE.y)/LAKE.ry);h=lerp(LAKE.h-4,h,smooth((le-1)/.55));
  // level ground for the town, city and every runway
  const cx=Math.max(CITY.x0-x,0,x-CITY.x1),cy=Math.max(CITY.y0-y,0,y-CITY.y1);h=lerp(CITY.h,h,smooth(Math.hypot(cx,cy)/300));
  for(const s of STRIPS){if(s.id==='LAK')continue;const[d,t]=segDist(x,y,s.a,s.b);h=lerp(lerp(s.ha,s.hb,t),h,smooth((d-s.w-25)/190))}
  return h}
const water=(x,y)=>Math.hypot((x-LAKE.x)/LAKE.rx,(y-LAKE.y)/LAKE.ry)<1||lineDist(x,y,RIVER)<48||lineDist(x,y,STREAM)<18||PONDS.some(p=>Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry)<1);
/* ---------- city, village, trees ---------- */
const BUILD=[],TREES=[];
(()=>{const r=seeded(5);
  for(let x=CITY.x0+40;x<CITY.x1-40;x+=92)for(let y=CITY.y0+40;y<CITY.y1-40;y+=92){if(Math.hypot(x-STADIUM[0],y-STADIUM[1])<170||Math.hypot(x-HOSPITAL[0],y-HOSPITAL[1])<80||water(x,y)||r()<.12)continue;const d=Math.hypot(x-DOWNTOWN[0],y-DOWNTOWN[1]),tall=d<260?45+r()*50:d<520?18+r()*20:8+r()*8;BUILD.push({x:x+r()*14,y:y+r()*14,w:40+r()*26,d:40+r()*26,h:Math.round(tall),c:d<260?['#7f9cc0','#93aecb','#6d84a8'][r()*3|0]:['#d9b08c','#c98b6f','#e3d3b3','#b9b4ac'][r()*4|0]})}
  for(let i=0;i<60;i++){const x=VILLAGE[0]+(r()-.5)*480,y=VILLAGE[1]+(r()-.5)*330;if(lineDist(x,y,[STRIPS[1].a,STRIPS[1].b])>90&&lineDist(x,y,ROADS[0])>22&&!BUILD.some(b=>Math.hypot(b.x-x,b.y-y)<34))BUILD.push({x,y,w:22,d:17,h:6,c:['#d9664f','#e8b25a','#efe6d2'][r()*3|0]})}
  for(const[x,y]of[[4200,800],[4360,790],[4520,830],[4260,980],[4450,990]])BUILD.push({x,y,w:110,d:60,h:14,c:'#8d8f98'});
  const clear=(x,y)=>!water(x,y)&&height(x,y)<470&&STRIPS.every(s=>segDist(x,y,s.a,s.b)[0]>130)&&ROADS.every(l=>lineDist(x,y,l)>30)&&lineDist(x,y,RAIL)>25&&!(x>CITY.x0-40&&x<CITY.x1+40&&y>CITY.y0-40&&y<CITY.y1+40);
  for(const[fx,fy,rx,ry]of FORESTS)for(let i=0;i<rx*ry/330;i++){const a=r()*TAU,q=Math.sqrt(r()),x=fx+Math.cos(a)*rx*q,y=fy+Math.sin(a)*ry*q;if(x>0&&x<SIZE&&y>0&&y<SIZE&&clear(x,y))TREES.push({x,y,r:10+r()*8,pine:height(x,y)>120})}
  for(let i=0;i<900;i++){const x=r()*SIZE,y=r()*SIZE;if(clear(x,y))TREES.push({x,y,r:7+r()*7,pine:height(x,y)>120})}})();

/* =================== PEOPLE =================== */
const face=(skin,extra,bg,brow='M28 38q6-3 11 0M61 38q-6-3-11 0',mouth='M41 63q9 8 18 0')=>`<svg viewBox="0 0 100 100" role="img"><rect width="100" height="100" fill="${bg}"/>${extra[0]||''}<path d="M20 100q4-22 30-22t30 22z" fill="${extra[3]}"/><rect x="43" y="66" width="14" height="15" fill="${skin}"/><ellipse cx="50" cy="48" rx="23" ry="27" fill="${skin}"/>${extra[1]||''}<g fill="#22160f"><circle cx="41" cy="47" r="3"/><circle cx="59" cy="47" r="3"/></g><path d="${brow}" stroke="#22160f" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="${mouth}" stroke="#7a2f2a" stroke-width="3" fill="none" stroke-linecap="round"/>${extra[2]||''}</svg>`;
const PILOTS=[
 {n:'Capt. Helen Carter',role:'Chief instructor · 54',plane:'"Old Falcon", yellow high-wing trainer',trait:'Calm and exact. Counts your mistakes on her fingers.',line:'Speed first, then sky.',skill:'Shows the ideal glide path',col:'#ffc53d',
  svg:face('#b9774f',['<path d="M24 50q-6-40 26-40t26 40l-6 26H30z" fill="#c9ced6"/>','<path d="M27 36q10-20 46 0q-4-22-23-22T27 36z" fill="#c9ced6"/><path d="M70 50q14 14 4 34" stroke="#c9ced6" stroke-width="8" fill="none" stroke-linecap="round"/>','<g stroke="#22160f" stroke-width="2" fill="none"><rect x="33" y="42" width="15" height="10" rx="3"/><rect x="52" y="42" width="15" height="10" rx="3"/><path d="M48 46h4"/></g>','#3b4f7a'],'#f2c14e',undefined,'M42 64q8 3 16 0')},
 {n:'Ruby "Spanner" Brooks',role:'Bush pilot · 24',plane:'"Firefly", red biplane she rebuilt herself',trait:'Former mechanic. Talks to engines, argues with weather.',line:'It rattles. That means it loves me.',skill:'Shortest take-off roll',col:'#e5533d',
  svg:face('#c98a62',['<path d="M20 70q-8-60 30-60t30 60q-12 8-14-6H34q-2 14-14 6z" fill="#2a1710"/>','<path d="M27 34q6-18 23-18t23 18q-12-8-22-3t-24 3z" fill="#2a1710"/><rect x="26" y="24" width="48" height="6" fill="#6b4a32"/><circle cx="39" cy="27" r="9" fill="#8fd6f5" stroke="#6b4a32" stroke-width="3"/><circle cx="61" cy="27" r="9" fill="#8fd6f5" stroke="#6b4a32" stroke-width="3"/>','<path d="M64 56l8 4-4 5z" fill="#55433a" opacity=".6"/>','#b8432f'],'#7fc4d8',undefined,'M39 62q11 12 22 0')},
 {n:'Walter "Pops" Hayes',role:'Mail and crop pilot · 63',plane:'"Bluebird", blue crop duster with a mail pod',trait:'Knows every village by its chimney smoke. Always has boiled eggs.',line:'The letters are patient. I am not.',skill:'Spots wind on the ground',col:'#4a90e2',
  svg:face('#a96c46',['','<path d="M24 36q2-28 26-28t26 28q-26-14-52 0z" fill="#e8e2d0"/><path d="M27 26q22-16 46-2M30 19q20-12 40 0" stroke="#b9b29c" stroke-width="3" fill="none"/>','<path d="M28 55q4 34 22 34t22-34q-9 8-22 6t-22-6z" fill="#f4f1ea"/><path d="M37 60q13-8 26 0q-13 3-26 0z" fill="#e2ddd2"/>','#4f6d4a'],'#e8a87c','M28 38q7-5 12 0M60 38q5-5 12 0','M44 66q6 3 12 0')},
 {n:'Dr. Nora Bennett',role:'Air ambulance · 31',plane:'"Lifeline", white twin with a green stripe',trait:'Gentle voice, steel nerves. Lands softly because her patients feel it.',line:'Smooth is fast.',skill:'Softer touchdowns count double',col:'#2fbf8f',
  svg:face('#c48a66',['<path d="M16 100q-6-92 34-92t34 92z" fill="#1f8f75"/>','<path d="M27 40q3-24 23-24t23 24q-10-12-23-12T27 40z" fill="#14705b"/>','<path d="M26 44q-2-30 24-30t24 30" stroke="#22303c" stroke-width="4" fill="none"/><rect x="20" y="42" width="9" height="16" rx="4" fill="#22303c"/><path d="M26 56q4 14 18 10" stroke="#22303c" stroke-width="3" fill="none"/><circle cx="45" cy="66" r="3.5" fill="#22303c"/>','#eef3f2'],'#bfe3d8')},
 {n:'Leo "Comet" Parker',role:'Air racer · 19',plane:'"Typhoon", purple low-wing sport plane',trait:'Fast, loud, secretly terrified of goats.',line:'Did you see that? Tell me you saw that.',skill:'Extra speed, twitchy controls',col:'#9b5de5',
  svg:face('#b97c55',['','<path d="M27 38q-2-18 14-22l-2-10 12 8 6-12 4 12 12-4-6 12q8 6 6 18q-20-14-46-2z" fill="#1b1220"/><path d="M50 16l8-10 2 14z" fill="#9b5de5"/>','<g fill="#1b1220"><rect x="30" y="41" width="18" height="11" rx="5"/><rect x="52" y="41" width="18" height="11" rx="5"/><rect x="46" y="44" width="8" height="3"/></g><path d="M34 44l8 0" stroke="#fff" stroke-width="2"/>','#5b2a86'],'#ffd166',undefined,'M40 63q12 9 22-3')},
 {n:'Ranger Maya Stone',role:'Forest and lake patrol · 42',plane:'"Otter", orange amphibious seaplane',trait:'Says little. Has names for the ducks on Mirror Lake.',line:'Water remembers where you touched it.',skill:'Scoops water for firefighting',col:'#ff8c2b',
  svg:face('#a56a45',['<path d="M26 48q-10 30 4 44l10-20zM74 48q10 30-4 44l-10-20z" fill="#3a2418"/>','<ellipse cx="50" cy="28" rx="44" ry="10" fill="#8a6a3c"/><path d="M28 28q0-24 22-24t22 24z" fill="#a8844d"/><rect x="28" y="21" width="44" height="6" fill="#ff8c2b"/>','<path d="M34 55l7 3M34 60l7 2" stroke="#7a4a30" stroke-width="2"/>','#5c6b3a'],'#9fc7a8','M28 39h11M61 39h11','M42 64h16')}];
const CREW=[
 {n:'Grandma Rose',role:'Tower controller · 70',trait:'Knits while clearing you to land. Has never raised her voice.',svg:face('#c99270',['','<path d="M26 38q2-24 24-24t24 24q-24-10-48 0z" fill="#d9dde3"/><circle cx="50" cy="11" r="10" fill="#d9dde3"/>','<g stroke="#8a4b6b" stroke-width="2.5" fill="none"><circle cx="41" cy="47" r="9"/><circle cx="59" cy="47" r="9"/></g>','#8a4b6b'],'#d7b8d0')},
 {n:'Sam "Bolts"',role:'Mechanic · 38',trait:'Huge hands, tiny screwdriver. Cries at football.',svg:face('#9b6341',['','<path d="M27 40q0-28 23-28t23 28q-23-12-46 0z" fill="#d0432f"/><rect x="62" y="30" width="22" height="7" rx="3" fill="#a82f20"/>','<path d="M30 58q2 26 20 26t20-26q-8 6-20 5t-20-5z" fill="#1d120c"/><circle cx="68" cy="56" r="4" fill="#333" opacity=".5"/>','#2f4858'],'#a9b8c4',undefined,'M43 67q7 4 14 0')},
 {n:'Pinky',role:'Weather watcher · 9',trait:'Reads the wind from her kite. Is right more often than the radio.',svg:face('#d19a74',['<circle cx="20" cy="40" r="13" fill="#24140c"/><circle cx="80" cy="40" r="13" fill="#24140c"/>','<path d="M27 40q0-26 23-26t23 26q-10-12-23-8t-23 8z" fill="#24140c"/><path d="M14 30l10 6-10 6zM86 30l-10 6 10 6z" fill="#ff5d8f"/>','<path d="M76 6l10 12-10 12-10-12z" fill="#ffc53d"/><path d="M76 30q8 14-6 26" stroke="#fff" fill="none"/>','#ff5d8f'],'#8fd6f5',undefined,'M38 60q12 14 24 0')},
 {n:'Old Gus',role:'Goat herder at Eagle Shelf · 58',trait:'His goats like the runway. He disagrees with them, slowly.',svg:face('#94603f',['','<path d="M22 34q6-26 28-26t28 26q-10 6-28 6t-28-6z" fill="#7a5a3a"/><ellipse cx="50" cy="34" rx="30" ry="7" fill="#8f6c47"/>','<path d="M34 57q16-6 32 0q-6 10-16 4q-10 6-16-4z" fill="#3a2a20"/>','#b8a074'],'#d9c59a','M28 40l12 3M72 40l-12 3','M43 68h14')}];

/* =================== MISSIONS =================== */
/* route points: x, y, height in metres above sea level */
const at=id=>STRIPS.find(s=>s.id===id);
const MISSIONS=[
 {n:'First Wings',p:0,tag:'Training',from:'SHB',to:'SHB',goal:'Take off, fly one circuit of the airport and land on the numbers.',teach:'Throttle, rotate, flare',r:[[1450,720,32],[2900,720,110],[3300,720,190],[3100,330,230],[1500,300,230],[900,500,170],[1150,720,85],[1450,720,32]]},
 {n:'Village Mail',p:2,tag:'Delivery',from:'SHB',to:'SUN',goal:'Carry the post to Sunflower Farm and stop before the grass ends.',teach:'Short-field landing, crosswind',r:[[2900,720,32],[1450,720,100],[600,1300,200],[140,800,150],[200,0,95],[420,330,36],[710,832,36]]},
 {n:'Morning on Mirror Lake',p:5,tag:'Seaplane',from:'LAK',to:'LAK',goal:'Lift off the water, count the herds on the west bank and touch down without a bounce.',teach:'Water take-off and landing',r:[[600,2100,60],[1200,2100,90],[1500,1800,180],[1000,1400,200],[350,1700,180],[150,2100,120],[600,2100,60],[1150,2100,60]]},
 {n:'City Postcards',p:4,tag:'Precision',from:'SHB',to:'SHB',goal:'Fly through six rings between the downtown towers, above the stadium and home.',teach:'Tight turns, height control',r:[[1450,720,32],[2900,720,120],[3300,1700,200],[3650,2500,170],[3950,2800,160],[4300,2500,170],[4300,2300,150],[3900,1500,180],[3500,800,140],[2900,720,32]]},
 {n:'River Run',p:1,tag:'Low flying',from:'SHB',to:'SHB',goal:'Follow the Silver River below the bridges’ markers without getting your wheels wet.',teach:'Low-level turns',r:[[2900,720,32],[3600,650,70],[3450,1200,60],[3050,1650,60],[2500,1980,65],[2050,2500,70],[2200,3050,90],[1900,2300,170],[1400,1500,160],[900,900,130],[1000,720,80],[1450,720,32]]},
 {n:'Eagle Shelf Supplies',p:1,tag:'Mountain',from:'SHB',to:'EGL',goal:'Haul flour and medicine up to the shelf. One approach only: there is no going around late.',teach:'Uphill landing, early decision',r:[[2900,720,32],[3500,1100,200],[3300,2400,340],[2700,2900,400],[1990,3150,370],[1560,3520,300],[1220,3810,335]]},
 {n:'Heartbeat Flight',p:3,tag:'Rescue',from:'EGL',to:'SHB',goal:'Fly a patient from the mountain to the city doorstep. Every hard bump costs time.',teach:'Smooth flying, downhill take-off',r:[[1220,3810,335],[1560,3520,300],[2200,3000,360],[3000,2900,260],[3420,2900,160],[3500,1600,180],[3450,720,130],[2900,720,32]]},
 {n:'Smoke in the Pines',p:5,tag:'Firefighting',from:'LAK',to:'LAK',goal:'Scoop water from the lake and drop it on the north-east forest, three times before it spreads.',teach:'Water scooping, drop timing',r:[[600,2100,60],[1200,2100,62],[1900,2700,330],[2900,3500,330],[3700,4100,250],[4350,3900,240],[3300,3200,250],[1900,2300,200],[1200,2100,90],[600,2100,60]]},
 {n:'Lamps at Midnight',p:0,tag:'Night',from:'SUN',to:'SHB',goal:'A power cut: find the airport by the village lamps and Pinky’s flashlight, then land on a half-lit runway.',teach:'Night approach',r:[[420,330,36],[710,832,90],[1200,1900,220],[2400,1900,240],[3600,1600,200],[3650,900,150],[2900,720,32]]},
 {n:'Storm over the Peak',p:3,tag:'Final',from:'SHB',to:'EGL',goal:'Climbers are stuck below the peak. Get through cloud and gusts, land, and bring them home.',teach:'Everything at once',r:[[1450,720,32],[600,1300,220],[450,2600,420],[900,3100,520],[1950,3200,420],[1560,3520,300],[1220,3810,335]]}];
const routeLen=r=>r.reduce((s,p,i)=>i?s+Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1],p[2]-r[i-1][2]):0,0);
/* how much air there is under each route, away from its take-off and landing ends */
function clearance(m){let min=1e9;const total=routeLen(m.r);let done=0;for(let i=1;i<m.r.length;i++){const a=m.r[i-1],b=m.r[i],len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);for(let t=0;t<=1;t+=.02){const d=done+len*t,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t),z=lerp(a[2],b[2],t);const low=STRIPS.some(s=>segDist(x,y,s.a,s.b)[0]<420);if(low||d<350||d>total-350)continue;let g=height(x,y);for(const o of BUILD)if(Math.abs(x-o.x)<o.w&&Math.abs(y-o.y)<o.d)g=Math.max(g,CITY.h+o.h);min=Math.min(min,z-g)}done+=len}return Math.round(min)}
/* a straight 4 degree approach into each landing end, checked against the ground for 800 m */
function approach(s,from,to){const dx=from[0]-to[0],dy=from[1]-to[1],l=Math.hypot(dx,dy),h0=from===s.a?s.ha:s.hb;let min=1e9;for(let d=80;d<=800;d+=20){const x=from[0]+dx/l*d,y=from[1]+dy/l*d;min=Math.min(min,h0+d*Math.tan(4*Math.PI/180)-height(x,y))}return Math.round(min)}
const heading=(a,b)=>(Math.atan2(b[0]-a[0],b[1]-a[1])*180/Math.PI+360)%360,rwy=h=>String(Math.round(h/10)%36||36).padStart(2,'0');

/* =================== BASE MAP PICTURE =================== */
const RES=2048,base=document.createElement('canvas');base.width=base.height=RES;
function paintBase(){const g=base.getContext('2d'),n=500,img=g.createImageData(n,n),H=new Float32Array((n+1)*(n+1));for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)H[j*(n+1)+i]=height(i*SIZE/n,SIZE-j*SIZE/n);
  const ramp=[[0,[132,180,92]],[60,[120,168,84]],[140,[98,145,74]],[260,[122,135,82]],[400,[140,122,98]],[560,[134,124,118]],[680,[176,172,172]],[780,[245,247,250]],[1000,[255,255,255]]];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const h=H[j*(n+1)+i];let k=1;while(k<ramp.length-1&&ramp[k][0]<h)k++;const[a,ca]=ramp[k-1],[b,cb]=ramp[k],t=clamp((h-a)/(b-a),0,1);
    // light from the north-west
    const sh=clamp(1+((h-H[j*(n+1)+i+1])+(h-H[(j+1)*(n+1)+i]))*-.022+0,.62,1.3),contour=Math.floor(h/50)!==Math.floor(H[j*(n+1)+i+1]/50)||Math.floor(h/50)!==Math.floor(H[(j+1)*(n+1)+i]/50)?.9:1,p=(j*n+i)*4;
    for(let c=0;c<3;c++)img.data[p+c]=lerp(ca[c],cb[c],t)*sh*contour;img.data[p+3]=255}
  const t=document.createElement('canvas');t.width=t.height=n;t.getContext('2d').putImageData(img,0,0);g.drawImage(t,0,0,RES,RES);
  g.save();g.scale(RES/SIZE,-RES/SIZE);g.translate(0,-SIZE);g.lineJoin=g.lineCap='round';
  const r=seeded(9);for(let i=0;i<520;i++){const x=r()*SIZE,y=r()*2600;if(height(x,y)>55||water(x,y)||(x>CITY.x0-100&&x<CITY.x1&&y>CITY.y0-100)||STRIPS.some(s=>segDist(x,y,s.a,s.b)[0]<150))continue;g.save();g.translate(x,y);g.rotate(noise(x/900,y/900));g.fillStyle=['#c9b654','#a5bd4e','#d8c06a','#8fb658','#b99a62'][r()*5|0];g.globalAlpha=.8;g.fillRect(-60,-40,70+r()*80,50+r()*50);g.strokeStyle='rgba(80,70,30,.35)';g.lineWidth=4;for(let k=-30;k<40;k+=18){g.beginPath();g.moveTo(-55,k);g.lineTo(40,k);g.stroke()}g.restore()}
  const line=(l,w,c,d)=>{g.strokeStyle=c;g.lineWidth=w;g.setLineDash(d||[]);g.beginPath();l.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.setLineDash([])};
  const curve=(l,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...l[0]);for(let i=1;i<l.length-1;i++)g.quadraticCurveTo(l[i][0],l[i][1],(l[i][0]+l[i+1][0])/2,(l[i][1]+l[i+1][1])/2);g.lineTo(...l[l.length-1]);g.stroke()};
  const oval=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()};
  curve(RIVER,128,'#d9c98f');curve(STREAM,48,'#d9c98f');oval(LAKE.x,LAKE.y,LAKE.rx+22,LAKE.ry+22,'#d9c98f');curve(RIVER,94,'#3d9fd0');curve(STREAM,30,'#3d9fd0');oval(LAKE.x,LAKE.y,LAKE.rx,LAKE.ry,'#3d9fd0');oval(LAKE.x-60,LAKE.y+30,LAKE.rx*.65,LAKE.ry*.6,'#3490c4');curve(RIVER,30,'#3490c4');
  for(const p of PONDS){oval(p.x,p.y,p.rx+12,p.ry+12,'#d9c98f');oval(p.x,p.y,p.rx,p.ry,'#46a8d4')}
  oval(760,2180,50,36,'#d9c98f');oval(760,2180,40,28,'#5f9c4c');
  g.fillStyle='#b9b3a6';g.fillRect(CITY.x0-20,CITY.y0-20,CITY.x1-CITY.x0+40,CITY.y1-CITY.y0+40);for(let x=CITY.x0+18;x<CITY.x1;x+=92)line([[x,CITY.y0],[x,CITY.y1]],14,'#77767a');for(let y=CITY.y0+18;y<CITY.y1;y+=92)line([[CITY.x0,y],[CITY.x1,y]],14,'#77767a');
  for(const l of ROADS){line(l,30,'#6b6560');line(l,20,'#d8cfbb')}
  line(RAIL,20,'#4b4446');line(RAIL,26,'#4b4446',[5,22]);line(RAIL,8,'#c9c2bd');
  line(POWERLINE,5,'#5a5a5a',[30,16]);for(const p of POWERLINE){g.fillStyle='#444';g.fillRect(p[0]-12,p[1]-12,24,24)}
  // bridges where roads and rails cross the river
  for(const l of[...ROADS,RAIL])for(let i=1;i<l.length;i++)for(let t=0;t<1;t+=.004){const x=lerp(l[i-1][0],l[i][0],t),y=lerp(l[i-1][1],l[i][1],t);if(lineDist(x,y,RIVER)<10){const a=Math.atan2(l[i][1]-l[i-1][1],l[i][0]-l[i-1][0]);g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#8a5a3a';g.fillRect(-80,-22,160,44);g.fillStyle='#e8dcc0';g.fillRect(-80,-12,160,24);g.restore();t+=.2}}
  g.fillStyle='#8a5a3a';g.fillRect(1310,2115,40,110); // lake dam
  for(const t of TREES){oval(t.x+7,t.y-7,t.r,t.r*.8,'rgba(20,40,20,.3)');if(t.pine){g.fillStyle='#24573c';g.beginPath();g.moveTo(t.x-t.r,t.y-t.r);g.lineTo(t.x,t.y+t.r*1.4);g.lineTo(t.x+t.r,t.y-t.r);g.fill()}else{oval(t.x,t.y,t.r,t.r,'#2f7a3c');oval(t.x-3,t.y+3,t.r*.45,t.r*.45,'#4c9a4e')}}
  for(const b of BUILD){const s=b.h*.55;g.fillStyle='rgba(20,20,30,.32)';g.fillRect(b.x-b.w/2+s,b.y-b.d/2-s,b.w,b.d);g.fillStyle=b.c;g.fillRect(b.x-b.w/2,b.y-b.d/2,b.w,b.d);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(b.x-b.w/2,b.y+b.d/2-9,b.w,9)}
  oval(STADIUM[0],STADIUM[1],150,112,'#d7d3cc');oval(STADIUM[0],STADIUM[1],112,80,'#4f9c46');g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(STADIUM[0]-60,STADIUM[1]-38,120,76);
  g.fillStyle='#fff';g.fillRect(HOSPITAL[0]-70,HOSPITAL[1]-55,140,110);g.fillStyle='#e5533d';g.fillRect(HOSPITAL[0]-14,HOSPITAL[1]-42,28,84);g.fillRect(HOSPITAL[0]-42,HOSPITAL[1]-14,84,28);
  // runways
  for(const s of STRIPS){const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],len=Math.hypot(dx,dy);g.save();g.translate(...s.a);g.rotate(Math.atan2(dy,dx));
    if(s.id==='LAK'){g.strokeStyle='#fff';g.lineWidth=5;g.setLineDash([30,24]);g.strokeRect(0,-s.w/2,len,s.w);g.setLineDash([]);for(let x=0;x<=len;x+=100){oval(x,-s.w/2,9,9,'#ff8c2b');oval(x,s.w/2,9,9,'#ff8c2b')}}
    else{const col=s.id==='SHB'?'#3f4249':s.id==='SUN'?'#8fbf55':'#a08a6c';g.fillStyle=s.id==='SHB'?'#8b9178':'#b3a878';g.fillRect(-35,-s.w,len+70,s.w*2);g.fillStyle=col;g.fillRect(0,-s.w/2,len,s.w);line([[30,0],[len-30,0]],5,'#fff',[40,30]);for(const x of[6,len-18]){g.fillStyle='#fff';for(let y=-s.w/2+4;y<s.w/2-3;y+=9)g.fillRect(x,y,12,4)}}
    g.restore()}
  g.fillStyle='#6d727a';g.fillRect(1750,790,620,120);for(let x=1790;x<2000;x+=90){g.fillStyle='#d9dee4';g.fillRect(x,830,70,70);g.fillStyle='#b9c0c9';g.fillRect(x,890,70,10)}g.fillStyle='#e8e4d8';g.fillRect(2120,850,200,55);line([[1800,790],[1800,742]],26,'#6d727a');line([[2300,790],[2300,742]],26,'#6d727a');
  for(const m of MASTS){oval(m.x,m.y,22,22,'#e8e4d8');oval(m.x,m.y,11,11,'#e5533d')}
  for(const[x,y]of TURBINES){g.strokeStyle='#fff';g.lineWidth=8;for(let k=0;k<3;k++){const a=k*TAU/3+.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*55,y+Math.sin(a)*55);g.stroke()}oval(x,y,9,9,'#c8ced6')}
  g.restore()}


/* =================== GAME SETUP PER MISSION =================== */
const RINGS=[
 [[2900,720,110],[3400,800,180],[3100,280,220],[1900,250,210],[900,280,170],[420,560,115]],
 [[2100,720,100],[1000,950,170],[350,950,160],[130,450,120]],
 [[1500,1950,170],[1150,1450,200],[450,1650,180],[150,2050,140]],
 [[2900,900,130],[3300,1700,210],[3650,2450,180],[4050,2800,165],[4350,2480,175],[4000,1750,170],[3700,1100,130]],
 [[3600,800,90],[3450,1200,70],[3050,1650,70],[2500,1980,75],[2050,2500,85],[2000,2000,160],[1200,1300,150],[550,1000,130]],
 [[2900,850,110],[3400,1600,240],[3250,2500,340],[2600,2900,390],[1950,3200,370]],
 [[2100,3050,330],[2750,2850,300],[3420,2900,190],[3750,2000,190],[3900,1100,150]],
 [[1600,2250,230],[2600,3200,330],[3400,3900,280],[4350,3500,260],[3000,2800,250],[2000,2150,170]],
 [[950,1250,200],[1900,1850,240],[2900,1700,230],[3550,1300,190]],
 [[2000,1100,180],[900,1500,290],[450,2500,430],[850,3000,500],[1600,3150,430],[1800,3300,380]]];
const START=['a','b','a','a','a','a','b','a','a','b'],LAND=['a','a','a','b','a','a','b','b','b','a'];
const WIND={1:[0,4],4:[3,0],8:[0,2],9:[5,-3]},DROPS=3,FIRE=[3750,4050];
const LINES=[
 ['Capt. Helen Carter','Full power. When the speed passes 130, pull up gently.'],
 ['Walter "Pops" Hayes','Crosswind today. The farm strip is short, so come in slow.'],
 ['Ranger Maya Stone','The lake is calm. Lift off the water and count my herds.'],
 ['Leo "Comet" Parker','Seven rings through downtown. Watch this. No, you do it!'],
 ['Ruby "Spanner" Brooks','Stay low along the river. Wheels dry, please.'],
 ['Ruby "Spanner" Brooks','Flour and medicine on board. Land uphill and do not wait too long.'],
 ['Dr. Nora Bennett','My patient is ready. Gentle turns, soft landing.'],
 ['Ranger Maya Stone','Fire in the north-east pines. Skim the lake to fill up, then press drop.'],
 ['Capt. Helen Carter','Power cut. Follow the lamps and trust your speed.'],
 ['Dr. Nora Bennett','Climbers at Eagle Shelf. Gusts all the way. One careful approach.']];
const DEG=Math.PI/180,G=9.81;
const surfaceH=(x,y)=>Math.hypot((x-LAKE.x)/LAKE.rx,(y-LAKE.y)/LAKE.ry)<1?60:height(x,y);
const onLake=(x,y)=>Math.hypot((x-LAKE.x)/LAKE.rx,(y-LAKE.y)/LAKE.ry)<1;
const stripAt=(x,y,pad=0)=>STRIPS.find(s=>s.id!=='LAK'&&segDist(x,y,s.a,s.b)[0]<s.w/2+pad);

/* =================== 3D WORLD =================== */
const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:(devicePixelRatio||1)<1.5});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,2,26000);
const hemi=new THREE.HemisphereLight(0xfff4e2,0x66703f,1.5),sun=new THREE.DirectionalLight(0xfff2d6,1.6);sun.position.set(-1,1.4,.8);scene.add(hemi,sun);
scene.fog=new THREE.Fog(0xd8e3dc,1100,8500);scene.background=new THREE.Color(0xa8d0ee);
const V3=(x,y,h)=>new THREE.Vector3(x,h,-y);
const L=c=>new THREE.MeshLambertMaterial({color:c});
const mesh=(geo,mat,x,y,h,parent=scene)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,h,-y);parent.add(m);return m};
const tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
let lampGroup,nightMats=[];
const coarse=matchMedia('(pointer:coarse)').matches;
/* many more trees, hedges and bushes, stored in a grid so crashes stay cheap to test */
const EXTRA=[],GRID=new Map(),CELL=80,key=(x,y)=>(x/CELL|0)+','+(y/CELL|0);
function clearFor(x,y,pad){if(x<-600||y<-600||x>SIZE+600||y>SIZE+600)return false;if(x<0||y<0||x>SIZE||y>SIZE)return true;
  if(water(x,y)||height(x,y)>480)return false;if(x>CITY.x0-50&&x<CITY.x1+50&&y>CITY.y0-50&&y<CITY.y1+50)return false;
  for(const s of STRIPS){const[d]=segDist(x,y,s.a,s.b);if(d<s.w/2+55+pad)return false;
    // keep both approach paths open
    const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],l=Math.hypot(dx,dy),t=((x-s.a[0])*dx+(y-s.a[1])*dy)/l,c=Math.abs((x-s.a[0])*dy-(y-s.a[1])*dx)/l;if(c<75&&t>-520&&t<l+520)return false}
  return ROADS.every(q=>lineDist(x,y,q)>26)&&lineDist(x,y,RAIL)>24&&!BUILD.some(b=>Math.abs(b.x-x)<b.w&&Math.abs(b.y-y)<b.d)}
function plant(){const r=seeded(31),many=coarse?.5:1,add=(x,y,size,pine)=>{if(clearFor(x,y,0))EXTRA.push({x,y,r:size,pine})};
  // clumps of woodland across the valley and beyond its edges
  for(let i=0;i<300*many;i++){const x=r()*(SIZE+1000)-500,y=r()*(SIZE+1000)-500,n=4+r()*14|0,pine=r()<.35||(x>0&&y>0&&x<SIZE&&y<SIZE&&height(x,y)>110);for(let k=0;k<n;k++)add(x+(r()-.5)*110,y+(r()-.5)*90,5+r()*7,pine)}
  // avenues along the roads and a green fringe on the river banks
  for(const q of[...ROADS,RIVER])for(let i=1;i<q.length;i++){const[ax,ay]=q[i-1],[bx,by]=q[i],l=Math.hypot(bx-ax,by-ay),nx=-(by-ay)/l,ny=(bx-ax)/l,off=q===RIVER?72:36;for(let d=0;d<l;d+=(q===RIVER?44:70)/many)for(const side of[-1,1])if(r()<.7)add(ax+(bx-ax)*d/l+nx*side*(off+r()*26),ay+(by-ay)*d/l+ny*side*(off+r()*26),4+r()*4,false)}
  // bushes beside the runways, which rush past on take-off and landing
  for(const s of STRIPS){if(s.id==='LAK')continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],l=Math.hypot(dx,dy);for(let d=0;d<l;d+=30)for(const side of[-1,1])if(r()<.6){const o=(s.w/2+22+r()*26)*side,x=s.a[0]+dx*d/l-dy/l*o,y=s.a[1]+dy*d/l+dx/l*o;if(!water(x,y))EXTRA.push({x,y,r:1.6+r()*2,pine:false,bush:true})}}
  // keep the approaches clear: no trees under the landing path at either end of a strip
  const inPath=t=>STRIPS.some(st=>{if(st.id==='LAK'||st.id==='EGL')return false;const dx=st.b[0]-st.a[0],dy=st.b[1]-st.a[1],l=Math.hypot(dx,dy),u=((t.x-st.a[0])*dx+(t.y-st.a[1])*dy)/l,v=Math.abs((t.x-st.a[0])*dy-(t.y-st.a[1])*dx)/l;return v<st.w/2+30&&u>-550&&u<l+550});
  for(const list of[TREES,EXTRA])for(let i=list.length-1;i>=0;i--)if(inPath(list[i]))list.splice(i,1);
  for(const t of[...TREES,...EXTRA]){if(t.bush)continue;const k=key(t.x,t.y);(GRID.get(k)||GRID.set(k,[]).get(k)).push(t)}
  // their shadows, painted onto the ground
  const g=base.getContext('2d');g.save();g.scale(base.width/SIZE,-base.height/SIZE);g.translate(0,-SIZE);g.fillStyle='rgba(15,35,15,.34)';for(const t of EXTRA){g.beginPath();g.ellipse(t.x+t.r*.6,t.y-t.r*.6,t.r*1.05,t.r*.85,0,0,TAU);g.fill()}g.restore()}
let miniBase,rippleT;const movers=[],birds=[],treeTiles=[];
function buildWorld(){paintBase();plant();miniBase=canvas(340,340,g=>g.drawImage(base,0,0,340,340));
  // ground, with a fine grain so speed and height can be judged
  const N=200,geo=new THREE.PlaneGeometry(1,1,N,N),p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i),x=u*SIZE,y=v*SIZE;p.setXYZ(i,x,onLake(x,y)?56:height(x,y),-y)}
  geo.computeVertexNormals();
  const inst=(geo,mat,list,f)=>{const m=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Object3D(),c=new THREE.Color();list.forEach((t,i)=>{o.rotation.set(0,0,0);const col=f(t,o,i);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(col)m.setColorAt(i,c.set(col))});m.frustumCulled=false;scene.add(m);return m};
  const det=new THREE.CanvasTexture(canvas(128,128,g=>{const r=seeded(3);for(let i=0;i<128;i+=2)for(let j=0;j<128;j+=2){const v=104+r()*48|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i,j,2,2)}}));det.wrapS=det.wrapT=THREE.RepeatWrapping;
  const gm=new THREE.MeshLambertMaterial({map:tex(base),emissive:0x000000});gm.onBeforeCompile=s=>{s.uniforms.det={value:det};s.fragmentShader='uniform sampler2D det;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=texture2D(det,vMapUv*190.).r*1.0+texture2D(det,vMapUv*23.).r*1.0;')};
  scene.add(new THREE.Mesh(geo,gm));
  const skirt=mesh(new THREE.PlaneGeometry(60000,60000),L(0x6f9a52),SIZE/2,SIZE/2,4);skirt.rotation.x=-Math.PI/2;
  const lake=mesh(new THREE.CircleGeometry(1,64),new THREE.MeshPhongMaterial({color:0x4796ac,shininess:40,specular:0x556666,transparent:true,opacity:.92}),LAKE.x,LAKE.y,59.6);lake.rotation.x=-Math.PI/2;lake.scale.set(LAKE.rx,LAKE.ry,1);
  for(let x=600;x<=1200;x+=100)for(const s of[-32,32])mesh(new THREE.SphereGeometry(2.6,8,6),new THREE.MeshBasicMaterial({color:0xff8c2b}),x,2100+s,61);
  // runways with their own sharp paint
  for(const s of STRIPS){if(s.id==='LAK')continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],len=Math.hypot(dx,dy),h=heading(s.a,s.b);
    const c=canvas(128,1024,g=>{g.fillStyle=s.id==='SHB'?'#3b3e46':s.id==='SUN'?'#86b84e':'#9c8869';g.fillRect(0,0,128,1024);const r=seeded(4);for(let i=0;i<1400;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.07)`;g.fillRect(r()*128,r()*1024,3,8)}
      g.fillStyle='#fff';for(let y=150;y<880;y+=64)g.fillRect(61,y,6,36);for(const y of[10,968])for(let x=12;x<116;x+=18)g.fillRect(x,y,9,46);g.fillRect(4,0,4,1024);g.fillRect(120,0,4,1024);
      g.font='900 46px system-ui';g.textAlign='center';g.fillText(rwy(h),64,930);if(s.both){g.save();g.translate(64,94);g.rotate(Math.PI);g.fillText(rwy((h+180)%360),0,0);g.restore()}
      g.fillStyle='rgba(20,20,20,.3)';for(const y of[840,180])for(const x of[40,82])g.fillRect(x,y-60,6,90)});
    const pg=new THREE.PlaneGeometry(1,1,1,40),q=pg.attributes.position,qu=pg.attributes.uv,nx=dy/len,ny=-dx/len;
    for(let i=0;i<q.count;i++){const t=qu.getY(i),side=(qu.getX(i)-.5)*s.w;q.setXYZ(i,s.a[0]+dx*t+nx*side,lerp(s.ha,s.hb,t)+.5,-(s.a[1]+dy*t+ny*side))}
    pg.computeVertexNormals();const rm=new THREE.MeshLambertMaterial({map:tex(c),polygonOffset:true,polygonOffsetFactor:-2});scene.add(new THREE.Mesh(pg,rm))}
  // trees
  const r=seeded(11),all=[...TREES,...EXTRA],tiles=new Map();for(const t of all){const k=Math.floor(t.x/600)+','+Math.floor(t.y/600);(tiles.get(k)||tiles.set(k,[]).get(k)).push(t)}
  const merge=parts=>{const pos=[],col=[];const c=new THREE.Color();for(const[g0,hex]of parts){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position;c.set(hex);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));const k=.8+Math.max(0,p.getY(i))*.14;col.push(c.r*k,c.g*k,c.b*k)}}
    const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('color',new THREE.Float32BufferAttribute(col,3));out.computeVertexNormals();return out};
  const cone=(rad,h,y,seg=6)=>new THREE.ConeGeometry(rad,h,seg,1,true).translate(0,y,0),ball=(rad,x,y,z)=>new THREE.IcosahedronGeometry(rad,0).translate(x,y,z),trunk=new THREE.CylinderGeometry(.11,.17,1,5,1,true).translate(0,.3,0);
  const pineG=merge([[trunk,'#6b4a32'],[cone(.82,1.3,1.05),'#ffffff'],[cone(.58,1.5,1.9),'#ffffff']]),
    leafG=merge([[trunk,'#6b4a32'],[ball(.72,0,1.22,0),'#ffffff'],[ball(.55,.35,1.55,.14),'#ffffff']]),
    bushG=merge([[ball(.9,0,.5,0),'#ffffff'],[ball(.65,.7,.35,.2),'#ffffff']]);
  const vm=new THREE.MeshLambertMaterial({vertexColors:true}),PINE=['#2b6b48','#357a50','#2f6e42'],LEAF=['#48973f','#5cab46','#79b84c','#3d8547','#8fae45','#b9a63f'];
  for(const list of tiles.values())for(const[geo,f,cols]of[[pineG,t=>t.pine&&!t.bush,PINE],[leafG,t=>!t.pine&&!t.bush,LEAF],[bushG,t=>t.bush,LEAF]]){const part=list.filter(f);if(!part.length)continue;
    const m=inst(geo,vm,part,(t,o)=>{o.scale.setScalar(t.r*(t.pine?1.05:1));o.rotation.y=r()*TAU;o.position.set(t.x,height(clamp(t.x,0,SIZE),clamp(t.y,0,SIZE))*(t.x<0||t.y<0||t.x>SIZE||t.y>SIZE?0:1)+(t.x<0||t.y<0||t.x>SIZE||t.y>SIZE?4:-.3),-t.y);return cols[r()*cols.length|0]});m.computeBoundingSphere();m.frustumCulled=true;treeTiles.push(m)}
  // houses, towers, sheds
  const win=tex(canvas(64,64,g=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='#51708c';for(let y=6;y<60;y+=16)for(let x=6;x<60;x+=16)g.fillRect(x,y,9,9)}));
  const glow=tex(canvas(64,64,g=>{g.fillStyle='#000';g.fillRect(0,0,64,64);const q=seeded(8);for(let y=6;y<60;y+=16)for(let x=6;x<60;x+=16)if(q()<.55){g.fillStyle='#ffd06a';g.fillRect(x,y,9,9)}}));
  const wm=new THREE.MeshLambertMaterial({map:win,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:0});nightMats.push(wm);const flat=L(0xffffff);
  inst(new THREE.BoxGeometry(1,1,1),[wm,wm,flat,flat,wm,wm],BUILD,(b,o)=>{o.scale.set(b.w*.82,b.h,b.d*.82);o.position.set(b.x,height(b.x,b.y)+b.h/2,-b.y);return b.c});
  const low=BUILD.filter(b=>b.h<=20);inst(new THREE.ConeGeometry(.72,1,4),L(0xffffff),low,(b,o)=>{o.scale.set(b.w*.82,7,b.d*.82);o.rotation.y=Math.PI/4;o.position.set(b.x,height(b.x,b.y)+b.h+3.5,-b.y);return['#a84a36','#8c5a44','#6f7f8c'][r()*3|0]});
  // airport tower and hangars, turbines, masts, hospital, stadium, power line
  mesh(new THREE.CylinderGeometry(5,7,30,10),L(0xe8e4d8),2050,840,47);mesh(new THREE.CylinderGeometry(9,7,7,10),new THREE.MeshPhongMaterial({color:0x335577,shininess:100}),2050,840,66);mesh(new THREE.ConeGeometry(10,5,10),L(0xc8452f),2050,840,72);
  for(let x=1785;x<2000;x+=95){mesh(new THREE.BoxGeometry(60,12,44),L(0xd5dbe2),x,868,38);const ro=mesh(new THREE.CylinderGeometry(22,22,60,14,1,false,0,Math.PI),L(0x9aa6b4),x,868,44);ro.rotation.z=Math.PI/2;ro.scale.x=.45}
  mesh(new THREE.BoxGeometry(150,16,40),L(0xefe9da),2220,875,40);
  mesh(new THREE.CylinderGeometry(9,9,26,12),L(0xc9ced4),930,640,height(930,640)+13);mesh(new THREE.SphereGeometry(9,12,8),L(0xa8b0b8),930,640,height(930,640)+26);
  const mast=height(4550,4480);mesh(new THREE.CylinderGeometry(1.2,2.6,60,6),L(0xdd4433),4550,4480,mast+30);
  for(const[x,y]of TURBINES){const h=height(x,y);mesh(new THREE.CylinderGeometry(1.8,3.5,80,8),L(0xf2f4f6),x,y,h+40);const hub=new THREE.Group();hub.position.set(x-4,h+80,-y);scene.add(hub);for(let k=0;k<3;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.4,36,4),L(0xffffff));b.position.y=18;const a=new THREE.Group();a.rotation.x=k*TAU/3;a.add(b);hub.add(a)}spinners.push(hub)}
  const hh=height(...HOSPITAL);mesh(new THREE.BoxGeometry(90,30,60),L(0xfafafa),HOSPITAL[0],HOSPITAL[1],hh+15);mesh(new THREE.BoxGeometry(12,1,36),L(0xe5533d),HOSPITAL[0],HOSPITAL[1],hh+31);mesh(new THREE.BoxGeometry(36,1,12),L(0xe5533d),HOSPITAL[0],HOSPITAL[1],hh+31.2);
  const st=mesh(new THREE.TorusGeometry(100,14,8,40),L(0xdad6ce),STADIUM[0],STADIUM[1],height(...STADIUM)+10);st.rotation.x=Math.PI/2;st.scale.y=.72;
  for(const[x,y]of POWERLINE){mesh(new THREE.CylinderGeometry(.8,2.2,36,4),L(0x66686c),x,y,height(x,y)+18)}
  for(let i=1;i<POWERLINE.length;i++)scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([0,1].map(k=>{const q=POWERLINE[i-1+k];return V3(q[0],q[1],height(...q)+35)})),new THREE.LineBasicMaterial({color:0x333333})));
  // cattle on the west bank of the lake, goats at Eagle Shelf
  for(let i=0;i<34;i++){const goat=i>=24,x=goat?1440+r()*110:230+r()*190,y=goat?3560+r()*40:1850+r()*420;if(goat&&stripAt(x,y,4))continue;const h=height(x,y),s=goat?.6:1;mesh(new THREE.BoxGeometry(7*s,4*s,3.4*s),L(goat?0xe9e2d0:['#f4efe4','#5a3b28','#2e2a2c'][r()*3|0]),x,y,h+4*s);mesh(new THREE.BoxGeometry(2.4*s,2.4*s,2.4*s),L(0x3b2f2a),x+4.6*s,y,h+6*s)}
  // clouds
  const puff=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.85,emissive:0x555f6a});cloudMat=puff;
  {const list=[];for(let i=0;i<22;i++){const x=r()*SIZE*1.4-1000,y=r()*SIZE*1.4-1000,h=650+r()*450;for(let k=0;k<4;k++)list.push({x:x+(k-1.5)*60,y:y+r()*60,h:h+r()*26,s:40+r()*50})}
    const cm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),puff,list.length),o=new THREE.Object3D();list.forEach((c,i)=>{o.position.set(c.x,c.h,-c.y);o.scale.set(c.s,c.s*.55,c.s);o.updateMatrix();cm.setMatrixAt(i,o.matrix)});cm.frustumCulled=false;scene.add(cm)}
  // sky dome that fades into the haze, and ranges beyond the valley
  skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},low:{value:new THREE.Color()},sunc:{value:new THREE.Color()}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top,low,sunc;varying vec3 d;void main(){vec3 n=normalize(d);float h=clamp(n.y*2.4,0.0,1.0);vec3 c=mix(low,top,pow(h,0.7));float s=max(dot(n,normalize(vec3(-1.0,0.45,0.8))),0.0);c+=sunc*(pow(s,600.0)*1.4+pow(s,12.0)*0.28);gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}'});
  sky=new THREE.Mesh(new THREE.SphereGeometry(12000,24,14),skyMat);sky.renderOrder=-1;scene.add(sky);
  for(let i=0;i<46;i++){const a=i/46*TAU,d=4700+r()*1100,h=260+r()*620,x=SIZE/2+Math.cos(a)*d,y=SIZE/2+Math.sin(a)*d;const m=mesh(new THREE.ConeGeometry(500+r()*500,h,9),L(r()<.5?0x6f8a58:0x87896a),x,y,h/2);m.rotation.y=r()*TAU;if(h>560)mesh(new THREE.ConeGeometry(h*.2,h*.24,9),L(0xf2f5f8),x,y,h*.89)}
  // moving water on the river
  const ripple=tex(canvas(128,128,g=>{g.clearRect(0,0,128,128);const q=seeded(6);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=2;for(let i=0;i<60;i++){const x=q()*128,y=q()*128;g.beginPath();g.moveTo(x,y);g.lineTo(x+3+q()*9,y);g.stroke()}}));ripple.wrapS=ripple.wrapT=THREE.RepeatWrapping;rippleT=ripple;
  const curve=new THREE.CatmullRomCurve3(RIVER.map(q=>new THREE.Vector3(q[0],0,-q[1]))),pos=[],uvs=[],idx=[],SEG=260;
  for(let i=0;i<=SEG;i++){const t=i/SEG,p=curve.getPoint(t),d=curve.getTangent(t),nx=-d.z,nz=d.x,h=height(p.x,-p.z)+1.1;for(const k of[-1,1]){pos.push(p.x+nx*k*44,h,p.z+nz*k*44);uvs.push((k+1)*.5,t*60)}if(i<SEG){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));rg.setIndex(idx);rg.computeVertexNormals();
  scene.add(new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0x4a98ac,side:THREE.DoubleSide})));
  // farmhouses, barns and hay bales
  const farms=[];for(let i=0;farms.length<150&&i<4000;i++){const x=r()*SIZE,y=r()*SIZE*.56;if(clearFor(x,y,20)&&height(x,y)<60)farms.push({x,y,a:r()*TAU,barn:r()<.3})}
  const solid=L(0xffffff);inst(new THREE.BoxGeometry(1,1,1),solid,farms,(f,o)=>{o.rotation.y=f.a;o.scale.set(f.barn?24:13,f.barn?8:6,f.barn?12:10);o.position.set(f.x,height(f.x,f.y)+(f.barn?4:3),-f.y);return f.barn?'#b5482f':['#f0e6d0','#e3c08a','#d9d9d4'][r()*3|0]});
  inst(new THREE.ConeGeometry(.74,1,4),solid,farms,(f,o)=>{o.rotation.y=f.a+Math.PI/4;o.scale.set(f.barn?22:14,5,f.barn?14:11);o.position.set(f.x,height(f.x,f.y)+(f.barn?10.4:8.4),-f.y);return f.barn?'#6b6f76':['#9c4634','#7d5a46'][r()*2|0]});
  inst(new THREE.CylinderGeometry(2.2,2.2,3,9),L(0xd8b95a),farms.flatMap(f=>[0,1,2].map(k=>({x:f.x+22+k*7,y:f.y-16}))),(b,o)=>{o.rotation.z=Math.PI/2;o.position.set(b.x,height(b.x,b.y)+2,-b.y)});
  // cars and lorries on the roads, boats on the river, flocks of birds
  const lane=(pts,n,speed,make)=>{const c=pts.map(q=>({x:q[0],y:q[1]})),len=c.slice(1).map((q,i)=>Math.hypot(q.x-c[i].x,q.y-c[i].y)),total=len.reduce((a,b)=>a+b);for(let i=0;i<n;i++){const m=make(i);scene.add(m);movers.push({m,c,len,total,d:total*i/n+r()*60,v:speed*(.7+r()*.6)*(i%2?1:-1)})}};
  const car=()=>{const g=new THREE.Group(),col=['#e5533d','#ffc53d','#f4f6f7','#2b6fd6','#2f2f36'][r()*5|0],a=new THREE.Mesh(new THREE.BoxGeometry(4.5,2.6,9),L(col)),b=new THREE.Mesh(new THREE.BoxGeometry(4,2,4.5),L(0x33414d));a.position.y=2;b.position.set(0,4,.6);g.add(a,b);return g};
  lane(ROADS[0],10,22,car);lane(ROADS[1],4,18,car);lane(ROADS[2],3,16,car);
  lane(RIVER,3,7,()=>{const g=new THREE.Group(),a=new THREE.Mesh(new THREE.BoxGeometry(8,3,22),L(0x8a5a3a)),b=new THREE.Mesh(new THREE.BoxGeometry(6,4,7),L(0xf4f1ea)),w=new THREE.Mesh(new THREE.PlaneGeometry(12,46),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false}));a.position.y=2.6;b.position.set(0,6,3);w.rotation.x=-Math.PI/2;w.position.set(0,1.6,30);g.add(a,b,w);return g});
  const wing=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1),new THREE.Vector3(4,0,.4)]),bm=new THREE.MeshBasicMaterial({color:0xf7f7f2,side:THREE.DoubleSide});
  for(let f=0;f<(coarse?0:3);f++){const cx=400+r()*4200,cy=400+r()*3600,h=height(cx,cy)+60+r()*90,rad=60+r()*120;for(let k=0;k<9;k++){const g=new THREE.Group(),a=new THREE.Mesh(wing,bm),b=new THREE.Mesh(wing,bm);b.scale.x=-1;g.add(a,b);scene.add(g);birds.push({g,a,b,cx,cy,h:h+r()*14,rad:rad+r()*30,o:k*.09+f,s:.14+r()*.03})}}
  // lamps for the night mission: village and one side of each runway end
  lampGroup=new THREE.Group();scene.add(lampGroup);lampGroup.visible=false;
  const dot=tex(canvas(32,32,g=>{const q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.35,'#ffd36a');q.addColorStop(1,'rgba(255,160,40,0)');g.fillStyle=q;g.fillRect(0,0,32,32)}));
  const lamps=(pts,size,col=0xffffff)=>{const m=new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts),new THREE.PointsMaterial({map:dot,size,color:col,transparent:true,depthWrite:false,fog:false,sizeAttenuation:true}));lampGroup.add(m)};
  lamps(BUILD.map(b=>V3(b.x+b.w*.5,b.y,height(b.x,b.y)+6)),16);
  const run=[];for(let x=1450;x<=2900;x+=50)run.push(V3(x,697,34));lamps(run,15);const half=[];for(let x=2250;x<=2900;x+=50)half.push(V3(x,743,34));lamps(half,15);
  lamps([V3(2905,706,35),V3(2905,720,35),V3(2905,734,35)],24,0x66ff88);lamps([V3(2950,790,36)],40);}
const spinners=[],clouds=[];let cloudMat,sky,skyMat;

/* ---------- aircraft: what each one does, and how it is built ---------- */
// vmax m/s, thr engine push, vr lift-off speed, stall, turn rate, soft = how hard a landing the gear forgives
const FLEET=[
 {n:'Skylark Trainer',kind:'High-wing, one propeller',feat:'Easy to fly. Slow, gentle landings.',vmax:105,thr:12.5,vr:32,stall:26,turn:.95,soft:1.15,gear:2.3,sc:1.25},
 {n:'Firefly Biplane',kind:'Open-cockpit classic',feat:'Lifts off in a few metres and turns very tightly.',vmax:92,thr:17,vr:27,stall:22,turn:1.3,soft:1.1,gear:2.3,sc:1.25},
 {n:'Mule Bush Plane',kind:'Big tyres, tail-wheel',feat:'Rough landings and grass are no problem.',vmax:100,thr:14,vr:29,stall:23,turn:1,soft:1.7,rough:true,gear:2.6,sc:1.25},
 {n:'Typhoon Racer',kind:'Low-wing sport plane',feat:'Very fast with sharp controls. Less forgiving.',vmax:145,thr:17,vr:40,stall:32,turn:1.25,soft:.85,gear:2.1,sc:1.25},
 {n:'Lifeline Twin',kind:'Two propellers',feat:'Rock steady. Keeps passengers comfortable.',vmax:120,thr:13.5,vr:38,stall:30,turn:.88,soft:1.25,calm:true,gear:2.3,sc:1.3},
 {n:'Otter Seaplane',kind:'High-wing on floats',feat:'Takes off and lands on water. Scoops water.',vmax:100,thr:13.5,vr:36,stall:28,turn:.95,soft:1.2,sea:true,gear:2.7,sc:1.25},
 {n:'Sapphire Private Jet',kind:'Twin jet, swept wings',feat:'By far the fastest. Wide turns, paved runway only.',vmax:200,thr:22,vr:55,stall:44,turn:.74,soft:1,paved:true,jet:true,gear:2.7,sc:1.45}];
const vref=P=>P.stall*1.65,HOME_PLANE=[0,1,0,4,5,5];
function loft(sec,mat,a0=0,a1=TAU,grow=1,seg=28){ // sec: [z, half width, half height, centre y]
  const pos=[],idx=[],n=seg+1;for(const[z,w,h,y=0]of sec)for(let i=0;i<=seg;i++){const a=a0+(a1-a0)*i/seg,c=Math.cos(a),s=Math.sin(a),e=.82;pos.push(Math.sign(c)*Math.abs(c)**e*w*grow,y+Math.sign(s)*Math.abs(s)**e*h*grow,z)}
  for(let k=0;k<sec.length-1;k++)for(let i=0;i<seg;i++){const a=k*n+i,b=a+n;idx.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,mat)}
const FOIL=[[0,0],[.04,.45],[.14,.8],[.3,1],[.55,.72],[.8,.34],[1,.03],[.8,-.14],[.5,-.3],[.25,-.36],[.07,-.28],[0,0]];
function wing(st,mat,vertical){ // st: [span position, leading edge z, chord, height, thickness]
  const pos=[],idx=[],n=FOIL.length;for(const[x,z,c,y,t]of st)for(const[u,v]of FOIL){if(vertical)pos.push(v*t,x,z+u*c);else pos.push(x,y+v*t,z+u*c)}
  for(let k=0;k<st.length-1;k++)for(let i=0;i<n-1;i++){const a=k*n+i,b=a+n;idx.push(a,b,a+1,a+1,b,b+1)}
  for(const k of[0,st.length-1])for(let i=1;i<n-2;i++)idx.push(k*n,k*n+i,k*n+i+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,mat)}
// a matching pair of wings from the right-hand half
const pair=(half,mat)=>wing([...half.slice().reverse().map(([x,...r])=>[-x,...r]),...half],mat);
function makePlane(id,pilot=0){const P=FLEET[id],g=new THREE.Group();
  const [body,trim]=[['#f6f3ea','#d8402f'],['#c92f26','#f4e2b4'],['#f2b71f','#2c3440'],['#6d3bc0','#ffd166'],['#f7f8f9','#1f9d6b'],['#ff8a24','#f6f3ea'],['#f4f6f9','#17417a']][id];
  const paint=c=>new THREE.MeshPhongMaterial({color:c,shininess:70,specular:0x555555,side:THREE.DoubleSide}),bm=paint(body),tm=paint(trim),dark=paint('#22282e'),metal=new THREE.MeshPhongMaterial({color:0xc9d1d9,shininess:120,specular:0xffffff}),
    glass=new THREE.MeshPhongMaterial({color:0x1d3a52,shininess:160,specular:0xcfe8ff,side:THREE.DoubleSide});
  const add=(m,x=0,y=0,z=0,rx=0,ry=0,rz=0,to=g)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);to.add(m);return m};
  const M=(geo,mat)=>new THREE.Mesh(geo,mat),cyl=(a,b,h,mat,n=16)=>M(new THREE.CylinderGeometry(a,b,h,n),mat),ball=(r,mat)=>M(new THREE.SphereGeometry(r,14,10),mat);
  const strut=(a,b,r=.07,mat=metal,to=g)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),m=cyl(r,r,d.length(),mat,8);m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());to.add(m)};
  const props=[],gear=new THREE.Group();g.add(gear);
  const prop=(x,y,z,R,blades)=>{const q=new THREE.Group();q.position.set(x,y,z);const sp=M(new THREE.ConeGeometry(.24,.55,14),metal);sp.rotation.x=-Math.PI/2;sp.position.z=-.22;g.add(sp);sp.position.add(q.position);
    for(let k=0;k<blades;k++){const b=new THREE.Group(),bl=M(new THREE.BoxGeometry(.17,R,.04),dark),tip=M(new THREE.BoxGeometry(.175,R*.14,.045),paint('#ffc53d'));bl.position.y=R/2;tip.position.y=R*.94;b.add(bl,tip);b.rotation.z=k*TAU/blades;q.add(b)}
    q.add(M(new THREE.CircleGeometry(R,32),new THREE.MeshBasicMaterial({color:0xdfe6ee,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false})));g.add(q);props.push(q)};
  const wheel=(x,y,z,r,w,to=gear)=>{const t=M(new THREE.TorusGeometry(r-w/2,w/2,10,20),dark);add(t,x,y,z,0,Math.PI/2,0,to);add(cyl(r*.45,r*.45,w*.8,metal),x,y,z,0,0,Math.PI/2,to)};
  const windows=(sec,a0,a1)=>g.add(loft(sec,glass,a0,a1,1.015,14));
  const stripes=sec=>{g.add(loft(sec,tm,-.22,.06,1.012,4),loft(sec,tm,Math.PI-.06,Math.PI+.22,1.012,4))};
  const tail=(y,z,span,c)=>g.add(pair([[0,z,c,y,.14],[span*.7,z+c*.28,c*.7,y,.1],[span,z+c*.55,c*.4,y,.05]],bm));
  const fin=(y,z,h,c,mat=tm)=>g.add(wing([[y,z,c,0,.16],[y+h*.7,z+c*.42,c*.62,0,.11],[y+h,z+c*.66,c*.36,0,.05]],mat,true));
  if(id===6){ // ---- private jet
    const sec=[[-7.6,.02,.02,-.1],[-7.2,.28,.26,-.08],[-6.5,.58,.56,-.02],[-5.4,.86,.86,.04],[-3.8,.95,.95,.05],[1.6,.95,.95,.05],[3.6,.74,.76,.16],[5.4,.4,.46,.34],[6.8,.12,.18,.48],[7.2,.02,.03,.5]];
    g.add(loft(sec,bm));windows(sec.slice(2,4),.42,Math.PI-.42);stripes(sec.slice(1,8));g.add(loft(sec.slice(2,9),tm,Math.PI*1.3,Math.PI*1.7,1.012,8));
    for(let z=-3.6;z<1.4;z+=.82)for(const s of[-1,1]){const w=M(new THREE.CircleGeometry(.22,12),glass);add(w,s*.945,.38,z,0,s*Math.PI/2)}
    g.add(pair([[0,-1.5,3.4,-.55,.3],[.9,-1,3,-.55,.27],[6.4,2.1,1.15,-.1,.11],[6.75,2.45,.9,-.05,.09]],bm));
    for(const s of[-1,1]){const wl=wing([[0,0,.9,0,.08],[1.15,.75,.35,0,.04]],tm,true);add(wl,s*6.72,-.05,2.42,0,0,-s*.2);
      const nx=s*1.62,ny=.45;add(cyl(.52,.46,2.6,bm,24),nx,ny,3.3,Math.PI/2);add(M(new THREE.TorusGeometry(.47,.09,10,28),metal),nx,ny,1.98);add(M(new THREE.CircleGeometry(.44,24),dark),nx,ny,2.05,0,Math.PI);
      const hub=ball(.17,metal);add(hub,nx,ny,2.05);add(cyl(.3,.4,.5,metal,20),nx,ny,4.8,Math.PI/2);strut([s*.8,.4,3.3],[s*1.2,.45,3.3],.14,bm)}
    fin(.7,3.7,3,2.6,tm);tail(3.62,5.45,2.9,1.35);add(ball(.16,paint('#d8402f')),0,3.72,6.6);
    strut([0,-.7,-5.2],[0,-1.55,-5.2],.1,metal,gear);wheel(-.14,-1.6,-5.2,.27,.16);wheel(.14,-1.6,-5.2,.27,.16);
    for(const s of[-1,1]){strut([s*1.45,-.6,.7],[s*1.45,-1.45,.7],.13,metal,gear);wheel(s*1.3,-1.45,.7,.42,.22);wheel(s*1.6,-1.45,.7,.42,.22)}
    g.userData.retract=true}
  else if(id===4){ // ---- twin
    const sec=[[-4.4,.03,.03,-.05],[-4,.34,.32,-.04],[-3.1,.62,.6,.02],[-1.9,.74,.86,.14],[1,.74,.84,.14],[2.6,.5,.56,.14],[4.4,.2,.28,.2],[5,.03,.08,.24]];
    g.add(loft(sec,bm));windows(sec.slice(2,4),.45,Math.PI-.45);stripes(sec);windows([[-1.6,.74,.86,.14],[.9,.74,.84,.14]],.3,.72);windows([[-1.6,.74,.86,.14],[.9,.74,.84,.14]],Math.PI-.72,Math.PI-.3);
    g.add(pair([[0,-1.15,1.9,-.1,.26],[2.4,-1,1.7,0,.22],[6,-.55,1.05,.28,.1],[6.3,-.45,.8,.3,.06]],bm));
    for(const s of[-1,1]){const x=s*2.35;g.add(loft([[-2.55,.24,.24,0],[-2.3,.38,.38,0],[-1.2,.42,.44,0],[.4,.26,.3,0],[1.1,.04,.05,0]].map(([z,w,h])=>[z,w,h,0]),tm).translateX(x).translateY(-.02));prop(x,-.02,-2.6,1.15,3);
      strut([x,-.3,-.5],[x,-1.35,-.55],.09,metal,gear);wheel(x,-1.4,-.55,.42,.24)}
    fin(.4,3,2.3,1.9);tail(.35,3.6,2.5,1.15);strut([0,-.55,-3],[0,-1.45,-3.05],.08,metal,gear);wheel(0,-1.5,-3.05,.3,.18)}
  else{ // ---- single-engine types
    const slim=id===3,rad=id===1||id===2;
    const sec=rad?[[-2.75,.56,.56,0],[-2.3,.72,.72,0],[-1.5,.72,.74,0],[-.6,.66,.82,.08],[.8,.55,.7,.1],[2.4,.34,.46,.14],[4.2,.14,.24,.2],[4.8,.03,.1,.22]]
      :slim?[[-3,.28,.28,0],[-2.3,.52,.5,0],[-1.2,.6,.66,.02],[0,.58,.68,.06],[1.6,.42,.52,.1],[3.4,.2,.32,.16],[4.6,.04,.14,.2]]
      :[[-2.95,.3,.28,-.05],[-2.4,.55,.5,-.04],[-1.5,.66,.66,0],[-.9,.7,.92,.2],[.7,.68,.88,.2],[1.6,.42,.54,.1],[3,.22,.32,.16],[4.8,.05,.16,.24]];
    g.add(loft(sec,bm));stripes(sec);
    if(rad){ // radial engine and an open cockpit with the pilot
      add(M(new THREE.TorusGeometry(.6,.12,10,28),dark),0,0,-2.72);for(let k=0;k<9;k++){const a=k*TAU/9;add(cyl(.09,.09,.3,metal,8),Math.cos(a)*.37,Math.sin(a)*.37,-2.72,0,0,a-Math.PI/2)}}
    else{add(M(new THREE.CircleGeometry(.14,14),dark),-.24,-.08,-2.86,0,Math.PI);add(M(new THREE.CircleGeometry(.14,14),dark),.24,-.08,-2.86,0,Math.PI)}
    const sk=['#e8bd9a','#c98a62','#a96c46','#d9a680','#b97c55','#8d5a3c'][pilot],hat=['#8a8f99','#2a1710','#e8e2d0','#14705b','#9b5de5','#a8844d'][pilot];
    if(id===1){add(ball(.27,paint(sk)),0,1.08,-.05);add(M(new THREE.SphereGeometry(.3,12,8,0,TAU,0,Math.PI*.55),paint(hat)),0,1.14,-.05);add(M(new THREE.BoxGeometry(.5,.12,.06),dark),0,1.1,-.31);add(M(new THREE.BoxGeometry(.62,.34,.04),new THREE.MeshPhongMaterial({color:0x9fd4ee,transparent:true,opacity:.5,shininess:150})),0,1.02,-.55,-.4)}
    else if(slim){const can=loft([[-1.1,.3,.05,.6],[-.5,.42,.46,.6],[.4,.4,.44,.6],[1.5,.16,.06,.56]],new THREE.MeshPhongMaterial({color:0x5b8fb5,transparent:true,opacity:.7,shininess:180,specular:0xffffff}),0,Math.PI);g.add(can);add(ball(.24,paint(sk)),0,.78,0);add(M(new THREE.SphereGeometry(.27,12,8,0,TAU,0,Math.PI*.55),paint(hat)),0,.83,0)}
    else{windows([[-1.5,.66,.66,0],[-.9,.7,.92,.2]],.3,Math.PI-.3);for(const[a,b]of[[.12,.8],[Math.PI-.8,Math.PI-.12]])windows([[-.82,.7,.92,.2],[.02,.69,.9,.2]],a,b),windows([[.14,.69,.9,.2],[.72,.68,.88,.2]],a,b)}
    if(id===0||id===2||id===5){ // high wing with struts
      g.add(pair([[0,-1.05,1.7,1.12,.24],[3,-1.05,1.66,1.16,.22],[5.7,-.82,1.15,1.24,.11],[6,-.7,.85,1.26,.05]],bm),pair([[4.7,-.95,1.45,1.215,.2],[5.7,-.83,1.17,1.248,.13]],tm));
      for(const s of[-1,1]){strut([s*.6,-.38,-.55],[s*3,1.08,-.55],.07,bm);strut([s*.6,-.38,.1],[s*3,1.08,.15],.05,bm)}}
    else if(id===1){g.add(pair([[0,-1.35,1.45,1.55,.2],[3.6,-1.05,1.3,1.64,.17],[4.9,-.75,.9,1.7,.08]],bm),pair([[0,-.85,1.35,-.56,.2],[3.3,-.62,1.2,-.46,.16],[4.4,-.38,.8,-.4,.07]],bm));
      for(const s of[-1,1]){strut([s*3.2,-.45,-.45],[s*3.35,1.6,-.95],.06,tm);strut([s*3.2,-.45,.3],[s*3.35,1.6,-.2],.06,tm);strut([s*.45,.6,-.7],[s*.8,1.55,-.9],.05,metal);strut([s*3.2,-.45,-.45],[s*3.35,1.6,-.2],.015,dark)}}
    else{g.add(pair([[0,-1.2,2.05,-.38,.26],[1.2,-1.05,1.85,-.34,.22],[4.6,-.35,.85,-.05,.08],[4.85,-.22,.6,-.02,.04]],bm),pair([[3.6,-.57,1.13,-.147,.2],[4.62,-.35,.86,-.045,.14]],tm))}
    fin(.3,3.1,slim?1.7:2,1.7);tail(.28,3.45,slim?2.1:2.4,1.15);prop(0,0,sec[0][0]-.12,slim?1.25:1.35,rad||slim?3:2);
    if(id===5){for(const s of[-1,1]){const x=s*1.6;g.add(loft([[-3.1,.03,.03],[-2.6,.3,.3],[-1,.42,.4],[1,.4,.38],[2,.34,.28],[2.05,.03,.04]].map(([z,w,h])=>[z,w,h,-1.65]),bm).translateX(x),loft([[-2.6,.3,.3,-1.65],[2,.34,.28,-1.65]],tm,-.25,.15,1.03,4).translateX(x));
        strut([s*.45,-.5,-1.2],[x,-1.35,-1.4],.07,metal);strut([s*.45,-.5,.6],[x,-1.35,.8],.07,metal);strut([s*.6,-.4,-.4],[x,-1.35,-.3],.05,metal)}strut([-1.6,-1.4,-.4],[1.6,-1.4,-.4],.04)}
    else{const big=id===2,wy=big?-1.55:-1.4,r=big?.62:.4;for(const s of[-1,1]){const x=s*(big?1.45:1.3);strut([s*.5,-.45,-.9],[x,wy,-.9],.09,id===0?bm:metal,gear);wheel(x,wy,-.9,r,big?.42:.22);
          if(id===0||id===3){const pant=ball(1,tm);pant.scale.set(.19,.28,.6);add(pant,x,wy+.12,-.86,0,0,0,gear)}}
      const tw=big||id===1;if(tw){strut([0,.0,4.2],[0,-.65,4.45],.05,metal,gear);wheel(0,-.7,4.45,.2,.12)}else{strut([0,-.4,-2.1],[0,-1.45,-2.2],.07,metal,gear);wheel(0,-1.45,-2.2,.3,.18)}}
  }
  g.userData.props=props;g.userData.gearGroup=gear;g.scale.setScalar(P.sc);return g}
/* a picture of each aircraft for the hangar */
let shots;
function planeShots(){if(shots)return shots;const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(440,250);const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,440/250,.5,400);
  sc.add(new THREE.HemisphereLight(0xffffff,0x55606e,1.7));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(-4,6,-3);sc.add(d);
  shots=FLEET.map((P,i)=>{const m=makePlane(i,HOME_PLANE.indexOf(i)<0?0:HOME_PLANE.indexOf(i));sc.add(m);const box=new THREE.Box3().setFromObject(m),mid=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length();
    c.position.set(-.72,.34,-.62).normalize().multiplyScalar(size*1.12).add(mid);c.lookAt(mid);r.render(sc,c);const url=r.domElement.toDataURL();sc.remove(m);return url});
  r.dispose();r.forceContextLoss();return shots}
const GEAR=id=>FLEET[id].gear*FLEET[id].sc/1.25;
const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.32,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);

/* =================== MISSION STATE =================== */
let S=null,state='menu',plane=null,mi=0,view=0,muted=false,pid=0,P=FLEET[0];
// five more jobs
const NEW=[
 ['Executive Charter',3,'VIP charter','SHB','SHB','Fly your client on a smooth tour in the private jet. No steep turns, no thumps.','a','a',[[3500,900,160],[4300,1900,280],[3300,3000,330],[1700,2400,320],[500,1400,250]],'Leo "Comet" Parker','VIP on board. Smooth and classy, please.'],
 ['Sky Divers',1,'Skydiving','SHB','SHB','Climb above 350 m and release your jumpers over the orange target.','a','a',[],'Ruby "Spanner" Brooks','Four jumpers in the back. Climb over the target, then say go.'],
 ['Golden Harvest',2,'Crop spraying','SHB','SUN','Spray all four marked fields from low down, then land at the farm.','a','a',[],'Walter "Pops" Hayes','Four fields, low and level. Press spray as you cross each one.'],
 ['Lost in the Woods',5,'Search and rescue','SHB','SHB','A hiker is missing. Search the valley, spot the red smoke and drop the life raft.','a','b',[],'Ranger Maya Stone','A hiker is missing. Look for red smoke, then drop the raft beside it.'],
 ['Silent Engine',0,'Emergency','SHB','SHB','Your engine has stopped over the valley. Glide to Central Airport and land.','a','b',[],'Capt. Helen Carter','Engine failure! Keep your speed, aim for the runway. No second chances.']];
for(const[n,p,tag,from,to,goal,st,ld,rings,who,line]of NEW){MISSIONS.push({n,p,tag,from,to,goal});RINGS.push(rings);START.push(st);LAND.push(ld);LINES.push([who,line])}
// free flight is one more entry: no rings, land wherever you like
MISSIONS.push({n:'Free Flight',p:0,tag:'Explore',from:'SHB',to:'SHB',goal:'No rings, no clock. Pick any plane and explore the valley.'});RINGS.push([]);START.push('a');LAND.push('a');
LINES.push(['Grandma Rose','The sky is yours, dear. Land wherever it is safe.']);
const FREE=MISSIONS.length-1,ASSIGN=[0,2,5,3,1,2,4,5,0,2,6,4,1,2,0,0];
const glowDot=()=>tex(canvas(32,32,g=>{const q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.4,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,32)}));
let lamp,papiLamps=[];
function airport(){const dot=glowDot(),sp=(col,size)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:col,transparent:true,depthWrite:false}));m.scale.setScalar(size);scene.add(m);return m};
  lamp=sp(0xfff6c8,14);lamp.visible=false;papiLamps=[0,1,2,3].map(()=>sp(0xffffff,7));
  for(const s of STRIPS){if(s.id==='LAK')continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],l=Math.hypot(dx,dy),pts=[];for(let d=0;d<=l;d+=45)for(const k of[-1,1]){const x=s.a[0]+dx*d/l-dy/l*k*(s.w/2+2),y=s.a[1]+dy*d/l+dx/l*k*(s.w/2+2);pts.push(V3(x,y,lerp(s.ha,s.hb,d/l)+1.2))}
    scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts),new THREE.PointsMaterial({map:dot,color:0xffe9a0,size:4.5,transparent:true,depthWrite:false})))}
  const sock=new THREE.Group();sock.position.set(1520,height(1520,775),-775);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,12,6),L(0xdddddd));pole.position.y=6;sock.add(pole);for(let k=0;k<4;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(1.5-k*.28,1.25-k*.28,2,10,1,true),new THREE.MeshLambertMaterial({color:k%2?0xffffff:0xff6a1a,side:THREE.DoubleSide}));c.rotation.z=Math.PI/2;c.position.set(1.2+k*2,11.6-k*.25,0);sock.add(c)}scene.add(sock);
  [[6,1830,800,.3],[4,1960,800,-.2],[0,2350,795,.5]].forEach(([id,x,y,a])=>{const m=makePlane(id);m.position.set(x,height(x,y)+GEAR(id),-y);m.rotation.y=Math.PI-a;scene.add(m);parked.push(m)});
  for(const[x,y,c]of[[2180,815,0xffc53d],[1760,815,0xe5533d]]){mesh(new THREE.BoxGeometry(12,4,6),L(c),x,y,height(x,y)+3);mesh(new THREE.BoxGeometry(4,5,6),L(0xf4f6f7),x+8,y,height(x,y)+3.5)}}
const parked=[];
/* four lights beside the runway: two red and two white means you are on the right path */
function papi(){const l=landing(mi),x=l.from[0]+l.ux*30,y=l.from[1]+l.uy*30,d=Math.hypot(S.x-x,S.y-y),ang=Math.atan2(S.h-GEAR(pid)-l.h0,d),gp=glidePath(mi);
  papiLamps.forEach((m,i)=>{const off=l.s.w/2+10+i*7;m.position.set(x-l.uy*off,l.h0+2,-(y+l.ux*off));m.material.color.set(ang>gp+(i-1.5)*.011?0xffffff:0xff2a1a);m.visible=l.s.id!=='LAK'})}
function begin(i,practice,id){mi=i;pid=id!==undefined?id:ASSIGN[i];P=FLEET[pid];const m=MISSIONS[i];if(i===FREE)m.from=m.to=P.sea?'LAK':'SHB';
  if(plane)scene.remove(plane);plane=makePlane(pid,m.p);scene.add(plane);weather(i);
  const s=strip(m.from),from=START[i]==='a'?s.a:s.b,to=START[i]==='a'?s.b:s.a,psi=Math.atan2(to[0]-from[0],to[1]-from[1]),x=from[0]+Math.sin(psi)*25,y=from[1]+Math.cos(psi)*25;
  S={x,y,h:0,psi,th:0,ph:0,v:0,vs:0,thr:0,ground:true,time:0,ring:0,missed:0,got:0,water:false,hits:0,comfort:100,crash:'',done:false,land:null,offT:0,said:{},flown:false,practice:!!practice,dry:0};
  S.h=surfaceH(x,y)+GEAR(pid);
  if(practice){const l=landing(i),d=950;S.x=l.from[0]-l.ux*d;S.y=l.from[1]-l.uy*d;S.psi=Math.atan2(l.ux,l.uy);S.h=l.h0+d*Math.tan(glidePath(i))+GEAR(pid);S.v=vref(P);S.thr=clamp((vref(P)/P.vmax)**2,.12,.4);S.ground=false;S.flown=true;S.ring=RINGS[i].length;S.got=S.ring;S.hits=i===7?DROPS:0}
  Object.assign(S,{engine:!!practice,park:!practice,flaps:0,gear:true,lights:i===8,ap:false,apAlt:0,rotate:false,spool:practice?1:0,zdone:practice?9:0,zmask:[],found:false,sar:SPOTS[Math.random()*SPOTS.length|0]});
  if(practice&&retract())S.gear=false;
  if(i===14&&!practice){const x=3400,y=2350;Object.assign(S,{x,y,h:surfaceH(x,y)+430,psi:Math.PI*1.15,v:52,th:-.1,ground:false,flown:true,engine:false,park:false,thr:0})}
  marks(i);
  input.thr=S.thr;input.pitch=input.roll=0;input.brake=false;
  ringGroup.clear();for(const[rx,ry,rh]of RINGS[i]){const t=mesh(new THREE.TorusGeometry(46,4,8,36),new THREE.MeshBasicMaterial({color:0xffc53d,transparent:true}),rx,ry,rh,ringGroup)}
  RINGS[i].forEach((r,k)=>{const prev=k?RINGS[i][k-1]:[S.x,S.y];ringGroup.children[k].rotation.y=-Math.atan2(r[0]-prev[0],r[1]-prev[1])});
  // white squares mark the way down
  const l=landing(i);for(const d of[900,600,300]){const gx=l.from[0]-l.ux*d,gy=l.from[1]-l.uy*d,sq=mesh(new THREE.TorusGeometry(20,1.1,6,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6}),gx,gy,l.h0+d*Math.tan(glidePath(i))+GEAR(pid),ringGroup);sq.rotation.set(0,-Math.atan2(l.ux,l.uy),Math.PI/4);sq.userData.gate=true}
  fireGroup.clear();for(const w of waterFx)scene.remove(w.m);waterFx.length=0;
  if(i===7){const r=seeded(21);for(let k=0;k<30;k++){const x=FIRE[0]+(r()-.5)*230,y=FIRE[1]+(r()-.5)*190,h=height(x,y);mesh(new THREE.ConeGeometry(9+r()*8,30+r()*30,7),new THREE.MeshBasicMaterial({color:['#ff5a1f','#ff9a1f','#ffcf3a'][k%3],transparent:true,opacity:.9}),x,y,h+20,fireGroup);if(k%2){const sm=mesh(new THREE.IcosahedronGeometry(20+r()*16,0),new THREE.MeshLambertMaterial({color:0x555050,transparent:true,opacity:.5}),x,y,h+70+r()*130,fireGroup);sm.userData.smoke=h}}}
  camPos=null;camPsi=S.psi;$('thr').style.setProperty('--t',0);camTh=0;state='run';document.body.classList.add('run');for(const id of['menu','brief','pause','end'])$(id).style.display='none';
  $('radio').classList.remove('on');msgT=0;say(...(practice?['Capt. Helen Carter','Final approach. Keep the speed near 160 and follow the white squares.']:LINES[i]));helpText('',0);hud(true)}

/* ---------- radio and on-screen help ---------- */
let radioT=0,msgT=0;
function who(name){return PILOTS.find(p=>p.n===name)||CREW.find(p=>p.n===name)}
function say(name,text){const p=who(name);$('radio').innerHTML=`${p?p.svg:''}<div><b>${name}</b>${text}</div>`;$('radio').classList.add('on');radioT=7}
function once(key,name,text){if(!S.said[key]){S.said[key]=1;say(name,text)}}
function helpText(t,d=2.5){$('help').textContent=t;msgT=d}

/* =================== FLIGHT =================== */
const CREWN=['Grandma Rose','Sam "Bolts"','Pinky','Old Gus'];
function step(dt){if(state!=='run')return;const m=MISSIONS[mi],sea=!!P.sea,gear=GEAR(pid);S.time+=dt;
  S.thr=S.engine?input.thr:0;S.spool=clamp(S.spool+(S.engine?dt/1.4:-dt),0,1);
  if(S.ap&&(Math.abs(input.pitch)>.25||Math.abs(input.roll)>.25||S.ground)){S.ap=false;helpText('Autopilot off',1.2)}
  const inPitch=S.ap?clamp(Math.asin(clamp((S.apAlt-S.h)*.25,-6,6)/Math.max(S.v,30))/.36,-.6,.6):input.pitch;
  const wind=WIND[mi]||[0,0],gust=mi===9?1:mi===1?.3:0;
  const surf=surfaceH(S.x,S.y),lake=onLake(S.x,S.y);
  if(S.ground){S.rotate=S.rotate&&S.v>vrNow()*.9;
    const st=stripAt(S.x,S.y,14),wet=water(S.x,S.y);
    // slope along the direction of travel
    const sl=(surfaceH(S.x+Math.sin(S.psi)*8,S.y+Math.cos(S.psi)*8)-surf)/8;
    const fr=S.v>.2?(sea&&lake?1.1:st?(st.id==='SHB'?.45:.9):1.8):0;
    S.v+=(S.thr*P.thr-P.thr*(S.v/P.vmax)**2-fr-(input.brake?(sea?7:11):0)-(S.park?14:0)-G*sl)*dt;
    if(S.v<0)S.v=Math.max(S.v,S.thr<.05&&input.brake?0:-0.001),S.v=Math.max(0,S.v);
    S.psi+=input.roll*.75*Math.min(1,.25+S.v/12)*(1-Math.min(.7,S.v/90))*dt;
    S.ph*=Math.max(0,1-dt*6);S.th=lerp(S.th,input.pitch>0&&S.v>vrNow()*.8?.16:0,Math.min(1,dt*4));
    S.x+=Math.sin(S.psi)*S.v*dt;S.y+=Math.cos(S.psi)*S.v*dt;S.h=surfaceH(S.x,S.y)+gear;S.vs=0;
    if(sea){if(!onLake(S.x,S.y)&&!stripAt(S.x,S.y,20))return crash('The seaplane ran ashore.')}
    else{if(wet&&!stripAt(S.x,S.y,0))return crash('Splash! Wheels and water do not mix.');
      if(!stripAt(S.x,S.y,18)&&S.v>(P.rough?48:24)){S.offT+=dt;if(S.offT>.6)return crash('You ran off the runway.')}else S.offT=0}
    if((input.pitch>0||S.rotate)&&S.v>=vrNow()){S.rotate=false;S.ground=false;S.vs=2;S.h+=.6;S.th=.14;S.flown=true;S.land=null;tone(300,520,.3,.06)}

  }else{
    const rate=P.turn;
    // banking answers at once and the nose follows it round
    S.ph=lerp(S.ph,input.roll*1.02,Math.min(1,dt*(input.roll?6:5)*rate));
    S.th=lerp(S.th,inPitch*.36,Math.min(1,dt*(inPitch?3.4:2.6)*rate));
    const stall=stallNow(),drag=(1+.14*S.flaps+(retract()&&S.gear?.12:0))*(S.engine?1:.35);if(S.v<stall){S.th=Math.min(S.th,lerp(S.th,-.22,dt*2.5));helpText('STALL! Add power, nose down',.3)}
    const boost=input.boost?1.35:1;
    S.v+=(S.thr*P.thr*(input.boost?1.9:1)-P.thr*(S.v/P.vmax)**2*drag-G*Math.sin(S.th)*.6-Math.abs(S.ph)*.8)*dt;S.v=clamp(S.v,stall*.62,P.vmax*boost*1.1);
    S.psi+=Math.sin(S.ph)*.92*rate*Math.min(1,S.v/(stall*1.4))*dt;
    // slow flight sinks; air cushion near the ground softens the flare
    let sink=Math.max(0,refNow()-S.v)*.12+Math.max(0,stall-S.v)*1.3;const agl=S.h-gear-surf;if(agl<9)sink*=.45;
    let vs=S.v*Math.sin(S.th)-sink;
    // landing help: close over a runway or the lake, the plane rounds out by itself
    if(agl<18&&S.v<refNow()+22&&input.pitch>-.6&&Math.abs(S.ph)<.5&&(sea?lake:!!stripAt(S.x,S.y,14))){vs=Math.max(vs,-(1.3+agl*.3));
      // and with the power back it settles, so it cannot float off the end
      if(S.thr<.45&&input.pitch<.5)vs=Math.min(vs,-(1.1+agl*.1))}
    S.vs=lerp(S.vs,vs,Math.min(1,dt*7));
    S.x+=(Math.sin(S.psi)*S.v*Math.cos(S.th)+wind[0])*dt;S.y+=(Math.cos(S.psi)*S.v*Math.cos(S.th)+wind[1])*dt;S.h+=S.vs*dt;
    if(gust){const k=gust*Math.min(1,agl/60);S.h+=Math.sin(S.time*2.3)*Math.sin(S.time*.9)*4*k*dt;S.ph+=Math.sin(S.time*1.7+2)*Math.sin(S.time*.6)*.35*k*dt}
    if(mi===6||mi===10){const rough=Math.max(0,Math.abs(S.ph)-.85)*30+Math.max(0,Math.abs(S.vs)-18)*2;S.comfort=Math.max(0,S.comfort-rough*(P.calm?.4:1)*dt);if(rough>1)once('rough','Dr. Nora Bennett','Easy! My patient feels every bit of that.')}
    const ns=surfaceH(S.x,S.y);
    if(S.h-gear<=ns){if(!touchdown(ns,gear,sea))return}
    else if(hitsThing())return;
  }
  // rings
  const R=RINGS[mi];
  const dist=k=>Math.hypot(S.x-R[k][0],S.y-R[k][1],S.h-R[k][2]);
  if(S.ring<R.length){if(dist(S.ring)<70){S.got++;S.ring++;tone(660,990,.18,.12);if(S.ring===R.length)say('Grandma Rose',mi===7&&S.hits<DROPS?'All markers done. Now fight that fire, dear.':'All markers done, dear. Follow the white squares down.')}
    else if(S.ring+1<R.length&&dist(S.ring+1)<70){S.missed++;S.got++;S.ring+=2;helpText('Missed one ring',1.5);tone(200,140,.2,.1)}}
  jobs(dt);
  if(mi===7){const low=S.h-gear-60<5&&lake;if(low&&S.v>18&&!S.water){S.dry+=dt;if(S.dry>.7){S.water=true;S.dry=0;say('Ranger Maya Stone','Tank full. Off to the pines!');tone(200,600,.5,.12)}}
    if(input.drop&&S.water&&!S.ground){S.water=false;for(let k=0;k<26;k++){const w=mesh(new THREE.SphereGeometry(2.4,6,5),new THREE.MeshBasicMaterial({color:0x8fd6ff,transparent:true,opacity:.85}),S.x+(Math.random()-.5)*14,S.y+(Math.random()-.5)*14,S.h-4-Math.random()*8);waterFx.push({m:w,vx:Math.sin(S.psi)*S.v*.6+(Math.random()-.5)*12,vy:Math.cos(S.psi)*S.v*.6+(Math.random()-.5)*12,vh:-6,k})}tone(500,120,.7,.14)}}
  input.drop=false;
  updateDrops(dt);
  for(let i=waterFx.length-1;i>=0;i--){const w=waterFx[i];w.vh-=22*dt;w.m.position.x+=w.vx*dt;w.m.position.z-=w.vy*dt;w.m.position.y+=w.vh*dt;const x=w.m.position.x,y=-w.m.position.z;
    if(w.m.position.y<=height(x,y)+14){if(w.k===0){if(Math.hypot(x-FIRE[0],y-FIRE[1])<200){S.hits++;say('Ranger Maya Stone',S.hits>=DROPS?'The fire is out! Bring her home to the lake.':`Good hit! ${DROPS-S.hits} more.`);fireGroup.children.forEach((c,n)=>{if(n%DROPS===S.hits-1||S.hits>=DROPS)c.visible=false})}else say('Ranger Maya Stone','Missed the fire. Fill up and try again.')}scene.remove(w.m);waterFx.splice(i,1)}}
  if(S.x<-400||S.y<-400||S.x>SIZE+400||S.y>SIZE+400){helpText('Leaving the valley. Turn back!',.3);if(S.x<-1500||S.y<-1500||S.x>SIZE+1500||S.y>SIZE+1500)return crash('Lost outside the valley.')}
  if(!S.ground&&S.h>1300)S.h=1300;
  // finished?
  if(mi!==FREE&&S.ground&&S.flown&&S.v<1.5){const l=landing(mi),on=l.s.id==='LAK'?onLake(S.x,S.y):segDist(S.x,S.y,l.from,l.to)[0]<l.s.w/2+16;
    const need=Math.ceil(R.length*.6);
    if(on){if(!taskDone()&&mi!==7)helpText('The job is not finished yet. Take off again',.4);else if(mi===7&&S.hits<DROPS)helpText(`The fire is still burning (${S.hits}/${DROPS}). Fill up and go!`,.4);else if(S.got-S.missed<need)helpText(`Pass at least ${need} rings, then land here`,.4);else finish()}
    else helpText(`Now fly to ${l.s.name}`,.4)}
}
const input={pitch:0,roll:0,thr:0,brake:false,boost:false,drop:false};
const ringGroup=new THREE.Group(),fireGroup=new THREE.Group(),waterFx=[];scene.add(ringGroup,fireGroup);
const strip=id=>STRIPS.find(s=>s.id===id);
function landing(i){const s=strip(MISSIONS[i].to),from=LAND[i]==='a'?s.a:s.b,to=LAND[i]==='a'?s.b:s.a,h0=LAND[i]==='a'?s.ha:s.hb,h1=LAND[i]==='a'?s.hb:s.ha,len=Math.hypot(to[0]-from[0],to[1]-from[1]);
  return{s,from,to,h0,h1,len,ux:(to[0]-from[0])/len,uy:(to[1]-from[1])/len}}
const glidePath=i=>(i===5||i===9?6:4.5)*DEG;
function weather(i){const night=i===8,storm=i===9,tint=night?0x0b1430:storm?0x6d7884:i===2?0xf3c9a0:i===7?0xc7b7a4:0xd8e3dc;
  scene.background.set(tint);scene.fog.color.set(tint);if(skyMat){skyMat.uniforms.low.value.set(tint);skyMat.uniforms.top.value.set(night?0x02040f:storm?0x3f4a57:i===2?0x7ea3d6:i===7?0x9aa8bc:0x86b4d6);skyMat.uniforms.sunc.value.set(night?0x334466:storm?0x222222:0xffe2a8)}scene.fog.near=storm?350:1900;scene.fog.far=storm?3000:night?6500:11000;
  hemi.intensity=night?.28:storm?1:1.5;sun.intensity=night?.16:storm?.6:1.6;sun.color.set(night?0x8aa8ff:i===2?0xffd0a0:0xfff2d6);
  lampGroup.visible=night;for(const m of nightMats)m.emissiveIntensity=night?1:0;cloudMat.color.set(storm?0x8b939c:night?0x39415c:0xffffff);cloudMat.emissive.set(night?0x0a0f20:storm?0x333a42:0x555f6a)}
/* ---------- cockpit: buttons, instruments and the coach that says what to press next ---------- */
const CTRL=[
 ['start','I','START','Engine'],['park','B','PARK','Brake'],['takeoff','T','TAKE','Off'],['flaps','F','FLAPS',''],['gear','G','GEAR',''],['brake',' ','BRAKE','Space'],
 ['lights','L','LIGHTS',''],['auto','H','AUTO','Pilot'],['act','E','DROP',''],['boost','shift','BOOST','Shift'],['cam','C','VIEW','']];
const TASK={7:'fire',11:'jump',12:'spray',13:'rescue',14:'glide'};
const ZONES={11:[[2600,1500]],12:[[1750,520],[2500,450],[2250,1150],[1300,1050]]},SPOTS=[[1250,2900],[3000,3550],[350,1350],[2650,2250]];
const retract=()=>!!(P.jet||P===FLEET[4]||P===FLEET[3]);
const agl=()=>S.h-GEAR(pid)-surfaceH(S.x,S.y);
const stallNow=()=>P.stall*(1-.09*S.flaps),refNow=()=>stallNow()*1.65,vrNow=()=>P.vr*(1-.07*S.flaps);
const taskDone=()=>{const k=TASK[mi];return !k||k==='glide'||(k==='fire'?S.hits>=DROPS:k==='jump'?S.zdone>=1:k==='spray'?S.zdone>=ZONES[12].length:S.zdone>=1)};
function act(id){if(state!=='run'||!S)return;const beep=(f=520)=>tone(f,f*1.25,.07,.05,'square');
  if(id==='start'){if(mi===14&&!S.practice)return say('Capt. Helen Carter','The engine is dead. Glide her home.');if(!S.ground&&S.engine)return helpText('Not while flying',1.5);S.engine=!S.engine;if(S.engine){S.spool=0;tone(40,120,1.4,.2,'sawtooth')}beep()}
  else if(id==='park'){if(!S.ground)return helpText('The parking brake is for the ground',1.5);if(!S.park&&S.v>3)return helpText('Stop first, then set the parking brake',1.5);S.park=!S.park;beep(S.park?320:640)}
  else if(id==='takeoff'){if(!S.ground)return;if(!S.engine)return helpText('Start the engine first',1.5);if(S.v<vrNow()*.95)return helpText(`Too slow. Lift off at ${Math.round(vrNow()*3.6)} km/h`,1.5);S.rotate=true;beep(700)}
  else if(id==='flaps'){S.flaps=(S.flaps+1)%3;tone(200,260,.3,.07,'sawtooth')}
  else if(id==='gear'){if(!retract())return helpText('This plane has fixed wheels',1.5);if(S.ground)return helpText('The wheels stay down on the ground',1.5);S.gear=!S.gear;tone(160,90,.5,.1,'sawtooth')}
  else if(id==='lights'){S.lights=!S.lights;beep()}
  else if(id==='auto'){if(S.ground||agl()<40)return helpText('Autopilot needs some height first',1.5);S.ap=!S.ap;S.apAlt=S.h;beep(S.ap?760:380)}
  else if(id==='act'){input.drop=true}
  else if(id==='cam')view=(view+1)%3}
/* the one thing to do now */
function nextAction(){if(!S)return null;const l=landing(mi),a=agl(),along=(l.from[0]-S.x)*l.ux+(l.from[1]-S.y)*l.uy,dist=Math.hypot(l.from[0]-S.x,l.from[1]-S.y),ringsDone=S.ring>=RINGS[mi].length;
  const near=S.flown&&ringsDone&&taskDone()&&mi!==FREE&&dist<1600||mi===14&&dist<1600||S.practice;
  if(S.ground&&!S.flown){if(!S.engine)return['start','Start the engine'];if(S.park)return['park','Release the parking brake'];if(S.thr<.9)return['thr','Push the power lever all the way up'];if(S.v>=vrNow())return['takeoff','Take off now! Press T or ↑'];return['thr',`Hold it straight. Lift off at ${Math.round(vrNow()*3.6)} km/h`]}
  if(S.ground){if(S.v>2){if(S.thr>.1)return['thr','Power to zero'];return['brake','Hold the brake']}if(mi===FREE&&!S.park)return['park','Set the parking brake'];return null}
  if(a<45&&S.v<stallNow()*1.12)return['thr','Stall warning: add power, nose down'];
  if(retract()&&S.gear&&a>30&&!near&&S.vs>-2&&dist>900)return['gear','Wheels up'];
  if(S.flaps&&a>60&&!near&&S.v>refNow()+10)return['flaps','Flaps up'];
  if(near){if(mi===14&&!S.practice){if(S.v<refNow()-6)return['stick','Nose down to keep your speed']}else if(S.v>refNow()+12&&S.thr>.35)return['thr','Reduce power'];
    if(retract()&&!S.gear)return['gear','Wheels DOWN before landing'];if(S.flaps<2&&S.v<refNow()+28)return['flaps','Add flaps to fly slower'];if(a<14)return['stick','Flare: nose up a little'];return null}
  const k=TASK[mi];
  if(k==='fire'&&S.water&&Math.hypot(S.x-FIRE[0],S.y-FIRE[1])<320)return['act','Drop the water NOW'];
  if(k==='jump'&&!S.zdone&&Math.hypot(S.x-ZONES[11][0][0],S.y-ZONES[11][0][1])<220){return a>=340?['act','Jumpers GO! Press E']:['stick','Climb above 350 m first']}
  if(k==='spray'&&zoneAt()>=0)return a<70?['act','Spray now! Press E']:['stick','Go lower, under 70 m'];
  if(k==='rescue'&&S.found&&!S.zdone&&Math.hypot(S.x-S.sar[0],S.y-S.sar[1])<200)return a<110?['act','Drop the life raft']:['stick','Go lower to drop'];
  return null}
const zoneAt=()=>ZONES[12].findIndex((z,i)=>!S.zmask[i]&&Math.hypot(S.x-z[0],S.y-z[1])<130);
function panel(){const bar=$('panel');bar.innerHTML='';for(const[id,key,a,b]of CTRL){const e=document.createElement('button');e.dataset.c=id;e.innerHTML=`<i></i><b>${a}</b><small>${b}</small><kbd>${key===' '?'␣':key==='shift'?'⇧':key}</kbd>`;bar.append(e);
    if(id==='brake'||id==='boost'){const on=()=>{audio();touch[id]=true},off=()=>touch[id]=false;e.addEventListener('pointerdown',on);for(const n of['pointerup','pointerleave','pointercancel'])e.addEventListener(n,off)}else e.addEventListener('click',()=>{audio();act(id);e.blur()})}}
function panelState(){const on={start:S.engine,park:S.park,takeoff:false,flaps:S.flaps>0,gear:S.gear,brake:input.brake,lights:S.lights,auto:S.ap,act:TASK[mi]==='fire'&&S.water,boost:input.boost,cam:view>0},k=TASK[mi];
  const next=nextAction();let tipEl=null;
  for(const e of $('panel').children){const id=e.dataset.c;e.classList.toggle('on',!!on[id]);const hot=next&&next[0]===id;e.classList.toggle('hot',hot);if(hot)tipEl=e;
    if(id==='act'){e.style.display=k&&k!=='glide'?'':'none';e.children[1].textContent={fire:'DROP',jump:'JUMP',spray:'SPRAY',rescue:'RAFT'}[k]||'DROP';e.children[2].textContent=k==='fire'?(S.water?'water':'empty'):''}
    if(id==='flaps')e.children[2].textContent=['up','half','full'][S.flaps];
    if(id==='gear'){e.classList.toggle('off',!retract());e.children[2].textContent=retract()?(S.gear?'down':'UP'):'fixed'}
    if(id==='takeoff')e.classList.toggle('off',!S.ground)}
  $('thr').classList.toggle('hot',!!next&&next[0]==='thr');$('stick').classList.toggle('hot',!!next&&next[0]==='stick');
  if(next&&next[0]==='thr')tipEl=$('thr');if(next&&next[0]==='stick')tipEl=$('stick');
  const tip=$('tip');if(!next){tip.style.display='none';return}tip.textContent=next[1];tip.style.display='block';
  const r=(tipEl||$('panel')).getBoundingClientRect(),w=tip.offsetWidth,cx=clamp(r.left+r.width/2,w/2+6,innerWidth-w/2-6);tip.style.left=(cx-w/2)+'px';tip.style.top=(r.top-tip.offsetHeight-12)+'px';tip.style.setProperty('--ax',(r.left+r.width/2-(cx-w/2))+'px')}
/* round instruments */
function dials(){const c=$('dials'),small=innerWidth<620||innerHeight<520,D=small?62:88,n=4,d=Math.min(devicePixelRatio||1,2);
  if(c.width!==D*n*d){c.width=D*n*d;c.height=D*d;c.style.width=D*n+'px';c.style.height=D+'px'}const g=c.getContext('2d');g.setTransform(d*D/100,0,0,d*D/100,0,0);g.clearRect(0,0,400,100);g.textAlign='center';g.textBaseline='middle';
  const face=(cx,title)=>{g.fillStyle='#2b3440';g.beginPath();g.arc(cx,50,49,0,TAU);g.fill();g.fillStyle='#0d131b';g.beginPath();g.arc(cx,50,44,0,TAU);g.fill();g.fillStyle='#9fb2c4';g.font='800 8px system-ui';g.fillText(title,cx,68)};
  const needle=(cx,a,col='#fff',len=34)=>{g.strokeStyle=col;g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(cx,50);g.lineTo(cx+Math.sin(a)*len,50-Math.cos(a)*len);g.stroke();g.fillStyle='#ccc';g.beginPath();g.arc(cx,50,4,0,TAU);g.fill()};
  const scale=(cx,max,step,a0,a1,label)=>{g.fillStyle='#fff';g.font='700 8px system-ui';for(let v=0;v<=max;v+=step){const a=a0+(a1-a0)*v/max;g.fillText(label(v),cx+Math.sin(a)*34,50-Math.cos(a)*34)}};
  const vmax=P.jet?800:600,kmh=S.v*3.6,sa=v=>-2.4+4.8*clamp(v/vmax,0,1);face(50,'KM/H');
  const arc=(a,b,col)=>{g.strokeStyle=col;g.lineWidth=4;g.beginPath();g.arc(50,50,42,sa(a)-Math.PI/2,sa(b)-Math.PI/2);g.stroke()};arc(0,stallNow()*3.6,'#e5533d');arc(stallNow()*3.6,refNow()*3.6+40,'#7be08a');
  scale(50,vmax,P.jet?200:100,-2.4,2.4,v=>v/100);needle(50,sa(kmh));g.fillStyle='#ffc53d';g.font='900 13px system-ui';g.fillText(Math.round(kmh),50,80);
  // attitude: sky over ground, tilting with the plane
  face(150,'');g.save();g.beginPath();g.arc(150,50,42,0,TAU);g.clip();g.translate(150,50);g.rotate(-S.ph);const off=S.th*90;g.fillStyle='#4f9ad6';g.fillRect(-80,-120+off,160,120);g.fillStyle='#8a6238';g.fillRect(-80,off,160,120);g.strokeStyle='#fff';g.lineWidth=1.5;for(const p of[-20,-10,0,10,20]){const y=off+p*1.6,w=p?11:42;g.beginPath();g.moveTo(-w,y);g.lineTo(w,y);g.stroke()}g.restore();
  g.strokeStyle='#ffc53d';g.lineWidth=3.5;g.beginPath();g.moveTo(122,50);g.lineTo(138,50);g.lineTo(150,57);g.lineTo(162,50);g.lineTo(178,50);g.stroke();
  const alt=Math.max(0,agl());face(250,'HEIGHT m');scale(250,9,1,0,TAU*.9,v=>v);needle(250,(alt%1000)/1000*TAU,'#fff',36);g.fillStyle=alt<30&&!S.ground&&S.vs<-7?'#ff6b55':'#ffc53d';g.font='900 13px system-ui';g.fillText(Math.round(alt),250,80);
  face(350,'CLIMB m/s');g.fillStyle='#fff';g.font='700 8px system-ui';for(const v of[-20,-10,0,10,20]){const a=-Math.PI/2+v/20*2.4;g.fillText(Math.abs(v),350+Math.sin(a)*34,50-Math.cos(a)*34)}needle(350,-Math.PI/2+clamp(S.vs,-20,20)/20*2.4);g.fillStyle='#ffc53d';g.font='900 13px system-ui';g.fillText((S.vs>0?'+':'')+S.vs.toFixed(0),368,50)}
/* zone markers and the things that get dropped */
const markGroup=new THREE.Group(),drops=[];scene.add(markGroup);
function marks(i){markGroup.clear();for(const d of drops)scene.remove(d.m);drops.length=0;
  const ring=(x,y,r,col)=>{const h=height(x,y),m=mesh(new THREE.TorusGeometry(r,3,6,40),new THREE.MeshBasicMaterial({color:col}),x,y,h+3,markGroup);m.rotation.x=Math.PI/2;const beam=mesh(new THREE.CylinderGeometry(3,3,240,8,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.3,depthWrite:false}),x,y,h+120,markGroup);m.userData.beam=beam;return m};
  if(i===11){ring(...ZONES[11][0],60,0xff7a1a);ring(...ZONES[11][0],28,0xffffff)}
  if(i===12)ZONES[12].forEach(z=>{const r=ring(...z,80,0xffe14a);const f=mesh(new THREE.PlaneGeometry(170,120),new THREE.MeshLambertMaterial({color:0xd9b53a}),z[0],z[1],height(...z)+1.2,markGroup);f.rotation.x=-Math.PI/2;r.userData.field=f})
  if(i===13){const[x,y]=S.sar,h=height(x,y);mesh(new THREE.BoxGeometry(3,7,3),L(0xff5a1f),x,y,h+4,markGroup);for(let k=0;k<9;k++){const p=mesh(new THREE.IcosahedronGeometry(5+k*1.6,0),new THREE.MeshBasicMaterial({color:0xe8382a,transparent:true,opacity:.75-k*.06}),x,y,h+10+k*11,markGroup);p.userData.puff=h}}}
function spawn(geo,col,x,y,h,o){const m=mesh(geo,new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}),x,y,h);drops.push({m,...o});return m}
function jobs(){const k=TASK[mi];if(!k||S.practice)return;const a=agl(),fx=Math.sin(S.psi),fy=Math.cos(S.psi);
  if(k==='rescue'&&!S.found&&Math.hypot(S.x-S.sar[0],S.y-S.sar[1])<420){S.found=true;say('Ranger Maya Stone','There! Red smoke. Come round low and drop the raft.');tone(700,1100,.4,.12)}
  if(!input.drop||S.ground)return;
  if(k==='jump'&&!S.zdone){const d=Math.hypot(S.x-ZONES[11][0][0],S.y-ZONES[11][0][1]);if(a<340)return helpText('Too low to jump. Climb above 350 m',2);if(d>260)return helpText('Get over the orange target first',2);S.zdone=1;say('Ruby "Spanner" Brooks','Chutes are open! Head home.');tone(500,900,.4,.12);
    for(let n=0;n<4;n++){const c=['#e5533d','#ffc53d','#2b6fd6','#2fbf8f'][n],m=spawn(new THREE.SphereGeometry(7,14,8,0,TAU,0,Math.PI/2),c,S.x-fx*n*16,S.y-fy*n*16,S.h-5,{vh:-14,vx:fx*4,vy:fy*4,keep:true});const j=new THREE.Mesh(new THREE.BoxGeometry(1.6,3.4,1.2),L('#26303a'));j.position.y=-9;m.add(j)}}
  if(k==='spray'){const z=zoneAt();for(let n=0;n<14;n++)spawn(new THREE.IcosahedronGeometry(2.6,0),0xf4fbff,S.x-fx*n*5+(Math.random()-.5)*16,S.y-fy*n*5+(Math.random()-.5)*16,S.h-3,{vh:-9,vx:0,vy:0});tone(900,300,.5,.05,'sawtooth');
    if(z<0)return helpText('Not over a field yet',1.5);if(a>70)return helpText('Too high. Spray from under 70 m',2);S.zmask[z]=true;S.zdone++;const r=markGroup.children.filter(c=>c.userData.field)[z];r.userData.field.material.color.set(0x57a83a);r.visible=r.userData.beam.visible=false;say('Walter "Pops" Hayes',S.zdone>=4?'All four done. Land at the farm strip.':`Lovely. ${4-S.zdone} to go.`)}
  if(k==='rescue'&&!S.zdone){const d=Math.hypot(S.x-S.sar[0],S.y-S.sar[1]);spawn(new THREE.BoxGeometry(5,3,7),0xff8c2b,S.x,S.y,S.h-3,{vh:-8,vx:fx*S.v*.5,vy:fy*S.v*.5,keep:true});
    if(d<170&&a<110){S.zdone=1;say('Ranger Maya Stone','Raft landed, the hiker is waving. Come home!');tone(600,900,.4,.12)}else helpText('Missed. Come round again, closer and lower',2)}}
function updateDrops(dt){for(let i=drops.length-1;i>=0;i--){const d=drops[i],p=d.m.position,g=height(p.x,-p.z)+2;if(d.done)continue;d.vh-=(d.keep?0:6)*dt;p.x+=d.vx*dt;p.z-=d.vy*dt;p.y+=d.vh*dt;if(p.y<=g){p.y=g;if(d.keep)d.done=true;else{scene.remove(d.m);drops.splice(i,1)}}}}
function touchdown(ns,gear,sea){const lake=onLake(S.x,S.y),st=stripAt(S.x,S.y,10),vs=-S.vs;
  if(retract()&&!S.gear)return crash('Belly landing! Lower the wheels with G before touching down.'),false;
  if(sea){if(!lake&&!st)return crash(water(S.x,S.y)?'Too rough there. Use Mirror Lake.':'The seaplane can only land on water.'),false}
  else{if(water(S.x,S.y)&&!st)return crash('Splash! Wheels and water do not mix.'),false;if(!st)return crash(S.h-gear>height(S.x,S.y)+200?'You flew into the mountain.':'That was not a runway.'),false}
  if(vs>9*P.soft)return crash(`Too hard: you came down at ${vs.toFixed(1)} m/s. Flare sooner.`),false;
  if(Math.abs(S.ph)>.5)return crash('A wing hit first. Level out before touching down.'),false;
  S.h=ns+gear;S.ground=true;S.th=0;S.offT=0;
  if(vs>5.5*P.soft){S.ground=false;S.vs=vs*.35;S.h+=.7;S.th=.05;helpText('Bounce! Hold it steady',1.6);tone(140,60,.25,.25);S.comfort-=20;return true}
  S.land={vs,off:st?segDist(S.x,S.y,st.a,st.b)[0]:0};S.vs=0;tone(120,60,.18,.2);if(vs>4)S.comfort-=12;
  helpText(vs<1.8?'Butter! Perfect touchdown':vs<3.6?'Nice landing':'Firm… but you are down',2);
  if(P.paved&&st&&st.id!=='SHB')return crash('The jet needs a paved runway. Land at Central Airport.'),false;
  if(S.v>25)once('brake','Sam "Bolts"','Power off and brake, brake!');
  return true}
function hitsThing(){const x=S.x,y=S.y,h=S.h-1.5;
  for(const b of BUILD)if(Math.abs(x-b.x)<b.w*.41+5&&Math.abs(y-b.y)<b.d*.41+5&&h<height(b.x,b.y)+b.h){crash('You clipped a building.');return true}
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of GRID.get(key(x+i*CELL,y+j*CELL))||[])if(Math.abs(x-t.x)<t.r*.6+1&&Math.abs(y-t.y)<t.r*.6+1&&h<height(t.x,t.y)+t.r*1.7){crash('Into the trees!');return true}
  if(Math.hypot(x-2050,y-840)<12&&h<74){crash('Grandma Rose ducked. You hit the tower.');return true}
  for(const[tx,ty]of TURBINES)if(Math.hypot(x-tx,y-ty)<26&&h<height(tx,ty)+115){crash('The wind turbine won that one.');return true}
  if(Math.hypot(x-4550,y-4480)<8&&h<height(4550,4480)+60){crash('You hit the radio mast.');return true}
  return false}
function crash(why){if(state!=='run')return;S.crash=why;state='over';tone(160,30,.9,.4,'sawtooth');
  $('end').innerHTML=`<h2>Bump!</h2><p>${why}</p><div class="row"><button class="big" data-a="retry">Try again</button><button data-a="practice">Practise just the landing</button><button data-a="menu">All missions</button></div>`;show('end')}
const stars=()=>{const R=RINGS[mi].length,l=S.land||{vs:9};let n=1;if(S.missed===0&&S.got>=R)n++;if(l.vs<3.6*P.soft&&((mi!==6&&mi!==10)||S.comfort>=60))n++;return n};
const stored=()=>{try{return JSON.parse(localStorage.getItem('falconvalley'))||{}}catch(e){return{}}};
function finish(){state='over';S.done=true;const n=stars(),best=stored();[523,659,784,1046].forEach((f,i)=>tone(f,f,.25,.14,'triangle',i*.12));
  if(!S.practice&&!(best[mi]>=n)){best[mi]=n;try{localStorage.setItem('falconvalley',JSON.stringify(best))}catch(e){}}
  const l=S.land||{vs:0};$('end').innerHTML=`${PILOTS[MISSIONS[mi].p].svg.replace('<svg','<svg style="width:96px;height:96px;border-radius:14px"')}<h2>${S.practice?'Good practice!':'Mission complete '+'★'.repeat(n)+'☆'.repeat(3-n)}</h2>
   <p>Touchdown ${l.vs.toFixed(1)} m/s · rings ${S.got-S.missed}/${RINGS[mi].length} · time ${Math.round(S.time)} s${(mi===6||mi===10)?` · comfort ${Math.round(S.comfort)}%`:''}</p>
   <div class="row">${mi<FREE-1&&!S.practice?'<button class="big" data-a="next">Next mission</button>':''}<button class="${mi===FREE-1||S.practice?'big':''}" data-a="retry">${S.practice?'Fly the full mission':'Fly it again'}</button><button data-a="menu">All missions</button></div>`;show('end')}
function show(id){$(id).style.display='flex';document.body.classList.remove('run');engine(0,0)}

/* =================== DRAWING =================== */
let camPos=null,camPsi=0,camTh=0,tSim=0;

function render(dt=1/60){tSim+=dt;for(const h of spinners)h.rotation.x=tSim*1.6;if(sky)sky.position.set(cam.position.x,0,cam.position.z);if(rippleT)rippleT.offset.y=-tSim*.5;
  for(const o of movers){o.d=(o.d+o.v*dt+o.total)%o.total;let d=o.d,i=0;while(d>o.len[i])d-=o.len[i++];const a=o.c[i],b=o.c[i+1],t=d/o.len[i],ux=(b.x-a.x)/o.len[i],uy=(b.y-a.y)/o.len[i],side=o.v>0?5:-5,x=lerp(a.x,b.x,t)+uy*side,y=lerp(a.y,b.y,t)-ux*side;o.m.position.set(x,height(x,y)+.2,-y);o.m.rotation.y=Math.atan2(-ux,uy)+(o.v<0?Math.PI:0)}
  for(const q of birds){const a=tSim*q.s+q.o,f=Math.sin(tSim*7+q.o*9)*.5;q.g.position.copy(V3(q.cx+Math.cos(a)*q.rad,q.cy+Math.sin(a)*q.rad,q.h));q.g.rotation.y=a;q.a.rotation.z=f;q.b.rotation.z=-f}
  if(S&&plane){const m=MISSIONS[mi],fx=Math.sin(S.psi),fy=Math.cos(S.psi);
    plane.position.set(S.x,S.h,-S.y);plane.rotation.set(0,0,0);plane.rotateY(-S.psi);plane.rotateX(S.th);plane.rotateZ(-S.ph);
    for(const p of plane.userData.props)p.rotation.z+=dt*(8+S.thr*60)*S.spool;
    lamp.visible=S.lights;lamp.position.set(S.x+fx*9,S.h,-(S.y+fy*9));papi(dt);
    if(retract())plane.userData.gearGroup.visible=S.gear;
    const surf=surfaceH(S.x,S.y),agl=S.h-surf;shadow.position.set(S.x,surf+.9,-S.y);shadow.scale.setScalar(clamp(6-agl/60,2,6)*(P.jet?1.5:1));shadow.material.opacity=clamp(.42-agl/500,.08,.42);
    camPsi+=Math.atan2(Math.sin(S.psi-camPsi),Math.cos(S.psi-camPsi))*Math.min(1,dt*5);camTh=lerp(camTh,S.th,Math.min(1,dt*4));
    const fast=clamp((S.v-30)/110,0,1),cx=Math.sin(camPsi),cy=Math.cos(camPsi);
    if(view===1){plane.visible=false;cam.position.copy(V3(S.x+fx*(P.jet?11:.6),S.y+fy*(P.jet?11:.6),S.h+2.4));cam.up.set(0,1,0);cam.lookAt(V3(S.x+fx*60,S.y+fy*60,S.h+2.4+Math.sin(S.th)*60-2));cam.rotateZ(-S.ph*.75)}
    else{plane.visible=true;const big=P.jet?1.45:1,back=(view===2?55:17+fast*3)*big,up=(view===2?20:5)*big,px=S.x-cx*back,py=S.y-cy*back;cam.position.copy(V3(px,py,Math.max(S.h+up-Math.sin(camTh)*back*.6,surfaceH(px,py)+3)));cam.up.set(0,1,0);cam.lookAt(V3(S.x+cx*24,S.y+cy*24,S.h+1.5+Math.sin(camTh)*12));cam.rotateZ(-S.ph*.22)}
    const fov=(cam.aspect<1?76:60)+fast*8+(input.boost?5:0);if(Math.abs(cam.fov-fov)>.05){cam.fov=lerp(cam.fov,fov,Math.min(1,dt*4));cam.updateProjectionMatrix()}
    const R=RINGS[mi];ringGroup.children.forEach((r,k)=>{if(r.userData.gate){r.visible=S.flown&&S.ring>=R.length&&!S.ground&&(mi!==7||S.hits>=DROPS);return}r.visible=k>=S.ring&&k<S.ring+3;r.material.opacity=k===S.ring?1:.3;const s=k===S.ring?1+Math.sin(tSim*5)*.05:1;r.scale.setScalar(s)});
    fireGroup.children.forEach((c,n)=>{if(c.userData.smoke!==undefined){c.position.y+=dt*16;if(c.position.y>c.userData.smoke+230)c.position.y=c.userData.smoke+60}else c.scale.y=1+Math.sin(tSim*11+n)*.18});
  }else{const a=tSim*.04;cam.position.set(2500+Math.sin(a)*2600,1150,-2500+Math.cos(a)*2600);cam.lookAt(2500,0,-2500);for(const id of[shadow])id.scale.setScalar(0)}
  // trees far away are too small to see, so their tiles are not drawn
  const reach=(coarse?1500:2200)+Math.max(0,cam.position.y-200)*2;for(const m of treeTiles){const c=m.boundingSphere;m.visible=!S||Math.hypot(c.center.x-cam.position.x,c.center.z-cam.position.z)-c.radius<reach}
  renderer.render(scene,cam)}
let hudT=0;
function hud(force){if(!S)return;const m=MISSIONS[mi],gear=GEAR(pid),agl=Math.max(0,S.h-gear-surfaceH(S.x,S.y)),kmh=Math.round(S.v*3.6),R=RINGS[mi];
  const chip=(l,v,c='')=>`<span class="chip ${c}">${l} <b>${v}</b></span>`;
  $('gauges').innerHTML=chip('Power',Math.round(S.thr*100)+'%')+(mi===7?chip('Water',S.water?'FULL':'empty',S.water?'ok':''):'')+(mi===6||mi===10?chip(mi===6?'Patient':'Client',Math.round(S.comfort)+'%',S.comfort<60?'warn':''):'')+(mi===12?chip('Fields',S.zdone+'/4'):'')+(WIND[mi]?chip('Wind',`${Math.round(Math.hypot(...WIND[mi])*3.6)} <i style="display:inline-block;transform:rotate(${Math.atan2(WIND[mi][0],WIND[mi][1])-S.psi}rad)">↑</i>`):'')+(!S.ground&&S.v<stallNow()*1.1?chip('⚠','STALL','warn'):'')+(retract()&&!S.gear&&!S.ground&&agl<40?chip('⚠','GEAR','warn'):'');
  dials();panelState();
  $('goal').innerHTML=mi===FREE?`<b>Free Flight</b> · ${P.n}`:`<b>${m.n}</b> · ${S.ring<R.length?`ring ${S.ring+1}/${R.length}`:mi===7&&S.hits<DROPS?`fire: ${S.hits}/${DROPS} hits`:!taskDone()?{jump:'climb to 350 m over the orange target',spray:`spray the yellow fields (${S.zdone}/4)`,rescue:S.found?'drop the raft by the red smoke':'search for red smoke'}[TASK[mi]]:S.ground&&S.land?'brake to a stop':`land at ${landing(mi).s.name}`}`;
  $('goal').style.top=($('dials').offsetHeight+$('gauges').offsetHeight+16)+'px';$('gauges').style.top=($('dials').offsetHeight+10)+'px';
  // glide helper near the landing runway
  const l=landing(mi),dx=l.from[0]-S.x,dy=l.from[1]-S.y,along=dx*l.ux+dy*l.uy,cross=(S.x-l.from[0])*l.uy-(S.y-l.from[1])*l.ux,head=Math.cos(S.psi-Math.atan2(l.ux,l.uy));
  if(!S.ground&&S.ring>=R.length&&along>-120&&along<1500&&Math.abs(cross)<260&&head>.6){const ideal=l.h0+Math.max(0,along)*Math.tan(glidePath(mi))+gear,err=S.h-ideal,pos=clamp(34-err*1.1,0,68);
    const tip=agl<9?'FLARE: nose up a little':err>22?'Too high':err<-14?'Too low':Math.abs(cross)>25?(cross>0?'Go left':'Go right'):S.v>refNow()+8?'Too fast: cut power':S.v<vref(P)-12?'Too slow':'Looking good';
    $('glide').innerHTML=`<div class="bar"><div class="dot" style="top:${pos}px"></div></div>${tip}`;if(agl<9&&S.vs<-3)helpText('Flare!',.25)}else $('glide').innerHTML='';
  miniMap()}
function miniMap(){const c=$('mini'),g=c.getContext('2d'),W=c.width,k=W/SIZE,X=x=>x*k,Y=y=>W-y*k;g.drawImage(miniBase,0,0,W,W);
  const R=RINGS[mi],l=landing(mi);g.strokeStyle='#fff';g.lineWidth=3;g.setLineDash([8,6]);g.beginPath();g.moveTo(X(S.x),Y(S.y));for(let i=S.ring;i<R.length;i++)g.lineTo(X(R[i][0]),Y(R[i][1]));g.lineTo(X(l.from[0]),Y(l.from[1]));g.stroke();g.setLineDash([]);
  g.strokeStyle='#7be08a';g.lineWidth=9;g.beginPath();g.moveTo(X(l.from[0]),Y(l.from[1]));g.lineTo(X(l.to[0]),Y(l.to[1]));g.stroke();
  if(S.ring<R.length){g.fillStyle='#ffc53d';g.beginPath();g.arc(X(R[S.ring][0]),Y(R[S.ring][1]),9,0,TAU);g.fill()}
  if(mi===7&&S.hits<DROPS){g.fillStyle='#ff5a1f';g.beginPath();g.arc(X(FIRE[0]),Y(FIRE[1]),14,0,TAU);g.fill()}
  g.save();g.translate(clamp(X(S.x),6,W-6),clamp(Y(S.y),6,W-6));g.rotate(S.psi);g.fillStyle='#e5533d';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(0,-15);g.lineTo(10,11);g.lineTo(0,5);g.lineTo(-10,11);g.closePath();g.stroke();g.fill();g.restore()}

/* =================== SOUND =================== */
let ac,eng,engG;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=380;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start()}
function engine(t,v){if(!ac)return;const kind=P.jet?'triangle':'sawtooth';if(eng.type!==kind)eng.type=kind;eng.frequency.setTargetAtTime(!S||!S.engine?20:P.jet?190+t*240+v*1.1:48+t*60+v*.75+(input.boost?30:0),ac.currentTime,.1);engG.gain.setTargetAtTime(muted||state!=='run'||!S||!S.engine?0:.035+t*.05,ac.currentTime,.1)}
function tone(f,to,d,v=.1,type='triangle',when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}

/* =================== MENUS AND CONTROLS =================== */
function menu(){state='menu';S=null;if(plane){scene.remove(plane);plane=null}ringGroup.clear();fireGroup.clear();weather(0);document.body.classList.remove('run');for(const id of['brief','pause','end'])$(id).style.display='none';$('menu').style.display='flex';engine(0,0);
  const best=stored(),sum=Object.values(best).reduce((a,b)=>a+b,0);$('total').textContent=`Pick a mission · ★ ${sum}/${FREE*3}`;
  $('list').replaceChildren(...[FREE,...MISSIONS.keys()].slice(0,MISSIONS.length).map(i=>{const m=MISSIONS[i],b=document.createElement('button');b.className='m';b.innerHTML=`${i===FREE?CREW[0].svg:PILOTS[m.p].svg}<div>${i===FREE?'':i+1+'. '}${m.n}<small>${i===FREE?'Skylark trainer, the whole valley':m.tag+' · '+PILOTS[m.p].n}</small><u>${i===FREE?'✈':'★'.repeat(best[i]||0)+'☆'.repeat(3-(best[i]||0))}</u></div>`;b.onclick=()=>brief(i);return b}))}
function brief(i){audio();const m=MISSIONS[i],p=i===FREE?CREW[0]:PILOTS[m.p];state='brief';mi=i;$('menu').style.display='none';$('end').style.display='none';
  pid=ASSIGN[i];const F=FLEET[pid],pic=planeShots()[pid];
  $('brief').innerHTML=`<div class="head">${p.svg}<div><h2>${i===FREE?'':i+1+'. '}${m.n}</h2><p>${m.goal}</p><p class="keys">${p.n}${i===FREE?'':' · from '+strip(m.from).name+' to '+strip(m.to).name}</p></div></div>
   <div class="mine"><img src="${pic}" alt="${F.n}"><div><small>Your plane for this job</small><strong>${F.n}</strong><span>${F.feat}</span></div></div>
   <p class="keys">Follow the gold tip: it points at the next control. Click the buttons or use the key printed on each.</p>
   <div class="row foot"><button class="big" data-a="go">${i===14?'Start':'To the runway'}</button>${i===FREE||i===14?'':'<button data-a="practice">Practise just the landing</button>'}<button data-a="menu">Back</button></div>`;
  $('brief').style.display='flex';$('brief').scrollTop=0}
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;audio();if(a==='go')begin(mi);else if(a==='retry')begin(mi);else if(a==='practice')begin(mi,true);else if(a==='next')brief(mi+1);else if(a==='menu')menu();else if(a==='resume'){state='run';$('pause').style.display='none';document.body.classList.add('run')}});
function pause(){if(state!=='run')return;state='pause';$('pause').innerHTML='<h2>Paused</h2><div class="row"><button class="big" data-a="resume">Resume</button><button data-a="retry">Restart</button><button data-a="menu">All missions</button></div>';show('pause')}
$('pauseb').onclick=pause;addEventListener('blur',()=>{keys.clear();pause()});
const keys=new Set();
// by key position, so letters still work with other keyboard layouts and with Caps Lock
const keyOf=e=>/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=keyOf(e);if(k.startsWith('arrow')||k===' ')e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='m')muted=!muted;const c=CTRL.find(x=>x[1].toLowerCase()===k);if(c&&!['brake','boost'].includes(c[0]))act(c[0]);if(k==='p'||k==='escape'){if(state==='pause'){state='run';$('pause').style.display='none';document.body.classList.add('run')}else pause()}});
addEventListener('keyup',e=>keys.delete(keyOf(e)));
addEventListener('blur',()=>keys.clear());
const touch={x:0,y:0,brake:false,boost:false,stick:null,thr:null};
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('coarse');
function bindPad(el,fn,end){let id=null;el.addEventListener('pointerdown',e=>{e.preventDefault();audio();id=e.pointerId;el.setPointerCapture(id);fn(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===id)fn(e)});for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>{if(e.pointerId===id){id=null;end&&end()}})}
bindPad($('stick'),e=>{const r=$('stick').getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/(R*.75),y=(e.clientY-r.top-R)/(R*.75);const d=Math.hypot(x,y);if(d>1){x/=d;y/=d}touch.x=x;touch.y=-y;$('knob').style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`},()=>{touch.x=touch.y=0;$('knob').style.transform=''});
bindPad($('thr'),e=>{const r=$('thr').getBoundingClientRect();input.thr=clamp((r.bottom-18-e.clientY)/(r.height-52),0,1)});

function readInput(dt){const k=c=>keys.has(c),dz=v=>Math.abs(v)<.12?0:v;
  input.pitch=(k('arrowup')?1:0)-(k('arrowdown')?1:0)||dz(touch.y);input.roll=(k('arrowright')||k('d')?1:0)-(k('arrowleft')||k('a')?1:0)||dz(touch.x);
  if(k('w'))input.thr=Math.min(1,input.thr+dt*.7);if(k('s'))input.thr=Math.max(0,input.thr-dt*.7);input.brake=k(' ')||touch.brake;input.boost=k('shift')||touch.boost;
  $('thr').style.setProperty('--t',input.thr)}
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:62;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
buildWorld();airport();panel();resize();menu();
let last=performance.now(),slow=0,ratio=Math.min(devicePixelRatio||1,1.25);
function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(!window.HOLD){if(state==='run'){readInput(dt);for(let left=dt;left>1e-4;left-=1/60)step(Math.min(left,1/60));engine(S?S.thr:0,S?S.v:0);if((radioT-=dt)<0)$('radio').classList.remove('on');if(msgT>0&&(msgT-=dt)<=0)$('help').textContent='';if((hudT-=dt)<=0){hudT=.08;hud()}}render(dt);
  // lower the picture resolution if the device cannot keep up
  slow=dt>1/50?slow+dt:Math.max(0,slow-dt);if(slow>1&&ratio>.6){ratio=Math.max(.6,ratio-.2);renderer.setPixelRatio(ratio);resize();slow=0}}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__fv={act,nextAction,ASSIGN,TASK,ZONES,FLEET,vref,get pid(){return pid},renderer,counts:()=>[TREES.length+EXTRA.length],begin,step,render,hud,input,RINGS,landing,glidePath,surfaceH,GEAR,MISSIONS,menu,brief,get S(){return S},get state(){return state},set view(v){view=v}};

/* ---------- portal: its mute button; Esc closes the game from the menus (in flight, Esc pauses) ---------- */
connectPortal((m) => { muted = m; }, () => state === 'menu' || state === 'brief' || state === 'over');
