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
 *  Two things the camera forces, and both are respected below:
 *   - it looks DOWN the track, so only the top ~30% of the texture (and at the very top only the
 *     central wedge between the two walls) is ever on screen: every detail lives in y 0.02…0.30;
 *   - the square texture is stretched over a portrait canvas, so anything round (a sun, a moon, a
 *     balloon, an arc) is drawn inside a horizontal squash of the canvas aspect — otherwise a sun
 *     would come out as a tall oval.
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
/** A solid disc with a soft rim: a sun or a moon has to read as a disc, not a haze. */
function disc(c:C,x:number,y:number,r:number,hex:string,a:number,rim?:string){
 glow(c,x,y,r*2.1,rim||hex,a*.55);
 c.save();c.globalAlpha=a;c.fillStyle=hex;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();c.restore();
}
/** A fluffy cloud made of soft overlapping lobes. */
function puff(c:C,x:number,y:number,s:number,hex:string,a:number){
 for(let j=0;j<5;j++){const dx=(j-2)*s*.62, dy=Math.sin(j*2.1)*s*.14;glow(c,x+dx,y+dy,s*(.72+rnd(j+x*1.7)+.25),hex,a);}
 glow(c,x,y-s*.16,s*1.05,hex,a*1.05);
}
/** A horizontal band of light across the whole sky (sunset stripes, neon, haze). */
function band(c:C,y:number,h:number,hex:string,a:number,S:number){
 const g=c.createLinearGradient(0,y-h,0,y+h);g.addColorStop(0,hex+'00');g.addColorStop(.5,hex);g.addColorStop(1,hex+'00');
 c.save();c.globalAlpha=a;c.fillStyle=g;c.fillRect(-S*.5,y-h,S*2,h*2);c.restore();
}
/** Every world's detail block runs inside this: the square texture is stretched over a portrait canvas,
 *  so x is widened by 1/aspect around the centre — a sun, a moon, a balloon or an arc then comes out
 *  round on screen instead of as a tall oval. */
function detail(c:C,S:number,asp:number,paint:()=>void){
 c.save();c.translate(S*.5,0);c.scale(Math.min(2.4,1/Math.max(.25,asp)),1);c.translate(-S*.5,0);paint();c.restore();
}
/** The base sky: the world's gradient plus everything that is "the place itself". */
export function paintSkyBase(c:C,w:number,S:number,fog:string,asp=1){
 const g=c.createLinearGradient(0,0,0,S);
 g.addColorStop(0,TOP[w]);g.addColorStop(.55,MID[w]);g.addColorStop(.75,fog);g.addColorStop(1,LOW[w]);
 c.fillStyle=g;c.fillRect(0,0,S,S);
 detail(c,S,asp,()=>{
 if(w===0){
  // ממתקים: a pastel rainbow over cotton-candy clouds, with sugar glitter.
  const rain=['#ff6fbe','#ffb04d','#ffe066','#7cecc0','#a98cff'];
  c.save();c.globalAlpha=.52;c.lineWidth=S*.032;c.lineCap='butt';
  for(let i=0;i<5;i++){c.strokeStyle=rain[i];c.beginPath();c.arc(S*.5,S*1.02,S*(.86-i*.046),Math.PI*1.04,Math.PI*1.96);c.stroke();}
  c.restore();
  for(let i=0;i<10;i++)puff(c,rnd(i*3)*S*.98,S*(.04+rnd(i*7)*.14),S*(.062+rnd(i*5)*.042),i%2?'#fff0fb':'#ffd9f2',.40);
  glow(c,S*.30,S*.12,S*.26,'#fff6d8',.60);
  for(let i=0;i<26;i++)spark(c,rnd(i*19)*S,S*(.03+rnd(i*23)*.16),S*.004+rnd(i*13)*S*.007,'#fffaf0',.35+rnd(i*7)*.4);
 }
 else if(w===1){
  // שוקולד: a copper dusk — sunset stripes, a molten sun, cocoa steam and embers.
  for(let j=0;j<7;j++)band(c,S*(.045+j*.030),S*(.013+j*.003),j%2?'#ffb063':'#ff8f45',.42-j*.036,S);
  glow(c,S*.56,S*.15,S*.30,'#ffd48a',.88);disc(c,S*.56,S*.15,S*.085,'#fff6d8',1,'#ffbf5e');
  for(let i=0;i<8;i++)puff(c,rnd(i*11)*S*1.02,S*(.04+rnd(i*5)*.11),S*(.055+rnd(i*9)*.035),'#3f1d14',.36);
  for(let i=0;i<46;i++)spark(c,rnd(i*13)*S,S*(.03+rnd(i*17)*.16),S*.004+rnd(i)*S*.006,i%3?'#ffca7a':'#fff0c4',.38+rnd(i*3)*.45);
 }
 else if(w===2){
  // איפור: a violet night with a neon horizon, a mirror-ball moon and pink/cyan glitter.
  for(let i=0;i<110;i++)spark(c,rnd(i*7)*S,S*(.015+rnd(i*3)*.18),S*.0022+rnd(i*5)*S*.0045,i%4?'#fff2ff':'#ffe0fb',.40+rnd(i)*.5);
  glow(c,S*.58,S*.10,S*.17,'#ffd9ff',.80);
  c.save();c.globalAlpha=.98;c.fillStyle='#fff8ff';c.beginPath();c.arc(S*.58,S*.10,S*.060,0,6.2832);c.fill();
  c.globalAlpha=.55;c.fillStyle='#e6c9ff';c.beginPath();c.arc(S*.58-S*.014,S*.10+S*.015,S*.021,0,6.2832);c.fill();
  c.globalAlpha=.7;c.fillStyle='#ffffff';c.beginPath();c.arc(S*.58+S*.017,S*.10-S*.017,S*.011,0,6.2832);c.fill();c.restore();
  for(let i=0;i<5;i++)band(c,S*(.155+i*.028),S*(.010+i*.003),['#ff4fc4','#5ef1ff','#c98bff','#ff86e2','#ff4fc4'][i],.46,S);
  glow(c,S*.5,S*.22,S*.34,'#ff4fc4',.30);glow(c,S*.26,S*.20,S*.22,'#5ef1ff',.24);
  for(let i=0;i<34;i++)spark(c,rnd(i*23)*S,S*(.09+rnd(i*29)*.16),S*.004+rnd(i*19)*S*.007,i%2?'#ffc2f6':'#c2fbff',.42+rnd(i)*.4);
 }
 else if(w===3){
  // כפולה: a bright studio day — a sun with rays, fat white clouds and hot-air balloons drifting.
  glow(c,S*.5,S*.17,S*.34,'#fff6d2',.78);disc(c,S*.5,S*.17,S*.072,'#fffdf0',1,'#ffe9a8');
  c.save();c.globalAlpha=.16;c.fillStyle='#fffbe8';
  for(let i=0;i<20;i++){const a=i/20*6.2832;c.beginPath();c.moveTo(S*.5,S*.17);c.lineTo(S*.5+Math.cos(a-.04)*S*1.1,S*.17+Math.sin(a-.04)*S*1.1);c.lineTo(S*.5+Math.cos(a+.04)*S*1.1,S*.17+Math.sin(a+.04)*S*1.1);c.fill();}
  c.restore();
  for(let i=0;i<11;i++)puff(c,rnd(i*5)*S*1.04,S*(.04+rnd(i*11)*.13),S*(.048+rnd(i*3)*.036),'#ffffff',.44);
  for(const [bx,by,bs,bi] of [[.20,.13,1,'#ff7fc4'],[.78,.17,.82,'#ffc45a'],[.52,.06,.62,'#8ea4ff']] as any[]){
   const x=S*bx,y=S*by,r=S*.034*bs;
   c.save();c.fillStyle=['#ff7fc4','#ffc45a','#8ea4ff'][bi];c.globalAlpha=.96;
   c.beginPath();c.ellipse(x,y,r,r*1.16,0,0,6.2832);c.fill();
   c.fillStyle='#fff6fb';c.globalAlpha=.6;c.beginPath();c.ellipse(x-r*.34,y-r*.34,r*.28,r*.44,0,0,6.2832);c.fill();
   c.globalAlpha=.85;c.strokeStyle='#fff6fb';c.lineWidth=r*.10;c.beginPath();c.moveTo(x,y+r*1.1);c.lineTo(x-r*.16,y+r*2.1);c.moveTo(x,y+r*1.1);c.lineTo(x+r*.16,y+r*2.1);c.stroke();
   c.fillStyle='#e8c087';c.globalAlpha=.95;c.fillRect(x-r*.22,y+r*2.05,r*.44,r*.30);c.restore();
  }
 }
 else if(w===4){
  // פריז: sunset over the rooftops — rose and apricot bands, a warm sun, cirrus streaks, birds.
  for(let j=0;j<8;j++)band(c,S*(.04+j*.028),S*(.013+j*.003),j%2?'#ffc07a':'#ff9b8f',.42-j*.036,S);
  glow(c,S*.58,S*.17,S*.30,'#ffe0a8',.86);disc(c,S*.58,S*.17,S*.075,'#fff8e2',1,'#ffcf8a');
  for(let i=0;i<14;i++){const x=rnd(i*7)*S,y=S*(.03+rnd(i*5)*.13),a=S*(.05+rnd(i*13)*.09),b=S*(.004+rnd(i*3)*.005);
   c.save();c.globalAlpha=.26;c.fillStyle=i%2?'#fff3e6':'#ffe4d2';c.beginPath();c.ellipse(x,y,a,b,-.14,0,6.2832);c.fill();c.restore();}
  c.save();c.strokeStyle='#4a2f44';c.lineWidth=S*.0028;c.globalAlpha=.60;
  for(const [bx,by,bs] of [[.26,.08,1],[.32,.06,.8],[.44,.11,.7],[.68,.06,1],[.76,.10,.75]] as any[]){
   const x=S*bx,y=S*by,q=S*.010*bs;c.beginPath();c.moveTo(x-q,y);c.quadraticCurveTo(x-q*.4,y-q*.7,x,y);c.quadraticCurveTo(x+q*.4,y-q*.7,x+q,y);c.stroke();}
  c.restore();
  for(let i=0;i<40;i++)spark(c,rnd(i*17)*S,S*(.02+rnd(i*11)*.12),S*.0025+rnd(i*7)*S*.003,'#fff4e6',.26+rnd(i*5)*.35);
  for(let i=0;i<6;i++)puff(c,rnd(i*9)*S,S*(.04+rnd(i*4)*.10),S*(.036+rnd(i*6)*.026),'#ffdcc4',.30);
 }
 else if(w===5){
  // קופה ראשית: a bright shop ceiling — long light strips receding, a warm city glow at the horizon.
  for(let i=0;i<7;i++){const y=S*(.035+i*.026);band(c,y,S*.015,'#fffbe8',.52-i*.05,S);}
  for(let i=0;i<4;i++){const x=S*(.20+i*.20);glow(c,x,S*.07,S*.10,'#fffdf0',.48);}
  glow(c,S*.5,S*.24,S*.36,'#ffd9a0',.42);
  // a far skyline in the haze: the shop windows' city glow
  c.save();c.globalAlpha=.24;c.fillStyle='#7a3a2c';
  for(let i=0;i<16;i++){const x=S*(i/16)+(rnd(i*3)-.5)*S*.02,h=S*(.020+rnd(i*7)*.040);c.fillRect(x,S*.26-h,S*(.035+rnd(i*5)*.03),h);}
  c.restore();
  for(let i=0;i<22;i++)spark(c,rnd(i*23)*S,S*(.03+rnd(i*29)*.16),S*.0035+rnd(i*7)*S*.005,'#fffbe8',.28+rnd(i*5)*.32);
 }
 else {
  // הישרדות: the tropical sky — high sun, trade-wind clouds, aurora ribbons and distant lightning.
  glow(c,S*.40,S*.14,S*.30,'#fff7d0',.78);disc(c,S*.44,S*.14,S*.070,'#fffdf0',1,'#ffe9a8');
  c.save();c.globalAlpha=.16;c.fillStyle='#fffbe8';
  for(let i=0;i<18;i++){const a=i/18*6.2832;c.beginPath();c.moveTo(S*.40,S*.14);c.lineTo(S*.40+Math.cos(a-.045)*S*1.1,S*.14+Math.sin(a-.045)*S*1.1);c.lineTo(S*.40+Math.cos(a+.045)*S*1.1,S*.14+Math.sin(a+.045)*S*1.1);c.fill();}
  c.restore();
  for(let i=0;i<10;i++)puff(c,rnd(i*13)*S*1.02,S*(.04+rnd(i*5)*.10),S*(.046+rnd(i*3)*.032),'#ffffff',.40);
  // the aurora: three soft ribbons falling from the top of the sky
  for(const [ax,aw,ah,col] of [[.24,.26,.16,'#4dffd0'],[.52,.30,.13,'#8effe4'],[.76,.24,.18,'#c08bff']] as any[]){
   c.save();
   for(let j=0;j<3;j++){
    const gx=S*(ax+(rnd(j+ax*9)-.5)*.05), gr=S*(aw*(.7+j*.16));
    const gg=c.createLinearGradient(gx,0,gx,S*ah);
    gg.addColorStop(0,col+'00');gg.addColorStop(.30,col+'ee');gg.addColorStop(.74,col+'70');gg.addColorStop(1,col+'00');
    c.globalAlpha=.36;c.fillStyle=gg;c.beginPath();
    c.moveTo(gx-gr,S*ah);c.quadraticCurveTo(gx-gr*.4,S*ah*.34,gx,S*.01);c.quadraticCurveTo(gx+gr*.4,S*ah*.34,gx+gr,S*ah);c.closePath();c.fill();
   }
   c.restore();
  }
  // two far bolts inside the dark cloud bank
  c.save();c.strokeStyle='#eafcff';c.lineWidth=S*.0055;c.globalAlpha=.80;c.lineCap='round';c.lineJoin='round';
  for(const [bx,by,bs] of [[.84,.05,1],[.14,.06,.8]] as any[]){
   let x=S*bx,y=S*by;c.beginPath();c.moveTo(x,y);
   for(let j=0;j<5;j++){x+=(j%2?1:-1)*S*.016*bs;y+=S*.020*bs;c.lineTo(x,y);}
   c.stroke();
   glow(c,S*bx,S*(by+.06),S*.07,'#dffaff',.26*bs);
  }
  c.restore();
  for(let i=0;i<30;i++)spark(c,rnd(i*11)*S,S*(.02+rnd(i*7)*.14),S*.003+rnd(i*5)*S*.005,i%2?'#f2fff8':'#d6fbff',.26+rnd(i*3)*.35);
 }
 });
}
/** Details painted on top of the base (and of a photo, when the world has one): haze, glitter, the
 *  supermarket's ceiling strips and the island's aurora, so the picture and the sky read as one. */
export function paintSkyOver(c:C,w:number,S:number,asp=1){
 detail(c,S,asp,()=>{
 if(w===0){for(let i=0;i<26;i++)spark(c,rnd(i*19+3)*S,S*(.03+rnd(i*23)*.16),S*.004+rnd(i*13)*S*.006,'#fffaf0',.28+rnd(i*7)*.35);glow(c,S*.5,S*.01,S*.40,'#ffe6fb',.24);}
 else if(w===1){glow(c,S*.5,S*.20,S*.44,'#ffb267',.28);for(let i=0;i<20;i++)spark(c,rnd(i*31)*S,S*(.04+rnd(i*37)*.16),S*.005+rnd(i*11)*S*.007,'#ffd9a0',.22+rnd(i*5)*.3);}
 else if(w===2){glow(c,S*.5,S*.20,S*.40,'#ff4fc4',.26);for(let i=0;i<30;i++)spark(c,rnd(i*41)*S,S*(.03+rnd(i*43)*.18),S*.004+rnd(i*17)*S*.006,i%2?'#ffd6fb':'#d3fbff',.32+rnd(i*9)*.35);}
 else if(w===3){glow(c,S*.5,S*.02,S*.5,'#eaf3ff',.30);for(let i=0;i<22;i++)spark(c,rnd(i*29)*S,S*(.03+rnd(i*31)*.16),S*.004+rnd(i*13)*S*.006,'#ffffff',.30+rnd(i*7)*.3);}
 else if(w===4){glow(c,S*.5,S*.20,S*.46,'#ffb37a',.30);for(let i=0;i<18;i++)spark(c,rnd(i*37)*S,S*(.03+rnd(i*41)*.14),S*.004+rnd(i*19)*S*.005,'#fff2e0',.24+rnd(i*3)*.28);}
 else if(w===5){
  // ceiling light strips over whatever is behind (the shop photo or the painted ceiling)
  for(let i=0;i<5;i++)band(c,S*(.03+i*.024),S*.011,'#fff8e2',.28-i*.03,S);
  glow(c,S*.5,S*.24,S*.40,'#ffdca8',.28);
  for(let i=0;i<22;i++)spark(c,rnd(i*23)*S,S*(.03+rnd(i*29)*.15),S*.0035+rnd(i*7)*S*.005,'#fffbe8',.26+rnd(i*5)*.32);
 }
 else {
  // the island: aurora + far lightning stay even when the owner's island photo is the base
  for(const [ax,aw,ah,col] of [[.26,.24,.20,'#4dffd0'],[.56,.28,.15,'#8effe4'],[.78,.22,.22,'#c08bff']] as any[]){
   c.save();
   for(let j=0;j<2;j++){
    const gx=S*(ax+(j-.5)*.04), gr=S*(aw*(.8+j*.28));
    const gg=c.createLinearGradient(gx,0,gx,S*ah);
    gg.addColorStop(0,col+'00');gg.addColorStop(.28,col+'ff');gg.addColorStop(.72,col+'88');gg.addColorStop(1,col+'00');
    c.globalAlpha=.52;c.fillStyle=gg;c.beginPath();
    c.moveTo(gx-gr,S*ah);c.quadraticCurveTo(gx-gr*.4,S*ah*.34,gx,S*.01);c.quadraticCurveTo(gx+gr*.4,S*ah*.34,gx+gr,S*ah);c.closePath();c.fill();
   }
   c.restore();
  }
  c.save();c.strokeStyle='#ffffff';c.lineWidth=S*.0075;c.globalAlpha=.92;c.lineCap='round';c.lineJoin='round';
  for(const [bx,by,bs] of [[.86,.05,1],[.12,.06,.8]] as any[]){
   let x=S*bx,y=S*by;c.beginPath();c.moveTo(x,y);
   for(let j=0;j<5;j++){x+=(j%2?1:-1)*S*.017*bs;y+=S*.021*bs;c.lineTo(x,y);}
   c.stroke();glow(c,S*bx,S*(by+.055),S*.085,'#e6fdff',.40*bs);
  }
  c.restore();
  glow(c,S*.5,S*.24,S*.44,'#ffeaa8',.26);
  for(let i=0;i<20;i++)spark(c,rnd(i*31)*S,S*(.03+rnd(i*37)*.13),S*.0035+rnd(i*11)*S*.005,'#f4fff8',.24+rnd(i*5)*.3);
 }
 });
}
