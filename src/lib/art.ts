// @ts-nocheck
// Flat matchbox-label art for every game, drawn in SVG at build time (viewBox 200 x 150).
// A game picks one in game.json:
// "art": [motif, backdrop, colour], e.g. ["rickshaw", "rays", "teal"].
const I='#1d1a16',R='#d63a22',W='#e3b877',M='#eeb02b',P='#f3ead7',T='#14706b',U='#24459c',K='#e56b8c',L='#3d7d3a';
export const palette={red:R,teal:T,ultra:U,pink:K,leaf:L,must:M,ink:I};
const p=(d,f=P,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
const c=(x,y,r,f=P,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
const r=(x,y,w,h,f=P,rx=2,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${a}/>`;
const l=(d,col=I,w=4)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const wheel=(x,y,s=15)=>c(x,y,s,I)+c(x,y,s*.4,P);
const bird=(x,y,s,f=P)=>`<g transform="translate(${x} ${y}) scale(${s})">`+p('M-30 -4C-18 -28 -6 -22 0 -6C6 -22 18 -28 30 -4C16 -12 8 -6 4 6L0 14L-4 6C-8 -6 -16 -12 -30 -4Z',f)+'</g>';
const star=(x,y,s,f=M)=>p(`M${x} ${y-s}L${x+s*.3} ${y-s*.3}L${x+s} ${y}L${x+s*.3} ${y+s*.3}L${x} ${y+s}L${x-s*.3} ${y+s*.3}L${x-s} ${y}L${x-s*.3} ${y-s*.3}Z`,f);

const motifs={
 chute:()=>p('M50 62C55 12 145 12 150 62C135 52 122 52 112 62C104 52 96 52 88 62C78 52 65 52 50 62Z',M)+l('M50 62L94 108M88 62L98 108M112 62L102 108M150 62L106 108')+c(100,110,9,W)+r(89,118,22,22,R,6),
 blaster:()=>p('M45 62H140L152 55V85L140 80H105L98 112H76L82 82H45Z',P)+r(152,62,18,14,M)+star(176,45,13,R)+c(62,71,6,T),
 scope:()=>c(100,75,54,P)+c(100,75,36,T)+l('M100 8V55M100 95V142M33 75H80M120 75H167',I,6)+c(100,75,6,R),
 splat:()=>p('M100 25c10 0 8 22 20 24s28-14 34-2-20 18-18 28 30 16 22 28-28-8-36 0-2 30-16 28-6-24-18-26-32 16-36 2 24-18 22-30-30-18-18-28 26 8 34 2 0-26 10-26Z',P)+c(100,78,19,R)+c(160,30,9,P)+c(38,122,7,P),
 drone:()=>l('M62 55L138 95M138 55L62 95',I,9)+rep(4,i=>{const x=i%2?145:55,y=i>1?100:50;return `<ellipse cx="${x}" cy="${y}" rx="28" ry="8" fill="${P}"/>`+c(x,y,5,I)})+r(76,58,48,36,R,16)+c(100,76,9,P),
 tank:()=>r(40,92,124,30,I,15)+rep(5,i=>c(57+i*23,107,8,W))+r(52,70,100,26,L,8)+r(72,48,52,26,L,10)+r(120,54,52,10,L)+star(98,62,9),
 cannon:()=>p('M62 92L142 42L158 64L84 112Z',I)+wheel(78,108,28)+l('M58 108H98M78 88V128',P,3)+c(172,34,11,M)+l('M150 46l10-7',I),
 wheat:()=>rep(3,i=>{const x=60+i*40,y=i==1?30:45;return l(`M${x} 135V${y}`,I,5)+rep(4,j=>`<ellipse cx="${x-9}" cy="${y+12+j*15}" rx="7" ry="11" transform="rotate(-35 ${x-9} ${y+12+j*15})" fill="${W}"/><ellipse cx="${x+9}" cy="${y+12+j*15}" rx="7" ry="11" transform="rotate(35 ${x+9} ${y+12+j*15})" fill="${W}"/>`)+`<ellipse cx="${x}" cy="${y}" rx="7" ry="12" fill="${W}"/>`}),
 turret:()=>p('M70 130L80 78H120L130 130Z',W)+r(66,56,68,26,P,3)+r(66,42,16,16)+r(92,42,16,16)+r(118,42,16,16)+r(90,96,20,34,I,10)+l('M100 42V14')+p('M100 14l28 8-28 9Z',R),
 rickshaw:()=>p('M46 100V55C46 30 70 28 100 28H128C148 28 160 60 162 100Z',L)+p('M58 56H92V82H58ZM102 56H134L144 82H102Z',P)+r(42,92,124,18,M,6)+wheel(68,114)+wheel(142,114)+c(162,98,6,P),
 car:()=>p('M35 105V84L62 80L80 54H132L152 80L168 86V105Z',R)+p('M70 80L84 62H104V80ZM113 62H128L140 80H113Z',P)+wheel(65,108)+wheel(140,108)+r(88,30,28,24,P,3)+p('M96 34V50H110',P,'fill="none"'),
 wheel:()=>c(100,75,56,I)+c(100,75,40,P)+c(100,75,14,M)+rep(5,i=>`<path d="M100 61V35" transform="rotate(${i*72} 100 75)" stroke="${I}" stroke-width="10"/>`)+l('M28 128q20-10 42 0M22 112q12-10 14-26',P,6),
 boat:()=>p('M30 92H170L146 120H60Z',R)+p('M70 92L82 66H120L134 92Z',P)+r(96,74,18,12,T)+l('M100 66V34')+p('M100 34l34 10-34 11Z',M)+l('M16 126q14-10 28 0t28 0t28 0t28 0t28 0t28 0',P,6),
 plane:()=>p('M30 80C30 68 50 66 70 66H150C166 66 176 72 176 78S166 90 150 90H70C50 90 30 92 30 80Z',P)+p('M84 68L112 20H130L122 68ZM84 88L112 136H130L122 88Z',R)+p('M32 76L26 44H42L60 68Z',R)+rep(3,i=>c(90+i*20,77,4,U))+p('M150 70q14 2 18 8h-20Z',U),
 tower:()=>p('M84 135L90 62H110L116 135Z',P)+r(72,36,56,28,M,4)+l('M86 36V64M100 36V64M114 36V64M100 36V16')+c(100,14,6,R)+bird(160,48,.8,P)+l('M20 120Q50 70 70 92',P,5),
 heli:()=>l('M42 34H168',I,6)+l('M105 34V52')+p('M66 72C66 56 84 52 104 52C136 52 150 68 148 84C146 98 130 100 112 100H88C74 100 66 90 66 72Z',R)+p('M68 70L24 62V76L70 84Z',R)+c(24,66,13,P)+p('M112 60q26 2 26 22H112Z',P)+l('M84 100v12M126 100v12M72 112H146')+l('M96 112v22',I,2)+r(86,132,20,14,M),
 crane:()=>p('M40 130V40H56V130Z',M)+p('M40 40L160 24V36L56 54Z',M)+l('M40 58l16 16-16 16 16 16-16 16',I,3)+l('M150 36V86')+c(150,100,17,I)+r(96,104,30,28,L)+r(26,130,44,10,I),
 sub:()=>p('M44 86C44 62 70 58 104 58S166 68 166 88S140 118 104 118S44 110 44 86Z',M)+r(84,38,38,24,M,8)+l('M104 38V22h14')+c(80,88,11,P)+c(110,88,11,P)+c(140,88,11,P)+p('M44 86L24 68V108Z',R)+c(172,40,5,P)+c(184,58,3,P),
 balls:()=>[[100,48,R],[82,80,R],[118,80,R],[64,112,I],[100,112,R],[136,112,R]].map(([x,y,f])=>c(x,y,17,f)+c(x-5,y-6,4,P,'stroke="none"')).join('')+l('M178 16L126 46',W,9),
 house:()=>c(158,38,17,M)+r(52,70,86,60,P)+p('M40 74L95 30L150 74Z',R)+r(84,96,22,34,T)+r(60,82,18,18,M)+r(112,82,18,18,M)+p('M162 130V106',I)+c(166,98,18,L)+l('M20 132H184'),
 truck:()=>r(26,44,100,66,R,6)+p('M26 44q50-30 100 0Z',M)+p('M128 62H156L176 86V110H128Z',T)+r(134,68,20,18,P)+c(76,77,19,P)+star(76,77,15,K)+rep(5,i=>c(36+i*20,104,4,M))+wheel(58,114)+wheel(150,114),
 chai:()=>p('M58 66H132V98C132 122 118 134 95 134S58 122 58 98Z',P)+l('M132 76c28 0 28 34 0 34',I,7)+`<ellipse cx="95" cy="66" rx="37" ry="9" fill="${W}"/>`+l('M76 50q-12-12 0-24t0-20M96 50q-12-12 0-24t0-20M116 50q-12-12 0-24t0-20',P,5)+r(62,92,66,13,T,1),
 kite:()=>p('M100 12L152 66L100 122L48 66Z',M)+p('M100 12L100 122L48 66Z',R)+l('M48 66Q100 36 152 66M100 12V122',I,3)+p('M100 122l-14 20h28Z',K)+l('M100 70Q150 110 190 146',P,2),
 roofs:()=>p('M10 150V100H52V150ZM68 150V82H128V150ZM146 150V104H190V150Z',W)+r(78,96,14,18,I)+r(104,96,14,18,I)+c(92,32,9,P)+l('M92 41L98 62L82 76M98 62L116 72L122 86M94 48L72 46M96 50L116 40',P,8)+p('M164 18l18 20-18 18-16-20Z',M),
 blocks:()=>[[52,108,96,R],[62,82,78,M],[72,56,66,T],[96,22,58,P]].map(([x,y,w,f])=>p(`M${x} ${y}h${w}l12-10h-${w}Z`,P)+r(x,y,w,24,f,1)+p(`M${x+w} ${y}l12-10v24l-12 10Z`,I)).join(''),
 floors:()=>[[58,112,M],[62,86,P],[52,60,M],[66,26,P]].map(([x,y,f])=>r(x,y,80,24,f)+rep(3,i=>r(x+12+i*24,y+6,10,12,U,1))).join('')+l('M90 4v18M122 4v18',P,3),
 frog:()=>r(20,112,160,20,I,4)+l('M34 122h20M82 122h20M130 122h20',P,5)+p('M62 96C62 62 80 52 100 52S138 62 138 96C130 112 70 112 62 96Z',M)+c(78,50,15,P)+c(122,50,15,P)+c(78,50,5,I)+c(122,50,5,I)+l('M80 82q20 14 40 0')+l('M66 96l-24 14M134 96l24 14',I,7),
 bricks:()=>rep(12,i=>r(26+(i%4)*38,18+Math.floor(i/4)*22,34,18,[R,P,T][Math.floor(i/4)],2))+c(118,100,11,P)+r(60,122,70,14,I,7)+l('M96 118l14-12',P,3),
 snake:()=>l('M36 118H130V88H60V56H148V34',I,28)+l('M36 118H130V88H60V56H148V34',L,19)+c(148,32,15,L)+c(143,28,3,P)+c(154,28,3,P)+l('M148 16v-10',R)+c(166,112,12,R),
 tiles:()=>[[46,22,P,'2'],[104,22,W,'4'],[46,80,M,'8'],[104,80,I,'16']].map(([x,y,f,n])=>r(x,y,50,50,f,7)+`<text x="${x+25}" y="${y+35}" text-anchor="middle" font-family="TeeliSlab" font-size="28" stroke="none" fill="${f==I?P:I}">${n}</text>`).join(''),
 pump:()=>l('M26 40H90V92H150V132',I,30)+l('M26 40H90V92H150V132',P,20)+r(74,26,32,28,M,4)+l('M106 40h22')+p('M164 46c14 20 22 30 22 40a20 20 0 0 1-40 0c0-10 6-20 18-40Z',U),
 sling:()=>l('M70 140V104L48 62M70 104L92 62',I,18)+l('M70 140V104L48 62M70 104L92 62',W,9)+l('M48 66L28 90L92 66',R,5)+c(30,90,13,I)+c(150,104,26,K)+c(142,96,5,I)+c(160,96,5,I)+l('M140 118q10-10 20 0')+r(122,130,58,10,W),
 bird:()=>bird(92,66,2,P)+c(92,64,3,I)+c(150,104,26,'none',`stroke="${M}" stroke-width="6"`)+l('M150 68v22M150 118v22M114 104h22M164 104h22',M,6),
 flock:()=>bird(66,48,1.3)+bird(142,66,1.1,M)+bird(84,108,1.6)+c(160,26,14,M),
 glider:()=>l('M140 0V42M140 112V150',I,34)+l('M140 0V42M140 112V150',L,24)+bird(72,78,1.9,M)+l('M10 70h24M4 90h30',P,5),
 melon:()=>p('M46 34a62 62 0 0 0 108 0Z',L)+p('M56 38a50 50 0 0 0 88 0Z',R)+c(82,54,4,I)+c(104,66,4,I)+c(122,50,4,I)+p('M52 100H148L134 140H66Z',W)+l('M56 114H144M80 100l6 40M118 100l-6 40',I,3),
 fizz:()=>[[76,66,34],[134,92,26],[140,40,17],[66,120,16]].map(([x,y,s])=>c(x,y,s,P)+l(`M${x-s*.55} ${y-s*.1}q0-${s*.45} ${s*.45}-${s*.5}`,U,4)).join('')+star(108,128,18,I),
 lanes:()=>p('M72 20H128L180 150H20Z',I)+l('M88 20L68 150M112 20L132 150',P,4)+p('M76 138V106L86 92H114L124 106V138Z',M)+p('M88 106L92 98H108L112 106Z',U)+r(78,126,10,8,R)+r(112,126,10,8,R),
 mouth:()=>c(100,72,58,M)+c(78,54,7,I)+c(122,54,7,I)+`<ellipse cx="100" cy="96" rx="24" ry="28" fill="${I}"/><ellipse cx="100" cy="112" rx="15" ry="9" fill="${R}" stroke="none"/>`+r(150,116,30,28,R),
 scissors:()=>l('M68 40L132 108M132 40L68 108',I,17)+l('M68 40L132 108M132 40L68 108',P,8)+c(62,118,17,'none',`stroke="${I}" stroke-width="13"`)+c(138,118,17,'none',`stroke="${I}" stroke-width="13"`)+c(62,118,17,'none',`stroke="${M}" stroke-width="6"`)+c(138,118,17,'none',`stroke="${M}" stroke-width="6"`)+c(100,74,5,I),
 pencil:()=>l('M30 110C40 40 90 40 90 80S140 130 168 60',P,7).replace('stroke-width="7"','stroke-width="7" stroke-dasharray="3 12" stroke-linecap="round"')+p('M112 92L150 30L170 42L132 104L110 116Z',M)+p('M112 92L132 104L110 116Z',W)+p('M150 30l8-13 20 12-8 13Z',K),
 bubbles:()=>[[68,60,32,'1'],[132,54,28,'2'],[104,112,30,'3']].map(([x,y,s,n])=>c(x,y,s,P)+`<text x="${x}" y="${y+11}" text-anchor="middle" font-family="TeeliSlab" font-size="30" stroke="none" fill="${R}">${n}</text>`).join(''),
 cow:()=>p('M58 40Q36 34 34 16Q52 30 66 30ZM142 40q22-6 24-24-18 14-32 14Z',W)+p('M54 48L22 58L52 72ZM146 48l32 10-30 14Z',P)+p('M52 44C60 22 140 22 148 44L136 104H64Z',P)+p('M60 38q22-8 26 14t-24 18Z',I)+l('M70 68q8 6 16 0M114 68q8 6 16 0')+`<ellipse cx="100" cy="108" rx="40" ry="27" fill="${K}"/>`+c(86,108,6,I)+c(114,108,6,I)+`<text x="160" y="124" font-family="TeeliSlab" font-size="24" stroke="none" fill="${I}">z</text><text x="176" y="102" font-family="TeeliSlab" font-size="18" stroke="none" fill="${I}">z</text>`,
 giraffe:()=>p('M80 150L88 66H116L124 150Z',M)+c(100,94,7,W)+c(108,122,9,W)+c(92,140,6,W)+l('M92 34V16M114 34V16')+c(92,14,6,I)+c(114,14,6,I)+p('M76 46C78 26 126 28 130 46L152 64C150 80 128 80 116 68H90C78 68 74 58 76 46Z',M)+c(98,46,5,I)+c(144,66,3,I),
 basket:()=>c(76,34,17,R)+c(124,24,17,M)+l('M76 17l6-10',L,5)+p('M40 82H160L144 136H56Z',W)+l('M62 82C62 36 138 36 138 82',I,7)+l('M46 100H154M52 118H148M74 82l8 54M100 82v54M126 82l-8 54',I,3),
 brush:()=>[R,M,L,U].map((col,i)=>l(`M${24+i*11} 130A${76-i*11} ${76-i*11} 0 0 1 ${176-i*11} 130`,col,11)).join('')+p('M128 62L166 14L182 26L146 76Z',W)+p('M128 62L146 76Q134 96 108 92Q126 82 128 62Z',I),
 toyplane:()=>p('M20 74H180L172 92H28Z',M)+`<ellipse cx="100" cy="84" rx="28" ry="40" fill="${R}"/>`+c(100,68,13,P)+r(64,118,72,12,M,6)+l('M62 40h76',I,6)+c(100,40,7,I)+star(40,30,13,P)+star(168,128,11,P)+star(166,36,8,P),
 apple:()=>p('M100 52C126 34 156 52 152 86S122 140 100 128C78 140 52 120 48 86S74 34 100 52Z',R)+l('M100 52V24',I,6)+p('M102 34q18-24 40-12-18 22-40 12Z',L)+l('M66 76q4-16 18-18',P,6),
 splash:()=>`<ellipse cx="100" cy="122" rx="72" ry="17" fill="${U}"/>`+p('M62 112Q52 86 30 76Q66 70 74 106Q80 62 100 44Q122 66 126 106Q136 70 170 76Q148 88 138 112Z',P)+c(48,48,7,P)+c(152,46,9,P)+c(100,22,6,P),
};
const bg={
 rays:col=>r(0,0,200,150,col,0)+`<g fill="${P}" opacity=".22" stroke="none">`+rep(14,i=>`<path d="M100 75L86 -90H114Z" transform="rotate(${i*25.7} 100 75)"/>`)+'</g>',
 arch:col=>r(0,0,200,150,M===col?R:M,0)+`<path d="M22 150V76a78 66 0 0 1 156 0V150Z" fill="${col}"/>`,
 stripes:col=>r(0,0,200,150,col,0)+`<g fill="${P}" opacity=".2" stroke="none">`+rep(8,i=>`<rect x="${i*28-4}" y="0" width="13" height="150"/>`)+'</g>',
 halftone:col=>r(0,0,200,150,col,0)+`<g fill="${P}" opacity=".3" stroke="none">`+rep(130,i=>{const x=i%13,y=Math.floor(i/13);return `<circle cx="${x*16+(y%2)*8}" cy="${y*16+4}" r="${1+y*.35}"/>`})+'</g>',
 checks:col=>r(0,0,200,150,P,0)+`<g fill="${col}" stroke="none">`+rep(48,i=>{const x=i%8,y=Math.floor(i/8);return (x+y)%2?'':`<rect x="${x*25}" y="${y*25}" width="25" height="25"/>`})+'</g>'+c(100,75,64,col,'stroke="none"'),
};
export const label=([motif,back,col])=>`<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg[back](palette[col])}<g stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${motifs[motif]()}</g></svg>`;

export const motifNames = Object.keys(motifs);
export const backdropNames = Object.keys(bg);
export const colourNames = Object.keys(palette);
