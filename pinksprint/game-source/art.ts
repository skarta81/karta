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
 // Hair behind the head, in the cut she picked (D32): a loose sheet (straight or wavy), a pile of
 // curls, a ponytail, a braid or a bun. Long enough to read from behind.
 if(hair){
  const len=hair.len*52, bot=-42+len;
  if(hair.style==='ponytail'){
   // The tail leaves the crown, swings out and falls beside the neck; a tie holds it at the top.
   for(let j=0;j<5;j++){const t=j/4, yy=-57+t*(len*.80+.06), xx=2.6+Math.sin(t*2.3)*3.6, r=6.8-2.4*t;
    ellipse(c,xx,yy,r,r*1.16,hair.color);
    if(j%2===0)ellipse(c,xx-1.5,yy-1.4,r*.42,r*.50,hair.strand);}
   ellipse(c,2.4,-54.5,3.8,2.5,hair.strand);
  }else if(hair.style==='braid'){
   // A plait: lobes crossing left and right down the back, a tie and a short tuft below it.
   for(let j=0;j<6;j++){const t=j/5, yy=-47+t*(len*.74+.08), xx=(j%2?2.2:-2.2), r=4.9-1.2*t;
    c.save();c.translate(xx,yy);c.rotate((j%2?1:-1)*.52);ellipse(c,0,0,r*1.20,r*.90,hair.color);c.restore();
    if(j%2===0)ellipse(c,xx*.35,yy-1.2,r*.42,r*.34,hair.strand);}
   ellipse(c,0,-47+len*.74+.14,3.4,2.5,hair.strand);
   ellipse(c,-1.2,-47+len*.74+.26,1.6,3.2,hair.color);ellipse(c,1.4,-47+len*.74+.26,1.6,3.0,hair.color);
  }else if(hair.style==='bun'){
   // A bun high on the back of the head with the band that holds it and a bright sheen.
   ellipse(c,0,-61.5,8.0,7.2,hair.color);
   ellipse(c,-2.4,-63.4,3.4,2.1,hair.strand);
   ellipse(c,0,-55.4,5.6,2.3,hair.strand);
  }else if(hair.kind==='curls'){
   for(let j=0;j<5;j++){const t=j/4, yy=-42+t*len*.96, r=8.4-1.6*t;
    for(const si of [-1,1]){ellipse(c,si*(10.5+3.4*t),yy+Math.sin(j*2.1)*1.4,r,r,hair.color);ellipse(c,si*(8.4+3.2*t),yy-1.4,r*.45,r*.45,hair.strand);}
    ellipse(c,0,yy+2.2,r*1.16,r*1.16,hair.color);}
  }else if(hair.kind==='wavy'){
   c.fillStyle=hair.color;c.beginPath();c.moveTo(-15.5,-44);
   for(let j=0;j<=8;j++){const t=j/8, yy=-44+t*len, off=Math.sin(t*Math.PI*2.6)*3.4;c.lineTo(-12-2.6*t+off,yy);}
   for(let j=8;j>=0;j--){const t=j/8, yy=-44+t*len, off=Math.sin(t*Math.PI*2.6)*-3.4;c.lineTo(12+2.6*t+off,yy);}
   c.closePath();c.fill();
   for(let j=1;j<5;j++){const t=j/5, yy=-44+t*len;ellipse(c,Math.sin(t*10)*4.2,yy,5.2,4.6,hair.strand);}
  }else{
   c.fillStyle=hair.color;c.beginPath();c.moveTo(-15,-45);c.quadraticCurveTo(-19.5,-40+len*.55,-12,bot);c.lineTo(12,bot);c.quadraticCurveTo(19.5,-40+len*.55,15,-45);c.closePath();c.fill();
  }
 }
 ellipse(c,0,-48,16.7,16.7,outline);ellipse(c,0,-48,14.9,14.9,tint);
 if(photo?.naturalWidth){c.save();c.beginPath();c.arc(0,-48,14,0,Math.PI*2);c.clip();c.drawImage(photo,-14,-62,28,28);c.restore();}
 if(hair){
  // front strands framing the face — short for the tied cuts, long for the loose ones
  const tied=hair.style==='ponytail'||hair.style==='braid'||hair.style==='bun';
  for(const si of [-1,1])ellipse(c,si*14.6,tied?-46.5:-45,3.6,tied?6.2:hair.kind==='curls'?6.4:9.6,hair.color);
  if(hair.kind==='curls'&&!tied)for(const si of [-1,1])ellipse(c,si*10.6,-31,5.4,5.4,hair.color);
 }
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
