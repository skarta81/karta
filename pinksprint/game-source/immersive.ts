import {trainThemes,paintTrainGuest,trainGuests,townLabels,labelsFor} from './trainArt';
import {parisGuest} from './parisGuests';
import { type C, box, ellipse, line, poly, clamp, themeIcon, blocker, coin, avatar, officer, bottleArt, beerArt, poleIcon, sufganiyaIcon, petArt } from './art';
import {getGirl,worlds,outfitFor,hairTraits,hairOf,starter,skyPhotos,skinOf,petOf,type Profile} from './data';
import {worldWalkers,type Walker} from './npcs';
import {height,altitude,crouchAmount,carsOf,FALL_TIME,CATCH_TIME,ROOF_HEIGHT,type Race} from './engine';
export const VW=360,VH=752,FT=574;
const mid=180,hor=221,spread=100,reach=1.34;
const base=[
 {top:'#a744b2',mid:'#ff84cb',fog:'#ffd3e9',land:'#d76bad',asphalt:'#93528c', edge:'#ef96bd',a:['#ab3c9b','#f46caa','#f7a867','#6ad1b7','#aa72d8'], glass:'#ffd2ed',metal:'#ffe0bd', trim:'#f84faa',lane:'#963a77', glint:'#fff9d9'},
 {top:'#703c75',mid:'#e29187',fog:'#ffd6a8',land:'#986666',asphalt:'#603544',edge:'#ca937b',a:['#873f58','#a75261','#b26656','#e9a17c','#a05b80'],glass:'#ffcc98',metal:'#f6c692',trim:'#793b50',lane:'#743d4c',glint:'#ffefbe'},
 {top:'#482fac',mid:'#b770dd',fog:'#ffb4df',land:'#9460be',asphalt:'#664490',edge:'#ba7ece',a:['#7a41bc','#ce60a5','#9255c2','#c178d8','#653c9b'],glass:'#fbdaf7',metal:'#fbd58e',trim:'#ef8ec9',lane:'#704caa',glint:'#ffeec2'},
 {top:'#34329a',mid:'#668def',fog:'#d7cdff',land:'#807cda',asphalt:'#504990',edge:'#aea8f1',a:['#6a63d3','#9569de','#5b94de','#c275d9','#5962cc'],glass:'#e7d3ff',metal:'#c8d5ff',trim:'#e995fa',lane:'#695bab',glint:'#fff1f8'},
 {top:'#514364',mid:'#e49c9b',fog:'#ffd3ba',land:'#b1959f',asphalt:'#6a6073',edge:'#ba9a9d',a:['#a05e69','#8a677a','#ae8283','#d49a8c','#8e7d8c'],glass:'#ffedc1',metal:'#d0aaac',trim:'#d85374',lane:'#7a687d',glint:'#fff2d5'},
 {top:'#8f2433',mid:'#e8553f',fog:'#ffe3bd',land:'#d6bd9d',asphalt:'#b08f74',edge:'#f1dcba',a:['#d92f30','#f2c14e','#49a06a','#f8ecd4','#c96a4a'],glass:'#fff2d4',metal:'#ffd9a6',trim:'#e23b2f',lane:'#c9a97f',glint:'#fff6dc'},
 {top:'#146fa8',mid:'#5fd0e6',fog:'#fdf3c4',land:'#e2cd97',asphalt:'#c9a86a',edge:'#f6eec2',a:['#1f9d6a','#e9d29c','#2fa9c4','#c98a4a','#3fbb7d'],glass:'#c8f5ec',metal:'#ffe2a0',trim:'#ffb347',lane:'#d9bd7e',glint:'#fff8d2'},
];
type Palette=typeof base[number];
const grad=(c:C,y0:number,y1:number,colors:string[])=>{const g=c.createLinearGradient(0,y0,0,y1);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;};
function P(x:number,z:number,h=0,cam=0):[number,number]{const q=Math.max(0,z);const k=.045+.955*q**1.33;return [mid+(x-cam)*k,hor+(FT-hor)*q**1.42-h*k];}
const qx=(lane:number,z:number,cam=0)=>P(lane*spread,z,0,cam)[0];
const qy=(z:number)=>P(0,z)[1];
const qscale=(z:number)=>.22+Math.max(0,z)**1.29*1.12;
const sq=(c:C,x:number,y:number,r:number,f:string)=>poly(c,[[x,y-r],[x+r*.22,y-r*.22],[x+r,y],[x+r*.22,y+r*.22],[x,y+r],[x-r*.22,y+r*.22],[x-r,y],[x-r*.22,y-r*.22]],f);
const shades=new Map<string,string>();
function shade(hex:string,n:number){const key=hex+'~'+n;if(!shades.has(key)){const v=hex.replace('#','');shades.set(key,'#'+[0,2,4].map(i=>Math.round(clamp(parseInt(v.slice(i,i+2),16)+n,0,255)).toString(16).padStart(2,'0')).join(''));}return shades.get(key)!;}
const plane=(c:C,a:number,b:number,z:number,z2:number,h:number,col:string,cam:number)=>poly(c,[P(a,z,h,cam),P(b,z,h,cam),P(b,z2,h,cam),P(a,z2,h,cam)],col);
const wall=(c:C,x:number,z:number,z2:number,h0:number,h1:number,col:string,cam:number)=>poly(c,[P(x,z,h0,cam),P(x,z2,h0,cam),P(x,z2,h1,cam),P(x,z,h1,cam)],col);
const endwall=(c:C,x:number,x2:number,z:number,h0:number,h1:number,col:string,cam:number)=>poly(c,[P(x,z,h0,cam),P(x2,z,h0,cam),P(x2,z,h1,cam),P(x,z,h1,cam)],col);
function palm2d(c:C,x:number,y:number,s:number,lean=0){
 c.strokeStyle='#8a5a34';c.lineCap='round';c.lineWidth=5*s;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*8*s,y-34*s,x+lean*18*s,y-62*s);c.stroke();
 for(let i=0;i<7;i++){const a=-2.7+i*.72;c.save();c.translate(x+lean*18*s,y-62*s);c.rotate(a);
  c.fillStyle=i%2?'#1f9d6a':'#2fbe80';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(17*s,-13*s,34*s,-3*s);c.quadraticCurveTo(17*s,4*s,0,0);c.fill();c.restore();}
 ellipse(c,x+lean*18*s-4*s,y-58*s,4*s,3.4*s,'#6d4326');
}
/** A palm-thatched beach hut: two stilts, a woven wall and a leaf roof, drawn in track perspective. */
function hut2d(c:C,x:number,y:number,s:number){
 box(c,x-34*s,y-30*s,68*s,32*s,3*s,'#c79a5e');box(c,x-34*s,y-7*s,68*s,7*s,2*s,'#8a5a34');
 for(const dx of [-24,24])box(c,x+dx*s-3*s,y,6*s,10*s,1.5*s,'#7a4b2c');
 poly(c,[[x-46*s,y-28*s],[x,y-62*s],[x+46*s,y-28*s]],'#e8c86a');
 poly(c,[[x-46*s,y-28*s],[x-30*s,y-32*s],[x,y-58*s]],'#c9a24a');
 for(let i=0;i<6;i++)line(c,x-40*s+i*16*s,y-30*s,x-24*s+i*13*s,y-48*s,'#a9853c',1.4*s);
 box(c,x-8*s,y-24*s,16*s,14*s,2*s,'#7a4b2c');
}
/** A bamboo torch: a bound pole with a flame and a warm glow. */
function torch2d(c:C,x:number,y:number,s:number,t=0){
 ellipse(c,x,y-58*s,26*s,26*s,'#ffb64a26');
 line(c,x,y,x-2*s,y-48*s,'#8a5a34',5*s);
 box(c,x-5*s,y-50*s,11*s,7*s,2*s,'#5d3a22');
 const f=1+.12*Math.sin(t*9);
 poly(c,[[x-11*s,y-52*s],[x-6*s,y-(52+26*f)*s],[x-1*s,y-(52+16*f)*s],[x+4*s,y-(52+30*f)*s],[x+11*s,y-52*s],[x+3*s,y-49*s],[x-3*s,y-49*s]],'#ff8a2b');
 poly(c,[[x-5*s,y-53*s],[x-2*s,y-(53+15*f)*s],[x+1*s,y-(53+9*f)*s],[x+4*s,y-(53+17*f)*s],[x+5*s,y-53*s],[x,y-51*s]],'#ffe073');
 sq(c,x+(Math.sin(t*7)*8-4)*s,y-(64+Math.sin(t*11)*6)*s,1.6*s,'#ffd766');
}
function cloud(c:C,x:number,y:number,s:number,alpha=.6){c.save();c.globalAlpha=alpha;ellipse(c,x,y,s,s*.23,'#fff1ff');ellipse(c,x-s*.38,y-s*.1,s*.43,s*.3,'#fff1ff');ellipse(c,x+s*.24,y-s*.21,s*.38,s*.36,'#fef5ff');ellipse(c,x+s*.54,y+s*.01,s*.43,s*.24,'#fde7fb');c.restore();}
// The backdrop pictures of the two worlds that come from the owner's own photos, loaded once.
/** Bumped when a backdrop picture arrives, so the home preview's still frame redraws with it. */
export let artSkyLoaded=0;
const skyArt:Record<number,HTMLImageElement|null>={};
function skyPicture(w:number){if(w in skyArt)return skyArt[w];const src=skyPhotos[w];if(!src){skyArt[w]=null;return null;}
 const img=new Image();img.onload=()=>{artSkyLoaded++;};img.src=src;skyArt[w]=img;return img;}
/** D33: the painted sky details of each world, in the 2D fallback — the same ideas as the 3D sky
 *  texture (skyArt.ts): a pastel rainbow, a copper dusk, neon bars over a violet night, sun rays and
 *  balloons, a rose sunset, shop-ceiling strips, aurora ribbons and far lightning. Kept light: a few
 *  dozen shapes per frame, all above the horizon so the track stays readable. */
const skyRnd=(n:number):number=>((Math.sin(n*12.9898+78.233)*43758.5453)%1+1)%1;
function skyGlow(c:C,x:number,y:number,r:number,hex:string,a:number){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hex);g.addColorStop(1,hex+'00');c.save();c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();c.restore();}
function skyDetail2D(c:C,w:number,t:number){
 if(w===0){
  const cols=['#ff6fbe','#ffb04d','#ffe066','#7cecc0','#a98cff'];
  c.save();c.globalAlpha=.22;c.lineWidth=9;
  for(let i=0;i<5;i++){c.strokeStyle=cols[i];c.beginPath();c.arc(180,266,170-i*9,Math.PI*1.05,Math.PI*1.95);c.stroke();}
  c.restore();
  for(let i=0;i<16;i++)sq(c,skyRnd(i*3)*360,8+skyRnd(i*7)*136,1.5+skyRnd(i*5)*1.9+Math.sin(t*2+i)*.6,i%3?'#fff6ffd0':'#ffe8a6d0');
 }else if(w===1){
  c.save();for(let j=0;j<5;j++){c.globalAlpha=.10;c.fillStyle=j%2?'#ffb063':'#ff8f45';c.fillRect(0,26+j*22,360,9);}c.restore();
  skyGlow(c,224,168,120,'#ffd48a',.7);ellipse(c,224,168,26,26,'#fff3cf');
  for(let i=0;i<22;i++)sq(c,skyRnd(i*13)*360,10+skyRnd(i*5)*120,1.2+skyRnd(i*3)*1.5+Math.sin(t*3+i)*.5,i%3?'#ffca7acc':'#fff0c4cc');
 }else if(w===2){
  for(let i=0;i<52;i++)sq(c,skyRnd(i*7)*360,6+skyRnd(i*3)*128,1.1+skyRnd(i*5)*1.6+Math.sin(t*2.4+i)*.6,i%4?'#fff2ffcc':'#ffe0fbdc');
  skyGlow(c,266,58,74,'#ffd9ff',.6);ellipse(c,266,58,27,27,'#fff4ff');ellipse(c,258,64,9,8,'#e6c9ff');ellipse(c,275,50,5,5,'#ffffffdd');
  c.save();for(const [y,col] of [[150,'#ff4fc4'],[166,'#5ef1ff'],[182,'#c98bff']]){c.globalAlpha=.22;c.fillStyle=col;c.fillRect(0,y,360,7);}c.restore();
  skyGlow(c,180,186,150,'#ff4fc4',.28);
 }else if(w===3){
  skyGlow(c,180,150,180,'#fff6d2',.55);ellipse(c,180,150,28,28,'#fffdf0');
  c.save();c.globalAlpha=.13;c.fillStyle='#fffbe8';
  for(let i=0;i<16;i++){const a=i/16*6.2832;c.beginPath();c.moveTo(180,150);c.lineTo(180+Math.cos(a-.05)*330,150+Math.sin(a-.05)*330);c.lineTo(180+Math.cos(a+.05)*330,150+Math.sin(a+.05)*330);c.fill();}
  c.restore();
  for(const [bx,by,bs,col] of [[68,74,1,'#ff7fc4'],[286,96,.82,'#ffc45a'],[196,42,.66,'#8ea4ff']] as any[]){
   ellipse(c,bx,by+Math.sin(t*.8+bx)*3,17*bs,20*bs,col);ellipse(c,bx-6*bs,by+Math.sin(t*.8+bx)*3-6*bs,5*bs,8*bs,'#fff6fb99');
   line(c,bx,by+21*bs+Math.sin(t*.8+bx)*3,bx-4*bs,by+36*bs+Math.sin(t*.8+bx)*3,'#fff6fb',1.4);
   box(c,bx-5*bs,by+34*bs+Math.sin(t*.8+bx)*3,10*bs,7*bs,2,'#e8c087');
  }
 }else if(w===4){
  c.save();for(let j=0;j<6;j++){c.globalAlpha=.10;c.fillStyle=j%2?'#ffc07a':'#ff9b8f';c.fillRect(0,24+j*20,360,8);}c.restore();
  skyGlow(c,252,170,130,'#ffe0a8',.66);ellipse(c,252,170,24,24,'#fff8e2');
  for(let i=0;i<10;i++)ellipse(c,skyRnd(i*7)*360,14+skyRnd(i*5)*90,18+skyRnd(i*13)*22,2.4+skyRnd(i*3)*2.4,i%2?'#fff3e63a':'#ffe4d23a');
  c.save();c.strokeStyle='#4a2f4490';c.lineWidth=1.1;
  for(const [bx,by,bs] of [[86,64,1],[108,54,.8],[150,82,.7],[246,50,1],[272,68,.75]] as any[]){
   const y=by+Math.sin(t*1.6+bx)*4;c.beginPath();c.moveTo(bx-5*bs,y);c.quadraticCurveTo(bx-2*bs,y-4*bs,bx,y);c.quadraticCurveTo(bx+2*bs,y-4*bs,bx+5*bs,y);c.stroke();}
  c.restore();
 }else if(w===5){
  c.save();for(let i=0;i<4;i++){c.globalAlpha=.22-i*.04;c.fillStyle='#fff8e2';c.fillRect(0,16+i*20,360,5);}c.restore();
  skyGlow(c,180,200,190,'#ffdca8',.30);
  for(let i=0;i<14;i++)sq(c,skyRnd(i*23)*360,6+skyRnd(i*29)*118,1.4+skyRnd(i*7)*1.6,'#fffbe8cc');
 }else{
  // הישרדות: aurora ribbons, far lightning and a low sun flare behind the palms.
  skyGlow(c,150,120,170,'#fff7d0',.42);
  for(const [ax,aw,ah,col] of [[86,52,90,'#4dffd0'],[190,58,72,'#8effe4'],[284,48,96,'#c08bff']] as any[]){
   c.save();c.globalAlpha=.42;const gg=c.createLinearGradient(0,0,0,ah*1.3);gg.addColorStop(0,col+'00');gg.addColorStop(.3,col+'cc');gg.addColorStop(1,col+'00');c.fillStyle=gg;
   c.beginPath();c.moveTo(ax-aw,ah*1.3);c.quadraticCurveTo(ax-aw*.4,ah*.44,ax,4);c.quadraticCurveTo(ax+aw*.4,ah*.44,ax+aw,ah*1.3);c.closePath();c.fill();
   c.globalAlpha=.34*Math.abs(Math.sin(t*.9+ax));c.fill();c.restore();
  }
  c.save();c.strokeStyle='#f2feff';c.lineWidth=2.4;c.globalAlpha=.7+.3*Math.sin(t*7);c.lineJoin='round';
  for(const [bx,by,bs] of [[310,22,1],[34,26,.8]] as any[]){
   let x=bx,y=by;c.beginPath();c.moveTo(x,y);for(let j=0;j<5;j++){x+=(j%2?1:-1)*7*bs;y+=9*bs;c.lineTo(x,y);}c.stroke();
   skyGlow(c,bx,by+22,34,'#dffaff',.18);
  }
  c.restore();
  for(let i=0;i<14;i++)sq(c,skyRnd(i*11)*360,6+skyRnd(i*7)*104,1.3+skyRnd(i*5)*1.6+Math.sin(t*2.2+i)*.5,i%2?'#f2fff8cc':'#d6fbffcc');
 }
}
function sky(c:C,w:number,t:number,poster:HTMLImageElement|undefined){
 const p=base[w];c.fillStyle=grad(c,0,280,[p.top,p.mid,p.fog]);c.fillRect(0,0,VW,VH);
 const pic=skyPicture(w),hasPic=!!(pic&&pic.naturalWidth);
 if(hasPic&&pic){
  // The world's own picture as the horizon: cover-cropped into the sky band, then faded into the
  // world's haze so the track the game draws below it still reads. The painted sky is what shows
  // while the picture loads, and what stays if it never does.
  const bottom=176,sc=Math.max(VW/pic.naturalWidth,bottom/pic.naturalHeight),dw=pic.naturalWidth*sc,dh=pic.naturalHeight*sc;
  c.save();c.beginPath();c.rect(0,0,VW,bottom);c.clip();c.drawImage(pic,(VW-dw)/2,bottom-dh,dw,dh);c.restore();
  const fade=c.createLinearGradient(0,bottom*.6,0,bottom*1.12);fade.addColorStop(0,p.fog+'00');fade.addColorStop(1,p.fog);
  c.fillStyle=fade;c.fillRect(0,bottom*.6,VW,bottom*.55);
 }else{
  const sun=c.createRadialGradient(183,182,8,183,182,173);sun.addColorStop(0,'#fff9d68c');sun.addColorStop(1,'#fff9d600');c.fillStyle=sun;c.fillRect(0,0,VW,352);
  for(let i=0;i<25;i++){const x=(57*i+9)%358,y=15+(43*i)%197; sq(c,x,y,1.5+i%4*.75+Math.sin(t*2+i)*.7,i%3===0?p.glint+'ab':'#fff4fc7c');}
  for(let i=0;i<7;i++){const x=((i*87+t*5)%475)-56,y=69+i%4*30;cloud(c,x,y,23+i%3*12,w===3?.56:.31);}
  for(let row=0;row<2;row++){
   c.fillStyle=p.a[row+2]+(row?'83':'5f');c.beginPath();c.moveTo(0,224);
   for(let i=0;i<10;i++){const x=i*40;c.quadraticCurveTo(x+13,166+(i*13+row*29)%45,x+42,226-row*5);}
   c.lineTo(VW,345);c.lineTo(0,345);c.fill();
  }
 }
 skyDetail2D(c,w,t);
if(w===4){const path=[[181,77],[183,103],[187,150],[194,189],[205,219],[197,219],[190,202],[173,202],[166,219],[158,219],[170,182],[175,146],[179,105]];poly(c,path,'#544059');line(c,168,193,194,193,'#654658',3);line(c,174,166,188,166,'#654658',2);line(c,180,77,180,62,'#654658',1.4);box(c,153,172,56,4,1,'#734f58');for(const [i,ladybug] of [true,false].entries()){c.save();c.translate(153+i*28,138);c.scale(.24,.24);parisGuest(c,ladybug);c.restore();}}
 if(w===3&&poster?.naturalWidth){
   c.save();c.shadowColor='#ff8cf0';c.shadowBlur=22;box(c,70,73,220,151,15,'#ffd9fd');c.shadowBlur=0;
   c.beginPath();c.roundRect(74,77,212,143.6,11);c.clip();c.drawImage(poster,74,77,212,143.6);c.restore();
   line(c,93,221,93,247,'#ceadf0',4);line(c,267,221,267,247,'#ceadf0',4);
   for(let i=0;i<7;i++)sq(c,87+i*30,233,3,'#f9d9ff');
 }
 if(w===5&&!hasPic){
  // The store's far wall and the big red sign hanging over the aisle, with a yellow price tag.
  c.fillStyle=grad(c,146,262,['#fff3da','#ecd3ad']);c.fillRect(0,146,VW,116);
  box(c,0,146,VW,7,0,'#e8cfa6');
  c.save();c.shadowColor='#ffb570';c.shadowBlur=20;box(c,42,26,276,72,13,'#c1262f');c.shadowBlur=0;
  box(c,48,32,264,42,9,'#e0332e');
  c.fillStyle='#fff6e6';c.font='900 29px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('קופה ראשית',180,54,232);
  box(c,48,74,264,9,4,'#fbe8c4');
  for(let i=0;i<8;i++)box(c,54+i*33,77,13,4,1.5,i%2?'#f6c14e':'#fff6e6');
  poly(c,[[286,86],[332,86],[342,120],[296,120]],'#ffd34a');ellipse(c,322,95,4.4,4.4,'#c1262f');
  c.fillStyle='#a8281a';c.font='900 15px Arial,sans-serif';c.fillText('1+1',314,110,44);
  line(c,88,16,88,30,'#8d2430',3);line(c,272,16,272,30,'#8d2430',3);
  c.restore();
 }
 if(w===6&&!hasPic){
  // Turquoise sea, karst cliffs, palms and the carved stone sign standing above the treeline.
  const sea=grad(c,146,214,['#9ff2e2','#3cc6ce','#2192b4']);c.fillStyle=sea;c.fillRect(0,146,VW,78);
  for(let i=0;i<3;i++){const x=[46,152,280][i],top=[118,104,132][i];
   poly(c,[[x-34,224],[x-17,158],[x+2,top],[x+20,160],[x+36,224]],i%2?'#4f8a62':'#3f7554');
   poly(c,[[x-4,224],[x+3,168],[x+14,172],[x+15,224]],'#2f5b45');}
  for(let i=0;i<5;i++){const x=22+i*78,y=196+((i*29)%12);ellipse(c,x,y,24,3,'#d9fbf4');}
  c.save();c.shadowColor='#2c6b5a';c.shadowBlur=18;box(c,84,90,192,48,9,'#e9d7a4');c.shadowBlur=0;
  box(c,89,95,182,34,7,'#f4e6ba');
  c.fillStyle='#8a7343';c.font='900 27px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('הישרדות',180,112,166);
  c.restore();
  for(const [px,py,s] of [[30,216,1],[330,214,.92],[96,234,.7],[268,238,.64]])palm2d(c,px,py,s);
 }
}
function floor(c:C,p:Palette,w:number,scroll:number,cam:number){
 const g=grad(c,hor,VH,[p.fog,p.land,shade(p.land,-24)]);c.fillStyle=g;c.fillRect(0,hor+2,VW,VH);
 for(const side of [-1,1]){
   plane(c,side*145,side*385,0,reach,0,p.edge,cam);
   plane(c,side*147,side*161,0,reach,0,shade(p.edge,27),cam);
   plane(c,side*160,side*177,0,reach,0,shade(p.edge,-21),cam);
   if(w===1)plane(c,side*212,side*287,0,reach,0,'#733949',cam);
   if(w===3)plane(c,side*168,side*210,0,reach,0,'#8582dc',cam);
   if(w===5)plane(c,side*166,side*214,0,reach,0,'#f7e7c8',cam);
   if(w===6)plane(c,side*206,side*292,0,reach,0,'#5fd3d8',cam);
   if(w===6)plane(c,side*214,side*290,0,reach,0,'#9df0e4',cam);
   for(let j=0;j<17;j++){
     const z=((j/17+scroll)%1)*reach, z2=Math.min(z+.045,reach);if(z<.018)continue;
     plane(c,side*170,side*377,z,z2,0,j%2?p.glass+'40':shade(p.edge,-24)+'27',cam);
   }
 }
 plane(c,-146,146,0,reach,0,p.asphalt,cam);
 plane(c,-145,-140,0,reach,0,shade(p.asphalt,-33),cam);plane(c,140,145,0,reach,0,shade(p.asphalt,-33),cam);
 for(let l=-1;l<=1;l++){
   const x=l*spread;
   plane(c,x-39,x+39,0,reach,0,p.lane,cam);
   for(let j=0;j<26;j++){
    const z=((j/26+scroll)%1)*reach, z2=Math.min(z+.019,reach);if(z<.015)continue;
    plane(c,x-37,x+37,z,z2,0,'#2f123b64',cam);
    plane(c,x-37,x+37,z2,Math.min(z2+.008,reach),0,shade(p.edge,12),cam);
   }
   for(const rail of [-27,27]){
    plane(c,x+rail-3.4,x+rail+3.4,0,reach,0,'#3a304d',cam);
    plane(c,x+rail-1.5,x+rail+1.9,0,reach,.6,p.metal,cam);
   }
 }
 if(w===3){cloud(c,-3,453,45,.4);cloud(c,363,488,50,.35);}
}
function facade(c:C,w:number,p:Palette,side:number,z0:number,z1:number,idx:number,cam:number){
 const x0=side*(161+idx%3*7),x1=side*(265+idx%4*10),h=230+(idx*83)%193,col=p.a[(idx+(side>0?2:0))%5];
 const z=z0+.008,z2=z1-.006; if(z2<=z)return;
 if(w===5){
  // A supermarket shelf unit: cream body, red price header and rows of colourful products.
  endwall(c,x0,x1,z2,0,h,shade('#f8ecd4',-22),cam);
  wall(c,x0,z,z2,0,h,shade('#f8ecd4',-4),cam);
  plane(c,x0,x1,z,z2,h,shade('#f8ecd4',-34),cam);
  wall(c,x0-side*1.2,z,z2,h-40,h,p.a[0],cam);
  wall(c,x0-side*1.7,z,z2,h-36,h-8,shade(p.a[0],26),cam);
  if(idx%2===0){const zc=z+(z2-z)*.5,[lx,ly]=P(x0-side*2.2,zc,h-23,cam),fs=Math.max(5,11*qscale(zc));
   c.save();c.fillStyle='#fff6e6';c.font=`900 ${fs}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';
   c.fillText(idx%4===0?'מבצע':'קופה',lx,ly,86*qscale(zc));c.restore();}
  for(let row=0;row<5;row++){
   const low=26+row*44;if(low+40>h-42)break;
   wall(c,x0-side*1.9,z,z2,low,low+4,p.metal,cam);
   for(let j=0;j<5;j++){
    const zz=z+(z2-z)*(.05+j*.19),zz2=Math.min(z2,z+(z2-z)*(.05+j*.19+.15));if(zz2<=zz)continue;
    const kind=(idx+j+row)%5,ph=low+12+((idx+row*3+j*5)%4)*7;
    wall(c,x0-side*2.4,zz,zz2,low+4,ph,[p.a[0],p.trim,p.a[2],p.a[4],p.a[1]][kind],cam);
    wall(c,x0-side*2.6,zz+.002,zz2-.002,low+4,low+10,shade([p.a[0],p.trim,p.a[2],p.a[4],p.a[1]][kind],-34),cam);
   }
  }
  wall(c,x0-side*.6,z,z2,0,26,shade('#c96a4a',-30),cam);
  return;
 }
 if(w===6){
  // Jungle edge: a hedge of bushes, palms, a thatched hut and a burning torch by the path.
  const s=qscale(z2),[bx,by]=P(x0+side*14,z2,0,cam);
  endwall(c,x0,x1,z2,0,h*.5,shade(p.a[0],-32),cam);
  wall(c,x0,z,z2,0,h*.48,shade(p.a[0],-20),cam);
  for(let j=0;j<4;j++){
   const zq=z+((z2-z)*(j+.6))/4.4,[ux,uy]=P(x0-side*(2+j*7),zq,0,cam),us=qscale(zq);
   ellipse(c,ux,uy-42*us,42*us,32*us,j%2?'#1f8a5e':'#28a76c');
   ellipse(c,ux-12*us,uy-62*us,26*us,21*us,'#37bd7c');
  }
  palm2d(c,bx,by,s*1.6,side*.35);
  palm2d(c,bx+side*34*s,by+7*s,s*1.2,-side*.3);
  if(idx%3===1)hut2d(c,bx+side*8*s,by+3*s,s*1.7);
  else torch2d(c,bx-side*26*s,by,s*1.35,cam*.1+idx);
  return;
 }
 // Roof, front faces, and shaded inner wall.
 const roof=shade(col,-30), face=shade(col,17);
 endwall(c,x0,x1,z2,0,h,face,cam);
 wall(c,x0,z,z2,0,h,col,cam);
 plane(c,x0,x1,z,z2,h,roof,cam);
 wall(c,x0-side*3,z,z2,h-12,h+2,shade(col,31),cam);
 endwall(c,x0,x1,z2,h-14,h+2,shade(col,31),cam);
 for(let j=0;j<2;j++){
  const dz=(z2-z)*.39,zw=z+(z2-z)*(.10+j*.46);
  for(let row=0;row<5;row++){
   const low=53+row*56;if(low+24>h-13)continue;
   wall(c,x0-side*1.3,zw,zw+dz,low,low+27,shade(col,-47),cam);
   wall(c,x0-side*1.5,zw+.002,zw+dz-.002,low+3,low+24,(row+idx)%3===0?p.glass:shade(p.glass,-28),cam);
   wall(c,x0-side*1.7,zw+dz*.49,zw+dz*.59,low+2,low+24,shade(col,29),cam);
   wall(c,x0-side*1.8,zw,zw+dz,low,low+3,p.metal,cam);
   wall(c,x0-side*.7,z,z2,low-7,low-5,shade(col,-24),cam);
  }
 }
 wall(c,x0-side*.4,z,z2,0,14,shade(col,-32),cam);
 const a=z+(z2-z)*.21,b=z+(z2-z)*.77;
 if(w===0||w===2){
   plane(c,x0,x0-side*27,a,b,39,p.glass,cam);
   for(let j=0;j<5;j++){const k=(b-a)/5;plane(c,x0,x0-side*27,a+j*k,a+j*k+k*.56,39,j%2?p.trim:shade(col,20),cam);}
   wall(c,x0-side*27,a,b,33,39,p.trim,cam);
   wall(c,x0-side*.5,a,b,5,31,shade(col,-39),cam);
   wall(c,x0-side*.6,a+.003,b-.002,9,27,p.glass,cam);
 }else{
   wall(c,x0-side*.7,a,b,6,39,shade(col,-39),cam);
   wall(c,x0-side*.8,a+.003,b-.003,12,33,p.glass,cam);
 }
 if(w===1&&idx%3===0){const [x,y]=P(x0+side*30,z2,h,cam),s=qscale(z2);box(c,x-9*s,y-52*s,18*s,56*s,3*s,shade(col,-21));box(c,x-11*s,y-53*s,22*s,8*s,2*s,p.glass);cloud(c,x+9*s,y-65*s,12*s,.35);}
 if(w===2&&idx%2===0){const [x,y]=P(x0+side*19,z2,h,cam),s=qscale(z2);ellipse(c,x,y,18*s,12*s,p.metal);sq(c,x,y-17*s,10*s,p.glass);}
 if(w===3&&idx%2===0){const [x,y]=P(x0,z2,h*.62,cam),s=qscale(z2);poly(c,[[x,y],[x-side*s*139,y-s*146],[x-side*s*177,y-s*93]],p.glass+'31');ellipse(c,x,y,10*s,8*s,'#5547a5');ellipse(c,x,y,7*s,6*s,p.glass);}
 if(w===0&&idx%3===0){const [x,y]=P(x0+side*18,z2,h,cam),s=qscale(z2);line(c,x,y,x,y-27*s,'#fff1fe',5*s);ellipse(c,x,y-33*s,18*s,14*s,p.trim);ellipse(c,x-3*s,y-38*s,7*s,4*s,'#fff2fda0');}
}
function flyover(c:C,p:Palette,w:number,z:number,cam:number,t:number){
 const k=qscale(z), l=P(-172,z,282,cam),r=P(172,z,282,cam), midX=(l[0]+r[0])/2;
 if(l[1]<-45||l[1]>370)return;
 const drawRibbon=(from:number,to:number,sag:number,shift:number,col:string,deep:string)=>{
  c.beginPath(); c.moveTo(from,l[1]+shift);c.quadraticCurveTo(midX,l[1]+shift+sag,to,l[1]+shift+1);
  c.quadraticCurveTo(midX,l[1]+shift+sag+9*k,from,l[1]+shift+8*k);c.closePath();c.fillStyle=col;c.fill();
  c.beginPath();c.moveTo(from,l[1]+shift+6*k);c.quadraticCurveTo(midX,l[1]+shift+sag+7*k,to,l[1]+shift+3*k);c.strokeStyle=deep;c.lineWidth=2*k;c.stroke();
 };
 if(w===3){
  if(l[1]<227)return;
  const bx=midX,y=l[1]+27*k;
  line(c,l[0],l[1],r[0],r[1],p.top,6*k);line(c,l[0],l[1]+7*k,r[0],r[1]+7*k,p.a[2],4*k);
  for(let j=0;j<5;j++){const x=l[0]+(r[0]-l[0])*(j+.5)/5;box(c,x-4*k,l[1]+5*k,8*k,7*k,2*k,p.glass);if(z>.13)poly(c,[[x-3*k,l[1]+10*k],[x+4*k,l[1]+10*k],[x+(j-2)*13*k+17*k,y+76*k],[x+(j-2)*13*k-18*k,y+76*k]],j%2?'#f8b7f02b':'#9ae8ff2c');}
  if(z>.5)sq(c,bx,y+2*k,5*k,p.glint);
 }else if(w===1){
  line(c,l[0],l[1],r[0],r[1],shade(p.top,-30),10*k);line(c,l[0],l[1]-3*k,r[0],r[1]-3*k,p.metal,3*k);
  for(let j=0;j<4;j++){const x=l[0]+(r[0]-l[0])*(j+1)/5;box(c,x-9*k,l[1]-5*k,18*k,16*k,3*k,p.a[0]);line(c,x-6*k,l[1]+8*k,x+6*k,l[1]+8*k,p.glass,2*k);}
  if(z>.22){box(c,midX-30*k,l[1]-8*k,60*k,19*k,4*k,'#5f314d');c.fillStyle=p.glint;c.font=`700 ${10*k}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText('CACAO',midX,l[1]+2*k);}
 }else if(w===5){
  // A hanging supermarket banner across the aisle: red ribbon, a big white price board and tags.
  drawRibbon(l[0],r[0],24*k,0,'#e0332e','#8d1f26');
  box(c,midX-48*k,l[1]+15*k,96*k,21*k,3*k,'#fff3da');
  c.fillStyle='#c1262f';c.font=`900 ${12*k}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('מבצע 1+1',midX,l[1]+26*k,88*k);
  for(const j of [-1,1])poly(c,[[midX+j*58*k,l[1]+18*k],[midX+j*40*k,l[1]+18*k],[midX+j*36*k,l[1]+40*k],[midX+j*55*k,l[1]+40*k]],'#ffd34a');
 }else if(w===6){
  // A palm-frond arch over the track, lit by torches at both ends.
  drawRibbon(l[0],r[0],26*k,0,'#2aa06a','#1b6d4c');
  for(let j=0;j<9;j++){const f=(j+.5)/9,x=l[0]+(r[0]-l[0])*f,y=l[1]+4*f*(1-f)*26*k-5*k;
   c.save();c.translate(x,y);c.rotate((f-.5)*1.2);ellipse(c,0,0,16*k,5.4*k,j%2?'#37bd7c':'#1f8a5e');c.restore();}
  torch2d(c,l[0],l[1]+9*k,k*.95,t);torch2d(c,r[0],r[1]+9*k,k*.95,t+1);
 }else{
  drawRibbon(l[0],r[0],31*k,0,p.a[2],p.trim);drawRibbon(l[0]-5*k,r[0]+5*k,24*k,17*k,p.a[3],p.glass);
  for(let j=0;j<7;j++){
   const f=(j+.42)/7, x=l[0]+(r[0]-l[0])*f, y=l[1]+17*k+4*f*(1-f)*13*k;
   if(w===2){sq(c,x,y+8*k,4.2*k,p.glint);ellipse(c,x,y+8*k,7*k,7*k,p.glass+'5e');}
   else poly(c,[[x-5*k,y],[x+7*k,y],[x+Math.sin(t*3+j)*3*k,y+16*k]],p.a[(j+1)%5]);
  }
 }
}
function signals(c:C,w:number,p:Palette,z:number,idx:number,cam:number,t:number){
 const side=idx%2?-1:1, [x,y]=P(side*153,z,0,cam), k=qscale(z);
 if(w===5){
   // A price sign on a pole: a red board, a big discount and a yellow tag.
   line(c,x,y,x,y-84*k,'#b6c0cb',4*k);
   box(c,x-25*k,y-106*k,50*k,27*k,3*k,'#e0332e');
   box(c,x-25*k,y-82*k,50*k,3.4*k,1.4*k,'#b4272a');
   c.fillStyle='#fff6e6';c.font=`900 ${11*k}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(idx%2?'מבצע':'-30%',x,y-92*k,42*k);
   poly(c,[[x+15*k,y-106*k],[x+31*k,y-106*k],[x+36*k,y-89*k],[x+19*k,y-89*k]],'#ffd34a');
   ellipse(c,x+26*k,y-101*k,2.2*k,2.2*k,'#c1262f');
   return;
 }
 if(w===6){torch2d(c,x,y,k*1.15,t+idx);return;}
 if(idx%3===0){
   line(c,x,y,x,y-96*k,shade(p.top,-24),4*k);
   ellipse(c,x,y-92*k,10*k,7*k,p.metal+'9e');
   box(c,x-5*k,y-97*k,10*k,13*k,3*k,p.glint);
   const across=P(-side*168,z,88,cam), start=P(side*157,z,88,cam);
   c.beginPath();c.lineWidth=1.5*k;c.strokeStyle=p.top+'b5';c.moveTo(start[0],start[1]);c.quadraticCurveTo(mid,start[1]+27*k,across[0],across[1]);c.stroke();
   for(let j=0;j<8;j++){
    const f=j/8,x0=start[0]+(across[0]-start[0])*f,yy=start[1]+4*f*(1-f)*12*k;
    poly(c,[[x0,yy],[x0-side*10*k,yy-1*k],[x0-side*4*k+Math.cos(t*5+j)*2*k,yy+12*k]],p.a[(j+idx)%5]);
   }
 }else{
   const rise=w===3?40+13*Math.sin(t*2.5+idx):11+3*Math.cos(t*6+idx);
   ellipse(c,x,y,9*k,3.5*k,'#50255565');c.save();c.translate(x,y-rise*k);c.rotate(.16*Math.sin(t*2+idx));c.scale(k*1.45,k*1.45);themeIcon(c,w,idx%4);c.restore();
 }
}
function barGate(c:C,x:number,y:number,s:number){
 const half=25*s,h=92*s;
 for(const side of [-1,1]){box(c,x+side*half-2.2*s,y-h,4.4*s,h,1.6*s,'#5a3f66');box(c,x+side*half-3.4*s,y-2.5*s,6.8*s,2.6*s,1,'#33253f');}
 box(c,x-half-3.4*s,y-h-7*s,(half+3.4*s)*2,9*s,2.2*s,'#ff7bcd');
 box(c,x-half-3.4*s,y-h-2*s,(half+3.4*s)*2,4*s,1.2*s,'#3a1b4d');
 box(c,x-19*s,y-h+2.6*s,38*s,13*s,2*s,'#ffd75e');
 c.fillStyle='#3a1b4d';c.font=`800 ${8.6*s}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText('להתכופף',x,y-h+9.4*s,34*s);
}
const world0=(w:number)=>w*2+1;
function laneTrain(c:C,w:number,lane:number,z:number,cam:number,cars=3){
 const p=trainThemes[w],side=lane*spread;
 for(let i=cars-1;i>=0;i--){
  const at=z-i*.093;if(at<.015)continue;
  const k=qscale(at),[x,y]=P(side,at,0,cam),a=29*k,b=43*k;
  const [bx,by]=P(side,Math.max(0,at-.093),0,cam),bb=28*qscale(Math.max(0,at-.093));
  const face=x+(x>=mid?-a:a),remote=bx+(x>=mid?-bb:bb);
  poly(c,[[face,y-b],[remote,by-b*.82],[remote,by-3*k],[face,y-3*k]],shade(p.body,-31));
  poly(c,[[x-a,y-b],[x+a,y-b],[bx+bb,by-b*.82],[bx-bb,by-b*.82]],p.roof);
  box(c,x-a,y-b,a*2,b,3*k,p.body);box(c,x-a,y-b,a*2,4*k,2*k,p.roof);
  box(c,x-a,y-9*k,a*2,3*k,1*k,p.trim);
  for(const j of [-1,1]){const u=x+j*a*.48;box(c,u-9*k,y-32*k,18*k,14*k,2*k,p.glass);ellipse(c,u,y-9*k,3.2*k,2.9*k,'#fff1d3');ellipse(c,u,y+1.1*k,4*k,2.1*k,p.glass);}
  if(i===cars-1&&trainGuests(w).length){for(let j=0;j<3;j++){const u=x+(j-1)*a*.57;c.save();c.translate(u-5*k,y-33*k);c.scale(k*.103,k*.103);paintTrainGuest(c,w,j);c.restore();}}
  // The town name band: as large and as high-contrast as the side of the car allows.
  if(i===0){const labels=labelsFor(w),label=labels[(((lane+2)%3)+world0(w))%labels.length],fs=Math.max(9.5,10.6*k);
   box(c,x-a+2*k,y-b*.46,a*2-4*k,fs*1.5,1.8*k,'#1c0f31');
   box(c,x-a+2*k,y-b*.46+fs*.75-1.6*k,a*2-4*k,1.6*k,1*k,p.trim);
   c.fillStyle='#fff6e2';c.font=`900 ${fs}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y-b*.46+fs*.02,a*2-8*k);}
  if(i===0){if(w===0||w===1)box(c,x+7*k,y-b-9*k,6*k,9*k,1.5*k,p.trim);if(w===2)box(c,x-2*k,y-b-10*k,4*k,10*k,1.5*k,p.trim);if(w===3)ellipse(c,x,y-b-4*k,5*k,2.5*k,p.trim);if(w===4)line(c,x+8*k,y-b,x+4*k,y-b-10*k,p.trim,1.8*k);if(w===5){box(c,x+11*k,y-b-14*k,13*k,14*k,3*k,p.trim);box(c,x+9*k,y-b-5*k,4*k,7*k,1*k,p.body);}if(w===6){box(c,x-10*k,y-b-5*k,20*k,5*k,2.4*k,'#b07a44');box(c,x-6*k,y-b-9*k,12*k,3.2*k,1.4*k,'#8a5a34');line(c,x+9*k,y-b,x+6*k,y-b-13*k,'#8a5a34',2*k);poly(c,[[x+1*k,y-b-13*k],[x+6*k,y-b-26*k],[x+11*k,y-b-15*k]],'#ff8a2b');poly(c,[[x+4*k,y-b-15*k],[x+6*k,y-b-22*k],[x+9*k,y-b-16*k]],'#ffe073');}}
 }
}
/** A power-up pickup on the 2D track: the magnet or the chilli pepper in a glowing ring. */
function powerIcon(c:C,kind:'magnet'|'chili',x:number,y:number,s:number,t:number,tz=false){
 const ring=kind==='magnet'?'#7ff2ff':'#ffbe4a';
 c.save();c.translate(x,y);
 ellipse(c,0,0,s*3.2,s*2.4,kind==='magnet'?'#7ff2ff2e':'#ff8a4a33');
 c.strokeStyle=ring;c.lineWidth=Math.max(1.3,s*.30);c.beginPath();c.ellipse(0,0,s*2.4,s*1.8,0,0,7);c.stroke();
 c.scale(s,s);c.rotate(Math.sin(t*2.4)*.12);
 // D38: the two powers as סבתא ציונה sees them — a collecting pole with tongs, and a sufganiyah.
 if(tz){ if(kind==='magnet')poleIcon(c,0,0,.42,t); else sufganiyaIcon(c,0,0,.46,t); c.restore(); return; }
 if(kind==='magnet'){
  c.strokeStyle='#e5324f';c.lineWidth=1.05;c.lineCap='butt';c.lineJoin='round';
  c.beginPath();c.arc(0,-.1,1.45,Math.PI,0);c.moveTo(-1.45,-.1);c.lineTo(-1.45,1.15);c.moveTo(1.45,-.1);c.lineTo(1.45,1.15);c.stroke();
  c.fillStyle='#eef3fb';c.fillRect(-2.0,1.05,1.05,.95);c.fillRect(.95,1.05,1.05,.95);
 } else {
  c.fillStyle='#e02b2b';c.beginPath();c.moveTo(-.55,-1.45);c.bezierCurveTo(.9,-1.85,2,.55,1.3,2.05);c.bezierCurveTo(.6,3.3,-1.6,3.5,-2.5,2.8);c.bezierCurveTo(-1.65,1.55,-1.55,-.4,-.55,-1.45);c.fill();
  c.fillStyle='#ff8f8f';c.beginPath();c.ellipse(.35,-.35,.30,.72,-.42,0,6.3);c.fill();
  c.strokeStyle='#3f9b4a';c.lineWidth=.52;c.lineCap='round';c.beginPath();c.moveTo(-.55,-1.45);c.bezierCurveTo(-.15,-2.25,.65,-2.55,1.35,-2.35);c.stroke();
 }
 c.restore();
}
/** D30: the 2D walkers of "החיפושית המופלאה" and "הישרדות" — a strolling figure beside the lanes with
 *  a real walk cycle (swinging legs and arms, a bob on every step), the same three behaviours as the
 *  3D scene: towards the camera, away from it, or swaying and waving on one spot. Decoration only. */
const walkerTops=['#ff8fc0','#8f7bff','#69dcc4','#ffc45a'],walkerLegs=['#4b4b92','#5c6b8f','#7a5b52','#3d3d63','#46305f'];
function drawWalker(c:C,x:number,y:number,s:number,t:number,i:number,k:Walker){
 const hair=hairOf(starter,k.girl),top=walkerTops[k.look.top%walkerTops.length],legs=walkerLegs[k.look.pants%walkerLegs.length];
 const back=k.mode==='away',sway=k.mode==='sway';
 const step=Math.sin(t*(sway?3.2:7.6)+i*1.9),swing=step*.95,bob=Math.abs(step)*1.5*s;
 const w=9.5*s,h=34*s;
 ellipse(c,x,y+1,11*s,3.6*s,'#2b163d38');
 c.save();c.translate(x,y-bob);
 for(const sg of [-1,1]){c.save();c.translate(sg*3.0*s,0);c.rotate(sg*(sway?1.5:swing)*.32);
  box(c,-1.9*s,-h*.44,3.8*s,h*.44,1.5*s,legs);c.restore();}
 box(c,-w*.5,-h*.90,w,h*.50,2.8*s,top);
 for(const sg of [-1,1]){c.save();c.translate(sg*w*.52,-h*.86);
  if(sg===1&&sway){c.rotate(-2.25-.28*Math.sin(t*7.4));box(c,-1.4*s,-h*.42,2.9*s,h*.42,1.4*s,top);ellipse(c,0,-h*.45,1.9*s,2.1*s,'#ffd2a5');}
  else{c.rotate(sg*swing*.30);box(c,-1.4*s,0,2.9*s,h*.40,1.4*s,top);}
  c.restore();}
 ellipse(c,0,-h*1.00,5.3*s,5.8*s,'#ffd2a5');
 ellipse(c,0,-h*1.06,5.8*s,4.9*s,hair.color);
 ellipse(c,0,-h*.99,5.0*s,4.2*s,back?hair.color:hair.strand);
 c.restore();
}
function walkers2D(c:C,w:number,sc:number,t:number,cam:number){
 const list=worldWalkers[w]||[];
 for(let i=0;i<list.length;i++){
  const k=list[i],sx=k.side*(146+(k.near?0:22));
  if(k.mode==='sway'){const [x,y]=P(sx,.20,0,cam);if(x>-60&&x<VW+60)drawWalker(c,x,y,qscale(.20)*.72,t,i,k);continue;}
  const q=((((sc*(k.mode==='away'?-.62:.62)+i*.31+k.phase*.013)%1)+1)%1),z=.07+q*.99;
  const [x,y]=P(sx,z,0,cam);
  if(x<-60||x>VW+60)continue;
  drawWalker(c,x,y,qscale(z)*.66,t,i,k);
 }
}
export function immersive(c:C,r:Race,p:Profile,ims:Record<string,HTMLImageElement>, preview=false){
 const w=r.world,pal=base[w],t=r.t,cam=r.visualLane*8,sc=r.scroll;
 sky(c,w,t,ims.poster);floor(c,pal,w,sc,cam);
 const blocks=Array.from({length:10},(_,i)=>({i,z:((i/10+sc*.96)%1)*1.18-.036})).sort((a,b)=>a.z-b.z);
 for(const {i,z} of blocks){if(z<.005)continue;for(const side of [-1,1])facade(c,w,pal,side,z,Math.min(1.32,z+.09),i,cam);}
 for(const {i,z} of blocks){if(z>.045)signals(c,w,pal,z,i,cam,t);}
 for(let i=0;i<4;i++){const z=(i/4+sc*.94)%1*1.15;if(z>.10)flyover(c,pal,w,z,cam,t);}
 for(let i=0;i<14;i++){
   const q=(i*.119+sc*.74)%1,z=.13+q*1.05, side=i%2?1:-1, [x,y]=P(side*(165+i%3*8),z,4,cam);if(x<-35||x>VW+35)continue;
   const s=qscale(z)*(.58+(i%3)*.13);const lift=w===3?40:0;
   ellipse(c,x,y,10*s,3*s,'#2f16483a');c.save();c.translate(x,y-lift*s+4*Math.sin(i+4*t));c.rotate(Math.cos(i+t)*.22);c.scale(s,s);themeIcon(c,w,(i+1)%4);c.restore();
 }
 walkers2D(c,w,sc,t,cam);
 const ordered=r.items.filter(e=>e.z>=0).slice().sort((a,b)=>a.z-b.z);
 // D38: סבתא ציונה collects bottles, and Toto runs after her instead of the policewoman.
 const tz=skinOf(r.runner)==='bottles';
 const active=getGirl(r.runner), chase=getGirl(r.chaser), jump=altitude(r)*1.65;
 const chaseLane=r.visualLane*.64+Math.cos(t*.86)*.7;
 for(const item of ordered){
  const x=qx(item.lane,item.z,cam),y=qy(item.z),s=qscale(item.z);
  if(item.type==='coin'){const cy=y-(23+(item.roof?ROOF_HEIGHT*1.65:0))*s;
  // D38: bottles and cans for סבתא ציונה (a beer bottle for the golden one) — same values.
  if(tz)(item.special?beerArt(c,x,cy,s*1.32,t+item.z*4):bottleArt(c,x,cy,s*1.2,t+item.z*4,item.z));
  else coin(c,x,cy,s*1.18,t+item.z*4);}
  else if(item.type==='train'){laneTrain(c,w,item.lane,item.z,cam,carsOf(item));}
  else if(item.type==='bar'){barGate(c,x,y,s);}
  else if(item.type==='magnet'||item.type==='chili'){powerIcon(c,item.type,x,y-42*s,s*1.9,t+item.z*3,tz);}
  else{
   const wide=24*s, zBack=Math.max(0,item.z-.14), xBack=qx(item.lane,zBack,cam), yBack=qy(zBack), back=qscale(zBack)*23;
   poly(c,[[x-wide-2,y-1],[x+wide+2,y-1],[xBack+back,yBack],[xBack-back,yBack]],'#22123066');
   poly(c,[[x-wide,y-3*s],[x+wide,y-3*s],[xBack+back,yBack-8*s],[xBack-back,yBack-8*s]],shade(pal.a[1],25));
   poly(c,[[x+wide,y-3*s],[x+wide,y-14*s],[xBack+back,yBack-17*s],[xBack+back,yBack-8*s]],shade(pal.top,-21));
   poly(c,[[x-wide,y-14*s],[x+wide,y-14*s],[xBack+back,yBack-17*s],[xBack-back,yBack-17*s]],pal.glass);
   ellipse(c,x,y-1,25*s,5*s,'#2c123563');
   box(c,x-23*s,y-10*s,46*s,10*s,2*s,shade(pal.top,-28));
   box(c,x-21*s,y-8*s,42*s,3.6*s,1*s,pal.metal);
   blocker(c,x,y-7*s,s*1.12,w);
  }
 }
 const staring=r.stare>0, fallP=r.fall>0?1-r.fall/FALL_TIME:0, catchP=r.catchT>0?Math.min(1,r.catchT/CATCH_TIME):0;
 const down=fallP>0?fallP:(catchP>0?1:0), tumble=down*down*(3-2*down), rx=qx(r.visualLane,1,cam);
 if(!preview){
  // On a vehicle roof the policewoman climbs up after the runner and runs along the roof behind her.
  const roofRise=altitude(r)*1.65;
  const chx=staring?mid:(catchP>0?rx+27:qx(chaseLane,1.24,cam)),chy=qy(staring?1.30:(catchP>0?1.02:1.24))-(staring||catchP>0?0:roofRise);
  c.save();c.translate(chx,chy);c.rotate(staring?0:Math.cos(t*.86)*.043);
  // Face-on, standing still while she stares; then running on the runner's lane right behind her; then she holds her.
  if(r.chaser==='toto'){
   // D38: Toto the white Maltese plays the same three beats — waits facing her, runs after her, jumps on her.
   petArt(c,'maltese',6,staring||catchP>0?0:-Math.abs(Math.sin(t*16))*3.2,staring?2.5:(catchP>0?2.3:2.1),t,staring||catchP>0?1:0);
  } else officer(c,0,staring||catchP>0?0:-Math.abs(Math.sin(t*16))*2.8,staring?1.44:(catchP>0?1.3:1.17),undefined,t*16);
  c.restore();
 }
 const running=r.status==='running'&&r.fall<=0&&r.catchT<=0,gait=Math.abs(Math.sin(t*18));
 // Power-up glow around her: cyan rings for the magnet, a pulsing red heat for the chilli pepper.
 if(!preview&&(r.magnetT>0||r.chiliT>0)){
  const ph=Math.abs(Math.sin(t*(r.chiliT>0?11:6)));
  if(r.chiliT>0){c.save();c.globalAlpha=.16+.24*ph;ellipse(c,rx,FT-72,54,88,'#ff2a18');c.restore();}
  if(r.magnetT>0){
   c.save();c.globalAlpha=.20+.20*ph;ellipse(c,rx,FT-8,96,30,'#7ff2ff');
   c.globalAlpha=.5+.4*ph;c.strokeStyle='#7ff2ff';for(let i=0;i<3;i++){c.lineWidth=2.3;c.beginPath();c.ellipse(rx,FT-8-5*i,70+i*22,19+i*7,0,0,7);c.stroke();}
   c.restore();
  }
 }
 // D39: her pet runs behind her — a step up the track and to her side; decoration only, the engine
 // has never heard of it. Drawn before the runner so she stays in front.
 const pet=petOf(p,r.runner);
 if(pet){const [px,py]=P((r.visualLane*.64-.58)*spread,.84,0,cam);petArt(c,pet.id,px,py,qscale(.84)*1.15,t,r.fall>0?1:0);}
 c.save();c.translate(rx+6*tumble,FT);c.rotate(clamp((r.lane-r.visualLane)*.32,-.18,.18)+.028*Math.sin(t*18)+tumble*1.0);
 avatar(c,0,0,1.94,ims[active.id],outfitFor(p,active.id),active.tint,t*18,jump+(running?gait*2.4:0),'#fff1ff',crouchAmount(r),hairOf(p,active.id));c.restore();
 for(let j=0;j<10;j++){const k=(t*.55+j*.141)%1,sg=j%2?1:-1,x=mid+sg*(90+80*k),y=330+340*k;
   if(k>.55)line(c,x,y,x+sg*8*k,y+19*k,w===3?'#dec4ff4f':pal.glass+'4b',1.2+.7*k);
 }
 for(const e of r.sparks){
  const lane=(e.x-180)/85;ellipse(c,qx(lane,1,cam),FT-(353-e.y)*1.5,1.8+5*e.life,1.8+5*e.life,`rgba(255,223,118,${Math.min(1,e.life*2.8)})`);
 }
 const v=c.createLinearGradient(0,VH-195,0,VH);v.addColorStop(0,'#120a2800');v.addColorStop(1,'#18072552');c.fillStyle=v;c.fillRect(0,VH-195,VW,195);
}
