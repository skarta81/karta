import {worlds,type Outfit} from './data';
export const W=360,H=420, horizon=164, foot=353;
export type C=CanvasRenderingContext2D;
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
export function ellipse(c:C,x:number,y:number,rx:number,ry:number,fill:string){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
export function poly(c:C,ps:number[][],fill:string){c.fillStyle=fill;c.beginPath();ps.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();}
export function box(c:C,x:number,y:number,w:number,h:number,r:number,fill:string){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fill();}
export function line(c:C,x:number,y:number,x2:number,y2:number,color:string,w:number){c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function grad(c:C,y:number,y2:number,colors:readonly string[]){let g=c.createLinearGradient(0,y,0,y2);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;}
function star(c:C,x:number,y:number,r:number,color:string){poly(c,[[x,y-r],[x+r*.24,y-r*.23],[x+r,y],[x+r*.24,y+r*.23],[x,y+r],[x-r*.24,y+r*.23],[x-r,y],[x-r*.24,y-r*.23]],color);}
function cloud(c:C,x:number,y:number,r:number,col:string){ellipse(c,x-r*.67,y,r*.7,r*.25,col);ellipse(c,x+r*.55,y,r*.65,r*.25,col);ellipse(c,x-r*.16,y-r*.2,r*.44,r*.42,col);ellipse(c,x+r*.37,y-r*.13,r*.55,r*.3,col);}
export const Y=(z:number)=>horizon+Math.max(0,z)**1.8*(foot-horizon);
const road=(y:number)=>mix(18,176,(y-horizon)/(H-horizon));
export const X=(lane:number,y:number)=>W/2+lane*road(y)*.64;
export function backdrop(c:C,world:number,t:number,scroll:number,poster:HTMLImageElement|undefined){
 const w=worlds[world]; c.fillStyle=grad(c,0,221,w.sky);c.fillRect(0,0,W,H);
 ellipse(c,179,124,123,67,world===3?'#f1d7ff50':'#fff8f669');
 for(let i=0;i<20;i++) {let x=(i*79+13)%360,y=28+(i*41)%135;star(c,x,y,2+(i%4)*1.55+(Math.sin(t*2+i)+1)*.7,i%3===0?'#fff7b5':'#fffafa9a');}
 for(let i=0;i<5;i++) cloud(c,(i*91+t*(world===3?6:2))%460-50,108+i%3*22,34+(i%2)*10,'#fffaff80');
 if(world===3&&poster?.naturalWidth){
   c.save(); c.shadowColor='#ed85ff';c.shadowBlur=28;
   box(c,73,22,214,147,14,'#fbd6ff');c.shadowBlur=0;
   c.beginPath();c.roundRect(76,25,208,141,11);c.clip();c.drawImage(poster,76,25,208,141);c.restore();
   cloud(c,39,177,57,'#fae7ffc9');cloud(c,319,179,49,'#ebf5ffd1');
 } else {
   for(let i=0;i<11;i++){
    const x=i*35+4, ht=19+(i*29)%52, color=w.accents[i%4];
    if(world===0){line(c,x,159,x,159-ht,'#fff2fd',4);ellipse(c,x,159-ht,13+i%3*2,13+i%3*2,color);ellipse(c,x-4,154-ht,5,3,'#ffffff97');c.strokeStyle='#fff6f5ba';c.lineWidth=2;c.beginPath();c.arc(x,159-ht,8,0,4.6);c.stroke();}
    if(world===1){box(c,x-19,160-ht,39,ht+16,7,color); for(let k=1;k<ht/9;k++)line(c,x-17,162-k*9,x+17,162-k*9,'#3f183d50',2); ellipse(c,x-7,162-ht,6,2,'#fff1d68e');}
    if(world===2){box(c,x-8,159-ht/2,16,ht/2+6,3,color);if(i%3===0){ellipse(c,x,155-ht,15,20,'#e5bcfd');ellipse(c,x,155-ht,12,17,'#ffe5f5');line(c,x-8,155-ht,x-2,148-ht,'#fffaff',2);}else {box(c,x-4,153-ht,8,ht/2,4,i%2?'#ff7d9f':'#ffe6e5');}}
   }
 }
 const hills=world===3?['#e1d5ff','#9e9cf0']:world===1?['#e2a18f','#bf746c']:world===2?['#db8ccc','#c16ba8']:['#fa9bd8','#e36ebb'];
 for(let i=0;i<7;i++)ellipse(c,i*62,190,60,29+(i*4%13),hills[0]);
 c.fillStyle=grad(c,170,H,[hills[1],w.ground]);c.fillRect(0,177,W,H-177);
 if(world===1){c.fillStyle='#74384f';c.beginPath();c.moveTo(0,232);c.bezierCurveTo(55,216,63,255,95,260);c.lineTo(40,420);c.lineTo(0,420);c.fill();}
 if(world===3){cloud(c,28,232,35,'#fff6ffc0');cloud(c,332,264,49,'#fbf2ffca');cloud(c,20,389,49,'#ece2ffb9');cloud(c,345,398,33,'#fff6ffaa');}
 poly(c,[[180-19,164],[180+19,164],[W,H],[0,H]],w.rail);
 poly(c,[[180-15,164],[180+15,164],[350,H],[10,H]],w.path);
 for(let l=-1;l<=1;l++){const off=l*.64; for(const bias of [-.08,.08]){line(c,180+(off+bias)*17,164,180+(off+bias)*172,H,w.rail+'9a',1.7);}}
 for(let i=0;i<23;i++){
  const q=((i/23+scroll)%1+1)%1, y=horizon+q*q*(H-horizon);
  for(let lane=-1;lane<=1;lane++){let x=X(lane,y), d=road(y)*.2;line(c,x-d,y,x+d,y,w.rail+'4e',.6+q*3);}
 }
 for(let i=0;i<8;i++){
   const side=i%2===0?-1:1;const q=(i*.137+t*.20)%1;
   const y=164+q*q*240,x=180+side*(road(y)+mix(14,36,q));
   const f=mix(.44,1.07,q);c.save();
   if(world===3) {c.translate(x-side*(11+8*Math.sin(t+i)),y-55+6*Math.sin(t*2+i));c.rotate(Math.sin(t+i)*.3);}
   else {ellipse(c,x,y+3,9+q*7,3+q*1.5,'#33154426');c.translate(x,y-7+Math.sin(t*3+i)*3);c.rotate(Math.sin(t+i)*.19);}
   c.scale(f,f);themeIcon(c,world,i%4);c.restore();
 }
}
export function coin(c:C,x:number,y:number,s:number,t:number){
 c.save();c.translate(x,y); c.scale(s,s);const r=.53+Math.abs(Math.cos(t*6))*0.47;
 ellipse(c,0,0,13*r,13,'#ffdb744c');ellipse(c,0,0,9.6*r,9.6,'#be791e');ellipse(c,-.5,0,8.3*r,8.3,'#ffca42');ellipse(c,-r*.4,-.4,6.2*r,6.2,'#ffe481');star(c,0,0,4*r,'#ec9d27');c.restore();
}

/** D38: מה סבתא ציונה אוספת. בקבוק או פחית שתייה במקום המטבע הרגיל (אותו שווי: 10) ובקבוק בירה
 *  במקום מטבע הזהב (אותו שווי: 50). 2D בלבד — ה-3D בונה אותם ב-runner3d (buildBottles). */
export function bottleArt(c:C,x:number,y:number,s:number,t:number,z:number){
 const k=Math.abs(Math.round(z*137))%6, col=['#3fa45c','#e0463f','#2f7fd0','#f0b13a','#2f8f8f','#c2568f'][k];
 c.save();c.translate(x,y);c.scale(s,s);
 if(k===5){
  // a can
  box(c,-6.2,-7.4,12.4,15,2.2,'#d7dee8');box(c,-6.2,-7.4,12.4,3.2,1.4,'#b6c0cc');
  box(c,-6.2,4.4,12.4,3.2,1.4,'#b6c0cc');box(c,-6.2,-3.4,12.4,8,1,col);
  ellipse(c,-4.4,-5.4,1.1,3.6,'#ffffff55');
 }else{
  const big=k%3===0?.66:.5;
  ellipse(c,0,7.2,big*10,.26*10,'#260d3152');
  box(c,-big*10,-2,big*20,12,big*5,col);                     // body
  box(c,-big*5.2,-8.4,big*10.4,7,big*3.2,col);               // shoulder
  box(c,-big*3.4,-11,big*6.8,3.6,big*2,col);                 // neck
  ellipse(c,0,-11.4,big*3.8,1.6,'#d9dee6');                  // cap
  box(c,-big*8.6,-0.6,big*17.2,7,big*1.6,'#fff8ec');         // label
  line(c,-big*6.4,2.6,big*6.4,2.6,'#e0463f',1.5);
  ellipse(c,-big*5.6,-.6,1.1,3.2,'#ffffff5e');
 }
 c.restore();
}
/** D38: בקבוק הבירה — המטבע המיוחד של סבתא ציונה. ענבר גדול עם צוואר מוזהב והילה. */
export function beerArt(c:C,x:number,y:number,s:number,t:number){
 c.save();c.translate(x,y);c.scale(s,s);
 const r=.53+Math.abs(Math.cos(t*5))*0.47;
 ellipse(c,0,0,20*r,21,'#ffd7773a');ellipse(c,0,0,15*r,15.6,'#ffd7774d');
 ellipse(c,0,8.4,12.4,2.6,'#260d3152');
 box(c,-6.4,-2.4,12.8,19,3,'#a35c1a');box(c,-2.9,-13.4,5.8,11.6,2,'#a35c1a');
 box(c,-2.6,-17.6,5.2,4.6,1.6,'#f0c250');
 box(c,-5.8,-1.2,11.6,10,1.4,'#fff6e2');line(c,-5,2,5,2,'#d92f30',1.8);
 ellipse(c,-3.8,-1.6,1.2,4.2,'#ffe9b0a0');
 star(c,0,-22.6,3.4,'#ffe9a8');
 c.restore();
}
/** D38: המוט הארוך לאיסוף בקבוקים עם הצבת בקצהו — במקום המגנט של סבתא ציונה. */
export function poleIcon(c:C,x:number,y:number,s:number,t:number){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.10+Math.sin(t*2.6)*.10);
 line(c,-4.4,4.0,2.6,-2.6,'#dbe3ee',1.6);line(c,-4.0,3.6,2.4,-2.4,'#9fb0c4',.5);
 c.strokeStyle='#e5324f';c.lineWidth=1.0;c.lineCap='round';
 c.beginPath();c.moveTo(2.6,-2.6);c.quadraticCurveTo(4.4,-3.2,4.8,-5.2);c.stroke();
 c.beginPath();c.moveTo(2.6,-2.6);c.quadraticCurveTo(4.2,-1.4,5.6,-2.2);c.stroke();
 box(c,3.2,-1.6,1.9,3.4,.7,'#3fa45c');box(c,3.2,-.4,1.9,1.2,.4,'#fff8ec');
 c.restore();
}
/** D38: סופגנייה מתוקה של חנוכה — במקום הפלפל האדום (אותה השפעה: מהירות כפולה וחסינות). */
export function sufganiyaIcon(c:C,x:number,y:number,s:number,t:number){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(Math.sin(t*2.2)*.10);
 ellipse(c,0,0,4.6,3.9,'#f0ae54');ellipse(c,-.5,-.5,4.0,3.3,'#ffcf7d');
 ellipse(c,0,-1.1,2.5,1.4,'#d6273f');ellipse(c,-.5,-1.5,.9,.45,'#ff627c');
 for(let i=0;i<14;i++){const a=i*1.7,r=1.4+(i%4)*.7;ellipse(c,Math.cos(a)*r,Math.sin(a)*r*.8+.2,.28,.28,'#ffffffd0');}
 c.restore();
}
/** D38: חיית המחמד שרצה מאחורי הגברת (2D) — חתול, כלב מלטז לבן, תוכי או כלב בינוני.
 *  דקורטיבית לחלוטין: היא נציירת מעל המסלול ואין לה שום קשר למנוע. */
export function petArt(c:C,kind:string,x:number,y:number,s:number,t:number,still=0){
 const f=t*10.4,v=Math.sin(f)*(1-still);
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,1.2,11,3.2,'#27163866');
 if(kind==='parrot'){
  const flap=Math.sin(f)*(1-still*.8);
  c.translate(0,-26+Math.sin(f*.55)*3.4);
  for(const k of [-1,0,1])poly(c,[[k*1.8,-1],[k*1.8+1.6,-1],[k*3.6+1.6,10],[k*3.6-1.6,10]],k===0?'#1f8b3e':'#2fae4e');
  for(const sg of [-1,1]){c.save();c.translate(sg*3.6,-5);c.rotate(sg*(.45+.85*flap));
   poly(c,[[0,0],[sg*10.5,-3.4],[sg*11.6,3.4],[0,3.6]],'#1f8b3e');poly(c,[[sg*2.6,0],[sg*9.4,-2],[sg*10,2],[sg*2.6,2]],'#37c25c');c.restore();}
  ellipse(c,0,-6,4.4,6.4,'#2fae4e');ellipse(c,0,-4.6,3.0,4.2,'#ffd24a');
  ellipse(c,0,-13.4,3.6,3.6,'#2fae4e');
  poly(c,[[1.4,-14],[4.8,-13],[1.4,-11.4]],'#f0a12a');
  poly(c,[[-1.2,-16.4],[.6,-20.6],[1.8,-16.2]],'#e23b3b');
  ellipse(c,-1.5,-14,.85,.9,'#201a1c');
  c.restore();return;
 }
 const K:Record<string,any>={
  cat:{fur:'#d98f4a',pale:'#f6e3c6',dark:'#ad6a31',bw:8.4,bh:6.6,hr:5.0,leg:7.6,ear:'point',fluffy:false},
  maltese:{fur:'#f6f3ec',pale:'#fffdf8',dark:'#e2dacd',bw:9.2,bh:7.4,hr:5.4,leg:6.6,ear:'flop',fluffy:true},
  dog:{fur:'#a97544',pale:'#dab581',dark:'#6d4726',bw:9.8,bh:8.2,hr:5.6,leg:8.6,ear:'point2',fluffy:false},
 };
 const k=K[kind]||K.cat, by=-k.bw*1.15;
 // ארבע רגליים מתחלפות
 for(const sg of [-1,1])for(const back of [-1,1]){
  const sw=(back<0?sg:-sg)*v*2.0;
  line(c,sg*k.bw*.50,by+k.bh*.4,sg*k.bw*.50+sw,-k.leg+4.2+back*1.0,k.fur,2.6);
 }
 // זנב
 c.save();c.translate(0,by+k.bh*.2);c.rotate(Math.sin(t*10.5)*.62*(1-still*.6));
 line(c,0,3,1.6,-k.bw*1.5,k.fluffy?k.pale:k.fur,2.6);
 if(k.fluffy)ellipse(c,1.8,-k.bw*1.7,2.9,2.9,k.pale);
 c.restore();
 // גוף
 ellipse(c,0,by,k.bw,k.bh,k.fur);
 if(k.fluffy){for(let i=0;i<6;i++){const a=i/6*6.283;ellipse(c,Math.cos(a)*k.bw*.78,by+Math.sin(a)*k.bh*.62,3.2,3.0,k.pale);}}
 else if(kind==='cat'){for(let i=0;i<3;i++)line(c,-k.bw*.62,by-k.bh*.35+i*2.5,k.bw*.62,by-k.bh*.35+i*2.5,k.dark,1.2);}
 else ellipse(c,0,by+k.bh*.15,k.bw*.62,k.bh*.55,k.pale);
 // ראש ואוזניים
 const hy=by-k.bh*.85-k.hr*.35;
 ellipse(c,0,hy,k.hr,k.hr*.94,k.fur);
 for(const sg of [-1,1]){
  if(k.ear==='flop')ellipse(c,sg*k.hr*.88,hy+2.6,2.3,4.4,k.dark);
  else poly(c,[[sg*k.hr*.42,hy-k.hr*.5],[sg*k.hr*.95,hy-k.hr*1.4],[sg*k.hr*1.0,hy-k.hr*.15]],kind==='dog'?k.dark:sg>0?k.dark:k.fur);
 }
 if(kind==='cat'){for(const sg of [-1,1]){line(c,sg*1.3,hy-k.hr*.35,sg*1.3,hy-k.hr*1.0,k.dark,.9);ellipse(c,sg*1.9,hy-.4,.7,.5,'#3a2a26');}}
 else if(kind==='maltese'){ellipse(c,0,hy+1.4,1.5,1.1,'#3a2a26');}
 else {ellipse(c,0,hy+1.2,2.2,1.6,k.pale);ellipse(c,0,hy+2.4,1.2,.9,'#2b2226');}
 c.restore();
}
export function blocker(c:C,x:number,y:number,s:number,world:number){
 c.save();c.translate(x,y);c.scale(s,s);ellipse(c,0,0,24,7,'#260d3152');
 if(world===0){poly(c,[[-20,-2],[17,-2],[24,-9],[24,-31],[17,-37],[-15,-37],[-20,-27]],'#b52c7f');box(c,-20,-31,39,29,5,'#ff76c4');poly(c,[[-20,-31],[-13,-39],[21,-39],[19,-31]],'#ffbee3');for(let i=0;i<3;i++)poly(c,[[-19+i*14,-30],[-13+i*14,-30],[-20+i*14,-13],[-20+i*14,-24]],'#fff1d8');star(c,0,-16,8,'#fff5ed');}
 if(world===1){box(c,-23,-33,46,33,5,'#432139');box(c,-21,-43,42,34,6,'#713a41');for(let j=0;j<2;j++)for(let k=0;k<3;k++){box(c,-18+12*k,-39+14*j,11,13,2,'#a96560');line(c,-16+12*k,-37+14*j,-10+12*k,-37+14*j,'#d78980',1);}}
 if(world===2){box(c,-19,-30,38,31,7,'#df3584');box(c,-14,-29,26,27,6,'#fa6cb4');box(c,-9,-48,18,20,4,'#3d244c');star(c,5,-17,7,'#ffe9fa');}
 if(world===4){box(c,-23,-34,46,33,4,'#744d60');box(c,-25,-39,50,8,3,'#a07685');for(let j=1;j<=3;j++)line(c,-21,-33+7*j,21,-33+7*j,'#c897a1',1);}
 if(world===3){box(c,-22,-39,44,37,5,'#372d69');box(c,-18,-35,36,27,4,'#7666ca');ellipse(c,0,-21,12,12,'#a4dcff');ellipse(c,0,-21,8.5,8.5,'#fff0ff');star(c,1,-22,10,'#ffffff');}
 // A supermarket shopping cart with a barcode plate on the front, like a runaway checkout trolley.
 if(world===5){
  poly(c,[[-21,-12],[21,-12],[17,-35],[-17,-35]],'#d7e0ea');
  for(let j=0;j<5;j++)line(c,-16+j*8,-13,-14+j*7,-34,'#a9b5c2',1.2);
  for(let j=0;j<3;j++)line(c,-19+j*1.5,-17-j*7,19-j*1.5,-17-j*7,'#b8c3ce',1.1);
  box(c,-24,-15,48,4.2,2,'#c2ccd8');
  line(c,-24,-38,-30,-50,'#e8452f',3.6);line(c,-30,-50,-25,-53,'#e8452f',3.6);
  ellipse(c,-13,-7,4.6,4.6,'#2b1a24');ellipse(c,-13,-7,1.8,1.8,'#93a0ad');
  ellipse(c,13,-7,4.6,4.6,'#2b1a24');ellipse(c,13,-7,1.8,1.8,'#93a0ad');
  box(c,-12,-33,24,16,2,'#fff8ee');
  for(let j=0;j<12;j++)line(c,-9.5+j*1.7,-31,-9.5+j*1.7,-19,j%3===1?'#1f1622':'#3b2a3a',j%4===0?1.7:1.1);
  box(c,-13,-18,26,3,1.2,'#e8452f');
 }
 // A carved tiki totem with a burning torch on top.
 if(world===6){
  box(c,-14,-34,28,34,5,'#8a5a34');box(c,-16,-40,32,8,3,'#a97648');
  for(let j=0;j<2;j++)box(c,-20+j*13,-49,34-j*26,7,2,'#7a4b2c');
  box(c,-11,-29,8.5,7,2,'#33201a');box(c,2.5,-29,8.5,7,2,'#33201a');
  box(c,-8,-17,16,5,2,'#33201a');for(let j=0;j<4;j++)line(c,-6+j*4,-17,-6+j*4,-12,'#fff3dc',1.3);
  line(c,0,-40,0,-51,'#6d4326',3.2);
  poly(c,[[-7,-51],[-4,-60],[0,-55],[4,-62],[7,-51],[3,-49],[-3,-49]],'#ff8a2b');
  poly(c,[[-3.6,-52],[-1,-57],[1,-53],[3,-56],[4,-52],[0,-51]],'#ffe073');
 }
 c.restore();
}
export function avatar(c:C,x:number,y:number,s:number,photo:HTMLImageElement|undefined,look:Outfit,tint:string,step:number,jump:number,outline='#ffdbfa',crouch=0,hair?:{kind:string;len:number;color:string;strand:string;style?:string}){
 const air=jump>4;
 ellipse(c,x,y+1,15*s*(1+.12*crouch),4*s*Math.max(.35,1-jump/130),'#27163877');c.save();c.translate(x,y-jump);c.scale(s,s);
 // A duck squashes the figure towards the feet so the head drops without the body leaving the ground.
 if(crouch>0)c.scale(1+.10*crouch,1-.34*crouch);
 const a=Math.sin(step)*5, k=air?-4:0; const pants=['#5478bc','#77758b','#a2a0b2','#312937','#123039','#c6c9ce','#182533','#88b6d9'][look.pants]||'#5478bc';
 const slim=look.pants===3||look.pants===6;
 for(const side of [-1,1]){
  const xx=5*side,dy=air?side*1:side*a;
  // Loose hair and the gathered mass hang behind the body, so the arms and clothes stay in front.
 if(hair)hairBehind(c,hair);
 // Two-segment legs: knees tucked up while airborne, alternating swing on the ground.
  const kneeX=xx+side*(air?3.6:1.4),kneeY=air?-12.5:-10.5+dy*.5;
  const footX=xx+side*(air?2.4:2),fEnd=air?-9.5:-4+dy+k;
  line(c,xx,-18,kneeX,kneeY,pants,slim?7:11);
  line(c,kneeX,kneeY,footX,fEnd,pants,slim?7:11);
  if(look.pants!==3)line(c,xx+side*.7,-16,footX-side*.4,fEnd+1,'#ffffff3b',1);
  if(look.socks){box(c,footX-3,fEnd-4,6,5,1,'#fff7fc');line(c,footX-1,fEnd-1,footX+1,fEnd-2,'#503647',.7);}
  if(look.shoes===1){box(c,footX-5,fEnd,11,4,2,'#302239');line(c,footX-4,fEnd+3.5,footX+5,fEnd+3.5,'#f8d5aa',1.3);line(c,footX-1,fEnd+.6,footX-2,fEnd+2.6,'#fff5fd',.9);}
  else if(look.shoes===2){box(c,footX-5,fEnd,11,4,2,'#f2f4f6');line(c,footX-4,fEnd+3.4,footX+5,fEnd+3.4,'#6a5546',1.3);line(c,footX-5,fEnd+1,footX-1,fEnd+1,'#1c1e21',1.1);line(c,footX+1,fEnd+.6,footX+4,fEnd+3,'#9b948d',1.1);}
  else if(look.shoes===3){box(c,footX-5,fEnd,11,4.6,2,'#8e8f91');line(c,footX-5,fEnd+4.6,footX+5,fEnd+4.6,'#e7e4d6',1.6);line(c,footX-3,fEnd+3.4,footX+4,fEnd+3.4,'#bf8359',1);line(c,footX-2,fEnd+.4,footX-2,fEnd+2.8,'#f3f3f1',1.1);line(c,footX+1,fEnd+.4,footX+1,fEnd+2.8,'#f3f3f1',1.1);}
  else if(look.shoes===4){box(c,footX-5,fEnd-.4,11,4,2,'#c89667');line(c,footX-5,fEnd+3.6,footX+5,fEnd+3.6,'#d5a476',2.2);line(c,footX-4,fEnd-.2,footX+4,fEnd-.2,'#f7f5f0',1.2);}
  else if(look.shoes===5){box(c,footX-5,fEnd,11,4,2,'#1c1e22');line(c,footX-5,fEnd+4,footX+5,fEnd+4,'#f2f4f8',1.8);line(c,footX-3,fEnd+1,footX-1,fEnd+1,'#f2f4f8',1);line(c,footX+1,fEnd+1,footX+3,fEnd+1,'#f2f4f8',1);line(c,footX-5,fEnd+.4,footX-4,fEnd+3,'#e1e5ee',1.2);}
  else {box(c,footX-4,fEnd+1,9,3,1.5,look.socks?'#fff7fc':'#f4b49c');line(c,footX-4,fEnd+4,footX+4,fEnd+4,'#fb9cd9',1.7);}
 }
 const top=['#fff6fa','#211c2a','#211c2a','#5b3838','#1a2438'][look.top]||'#211c2a',coat=['','#e4abc3','#cfb28a','#774832','#3a241d','#1d1a20'][look.coat];
 for(const side of [-1,1]){
  // Arms reach up in the air, tuck in while ducking, swing while running.
  const hand=side*(air?16:13-crouch*3),reachY=air?-38:-21+side*a+crouch*3;
  line(c,side*10,-34,hand,reachY,'#d89480',4.8);
  if(look.top!==1||look.coat)line(c,side*10,-34,look.top>=2||look.coat?hand*.95:side*11,look.top>=2||look.coat?reachY+4:-30+(air?-6:0),coat||top,look.coat?8:6);
 }
 box(c,-11,-39,22,22,5,top);
 if(look.coat===1){for(const side of [-1,1]){box(c,side>0?4:-13,-38,9,23,3,coat);for(let i=0;i<5;i++){circleTuft(side,i);}}}
 if(look.coat===2){box(c,-13,-38,26,32,3,coat);line(c,-11,-23,11,-23,'#a17c52',2);for(const x of [-3,3])for(const y of [-19,-14,-9])ellipse(c,x,y,.8,.8,'#72543c');line(c,-6,-37,0,-27,'#a17c52',1);line(c,6,-37,0,-27,'#a17c52',1);}
 if(look.coat===3){box(c,-13,-38,26,23,3,coat);line(c,4,-35,-2,-16,'#e3b9a1',1);line(c,-10,-18,10,-18,'#513122',2);}
 if(look.coat===4){for(const side of [-1,1]){box(c,side>0?4:-13,-38,9,23,3,coat);for(let i=0;i<5;i++){circleTuft(side,i);}}box(c,-10,-39,20,19,4,coat);box(c,-12,-39,24,8,3,'#5b3a2c');line(c,-3,-38,0,-31,'#1c100c',1.4);line(c,3,-38,0,-31,'#1c100c',1.4);}
 if(look.coat===5){box(c,-13,-38,26,21,3,coat);line(c,3,-35,-3,-18,'#d4d7db',1.2);line(c,-10,-18,10,-18,'#0d0d10',2);for(const x of [-7,7])ellipse(c,x,-34,1,1,'#d4d7db');}
 function circleTuft(side:number,i:number){ellipse(c,side*(9+Math.sin(i*2)*2),-35+i*4,3,2,coat==='#3a241d'?(i%2?'#7c5544':'#22130e'):i%2?'#f2c1d8':'#c680a5');}
/** A tapered ribbon of hair: a quadratic curve from (x0,y0) to (x1,y1) with control (cx,cy). */
function lock(c:C,x0:number,y0:number,cx:number,cy:number,x1:number,y1:number,w0:number,w1:number,fill:string){
 const n=9,L:number[][]=[],R:number[][]=[];
 for(let i=0;i<=n;i++){const t=i/n,u=1-t;
  const px=u*u*x0+2*u*t*cx+t*t*x1, py=u*u*y0+2*u*t*cy+t*t*y1;
  const dx=2*u*(cx-x0)+2*t*(x1-cx), dy=2*u*(cy-y0)+2*t*(y1-cy), l=Math.hypot(dx,dy)||1;
  const nx=-dy/l, ny=dx/l, w=(w0+(w1-w0)*t)*.5;
  L.push([px+nx*w,py+ny*w]);R.push([px-nx*w,py-ny*w]);}
 poly(c,[...L,...R.reverse()],fill);
}
const HAIR_TIE='#f16ba0';
/** A sheen arc on a lock: a short bright curve that reads as light on hair. */
function sheen(c:C,x:number,y:number,rx:number,ry:number,a0:number,a1:number,col:string,w=1.3){
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.ellipse(x,y,rx,ry,0,a0,a1);c.stroke();
}
/** Hair behind the head and the shoulders, in the cut she picked (D32): the fall of loose hair, a
 *  tail swinging out behind the ear, a plait over the shoulder, or a bun that shows above the head. */
function hairBehind(c:C,hair:{kind:string;len:number;color:string;strand:string;style?:string}){
 const style=hair.style||'', drop=14+hair.len*22;
 if(style==='ponytail'||style==='braid'||style==='bun'){
  // the hair that is gathered up: a soft mass behind the head so no neck shows through
  poly(c,[[-12,-47],[12,-47],[13.6,-40],[-13.6,-40]],hair.color);
 }else if(hair.kind==='curls'){
  // a cascade of curls down both sides, behind the arms: a wide mass with a scalloped edge
  poly(c,[[-14,-50],[14,-50],[18,-40],[-18,-40]],hair.color);
  const bot=-42+drop*.98;
  for(let j=0;j<5;j++){
   const t=j/4, yy=-46+t*(bot+46);
   for(const si of [-1,1]){
    const r=(6.3-1.4*t)*(1+.10*Math.sin(j*2.3+si*1.1));
    // two curls across each side so the mass reads as hair, not a rope
    const xo=si*(17.4+1.4*t)+Math.sin(j*1.9+si)*1.1, xi=si*(11.8+2.4*t)+Math.sin(j*1.3+si*2)*1.0;
    ellipse(c,xi,yy+1.8,r*.82,r*.82,hair.color);
    ellipse(c,xo,yy+Math.sin(j*1.7+si)*1.3,r,r,hair.color);
    sheen(c,xo-.5,yy+Math.sin(j*1.7+si)*1.3-.5,r*.56,r*.56,3.5,5.3,hair.strand,1.35);
   }
  }
 }else{
  // loose straight or wavy: one curtain of hair from the crown to the hem, behind the body
  const wavy=hair.kind==='wavy', bot=-42+drop*.98;
  const P:number[][]=[], n=7;
  for(let i=0;i<=n;i++){const t=i/n, y=mix(-48,bot,t), w=Math.sin(Math.min(1,t*1.4)*Math.PI*.5);
   P.push([-(13.6+8.4*w)+(wavy?Math.sin(t*6.1)*1.2:0),y]);}
  for(let i=n;i>=0;i--){const t=i/n, y=mix(-48,bot,t), w=Math.sin(Math.min(1,t*1.4)*Math.PI*.5);
   P.push([13.6+8.4*w+(wavy?Math.sin(t*6.1+1.1)*1.2:0),y]);}
  poly(c,P,hair.color);
  // soft tips at the hem
  for(let k=0;k<3;k++){const x=mix(-19,19,k/2), dy=k%2?2.2:.4;
   ellipse(c,x,bot+dy,4.2,4.0,hair.color);}
  // sheen bands down the visible sides
  for(const si of [-1,1]){
   const off=si*17.0, pts2:number[][]=[];
   for(let i=0;i<=5;i++){const t=i/5, y=mix(-44,bot+3,t);
    pts2.push([off+(wavy?Math.sin(t*5.4+si)*1.5:0),y]);}
   c.strokeStyle=hair.strand;c.lineCap='round';
   c.lineWidth=1.6;c.globalAlpha=.85;c.beginPath();
   pts2.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
   c.lineWidth=1.0;c.beginPath();
   pts2.forEach((p,i)=>i?c.lineTo(p[0]+si*1.8,p[1]+1.4):c.moveTo(p[0]+si*1.8,p[1]+1.4));c.stroke();
   c.globalAlpha=1;
  }
 }
}
/** Hair over the crown and beside the face, drawn after the head so it sits on the scalp. */
function hairFront(c:C,hair:{kind:string;len:number;color:string;strand:string;style?:string}){
 const style=hair.style||'', tied=style==='ponytail'||style==='braid'||style==='bun', col=hair.color, hi=hair.strand;
 // the cap of hair over the skull: temple to temple over the crown, a soft hairline across the brow
 c.fillStyle=col;c.beginPath();
 c.moveTo(-15.6,-40.2);
 c.bezierCurveTo(-17.2,-55.6,-11.4,-63.4,0,-63.6);
 c.bezierCurveTo(11.4,-63.4,17.2,-55.6,15.6,-40.2);
 c.bezierCurveTo(12.6,-48.4,5.6,-53.4,1.6,-54.4);
 c.bezierCurveTo(.6,-56.8,-2.4,-56.8,-3.4,-54.2);
 c.bezierCurveTo(-9.6,-53.0,-13.2,-47.6,-15.6,-40.2);
 c.closePath();c.fill();
 sheen(c,-1.0,-57.6,12.0,4.6,3.35,5.65,hi,1.5);
 if(!tied){sheen(c,-1.2,-59.6,7.6,2.6,3.5,5.5,hi,1.1);line(c,-1.0,-56.6,-1.6,-61.4,hi,1.1);}
 // beside the face: short wisps for the tied cuts, long locks for the loose ones
 for(const si of [-1,1]){
  if(tied&&style!=='bun'){lock(c,si*14.6,-43.4,si*16.2,-40.4,si*13.4,-34.2,3.0,1.2,col);}
  else if(tied){lock(c,si*14.8,-42.6,si*15.8,-39.6,si*13.6,-36.0,2.4,1.0,col);}
  else if(hair.kind==='curls'){
   for(let k=0;k<2;k++){const yy=-40.4-k*6.4, xx=si*(14.6+.9*k);
    ellipse(c,xx,yy,4.6-.6*k,4.6-.6*k,col);
    sheen(c,xx,yy,2.6-.4*k,2.6-.4*k,si>0?-.3:2.5,si>0?1.8:4.6,hi,1.2);}
  }else{
   lock(c,si*14.2,-44.0,si*16.8,-37.0,si*14.2,-28.0,3.8,1.2,col);
   sheen(c,si*15.2,-38.6,1.2,5.2,si>0?-1.2:.2,si>0?.2:1.4,hi,1.1);
   // one lock falls over the shoulder in front — the classic long-hair cue
   if(si>0)lock(c,11.6,-36.0,15.4,-30.0,10.6,-18.0,5.4,1.6,col);
  }
 }
 if(style==='ponytail'){
  // a side pony tail: the tie sits behind the ear and the tail falls past the shoulder
  const drop=14+hair.len*22;
  lock(c,14.0,-44.0,20.6,-36.0,15.4,-44.0+drop,8.2,2.8,col);
  lock(c,15.6,-41.4,19.2,-34.6,17.2,-44.0+drop-4,3.8,1.4,hi);
  ellipse(c,14.2,-43.4,4.4,3.2,HAIR_TIE);
  ellipse(c,13.4,-44.2,2.4,1.5,'#ffffff5e');
 }
 if(style==='braid'){
  // a plait over the shoulder: lobes that cross left and right, a tie, and a tuft under it
  const drop=14+hair.len*22, n=6, y0=-43.0, dy=(drop*.80+5)/n;
  for(let j=0;j<n;j++){
   const t=j/(n-1), r=3.9-1.1*t, yy=y0+j*dy, xx=14.0+Math.sin(t*2.0)*2.2;
   c.save();c.translate(xx,yy);c.rotate((j%2?1:-1)*.62);ellipse(c,0,0,r*1.42,r*.94,col);c.restore();
   if(j%2===0)sheen(c,xx-.6,yy-.8,r*1.0,r*.55,3.4,5.4,hi,1.2);
  }
  const ey=y0+(n-1)*dy;
  ellipse(c,13.8,ey+2.6,3.2,2.2,HAIR_TIE);
  lock(c,13.8,ey+3.2,15.6,ey+7.4,11.4,ey+11.0,3.4,1.2,col);
  lock(c,15.2,ey+3.6,17.0,ey+7.6,14.0,ey+10.6,2.4,.9,col);
 }
 if(style==='bun'){
  // the bun sits high on the back of the head and shows above the crown
  ellipse(c,0,-64.6,7.2,6.6,col);
  c.strokeStyle=hi;c.lineWidth=1.4;c.lineCap='round';
  c.beginPath();c.ellipse(0,-64.6,4.4,3.6,.5,.6,3.4);c.stroke();
  c.beginPath();c.ellipse(0,-64.6,6.2,5.2,-.3,2.2,4.6);c.stroke();
  ellipse(c,0,-58.6,6.0,2.4,HAIR_TIE);
  ellipse(c,0,-58.8,5.2,1.2,'#ffffff4d');
 }
}
 // The head itself, then the hair over the crown and the locks beside the face (D32).
 ellipse(c,0,-48,16.7,16.7,outline);ellipse(c,0,-48,14.9,14.9,tint);
 if(photo?.naturalWidth){c.save();c.beginPath();c.arc(0,-48,14,0,Math.PI*2);c.clip();c.drawImage(photo,-14,-62,28,28);c.restore();}
 if(hair)hairFront(c,hair);
 c.restore();
}
export function wardrobeArt(c:C,photo:HTMLImageElement|undefined,look:Outfit,tint:string,hair?:{kind:string;len:number;color:string;strand:string;style?:string}){
 c.clearRect(0,0,300,210);c.fillStyle=grad(c,0,210,['#fff3fb','#ffe0f4']);c.fillRect(0,0,300,210);ellipse(c,150,95,64,68,'#fff9fa');
 for(let i=0;i<8;i++){const a=i/8*6.283;star(c,150+Math.sin(a)*93,96+Math.cos(a)*67,4+i%3*3,i%2?'#fca0d5':'#ffb551');}
 avatar(c,150,177,2.28,photo,look,tint,0,0,'#fff7ff',0,hair);
}
export function officer(c:C,x:number,y:number,s:number,photo:HTMLImageElement|undefined,step:number){
 ellipse(c,x,y+1,23*s,6*s,'#26123075');c.save();c.translate(x,y);c.scale(s,s);
 const stride=4*Math.sin(step);
 for(const side of [-1,1]){line(c,side*8,-16,side*9,-4+side*stride,'#1b1c21',12);box(c,side*9-7,-5+side*stride,14,5,2,'#15161a');line(c,side*11,-33,side*22,-21-side*stride,'#22232b',10);ellipse(c,side*22,-21-side*stride,3.8,3.8,'#d9a189');}
 // black top, auburn hair and a dark navy police cap, matching her portrait
 ellipse(c,0,-26,20,17,'#1b1c21');box(c,-17,-40,34,25,6,'#22232b');
 ellipse(c,-15,-58,5.6,7.4,'#6d3a26');ellipse(c,15,-58,5.6,7.4,'#6d3a26');ellipse(c,-14,-17,4.5,12,'#6d3a26');ellipse(c,14,-17,4.5,12,'#6d3a26');
 poly(c,[[-7,-41],[7,-41],[0,-31]],'#b4c9f5');poly(c,[[0,-38],[2,-35],[1,-28],[-1,-28],[-2,-35]],'#121e44');
 box(c,-18,-20,36,5,2,'#151a32');box(c,-3,-20,6,5,1,'#e8ba6d');star(c,-10,-30,4,'#ffdb84');
 ellipse(c,0,-49,16.5,16.5,'#fff1fd');ellipse(c,0,-49,14.7,14.7,'#e6b8a2');
 if(photo?.naturalWidth){c.save();c.beginPath();c.arc(0,-49,14,0,Math.PI*2);c.clip();c.drawImage(photo,-14,-63,28,28);c.restore();}
 // peaked police cap: navy crown, black band and visor that sits above the eyes so her face stays visible
 poly(c,[[-15,-59],[-19,-64],[-13,-73],[13,-73],[19,-64],[15,-59]],'#1a2540');box(c,-16,-61,32,5,2,'#15171d');ellipse(c,0,-58,13,3.4,'#15171d');box(c,-18,-63.5,36,2.6,1,'#101b33');star(c,0,-67,4,'#ffe08c');
 c.restore();
}
export function themeIcon(c:C,world:number,i:number){
 const ink='#572147',white='#fff2f7';
 if(world===0){
  if(i===0){poly(c,[[-7,-4],[-15,-8],[-15,8],[-6,4]],'#ffb859');poly(c,[[7,-4],[15,-8],[15,8],[6,4]],'#ffb859');ellipse(c,0,0,9,8,'#f95eb1');line(c,-5,-3,3,-6,white,2);}
  else if(i===1){line(c,0,2,0,14,white,4);ellipse(c,0,-4,10,10,'#ff70b8');c.strokeStyle='#fff1fa';c.lineWidth=1.5;c.beginPath();c.arc(0,-4,6,.1,5.4);c.stroke();ellipse(c,0,-4,2,2,'#fff1f8');}
  else if(i===2){ellipse(c,0,0,12,10,'#9c466a');ellipse(c,0,-3,11,8,'#ff9ccf');ellipse(c,0,-3,4,3,ink);for(let j=0;j<5;j++)line(c,Math.cos(j*1.26)*8,Math.sin(j*1.26)*5-3,Math.cos(j*1.26)*8+2,Math.sin(j*1.26)*5-4,j%2?'#fff5f8':'#ffe373',1.4);}
  else{poly(c,[[-9,-1],[9,-1],[6,11],[-6,11]],'#ff96bc');ellipse(c,0,-4,10,5,'#ffcaf1');ellipse(c,0,-8,6,4,'#faf0fb');ellipse(c,1,-12,2.4,2.4,'#f84b9b');}
 }
 if(world===1){
  if(i===0){c.rotate(-.39);box(c,-10,-13,20,26,3,'#a96268');for(let j=0;j<3;j++)for(let k=0;k<2;k++)box(c,-8+k*8,-11+j*7,7,6,1,'#63334b');poly(c,[[-11,6],[10,2],[10,13],[-11,14]],'#ed8eae');line(c,-7,11,7,8,'#ffdbdb',1.5);}
  else if(i===1){ellipse(c,0,0,11,10,'#dc925e');for(let j=0;j<6;j++)ellipse(c,Math.cos(j*1.63)*7,Math.sin(j*1.63)*6,1.9,1.6,'#653548');}
  else if(i===2){poly(c,[[-10,-5],[-9,4],[-2,12],[3,12],[10,3],[9,-6],[2,-8]],'#fa5684');poly(c,[[-5,-6],[-5,-11],[0,-9],[5,-13],[7,-6],[1,-5]],'#76bf77');for(let j=0;j<5;j++)ellipse(c,(j*5)%12-6,(j*7)%12-3,.9,1,'#fff2b8');}
  else{ellipse(c,0,10,13,4,'#e7a6b1');poly(c,[[-8,-8],[8,-8],[11,8],[-11,8]],'#ffc38c');ellipse(c,0,-8,8,3,'#6d3547');}
 }
 if(world===2){
  if(i===0){c.rotate(.35);box(c,-6,-2,12,15,2,ink);box(c,-5,-2,10,4,1,'#e1a674');poly(c,[[-4,-2],[4,-2],[4,-13],[-4,-8]],'#fb2e7d');line(c,-2,-6,-2,-9,'#ff70a3',1.2);}
  else if(i===1){box(c,-8,-3,16,14,3,'#ff69b0');box(c,-4,-13,8,12,2,ink);star(c,0,4,5,white);}
  else if(i===2){star(c,-3,1,12,'#ffeb93');star(c,8,-8,6,white);}
  else{poly(c,[[-12,-2],[-6,-9],[6,-9],[12,-2],[0,13]],'#f8afff');poly(c,[[-6,-9],[0,13],[6,-9]],'#b68df7');line(c,-11,-2,11,-2,'#fff1ff',1.2);}
 }
 if(world===3){
  if(i===0){c.rotate(.48);box(c,-2,-1,4,14,2,'#523080');ellipse(c,0,-6,6,7,'#ffa8ec');line(c,-4,-7,4,-7,white,1);line(c,-4,-4,4,-4,white,1);}
  else if(i===1){box(c,-12,-4,24,14,2,'#3f2c77');c.save();c.rotate(-.24);box(c,-13,-9,25,5,1,'#ffcdf5');for(let j=-11;j<9;j+=7)line(c,j,-5,j+2,-8,'#594084',2);c.restore();line(c,-7,2,7,2,'#eba2ff',1);}
  else if(i===2){ellipse(c,-5,6,5,3,'#fbb6f7');line(c,0,5,0,-11,'#fbb6f7',2.5);poly(c,[[0,-11],[8,-6],[8,-1],[0,-6]],'#fbb6f7');}
  else{star(c,0,0,13,'#ffdf78');star(c,1,0,7,'#fff3b4');}
 }
 // Supermarket props: cart, tin can, biscuit and a juice box.
 if(world===5){
  if(i===0){c.strokeStyle='#d92f30';c.lineWidth=2.3;c.lineJoin='round';c.beginPath();c.moveTo(-11,-9);c.lineTo(-7,-9);c.lineTo(-3,3);c.lineTo(10,3);c.lineTo(13,-6);c.lineTo(-4,-6);c.stroke();
   c.fillStyle='#ffdcd4';c.beginPath();c.moveTo(-3,-4);c.lineTo(11,-4);c.lineTo(9,1.6);c.lineTo(-1,1.6);c.closePath();c.fill();
   ellipse(c,-1,8,2.5,2.5,'#3b1d2b');ellipse(c,9,8,2.5,2.5,'#3b1d2b');star(c,5,-1,3.2,'#f0a63a');}
  else if(i===1){box(c,-6.5,-8,13,17,3,'#e6ecf2');box(c,-6.5,-9.4,13,3.6,1.5,'#a9b4c0');box(c,-6.5,6.4,13,3.2,1.5,'#a9b4c0');box(c,-6.5,-4.4,13,11,1,'#e8452f');ellipse(c,0,1,3.6,3.6,'#ffd35c');ellipse(c,0,1,1.6,1.6,'#e8452f');}
  else if(i===2){ellipse(c,0,0,11,10,'#dda269');ellipse(c,-1,-1,10,9,'#eab77f');for(const [dx,dy] of [[-4,-3],[3,-4],[0,2],[-5,3],[5,1]])ellipse(c,dx,dy,1.8,1.7,'#5c3222');}
  else{box(c,-7.5,-7,15,17,2,'#f7f4e6');box(c,-7.5,-7,15,6,1.2,'#e8452f');box(c,3,-14,2.8,8,1.2,'#ffd35c');ellipse(c,-.5,3,4.6,4.6,'#ffb03a');ellipse(c,-.5,3,2,2,'#fff1c9');}
 }
 // Island props: torch, palm, coconut and a tiki mask.
 if(world===6){
  if(i===0){line(c,0,15,0,-3,'#8a5a34',3.4);box(c,-3.4,-5,6.8,3.4,1.2,'#6d4326');
   poly(c,[[-7,-6],[-4,-14],[0,-10],[4,-16],[7,-6],[3,-4],[-3,-4]],'#ff8a2b');poly(c,[[-3.6,-7],[-1,-12],[1,-8],[3,-11],[4,-7],[0,-6]],'#ffe073');}
  else if(i===1){c.strokeStyle='#8a5a34';c.lineWidth=3.6;c.lineCap='round';c.beginPath();c.moveTo(-2,15);c.quadraticCurveTo(-5,1,1,-9);c.stroke();
   for(const a of [-2.6,-1.8,-1,-.3,.5,1.3,2.1]){c.save();c.translate(1,-9);c.rotate(a*.62);c.strokeStyle=a%2?'#1f9d6a':'#2fbc7f';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(6,-6,13,-2);c.stroke();c.restore();}
   ellipse(c,1,-9,2.6,2.6,'#6d4326');}
  else if(i===2){ellipse(c,0,0,11,11,'#7a4a2a');ellipse(c,0,0,8.4,8.4,'#9c6539');for(const [dx,dy] of [[-3.4,-2.6],[3.2,-2.8],[0,3]])ellipse(c,dx,dy,1.7,1.9,'#4d2b18');ellipse(c,0,-4.4,4,1.5,'#c99055');}
  else{box(c,-10,-11,20,23,5,'#8a5a34');box(c,-11,-12,22,4.4,2,'#a97648');box(c,-7,-6,5,4.4,1.6,'#3b2418');box(c,2,-6,5,4.4,1.6,'#3b2418');box(c,-5,2,10,4,1.6,'#3b2418');for(let j=0;j<3;j++)line(c,-3.4+j*3.4,2,-3.4+j*3.4,5.4,'#fff3dc',1.2);}
 }
}
