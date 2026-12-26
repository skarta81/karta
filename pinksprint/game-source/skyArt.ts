import type {C} from './art';
/** D33 — the painted skies of the seven worlds.
 *
 *  Every world gets its own procedural sky, painted once into the texture the 3D stage uses as its
 *  backdrop (and, lighter, by the 2D fallback): gradient bands, clouds, stars, a sun or a moon, the
 *  neon of the make-up district, the aurora and far lightning of the island, the ceiling glow of the
 *  supermarket. The two worlds that show the owner's own picture keep the picture as their base and
 *  get the details painted on top where they help (light strips, aurora, haze, sparkles), so the
 *  photo and the painted sky read as one backdrop.
 *
 *  It runs once per stage build (1280², a few hundred soft blobs), never per frame, so the richness
 *  here costs no frame time at all: the whole sky is a single background texture draw.
 */
const TOP=['#ff88d2','#261116','#160e31','#458bd5','#54436e','#8f2433','#146fa8'];
const MID=['#ffaee4','#7d4d3d','#373267','#9bdfff','#e394ab','#ffb498','#7fe3ef'];
const LOW=['#ffe5df','#51271a','#352e65','#d2effd','#ffcc9c','#fff3da','#f6e6b4'];
/** Deterministic pseudo-random 0..1 (a fixed sky is the same on every device and every build). */
const rnd=(n:number):number=>((Math.sin(n*12.9898+78.233)*43758.5453)%1+1)%1;

/** A soft radial glow, the cheapest and most convincing "light" a painted sky can have. */
function glow(c:C,x:number,y:number,r:number,hex:string,a:number){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hex);g.addColorStop(.35,hex+'aa');g.addColorStop(1,hex+'00');
 c.save();c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();c.restore();
}
/** A four-point sparkle. */
function spark(c:C,x:number,y:number,r:number,hex:string,a:number){
 c.save();c.globalAlpha=a;c.fillStyle=hex;c.beginPath();
 c.moveTo(x,y-r);c.quadraticCurveTo(x+r*.18,y-r*.18,x+r,y);c.quadraticCurveTo(x+r*.18,y+r*.18,x,y+r);
 c.quadraticCurveTo(x-r*.18,y+r*.18,x-r,y);c.quadraticCurveTo(x-r*.18,y-r*.18,x,y-r);c.fill();c.restore();
}
/** A fluffy cloud made of soft overlapping lobes. */
function puff(c:C,x:number,y:number,s:number,hex:string,a:number){
 for(let j=0;j<5;j++){const dx=(j-2)*s*.62, dy=Math.sin(j*2.1)*s*.14;glow(c,x+dx,y+dy,s*(.72+rnd(j+x)+.25),hex,a);}
 glow(c,x,y-s*.16,s*1.05,hex,a*1.05);
}
/** A horizontal band of light across the whole sky (sunset stripes, neon, haze). */
function band(c:C,y:number,h:number,hex:string,a:number,S:number){
 const g=c.createLinearGradient(0,y-h,0,y+h);g.addColorStop(0,hex+'00');g.addColorStop(.5,hex);g.addColorStop(1,hex+'00');
 c.save();c.globalAlpha=a;c.fillStyle=g;c.fillRect(0,y-h,S,h*2);c.restore();
}
/** The base sky: the world's gradient plus everything that is "the place itself". */
export function paintSkyBase(c:C,w:number,S:number,fog:string){
 const u=S/768;
 const g=c.createLinearGradient(0,0,0,S);
 g.addColorStop(0,TOP[w]);g.addColorStop(.55,MID[w]);g.addColorStop(.75,fog);g.addColorStop(1,LOW[w]);
 c.fillStyle=g;c.fillRect(0,0,S,S);
 if(w===0){
  // ממתקים: a pastel rainbow over cotton-candy clouds, with sugar glitter.
  const rain=['#ff6fbe','#ffb04d','#ffe066','#7cecc0','#a98cff'];
  c.save();c.globalAlpha=.28;c.lineWidth=S*.022;c.lineCap='butt';
  for(let i=0;i<5;i++){c.strokeStyle=rain[i];c.beginPath();c.arc(S*.5,S*1.04,S*(.86-i*.038),Math.PI*1.04,Math.PI*1.96);c.stroke();}
  c.restore();
  for(let i=0;i<9;i++)puff(c,rnd(i*3)*S*.98,S*(.10+rnd(i*7)*.42),S*(.072+rnd(i*5)*.05),i%2?'#fff0fb':'#ffd9f2',.34);
  glow(c,S*.30,S*.32,S*.34,'#fff6d8',.55);
 }
 else if(w===1){
  // שוקולד: a copper dusk — sunset stripes, a low molten sun, drifting cocoa steam and embers.
  for(let j=0;j<7;j++)band(c,S*(.18+j*.072),S*(.020+j*.004),j%2?'#ffb063':'#ff8f45',.16-j*.012,S);
  glow(c,S*.62,S*.62,S*.40,'#ffd48a',.72);glow(c,S*.62,S*.62,S*.16,'#fff3cf',.85);
  for(let i=0;i<8;i++)puff(c,rnd(i*11)*S*1.02,S*(.14+rnd(i*5)*.40),S*(.09+rnd(i*9)*.06),'#3f1d14',.30);
  for(let i=0;i<46;i++)spark(c,rnd(i*13)*S,S*(.10+rnd(i*17)*.55),S*.004+rnd(i)*S*.006,i%3?'#ffca7a':'#fff0c4',.30+rnd(i*3)*.45);
 }
 else if(w===2){
  // איפור: a violet night with a neon skyline haze, a mirror-ball moon and pink/cyan glitter.
  for(let i=0;i<110;i++)spark(c,rnd(i*7)*S,S*(.02+rnd(i*3)*.50),S*.0022+rnd(i*5)*S*.0045,i%4?'#fff2ff':'#ffe0fb',.35+rnd(i)*.5);
  glow(c,S*.74,S*.22,S*.19,'#ffd9ff',.65);
  c.save();c.globalAlpha=.95;c.fillStyle='#fff4ff';c.beginPath();c.arc(S*.74,S*.22,S*.088,0,6.2832);c.fill();
  c.globalAlpha=.55;c.fillStyle='#e6c9ff';c.beginPath();c.arc(S*.74-S*.020,S*.22+S*.022,S*.030,0,6.2832);c.fill();
  c.globalAlpha=.60;c.fillStyle='#ffffff';c.beginPath();c.arc(S*.74+S*.026,S*.22-S*.026,S*.016,0,6.2832);c.fill();c.restore();
  for(let i=0;i<4;i++)band(c,S*(.60+i*.058),S*(.011+i*.004),['#ff4fc4','#5ef1ff','#c98bff','#ff86e2'][i],.26,S);
  glow(c,S*.5,S*.70,S*.55,'#ff4fc4',.30);glow(c,S*.24,S*.62,S*.34,'#5ef1ff',.20);
  for(let i=0;i<34;i++)spark(c,rnd(i*23)*S,S*(.30+rnd(i*29)*.40),S*.004+rnd(i*19)*S*.007,i%2?'#ffc2f6':'#c2fbff',.40+rnd(i)*.4);
 }
 else if(w===3){
  // כפולה: a bright studio day — a sun with rays, fat white clouds and hot-air balloons drifting.
  glow(c,S*.5,S*.60,S*.52,'#fff6d2',.62);glow(c,S*.5,S*.60,S*.15,'#fffdf0',.95);
  c.save();c.globalAlpha=.13;c.fillStyle='#fffbe8';
  for(let i=0;i<20;i++){const a=i/20*6.2832;c.beginPath();c.moveTo(S*.5,S*.60);c.lineTo(S*.5+Math.cos(a-.035)*S*1.2,S*.60+Math.sin(a-.035)*S*1.2);c.lineTo(S*.5+Math.cos(a+.035)*S*1.2,S*.60+Math.sin(a+.035)*S*1.2);c.fill();}
  c.restore();
  for(let i=0;i<10;i++)puff(c,rnd(i*5)*S*1.04,S*(.12+rnd(i*11)*.44),S*(.075+rnd(i*3)*.055),'#ffffff',.40);
  for(const [bx,by,bs,bi] of [[.19,.30,1,'#ff7fc4'],[.78,.40,.82,'#ffc45a'],[.56,.17,.66,'#8ea4ff']] as any[]){
   const x=S*bx,y=S*by,r=S*.055*bs;
   c.save();c.fillStyle=['#ff7fc4','#ffc45a','#8ea4ff'][bi];c.globalAlpha=.92;
   c.beginPath();c.ellipse(x,y,r,r*1.16,0,0,6.2832);c.fill();
   c.fillStyle='#fff6fb';c.globalAlpha=.55;c.beginPath();c.ellipse(x-r*.34,y-r*.34,r*.28,r*.44,0,0,6.2832);c.fill();
   c.globalAlpha=.8;c.strokeStyle='#fff6fb';c.lineWidth=r*.10;c.beginPath();c.moveTo(x,y+r*1.1);c.lineTo(x-r*.16,y+r*2.1);c.moveTo(x,y+r*1.1);c.lineTo(x+r*.16,y+r*2.1);c.stroke();
   c.fillStyle='#e8c087';c.globalAlpha=.95;c.fillRect(x-r*.22,y+r*2.05,r*.44,r*.30);c.restore();
  }
 }
 else if(w===4){
  // פריז: sunset over the rooftops — rose and apricot bands, a low warm sun, cirrus streaks, birds.
  for(let j=0;j<8;j++)band(c,S*(.16+j*.070),S*(.018+j*.004),j%2?'#ffc07a':'#ff9b8f',.18-j*.013,S);
  glow(c,S*.70,S*.68,S*.42,'#ffe0a8',.68);glow(c,S*.70,S*.68,S*.13,'#fff8e2',.92);
  for(let i=0;i<14;i++){const x=rnd(i*7)*S,y=S*(.10+rnd(i*5)*.36),a=S*(.05+rnd(i*13)*.09),b=S*(.006+rnd(i*3)*.008);
   c.save();c.globalAlpha=.20;c.fillStyle=i%2?'#fff3e6':'#ffe4d2';c.beginPath();c.ellipse(x,y,a,b,-.14,0,6.2832);c.fill();c.restore();}
  c.save();c.strokeStyle='#4a2f44';c.lineWidth=S*.0032;c.globalAlpha=.55;
  for(const [bx,by,bs] of [[.24,.26,1],[.30,.22,.8],[.42,.34,.7],[.68,.20,1],[.75,.28,.75]] as any[]){
   const x=S*bx,y=S*by,q=S*.014*bs;c.beginPath();c.moveTo(x-q,y);c.quadraticCurveTo(x-q*.4,y-q*.7,x,y);c.quadraticCurveTo(x+q*.4,y-q*.7,x+q,y);c.stroke();}
  c.restore();
  for(let i=0;i<40;i++)spark(c,rnd(i*17)*S,S*(.02+rnd(i*11)*.30),S*.0025+rnd(i*7)*S*.003,'#fff4e6',.22+rnd(i*5)*.35);
  for(let i=0;i<5;i++)puff(c,rnd(i*9)*S,S*(.20+rnd(i*4)*.30),S*(.06+rnd(i*6)*.04),'#ffdcc4',.26);
 }
 else if(w===5){
  // קופה ראשית: a bright shop ceiling — long light strips receding, a warm city glow at the horizon.
  c.save();
  for(let i=0;i<7;i++){const y=S*(.10+i*.075);band(c,y,S*.024,'#fff6d8',.30-i*.02,S);}
  c.restore();
  for(let i=0;i<4;i++){const x=S*(.16+i*.23);glow(c,x,S*.16,S*.16,'#fffdf0',.42);}
  glow(c,S*.5,S*.80,S*.62,'#ffd9a0',.34);
  // a far skyline in the haze: the shop windows' city glow
  c.save();c.globalAlpha=.20;c.fillStyle='#7a3a2c';
  for(let i=0;i<16;i++){const x=S*(i/16)+ (rnd(i*3)-.5)*S*.02,h=S*(.035+rnd(i*7)*.075);c.fillRect(x,S*.76-h,S*(.035+rnd(i*5)*.03),h);}
  c.restore();
  for(let i=0;i<28;i++)spark(c,rnd(i*5)*S,S*(.06+rnd(i*9)*.42),S*.003+rnd(i*3)*S*.005,'#fff8e0',.28+rnd(i*7)*.3);
 }
 else {
  // הישרדות: the tropical sky — high sun, trade-wind clouds, an aurora of teal and violet ribbons and
  // distant lightning inside the storm clouds at the edge of the sky.
  glow(c,S*.42,S*.52,S*.46,'#fff7d0',.62);glow(c,S*.42,S*.52,S*.13,'#fffdf0',.92);
  c.save();c.globalAlpha=.14;c.fillStyle='#fffbe8';
  for(let i=0;i<18;i++){const a=i/18*6.2832;c.beginPath();c.moveTo(S*.42,S*.52);c.lineTo(S*.42+Math.cos(a-.04)*S*1.3,S*.52+Math.sin(a-.04)*S*1.3);c.lineTo(S*.42+Math.cos(a+.04)*S*1.3,S*.52+Math.sin(a+.04)*S*1.3);c.fill();}
  c.restore();
  for(let i=0;i<9;i++)puff(c,rnd(i*13)*S*1.02,S*(.13+rnd(i*5)*.38),S*(.075+rnd(i*3)*.05),'#ffffff',.36);
  // the aurora: three soft ribbons falling from the top of the sky
  for(const [ax,aw,ah,col] of [[.24,.30,.30,'#4dffd0'],[.52,.34,.24,'#8effe4'],[.78,.28,.32,'#c08bff']] as any[]){
   c.save();
   for(let j=0;j<3;j++){
    const gx=S*(ax+(rnd(j+ax*9)-.5)*.06), gr=S*(aw*(.7+j*.16));
    const gg=c.createLinearGradient(gx,0,gx,S*ah);
    gg.addColorStop(0,col+'00');gg.addColorStop(.28,col+'cc');gg.addColorStop(.72,col+'66');gg.addColorStop(1,col+'00');
    c.globalAlpha=.30;c.fillStyle=gg;c.beginPath();
    c.moveTo(gx-gr,S*ah);c.quadraticCurveTo(gx-gr*.4,S*ah*.34,gx,S*.02);c.quadraticCurveTo(gx+gr*.4,S*ah*.34,gx+gr,S*ah);c.closePath();c.fill();
   }
   c.restore();
  }
  // two far bolts inside the dark cloud bank
  c.save();c.strokeStyle='#eafcff';c.lineWidth=S*.006;c.globalAlpha=.70;c.lineCap='round';c.lineJoin='round';
  for(const [bx,by,bs] of [[.86,.20,1],[.12,.24,.8]] as any[]){
   let x=S*bx,y=S*by;c.beginPath();c.moveTo(x,y);
   for(let j=0;j<5;j++){x+=(j%2?1:-1)*S*.022*bs;y+=S*.030*bs;c.lineTo(x,y);}
   c.stroke();
   glow(c,S*bx,S*(by+.07),S*.10,'#dffaff',.22*bs);
  }
  c.restore();
  for(let i=0;i<30;i++)spark(c,rnd(i*11)*S,S*(.03+rnd(i*7)*.40),S*.003+rnd(i*5)*S*.005,i%2?'#f2fff8':'#d6fbff',.22+rnd(i*3)*.35);
 }
}
/** Details painted on top of the base (and of a photo, when the world has one): haze, glitter, the
 *  supermarket's ceiling strips and the island's aurora, so the picture and the sky read as one. */
export function paintSkyOver(c:C,w:number,S:number){
 if(w===0){for(let i=0;i<26;i++)spark(c,rnd(i*19+3)*S,S*(.06+rnd(i*23)*.46),S*.004+rnd(i*13)*S*.006,'#fffaf0',.25+rnd(i*7)*.35);glow(c,S*.5,S*.02,S*.7,'#ffe6fb',.20);}
 else if(w===1){glow(c,S*.5,S*1.0,S*.8,'#ffb267',.22);for(let i=0;i<20;i++)spark(c,rnd(i*31)*S,S*(.12+rnd(i*37)*.46),S*.005+rnd(i*11)*S*.007,'#ffd9a0',.20+rnd(i*5)*.3);}
 else if(w===2){glow(c,S*.5,S*.72,S*.66,'#ff4fc4',.22);for(let i=0;i<30;i++)spark(c,rnd(i*41)*S,S*(.05+rnd(i*43)*.50),S*.004+rnd(i*17)*S*.006,i%2?'#ffd6fb':'#d3fbff',.30+rnd(i*9)*.35);}
 else if(w===3){glow(c,S*.5,S*.06,S*.8,'#eaf3ff',.26);for(let i=0;i<22;i++)spark(c,rnd(i*29)*S,S*(.06+rnd(i*31)*.40),S*.004+rnd(i*13)*S*.006,'#ffffff',.28+rnd(i*7)*.3);}
 else if(w===4){glow(c,S*.5,S*1.0,S*.86,'#ffb37a',.26);for(let i=0;i<18;i++)spark(c,rnd(i*37)*S,S*(.06+rnd(i*41)*.36),S*.004+rnd(i*19)*S*.005,'#fff2e0',.22+rnd(i*3)*.28);}
 else if(w===5){
  // ceiling light strips over whatever is behind (the shop photo or the painted ceiling)
  for(let i=0;i<5;i++)band(c,S*(.06+i*.052),S*.020,'#fff8e2',.24-i*.03,S);
  glow(c,S*.5,S*.92,S*.7,'#ffdca8',.26);
  for(let i=0;i<22;i++)spark(c,rnd(i*23)*S,S*(.05+rnd(i*29)*.40),S*.0035+rnd(i*7)*S*.005,'#fffbe8',.24+rnd(i*5)*.32);
 }
 else {
  // the island: aurora + far lightning stay even when the owner's island photo is the base
  for(const [ax,aw,ah,col] of [[.26,.26,.26,'#4dffd0'],[.56,.30,.20,'#8effe4'],[.80,.24,.28,'#c08bff']] as any[]){
   c.save();
   for(let j=0;j<2;j++){
    const gx=S*(ax+(j-.5)*.05), gr=S*(aw*(.8+j*.28));
    const gg=c.createLinearGradient(gx,0,gx,S*ah);
    gg.addColorStop(0,col+'00');gg.addColorStop(.30,col+'cc');gg.addColorStop(.74,col+'55');gg.addColorStop(1,col+'00');
    c.globalAlpha=.26;c.fillStyle=gg;c.beginPath();
    c.moveTo(gx-gr,S*ah);c.quadraticCurveTo(gx-gr*.4,S*ah*.34,gx,S*.02);c.quadraticCurveTo(gx+gr*.4,S*ah*.34,gx+gr,S*ah);c.closePath();c.fill();
   }
   c.restore();
  }
  c.save();c.strokeStyle='#f0fdff';c.lineWidth=S*.0055;c.globalAlpha=.62;c.lineCap='round';c.lineJoin='round';
  for(const [bx,by,bs] of [[.88,.18,1],[.10,.22,.8]] as any[]){
   let x=S*bx,y=S*by;c.beginPath();c.moveTo(x,y);
   for(let j=0;j<5;j++){x+=(j%2?1:-1)*S*.020*bs;y+=S*.028*bs;c.lineTo(x,y);}
   c.stroke();glow(c,S*bx,S*(by+.07),S*.09,'#dffaff',.20*bs);
  }
  c.restore();
  glow(c,S*.5,S*.98,S*.8,'#ffeaa8',.22);
  for(let i=0;i<20;i++)spark(c,rnd(i*31)*S,S*(.04+rnd(i*37)*.38),S*.0035+rnd(i*11)*S*.005,'#f4fff8',.22+rnd(i*5)*.3);
 }
}
