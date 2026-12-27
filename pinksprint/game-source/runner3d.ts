import * as T from './vendor/three.js';
import {outfitFor,runTraits,skyPhotos,hairOf,hairIndex,starter,skinOf,petOf,type Profile} from './data';
import {makeRaceHuman,moveRaceHuman,disposeRaceHuman,strollHuman,setLowPoly} from './wardrobe3d';
import {makePet,movePet,disposePet} from './pets3d';
import {worldWalkers} from './npcs';
import {height,altitude,crouchAmount,FALL_TIME,CATCH_TIME,carsOf,CARS_BUS,CARS_TRAIN,CARS_LONG,MAX_TIER,ROOF_HEIGHT,type Race} from './engine';
import {parisGuest} from './parisGuests';
import {DEBUG,dbg} from './debug';
import {quality} from './quality';
import {trainThemes,trainGuests,paintTrainGuest,townLabels,labelsFor,paintTrainSign} from './trainArt';
import {paintSkyBase,paintSkyOver} from './skyArt';

const palettes=[
 {fog:0xf9d4eb, sky:'#ff88d2', light:0xffe7c3, ground:'#81616a', brick:['#bf6684','#ab526d','#c68a8a','#9d738e','#638a83'], metal:0xb65278, pastel:0xf790b8, theme:0xff408d},
 {fog:0x8a4934, sky:'#261116', light:0xffdcab, ground:'#735a50', brick:['#9c534a','#81594f','#b07558','#9d6672','#a07562'], metal:0x8d4942, pastel:0xfcb379, theme:0x783521},
 {fog:0x6542aa, sky:'#160e31', light:0xffdfce, ground:'#796171', brick:['#94527e','#9876a6','#b06b97','#ae7882','#756492'], metal:0xc17b9d, pastel:0xf1a2d3, theme:0xe42f83},
 {fog:0xb7e8ff, sky:'#458bd5', light:0xffdef5, ground:'#786f91', brick:['#7474aa','#9875bc','#657db0','#a774ad','#756397'], metal:0x947eb5, pastel:0xbdafff, theme:0x74bce9},
 {fog:0xeaa09c, sky:'#54436e', light:0xffcbb0, ground:'#757688', metal:0x57394f, pastel:0xde5f62, theme:0xc93052},
 {fog:0xfadfbb, sky:'#8f2433', light:0xffe8c8, ground:'#a58a70', brick:['#d9b98e','#e9d2ad','#c9a373','#f0dcbb','#b98358'], metal:0xb6c0cb, pastel:0xffd9a6, theme:0xd92f30},
 {fog:0xcdf3e2, sky:'#146fa8', light:0xfff3cf, ground:'#d3b98a', brick:['#e0c68e','#c9a86a','#8fb98a','#e9d29c','#7fa46a'], metal:0x8a5a34, pastel:0xffb347, theme:0x1f9d6a}
];
const state=new WeakMap<HTMLCanvasElement,any>();
// Which sign material a vehicle model uses, and which town name a re-labelled clone carries.
const signMats=new WeakMap<any,any>(), trainLabels=new WeakMap<any,string>();
// Which model in the pool each vehicle item is currently drawn with (stable across frames).
const trainSlots=new WeakMap<any,{slot:number}>();
const gbox=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,20,14), disc=new T.CylinderGeometry(1,1,1,32), rod=new T.CylinderGeometry(1,1,1,12);
const mat=(color:any,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
// ---- quality knobs the stage reads (set once in makeStage from the quality tier) ----
let ANISO=4;    // anisotropic filtering for the world textures, from the renderer's real maximum
let PBR=false;  // hero glossy surfaces use MeshPhysicalMaterial (clearcoat), not MeshStandardMaterial
let GLOW=false; // additive glow billboards on coins, power-ups, headlights and neon
/** A hero surface: the glossy candy, coins, windows and power-up rings. With the physical material the
 *  clearcoat gives them a second, sharper highlight on top of the diffuse response; on a low tier the
 *  same colours come from the cheap standard material. */
let ENVMAP:any=null;   // the stage's pre-filtered environment, given to the hero surfaces only
const heroMat=(color:any,roughness=.3,metalness=0,clearcoat=.6,ccRough=.12)=>{
 const o:any={color,roughness,metalness};
 return PBR?new T.MeshPhysicalMaterial({...o,clearcoat,clearcoatRoughness:ccRough}):new T.MeshStandardMaterial(o);
};
/** Draw-call economy: every world prop is built out of boxes, spheres, rods, discs, rings and capsules
 *  that share a handful of materials, so identical pieces are merged into one InstancedMesh per
 *  geometry+material pair. The walk goes into the prop groups too (a shelf, a palm, a hut, a candy
 *  pile), which is where the pieces actually live — merging the chunk's direct children only left
 *  every shelf board and every palm frond as its own draw call. */
let MERGEABLE:Set<any>|null=null;
function batch(parent:any){
 const mergeable=MERGEABLE,groups=new Map<string,{g:any;m:any;items:any[]}>();
 const walk=(node:any)=>{
  for(const o of node.children.slice()){
   if(o.isInstancedMesh)continue;
   if(o.isMesh&&!Array.isArray(o.material)&&mergeable?.has(o.geometry)&&o.material.transparent!==true){
    const key=o.geometry.uuid+'|'+o.material.uuid;
    let e=groups.get(key);if(!e){e={g:o.geometry,m:o.material,items:[]};groups.set(key,e);}
    e.items.push(o);
   }else if(o.children&&o.children.length)walk(o);
  }
 };
 walk(parent);
 for(const {g,m,items} of groups.values()){
  if(items.length<2)continue;
  const merged=new T.InstancedMesh(g,m,items.length);
  let cast=false,recv=false;
  items.forEach((o:any,i:number)=>{
   const rel=new T.Matrix4();let n:any=o;
   while(n&&n!==parent){n.updateMatrix();rel.premultiply(n.matrix);n=n.parent;}
   merged.setMatrixAt(i,rel);
   if(o.castShadow)cast=true;if(o.receiveShadow)recv=true;
   o.parent.remove(o);
  });
  merged.castShadow=cast;merged.receiveShadow=recv;
  if(merged.computeBoundingSphere)merged.computeBoundingSphere();
  parent.add(merged);
 }
}
const soft=(c:any)=>new T.MeshBasicMaterial({color:c});
function mesh(parent:any,g:any,m:any,x:number,y:number,z:number,a:number,b:number,c:number){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o;}
function box(parent:any,m:any,x:number,y:number,z:number,a:number,b:number,c:number){return mesh(parent,gbox,m,x,y,z,a,b,c);}
function bulb(parent:any,m:any,x:number,y:number,z:number,a:number,b=a,c=a){return mesh(parent,sphere,m,x,y,z,a,b,c);}
function tube(parent:any,m:any,x:number,y:number,z:number,a:number,b:number,c=a){return mesh(parent,rod,m,x,y,z,a,b,c);}
const group=(p:any,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
const fract=(x:number)=>x-Math.floor(x);
const random=(x:number)=>fract(Math.sin(x*7.1371+26.91)*43758.5453);
function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,aniso=ANISO){const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d')!);const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;return t;}
type Ctx=CanvasRenderingContext2D;
/** A colour mixed towards its own grey by `f`. The busy worlds' walls and road lose ~18% of their
 *  saturation so the runner, the coins and the obstacles in front of them read (figure-ground). */
const soften=(hex:string|number,f=.18)=>{const c=new T.Color(hex);const g=(c.r+c.g+c.b)/3;c.r+=(g-c.r)*f;c.g+=(g-c.g)*f;c.b+=(g-c.b)*f;return '#'+c.getHexString();};
const tint=(hex:string,k:number)=>'#'+new T.Color(hex).multiplyScalar(k).getHexString();
/** ---- procedural world surfaces (graphics upgrade, step 5) ----
 *  Lightweight CanvasTexture generators, one per world, replacing the single shared stone noise that
 *  every world used to stretch over its walls: candy tiles, cocoa slabs, pale marble, ice panels,
 *  Parisian brick, supermarket tiles, bamboo slats — and, for the road under her feet, worn asphalt
 *  and tiled floors. Each surface comes with a matching roughness map (light = rough), so the sun
 *  breaks up over it instead of one flat polished sheet. */
function grid(c:Ctx,base:string,grout:string,nx:number,ny:number,seed:number,jit=.10,lit=true){
 const w=256/nx,h=256/ny;c.fillStyle=grout;c.fillRect(0,0,256,256);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  c.fillStyle=tint(base,1+(random(seed+i*7+j*13)-.5)*2*jit);c.fillRect(i*w+1,j*h+1,w-2,h-2);
  if(lit){c.fillStyle='rgba(255,255,255,.09)';c.fillRect(i*w+1,j*h+1,w-2,Math.max(1,h*.15));}
 }
}
function bands(c:Ctx,base:string,gap:string,n:number,seed:number,jit=.09){
 const h=256/n;
 for(let j=0;j<n;j++){
  c.fillStyle=tint(base,1+(random(seed+j*5)-.5)*2*jit);c.fillRect(0,j*h,256,h-1);
  c.fillStyle=gap;c.fillRect(0,j*h+h-2,256,2);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(0,j*h+h*.62,256,1);
  for(let i=0;i<2;i++){c.fillStyle=gap;c.fillRect(random(seed+j*11+i)*256,j*h,1.6,h-2);}
 }
}
function bricks(c:Ctx,base:string,mortar:string,rows:number,cols:number,seed:number,jit=.09){
 c.fillStyle=mortar;c.fillRect(0,0,256,256);const h=256/rows,w=256/cols;
 for(let j=0;j<rows;j++){const off=(j%2)*w/2;
  for(let i=-1;i<cols;i++){c.fillStyle=tint(base,1+(random(seed+i*9+j*17)-.5)*2*jit);c.fillRect(i*w+off+1.2,j*h+1.2,w-2.4,h-2.4);}}
}
function speckle(c:Ctx,seed:number,n:number,light:string,dark:string,amp=.5){
 for(let i=0;i<n;i++){const x=random(seed+i)*256,y=random(seed+i*1.7)*256,k=random(seed+i*3.1)*amp;
  c.fillStyle=k>.5?`rgba(${light},${(k-.5)*.5})`:`rgba(${dark},${k*.7})`;c.fillRect(x,y,1+2*k,1+1.5*k);}
}
function cracks(c:Ctx,seed:number,n:number,col:string,lw=.8){
 c.strokeStyle=col;c.lineWidth=lw;
 for(let i=0;i<n;i++){let x=random(seed+i)*256,y=random(seed+i*2.3)*256;c.beginPath();c.moveTo(x,y);
  for(let s=0;s<4;s++){x+=(random(seed+i*7+s)-.5)*52;y+=(random(seed+i*11+s)-.5)*52;c.lineTo(x,y);}c.stroke();}
}
function swirl(c:Ctx,x:number,y:number,r:number,col:string){c.strokeStyle=col;c.lineWidth=3;for(let k=0;k<3;k++){c.beginPath();c.arc(x,y,r-k*3,0,Math.PI*1.60);c.stroke();}}
function wallFace(w:number,c:Ctx){
 if(w===0){grid(c,soften('#ffd7e9',.18),'#f3bfda',5,5,11,.09);for(let i=0;i<9;i++)swirl(c,random(i*3)*256,random(i*5)*256,13+random(i)*9,'rgba(255,255,255,.40)');speckle(c,71,1400,'255,246,251','120,80,110',.5);}
 else if(w===1){bricks(c,soften('#503023',.16),'#2a1a17',5,4,17,.16);speckle(c,19,1500,'200,150,120','30,18,14',.7);}
 else if(w===2){grid(c,'#2e174a','#3d2360',3,3,5,.16);cracks(c,33,7,'rgba(255,222,150,.34)');speckle(c,7,900,'255,240,220','20,12,40',.4);}
 else if(w===3){grid(c,'#758eac','#5b7796',4,4,9,.10);cracks(c,13,9,'rgba(255,255,255,.42)',1.1);}
 else if(w===4){bricks(c,'#d8c4ae','#b7a08d',9,5,23,.07);speckle(c,29,1200,'255,248,235','90,70,60',.35);}
 else if(w===5){grid(c,soften('#f6e8cd',.14),'#e0cba6',6,6,41,.006);}
 else{bands(c,'#e2cfa0','#b79a68',9,37,.10);cracks(c,5,6,'rgba(90,64,30,.20)');}
}
function roadFace(w:number,c:Ctx){
 if(w===0){grid(c,soften('#e6c7ab',.18),'#d9b7a0',2,2,3,.07);speckle(c,53,2200,'255,240,250','110,80,95',.55);}
 else if(w===1){grid(c,'#3d1d12','#2a1410',2,2,7,.10);speckle(c,17,2600,'190,140,110','20,12,10',.8);}
 else if(w===2){grid(c,'#313652','#242940',3,3,13,.12);cracks(c,7,10,'rgba(255,220,240,.16)');}
 else if(w===3){grid(c,'#d4e4f4','#aec6e2',3,3,19,.07);cracks(c,23,8,'rgba(255,255,255,.35)',.9);}
 else if(w===4){grid(c,'#575b70','#4a4d61',3,3,29,.10);speckle(c,41,2400,'230,225,240','20,18,30',.45);}
 else if(w===5){grid(c,soften('#f3e3c4',.15),'#e3cda6',4,4,31,.05);}
 else{bands(c,'#e9d29c','#d3b581',10,43,.06);}
}
/** A roughness map for a world's surface: soft blotches, light = rough. */
function roughFace(w:number){return (c:Ctx)=>{
 c.fillStyle='#dcdcdc';c.fillRect(0,0,128,128);
 for(let i=0;i<180;i++){const x=random(w*97+i)*128,y=random(w*31+i*1.7)*128,r=5+random(i*3)*22;
  const v=Math.round(118+random(w+i*5)*118);
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${v},${v},${v},.5)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
};}
/** The colour map + roughness map of one world surface ("wall" or "road"). */
function worldSurface(w:number,kind:'wall'|'road'){
 const map=texture(256,256,c=>kind==='wall'?wallFace(w,c):roadFace(w,c),ANISO);map.wrapS=map.wrapT=T.RepeatWrapping;
 const rough=texture(128,128,roughFace(w),ANISO);rough.colorSpace=T.NoColorSpace;rough.wrapS=rough.wrapT=T.RepeatWrapping;
 return {map,rough};
}
/** Yellow/black hazard stripes: the one high-contrast front cue every low bar and block shares. */
const hazardTex=texture(128,32,c=>{c.fillStyle='#26141f';c.fillRect(0,0,128,32);c.fillStyle='#ffd23c';
 for(let x=-32;x<128;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x+16,0);c.lineTo(x+48,32);c.lineTo(x+32,32);c.closePath();c.fill();}});
hazardTex.wrapS=T.RepeatWrapping;
/** A soft additive glow, drawn as a billboard: the cheap half of the glow (no extra render pass). */
const glowTex=texture(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#ffffffb0');g.addColorStop(.7,'#ffffff30');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64);});
const glowMat=(color:any,opacity=.55)=>new T.MeshBasicMaterial({map:glowTex,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
/** An ambient-occlusion strip: dark where a wall or a rail meets the track, clear a step away. */
const aoTex=texture(64,16,c=>{const g=c.createLinearGradient(0,0,64,0);g.addColorStop(0,'rgba(30,14,36,.40)');g.addColorStop(.55,'rgba(30,14,36,.14)');g.addColorStop(1,'rgba(30,14,36,0)');c.fillStyle=g;c.fillRect(0,0,64,16);});
// A world's sky: the painted gradient, which is the look of the five original worlds and the fallback
// for the other two, plus — when the world has one — the owner's own picture, drawn as a horizon
// backdrop across the top of the sky and faded into the world's haze at the bottom. The picture is
// loaded from its data URI here, so the stage never waits for it: the gradient is on screen at once
// and the photo is painted in when it arrives.
/** Bumped whenever a world's backdrop picture has been painted into its sky. The home preview draws one
 *  still frame, so it watches this to draw itself again once the picture has arrived. */
export let skyPainted=0;
const SKY_BAND=.66;   // the photo covers the top 66% of the sky; below that it melts into the fog
// The sky canvas is drawn at 1280² instead of 768²: on a fullscreen desktop the backdrop covers
// several thousand device pixels, and a 768 px texture upscaled across it was the single most
// visibly "pixelated" thing on the screen.
function sky(host:any,p:any,w:number){const S=1280,el=document.createElement('canvas');el.width=S;el.height=S;const c=el.getContext('2d')!;
 const fog=new T.Color(p.fog).getStyle(),frgb=(fog.match(/\d+/g)||['0','0','0']).join(',');   // getStyle() is an rgb(...) string
 const paint=(img?:any)=>{
  c.clearRect(0,0,S,S);
  if(DEBUG)host.dataset.sky=img&&img.naturalWidth?'photo':'painted';
  // D33: the world's own painted sky (gradient bands, clouds, stars, sun/moon, neon, aurora, lightning,
  // ceiling glow) — see skyArt.ts. It is painted once into this texture and never per frame.
  const asp=(host.width||S)/(host.height||S);   // the canvas is portrait: round things are squashed to match
  paintSkyBase(c,w,S,fog,asp);
  if(img&&img.naturalWidth){
   const iw=img.naturalWidth,ih=img.naturalHeight,bottom=S*SKY_BAND,sc=Math.max(S/iw,bottom/ih),dw=iw*sc,dh=ih*sc;
   c.save();c.beginPath();c.rect(0,0,S,bottom);c.clip();
   c.drawImage(img,(S-dw)/2,bottom-dh,dw,dh);   // cover-crop: the horizon of the picture sits on the band edge
   c.restore();
   const fade=c.createLinearGradient(0,bottom*.62,0,bottom*1.05);fade.addColorStop(0,`rgba(${frgb},0)`);fade.addColorStop(1,`rgba(${frgb},1)`);
   c.fillStyle=fade;c.fillRect(0,bottom*.62,S,bottom*.45);
  }
  // ...and the details that sit on top of either the painted sky or the owner's picture.
  paintSkyOver(c,w,S,asp);
 };
 paint();
 const s=new T.CanvasTexture(el);s.colorSpace=T.SRGBColorSpace;s.anisotropy=ANISO;
 host.style.backgroundColor=fog;
 const src=skyPhotos[w];
 if(src){const img=new Image();img.onload=()=>{try{paint(img);s.needsUpdate=true;skyPainted++;}catch{/* a dead context cannot be repainted */}};img.src=src;}
 return s;}
const randCloud=(n:number)=>160+random(n+13)*500;
/** One-time PMREM environment for a world: a tiny equirectangular canvas painted with the same sky
 *  gradient the backdrop uses (and the ground colour below the horizon), pre-filtered into the
 *  roughness mips so every glossy surface reflects the world it sits in. The source texture and the
 *  generator are thrown away at once; only the render target is kept, and it is disposed with the
 *  stage — this is step 3 of the graphics upgrade, and it costs nothing per frame. */
function envFor(renderer:any,w:number,p:any){
 const pm=new T.PMREMGenerator(renderer);try{pm.compileEquirectangularShader?.();}catch{/* optional in older builds */}
 const tex=texture(256,128,c=>{
  const g=c.createLinearGradient(0,0,0,128);
  g.addColorStop(0,p.sky);g.addColorStop(.42,['#ffaee4','#7d4d3d','#373267','#9bdfff','#e394ab','#ffb498','#7fe3ef'][w]);
  g.addColorStop(.52,new T.Color(p.fog).getStyle());
  g.addColorStop(.58,['#d9b9a6','#6b4633','#40305e','#b9d7e8','#a08a96','#e2cba2','#e2c693'][w]);
  g.addColorStop(1,new T.Color(p.ground).getStyle());
  c.fillStyle=g;c.fillRect(0,0,256,128);
  const s=c.createRadialGradient(86,26,0,86,26,64);s.addColorStop(0,'#ffffffcc');s.addColorStop(.35,'#fff3d855');s.addColorStop(1,'#ffffff00');c.fillStyle=s;c.fillRect(0,0,256,128);
 });
 tex.mapping=T.EquirectangularReflectionMapping;
 let rt:any=null;
 try{rt=pm.fromEquirectangular(tex);}catch{rt=null;}
 tex.dispose();pm.dispose();
 return rt;
}
// One shared plane and one material per (shadow map, opacity): a shadow is geometry-free of new
// allocations, so re-staging a scene no longer leaks a fresh PlaneGeometry + material each call.
const shadowGeo=new T.PlaneGeometry(1,1), shadowMats=new Map<string,any>();
/** ---- optional lightweight bloom (graphics upgrade, step 6) ----
 *  Four small passes with hand-written shaders instead of EffectComposer: the scene is drawn into a
 *  multisampled target, the bright part of it is thresholded at half resolution, blurred
 *  horizontally and vertically, and added back. It is off by default and only ever runs when the
 *  bloom knob is on (?bloom=1, localStorage pink-sprint.quality.v1.bloom=1, or window.__psBloom),
 *  because it is the one thing here that costs real GPU time on a phone. */
function makeBloom(renderer:any,scene:any,camera:any,w:number,h:number){
 const rt=(tw:number,th:number,extra:any={})=>new T.WebGLRenderTarget(Math.max(2,tw),Math.max(2,th),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,...extra});
 const sceneRT=rt(w,h,{depthBuffer:true,samples:4});
 const bright=rt(w>>1,h>>1),blurA=rt(w>>1,h>>1),blurB=rt(w>>1,h>>1);
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),geo=new T.PlaneGeometry(2,2);
 const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const mkMat=(fs:string,uniforms:any)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false});
 const brightMat=mkMat('uniform sampler2D tD;uniform float th;varying vec2 vUv;void main(){vec4 c=texture2D(tD,vUv);float l=max(c.r,max(c.g,c.b));float k=max(0.,l-th)/max(1e-4,1.-th);gl_FragColor=vec4(c.rgb*k,1.);}',{tD:{value:sceneRT.texture},th:{value:.80}});
 const blurMat=mkMat('uniform sampler2D tD;uniform vec2 dir;varying vec2 vUv;void main(){vec4 s=texture2D(tD,vUv)*.227;s+=texture2D(tD,vUv+dir*1.3846)*.316;s+=texture2D(tD,vUv-dir*1.3846)*.316;s+=texture2D(tD,vUv+dir*3.2308)*.070;s+=texture2D(tD,vUv-dir*3.2308)*.070;gl_FragColor=s;}',{tD:{value:null},dir:{value:new T.Vector2()}});
 const compMat=mkMat('uniform sampler2D tS;uniform sampler2D tB;uniform float k;varying vec2 vUv;void main(){vec4 c=texture2D(tS,vUv);vec3 b=texture2D(tB,vUv).rgb;gl_FragColor=vec4(pow(c.rgb+b*k,vec3(.4545)),1.);}',{tS:{value:sceneRT.texture},tB:{value:blurA.texture},k:{value:.55}});
 const quad=new T.Mesh(geo,brightMat),qs=new T.Scene();qs.add(quad);
 const pass=(m:any,target:any)=>{quad.material=m;renderer.setRenderTarget(target);renderer.render(qs,cam);};
 return {
  setSize(nw:number,nh:number){sceneRT.setSize(Math.max(2,nw),Math.max(2,nh));bright.setSize(Math.max(2,nw>>1),Math.max(2,nh>>1));blurA.setSize(Math.max(2,nw>>1),Math.max(2,nh>>1));blurB.setSize(Math.max(2,nw>>1),Math.max(2,nh>>1));w=nw;h=nh;},
  render(){
   renderer.setRenderTarget(sceneRT);renderer.render(scene,camera);        // the whole scene, once
   pass(brightMat,bright);                                                // threshold + half-res
   blurMat.uniforms.tD.value=bright.texture;blurMat.uniforms.dir.value.set(1/Math.max(2,w>>1),0);pass(blurMat,blurA);
   blurMat.uniforms.tD.value=blurA.texture;blurMat.uniforms.dir.value.set(0,1/Math.max(2,h>>1));pass(blurMat,blurB);
   compMat.uniforms.tB.value=blurB.texture;pass(compMat,null);            // scene + glow, sRGB out
   renderer.setRenderTarget(null);
  },
  dispose(){for(const r of [sceneRT,bright,blurA,blurB])try{r.dispose();}catch{/* gone with the context */}geo.dispose();for(const m of [brightMat,blurMat,compMat])m.dispose();}
 };
}
function shadow(p:any,tex:any,x:number,z:number,a:number,b:number,opacity=.45){const key=(tex?.uuid||'')+'|'+opacity;let m=shadowMats.get(key);
 if(!m){m=new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});shadowMats.set(key,m);}
 const o=mesh(p,shadowGeo,m,x,.019,z,a,b,1);o.rotation.x=-Math.PI/2;return o;}
function model(p:any,which:number,palette:any,medal:any,glow:any){const themed=heroMat(palette.theme,.32,.06,.55), wrapper=heroMat(palette.pastel,.35,.12,.5), ivory=mat(0xf6dec6,.6), metal=heroMat(palette.metal,.26,.55,.4);
 if(which===0){tube(p,ivory,0,.83,0,.065,1.65);const body=mesh(p,disc,themed,0,1.76,0,.42,.19,.42);body.rotation.x=Math.PI/2;const spiral=mesh(p,new T.TorusGeometry(.28,.033,9,42),ivory,0,1.76,.10,1,1,1);spiral.rotation.z=.2;bulb(p,wrapper,-.13,1.9,.13,.09,.052,.042);}
 if(which===1){const chocolate=mat(0x5e2c23,.43), almond=mat(0x965344,.56);const p2=group(p,0,.7,0);p2.rotation.set(-.35,0,.25);box(p2,metal,0,.0,0,1.15,.28,.22);box(p2,chocolate,0,.55,0,.99,1.25,.18);
 for(let i=-1;i<2;i++)for(let j=0;j<4;j++){const o=box(p2,(i+j)%3?chocolate:almond,i*.32,j*.29+.095,.12,.275,.243,.10);o.rotation.z=.02;}}
 if(which===2){tube(p,metal,0,.23,0,.25,.46);tube(p,wrapper,0,.52,0,.233,.13);tube(p,medal,0,.64,0,.18,.19);tube(p,themed,0,.96,0,.145,.50);bulb(p,themed,.025,1.204,0,.145,.18,.14).rotation.z=-.38;}
 if(which===3){tube(p,metal,0,.16,0,.28,.25);const q=group(p,0,.53,0);q.rotation.x=-.48;const casing=mesh(q,disc,metal,0,0,0,.34,.46,.34);casing.rotation.x=Math.PI/2;bulb(q,glow,0,.025,.25,.25,.25,.048);}
 if(which===4){const red=mat(0xcf274c,.45),ink=mat(0x2e213b,.61);tube(p,metal,0,.55,0,.055,1.18);const body=bulb(p,red,0,1.09,0,.39,.44,.13);const dot=[[.15,1.14,.118],[-.13,1.19,.125],[.04,.97,.138]];for(const q of dot)bulb(p,ink,q[0],q[1],q[2],.067,.068,.017);bulb(p,ink,0,1.49,0,.13,.09,.10);}
 // Supermarket obstacle: a real shopping cart — a wire basket with a red rim, a red handle standing
 // up at the back and four casters — so it can never be mistaken for a checkout counter from afar.
 if(which===5){const wire=mat(0xd8e0ea,.31,.55),red=mat(0xd92f30,.46,.10),ink=mat(0x2b1a24,.6,.22),frame=mat(0xa6b4c4,.36,.5);
  box(p,wire,0,1.02,0,1.10,.60,.80);                       // the basket
  box(p,red,0,1.35,.01,1.20,.09,.90);                      // red rim around the basket
  box(p,wire,0,.72,0,1.04,.08,.74);                        // the wire floor
  for(let j=0;j<5;j++)box(p,wire,-.44+j*.22,1.02,.405,.035,.58,.03);
  for(let j=0;j<3;j++)box(p,wire,0,.82+j*.20,.412,1.06,.032,.03);
  for(const sx of [-1,1])box(p,frame,sx*.51,1.45,-.38,.075,.28,.075);   // handle struts
  box(p,red,0,1.61,-.38,1.28,.11,.15);                    // the red grip
  box(p,frame,0,.60,0,1.08,.085,.82);                     // chassis rail
  for(const sx of [-1,1])for(const sz of [-1,1])bulb(p,ink,sx*.45,.17,sz*.31,.145,.145,.11);}
 // Island obstacle: a carved tiki totem with a burning torch on top.
 if(which===6){const wood=mat(0x8a5a34,.76),wood2=mat(0xa97648,.7),ink=mat(0x33201a,.72),glow=soft(0xff8a2b),mid=soft(0xffb84d),core=soft(0xffe073);
  box(p,wood,0,.66,0,.80,1.26,.78);box(p,wood2,0,1.34,0,.96,.20,.92);
  box(p,ink,-.22,.98,.40,.19,.19,.06);box(p,ink,.22,.98,.40,.19,.19,.06);
  box(p,ink,0,.56,.40,.50,.13,.06);for(let j=0;j<4;j++)box(p,core,-.18+j*.12,.56,.44,.045,.11,.02);
  tube(p,wood,0,1.55,0,.09,.34);tube(p,wood2,0,1.82,0,.14,.20);
  bulb(p,glow,0,2.06,0,.25,.40,.25);bulb(p,mid,0,2.14,0,.16,.27,.16);bulb(p,core,0,2.21,0,.10,.18,.10);}
}
/** Build one vehicle: a one-car bus, a regular three-car train or a long five-car train. Every car
 *  carries a big high-contrast name band along its side, and the cab carries a destination board on
 *  the roof, so the town name is readable from across the track. */
function buildVehicle(sc:any,w:number,cars:number){
 const theme=trainThemes[w],body=heroMat(theme.body,.5,.18,.28,.3),roof=mat(theme.roof,.63,.22),trim=soft(theme.trim),glass=heroMat(theme.glass,.12,.34,.92,.06),undercar=mat(0x39283e,.69,.26),lamp=soft(0xffecd6),dark=mat(0x3a2a40,.74,.3);
 if(ENVMAP){glass.envMap=ENVMAP;glass.envMapIntensity=1.0;}
 const hazard=new T.MeshBasicMaterial({map:hazardTex,toneMapped:false,fog:false});
 for(const m of [body,roof,trim,glass,undercar,lamp])m.fog=false;
 // Wheels meet the existing lane rails. The cab is closest to the player.
 const train=group(sc,0,.06,0);train.scale.set(.86,.70,.48);train.rotation.y=Math.PI;
 const sideMat=new T.MeshBasicMaterial({map:texture(1024,128,c=>paintTrainSign(c,theme.glass,theme.trim,theme.tag)),toneMapped:false,fog:false});
 const frontMat=new T.MeshBasicMaterial({map:texture(512,128,c=>paintTrainSign(c,theme.glass,theme.trim,theme.tag,512,128)),toneMapped:false,fog:false});
 signMats.set(train,{side:sideMat,front:frontMat});
 const faces=trainGuests(w).map((_,i)=>new T.MeshBasicMaterial({map:texture(96,120,c=>paintTrainGuest(c,w,i)),transparent:true,alphaTest:.2,toneMapped:false,fog:false}));
 const sideSign=(p:any,m:any,y:number,z:number,width:number,height:number,x=1.142)=>{const q=mesh(p,new T.PlaneGeometry(width,height),m,-x,y,z,1,1,1);q.rotation.y=-Math.PI/2;const o=mesh(p,new T.PlaneGeometry(width,height),m,x,y,z,1,1,1);o.rotation.y=Math.PI/2;return q;};
 for(let i=0;i<cars;i++){
  const cab=i===0,v=group(train,0,0,1.94+i*6.7);
  box(v,undercar,0,.41,0,2.07,.39,6.13);
  box(v,body,0,1.42,0,2.21,1.71,6.10);
  box(v,trim,0,.86,0,2.27,.13,6.12);
  box(v,roof,0,2.35,0,2.28,.27,6.23);
  if(cars>1&&i>0)box(train,undercar,0,.64,1.94+i*6.7-3.35,1.52,.42,.42);   // coupling between the cars
  if(w===2||w===3){box(v,trim,0,2.46,0,2.34,.075,6.29);box(v,lamp,0,.86,-3.11,1.35,.082,.056);}
  for(const x of [-1.02,1.02])for(const z of [-2.21,2.21]){const q=tube(v,undercar,x,.266,z,.239,.12);q.rotation.z=Math.PI/2;}
  // Windows sit high on the body, leaving the lower half free for the name band.
  for(const x of [-1.108,1.108])for(const z of [-2.05,0,2.05])box(v,glass,x,1.89,z,.026,.64,1.62);
  sideSign(v,sideMat,1.20,0,5.52,.70);
  if(cab){box(v,glass,0,1.74,-3.059,1.69,.92,.043);box(v,roof,0,1.74,-3.088,.074,.94,.04);box(v,trim,0,.65,-3.11,2.18,.15,.24);
   // A destination board standing on the cab roof, facing the camera as the vehicle approaches.
   for(const x of [-.82,.82])box(v,undercar,x,2.95,-2.72,.1,.94,.1);
   box(v,undercar,0,3.42,-2.72,2.16,.52,.12);
   const board=mesh(v,new T.PlaneGeometry(2.08,.46),frontMat,0,3.42,-2.79,1,1,1);board.rotation.y=Math.PI;
   for(const x of [-.66,.66])bulb(v,lamp,x,1.02,-3.08,.13,.12,.06);
   // The front cue every vehicle shares (figure-ground): a hazard-striped skirt under the windscreen
   // and a soft additive glow around the two headlights, so a train reads against a busy wall from far
   // down the track. Both are flat billboards — no extra render pass.
   box(v,hazard,0,.42,-3.10,1.98,.14,.05);
   if(GLOW){const gl=mesh(v,new T.PlaneGeometry(2.5,.95),glowMat(0xfff1d2,.5),0,1.0,-3.17,1,1,1);gl.rotation.y=Math.PI;gl.renderOrder=1;}
  }
  if(faces.length&&cars>1&&i===cars-1){
   for(let k=0;k<3;k++)for(const sx of [-1,1]){const q=mesh(v,new T.PlaneGeometry(1.61,1.62),faces[k],sx*1.146,1.89,(1-k)*2.05,1,1,1);q.rotation.y=sx*Math.PI/2;}
  }
  if(w===0){
   for(let k=0;k<6;k++)box(v,k%2?body:trim,0,2.50,k*1.03-2.58,2.04,.08,.30);
   for(const z of [-2.54,-1.49,-.56,.46,1.52,2.50])bulb(v,roof,-1.12,2.20,z,.043,.074,.08);
   if(cab){const cap=tube(v,roof,0,2.72,-2.09,.31,.79);cap.rotation.z=-.11;bulb(v,trim,0,3.08,-2.09,.45,.20,.36);}
  }
  if(w===1){
   if(cab){const boiler=tube(v,body,0,1.64,-3.43,.65,1.34);boiler.rotation.x=Math.PI/2;const ring=tube(v,trim,0,1.64,-4.08,.55,.06);ring.rotation.x=Math.PI/2;tube(v,roof,0,2.51,-3.42,.21,1.16);tube(v,trim,0,3.02,-3.42,.28,.10);}
   else for(const x of [-.62,0,.62])for(const z of [-1.6,0,1.6])box(v,roof,x,2.55,z,.51,.35,1.30);
  }
  if(w===2){box(v,trim,-1.13,2.22,0,.036,.073,6.05);for(const z of [-2.72,2.72])box(v,lamp,-1.13,1.45,z,.037,.46,.073);}
  if(w===2&&cab){tube(v,trim,0,2.74,-.40,.24,.60);const stick=bulb(v,body,0,3.09,-.38,.19,.40,.18);stick.rotation.x=-.38;}
  if(w===3){for(const z of [-2.55,2.55])bulb(v,trim,0,2.64,z,.23,.14,.22);if(cab)for(const x of [-.66,.66])box(v,lamp,x,.32,.45,.24,.084,4.02);}
  if(w===4){box(v,roof,0,1.08,0,2.24,.36,6.1);box(v,body,0,1.07,-3.06,.96,.50,.13);if(cab){tube(v,trim,0,2.82,0,.039,.80).rotation.z=.57;box(v,roof,0,3.16,0,.42,.05,.13);}}
  // Supermarket delivery train: a red stripe, crates of groceries and a cart basket on the roof.
  if(w===5){box(v,trim,0,2.30,0,2.28,.14,6.18);
   for(let j=0;j<4;j++)box(v,j%2?body:roof,0,2.58,-2.28+j*1.52,.78,.32,.86);
   box(v,soft(0xfff8ee),0,2.80,.30,1.5,.05,.42);
   if(cab){box(v,body,0,2.64,-2.46,1.34,.52,.52);box(v,roof,0,3.0,-2.46,1.16,.17,.36);}}
  // Island vehicle: a canoe and a palm frond on the roof, a torch at each end, thatch over the cab.
  if(w===6){const bamboo=mat(0x8a5a34,.72),hull=mat(0xb07a44,.68),frond=mat(0x1f9d6a,.66);
   box(v,dark,0,2.50,0,1.0,.14,3.3);box(v,hull,0,2.62,0,.86,.30,3.1);box(v,hull,0,2.80,0,.50,.12,2.3);
   for(let f=-1;f<=1;f+=1){const lf=box(v,frond,f*1.5,3.06,-.4,.16,.10,2.0);lf.rotation.z=f*.5;}
   for(const z of [-1.95,1.95]){tube(v,bamboo,0,2.62,z,.06,.36);bulb(v,soft(0xff8a2b),0,2.98,z,.17,.24,.17);bulb(v,soft(0xffe073),0,3.03,z,.085,.13,.085);}
   if(cab){box(v,soft(0xe8c86a),0,2.62,-1.9,2.2,.16,2.5);}}
  batch(v);
 }
 // Vehicles cast a real shadow on the track when the tier has shadows on. Every copy in the pool is an
 // Object3D.clone() of this model, and clone() carries the flag with it.
 train.traverse((o:any)=>{if(o.isMesh)o.castShadow=true;});
 return train;
}
// A lost WebGL context (GPU reset, driver eviction, tab backgrounded too long) must not freeze the
// game: render3D reports failure and the 2D art draws instead, and the stage is rebuilt from scratch
// once the browser hands the context back.
const glWatched=new WeakSet<HTMLCanvasElement>();
function watchGL(out:HTMLCanvasElement){
 if(glWatched.has(out))return;glWatched.add(out);
 out.addEventListener('webglcontextlost',(ev:Event)=>{
  ev.preventDefault();   // ask the browser to restore the context later
  const s=state.get(out);if(s&&s!==false){try{free(s);}catch{/* the GPU objects are already gone */}}
  state.set(out,false);
 },false);
 out.addEventListener('webglcontextrestored',()=>{state.delete(out);},false);
}
function makeStage(out:HTMLCanvasElement,w:number){watchGL(out);const surface=out;const q=quality();ANISO=Math.max(2,q.anisotropy);PBR=q.physical;ENVMAP=null;GLOW=q.glow;
 const opts={antialias:true,alpha:false,powerPreference:'high-performance' as const};const context=surface.getContext('webgl2',opts);if(!context)throw new Error('WebGL 2 is not available');const p=palettes[w],renderer=new T.WebGLRenderer({canvas:surface,context,antialias:true,alpha:false,powerPreference:'high-performance'});
 // Native MSAA comes from `antialias:true` above (the WebGL2 default context is multisampled): the
 // sharpness budget is spent on the drawing buffer, not on a post-process pass. The world textures get
 // the device's real anisotropic filtering — at a grazing angle along the track that is the
 // difference between a tiled road and a smear.
 ANISO=Math.min(ANISO,renderer.capabilities.getMaxAnisotropy());
 renderer.setSize(out.width,out.height,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 // Hybrid shadows: a real shadow map on the sun with a frustum tight around the runner and the
 // obstacles near her (1024² on the high tier), on top of the pooled soft contact shadows that ground
 // every vehicle and barrier.
 renderer.shadowMap.enabled=q.shadows;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const sc=new T.Scene();sc.fog=new T.FogExp2(p.fog,w===1?.033:w===2?.027:w===4?.013:w===6?.011:.0175);sc.background=sky(out,p,w);const camera=new T.PerspectiveCamera(54,out.width/out.height,.18,132);
 sc.add(new T.HemisphereLight(0xffe8f4,0x604754,1.67));const sun=new T.DirectionalLight(p.light,2.48);sun.position.set(-8,14,-22);sc.add(sun);const bounce=new T.DirectionalLight(0xcfdafa,.57);bounce.position.set(6,4,8);sc.add(bounce);
 if(q.shadows){
  sun.castShadow=true;sun.shadow.mapSize.set(q.shadowSize,q.shadowSize);
  const sc2=sun.shadow.camera;sc2.left=-8;sc2.right=8;sc2.top=9;sc2.bottom=-7;sc2.near=2;sc2.far=46;sc2.updateProjectionMatrix();
  sun.shadow.bias=-.0009;sun.shadow.normalBias=.024;sun.target.position.set(0,1,-3);sc.add(sun.target);
 }
 // One-time PMREM environment from the world's own sky gradient, so the candy, the coins, the windows
 // and the chrome reflect the world they are in instead of a flat black.
 const env=q.physical?envFor(renderer,w,p):null;ENVMAP=env?env.texture:null;
 // The environment is handed to the small, sharp, metallic surfaces only (coins, chrome, glass,
 // vehicle trim). Sampling it on every lit pixel of the big candy props and the road is what makes a
 // weak GPU cough, and those surfaces are diffuse anyway.
 const rail=mat(0x9e90a5,.28,.6),metal=heroMat(p.metal,.26,.52,.35),light=soft(p.light),cream=mat(0xe6c7ab), pink=mat(p.pastel),gold=heroMat(0xe79e31,.22,.55,.45),goldCore=heroMat(0xffde72,.24,.35,.35), black=mat(0x332638),rust=mat(0x775664,.81);
 // The coins glow a little from the inside: emissive costs no draw call, and it is what makes a coin
 // row read against a busy world's wall.
 gold.emissive=new T.Color(0x4d2400);gold.emissiveIntensity=.22;goldCore.emissive=new T.Color(0x6b3c00);goldCore.emissiveIntensity=.26;
 if(env)for(const m of [metal,gold,goldCore] as any[]){m.envMap=env.texture;m.envMapIntensity=.9;}
 const shadowMap=texture(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#170e21d9');g.addColorStop(.45,'#170e2180');g.addColorStop(1,'#170e2100');c.fillStyle=g;c.fillRect(0,0,64,64);});
 const chunks:any[]=[];
 const wallS=worldSurface(w,'wall');wallS.map.repeat.set(1,2);wallS.rough.repeat.set(1,2);
 const wall=new T.MeshStandardMaterial({map:wallS.map,roughnessMap:wallS.rough,roughness:.62,envMapIntensity:.3});
 const roadS=worldSurface(w,'road');roadS.map.repeat.set(2,4);roadS.rough.repeat.set(2,4);
 const themeRoad=new T.MeshStandardMaterial({color:[0xe6c7ab,0x3d1d12,0x313652,0xd4e4f4,0x575b70,0xf3e3c4,0xe9d29c][w],map:roadS.map,roughnessMap:roadS.rough,roughness:.84,envMapIntensity:.28});
 // The hazard-stripe material the low bars and the blocks share: one unlit high-contrast band, the
 // front cue that says "jump me / duck under me" in every world.
 const hazardM=new T.MeshBasicMaterial({map:hazardTex,toneMapped:false});
 const bubble=heroMat(0xff73b3,.32,.04,.55),mint=heroMat(0x62d8bd,.34,.04,.55),lemon=heroMat(0xffc450,.34,.04,.55),berry=heroMat(0xc86cf4,.35,.04,.55),snow=mat(0xf7eefd,.83),stripe=mat(0xffdedf,.37);
 const cocoa=mat(0x3d1d12,.29),hazel=mat(0x71402a,.46),bronze=mat(0xc17f49,.37,.50),furnace=soft(0xfda84e),dark=mat(0x2b2121,.72);
 const glass=mat(0x313652,.16,.55),vanity=mat(0x5b2365,.32,.4),hotPink=soft(0xff71db),cyan=soft(0x7cf6ff),warm=soft(0xffeed1),chrome=mat(0xdccce2,.28,.37);
 const slate=mat(0x575b70,.75),zinc=mat(0x8890a3,.71,.13),parisWall=mat(0xc1a391,.92),brickRed=mat(0xa96762,.83),cafe=soft(0xffd790),iron=mat(0x373146,.64);
 const ice=mat(0xbceaf8,.63),blue=mat(0x608eae,.6),plank=mat(0xd4e4f4,.76),navy=mat(0x252f63,.51),halo=soft(0xd7eaff);
 // Supermarket and island materials: cream shelves with a red header, store tiles, sand, thatch, palms and fire.
 const storeCream=mat(0xf8ecd4,.72),shelfRed=mat(0xd92f30,.48,.06),storeSteel=mat(0xb9c6d4,.34,.5),tag=soft(0xffd34a),tile=mat(0xf3e3c4,.74,.04);
 const sand=mat(0xe9d29c,.86),thatch=mat(0xe8c86a,.8),bamboo=mat(0xc79a5e,.78),wood=mat(0x8a5a34,.72),leafy=mat(0x1f9d6a,.66),leafy2=mat(0x2fbe80,.64),flame=soft(0xff8a2b),flameMid=soft(0xffb84d),flameCore=soft(0xffe073),sea=mat(0x3cc6ce,.22,.18);
 const ringGeo=new T.TorusGeometry(1,.055,9,30),sweetGeo=new T.TorusGeometry(1,.16,10,30),gumGeo=new T.CapsuleGeometry(1,.55,4,12);
 MERGEABLE=new Set([gbox,sphere,rod,disc,ringGeo,sweetGeo,gumGeo]);
 // Paris, the supermarket and the island build their sides out of their own materials rather than the
 // shared `wall`, so those get the world's surface too (brick / store tiles / bamboo slats).
 if(w===4){const s4=worldSurface(4,'wall');s4.map.repeat.set(3,3);s4.rough.repeat.set(3,3);parisWall.map=s4.map;parisWall.roughnessMap=s4.rough;parisWall.roughness=.82;parisWall.envMapIntensity=.3;}
 if(w===5){const s5=worldSurface(5,'wall');s5.map.repeat.set(2,3);s5.rough.repeat.set(2,3);storeCream.map=s5.map;storeCream.roughnessMap=s5.rough;storeCream.roughness=.68;}
 if(w===6){const s6=worldSurface(6,'wall');s6.map.repeat.set(1,2);s6.rough.repeat.set(1,2);bamboo.map=s6.map;bamboo.roughnessMap=s6.rough;}
 const rect=(o:any,m:any,x:number,y:number,z:number,a:number,b:number,c:number)=>box(o,m,x,y,z,a,b,c);
 const round=(o:any,m:any,x:number,y:number,z:number,a:number,b:number,c:number,thick=false)=>mesh(o,thick?sweetGeo:ringGeo,m,x,y,z,a,b,c);
 const cld=(o:any,x:number,y:number,z:number,s:number,secondary=false)=>{const m=secondary?ice:snow;for(let j=0;j<5;j++){const a=(j-2)*.67;bulb(o,m,x+a*s,y+s*(.35+Math.cos(j*2.1)*.20),z,s*(.67+random(j)*.19),s*(.26+random(j+22)*.25),s*.68);}};
 const aoGeo=new T.PlaneGeometry(1.30,15),aoMat=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,opacity:.92});
 // D31: the sparkle/smoke vocabulary the worlds are dressed with. One InstancedMesh of tiny beads per
 // chunk (a single draw call) carries the glitter of the candy and make-up worlds, the cocoa steam of
 // the chocolate factory, the chimney smoke of Paris and the fireflies of the island; the material is
 // shared and its opacity is pulsed once a frame in render3D, so all the glitter twinkles together.
 const beadGeo=new T.SphereGeometry(1,6,4);
 const sparkleMat=new T.MeshBasicMaterial({color:0xfff6d2,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const sparklePink=new T.MeshBasicMaterial({color:0xffc2ee,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const snowMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const smokeMat=new T.MeshBasicMaterial({color:0xf6e7d6,transparent:true,opacity:.26,depthWrite:false,toneMapped:false,fog:false});
 const fireMat=new T.MeshBasicMaterial({color:0xffe07a,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const twinkle:any[]=[[sparkleMat,.78,.34,2.6,0],[sparklePink,.80,.30,3.1,1.7],[snowMat,.70,.28,1.9,3.4],[smokeMat,.30,.10,1.1,0.6],[fireMat,.62,.34,3.6,2.2]];
 /** n beads of one shared material in a chunk: [x,y,z,radius] each — one draw call for the whole lot. */
 const beads=(parent:any,m:any,n:number,at:(i:number)=>number[])=>{const im=new T.InstancedMesh(beadGeo,m,n),mtx=new T.Matrix4(),v=new T.Vector3(),sc=new T.Vector3(),q=new T.Quaternion();
  for(let i=0;i<n;i++){const [x,y,z,s2]=at(i);v.set(x,y,z);sc.set(s2,s2,s2);mtx.compose(v,q,sc);im.setMatrixAt(i,mtx);}
  im.frustumCulled=false;parent.add(im);return im;
 };
 /** D33 — the far landmark of every world: one big, brightly coloured silhouette in the second row
 *  (|x| ≥ 10, y ≥ 3.5), so the frame fills up and says which world this is without anything coming
 *  between the runner and a lane or an obstacle. Built from the shared box/sphere/rod/disc shapes, so
 *  batch() folds it into the same handful of InstancedMeshes as the rest of the chunk. */
const landmark=(ch:any,w:number,side:number,k:number)=>{
 const rx=(n:number)=>random(k*17+n+(side<0?3.1:0));
 switch(w){
  case 0:{
   // a candy-cane grove and a giant sprinkled donut on a stand
   for(let j=0;j<2;j++){
    const x=side*(12.6+rx(j)*2.4),z=-3.8-j*6.2;
    tube(ch,snow,x,4.5,z,.36,9.0);
    for(let s=0;s<8;s++)tube(ch,hotPink,x,.9+s*1.06,z,.375,.28);
    for(let s=0;s<3;s++)bulb(ch,s%2?snow:hotPink,x-side*(.50+s*.42),8.86+s*.16,z,.32,.27,.32);
   }
   const dx=side*(11.2+rx(7)*1.1),dz=-6.6;
   tube(ch,snow,dx,2.7,dz,.20,5.4);
   round(ch,stripe,dx,6.5,dz-.18,1.44,1.44,1,true);round(ch,bubble,dx,6.5,dz,1.32,1.32,1,true);
   for(let s=0;s<10;s++){const a=s/10*6.2832;bulb(ch,[lemon,mint,berry][s%3],dx+Math.cos(a)*1.32,6.5+Math.sin(a)*1.32,dz+.16,.14);}
   for(let b2=0;b2<3;b2++){const by=9.6+rx(11+b2)*1.6,bx=side*(11.2+rx(13+b2)*3.2);
    bulb(ch,[bubble,lemon,berry,mint][b2%4],bx,by,dz-1.8,1.0,1.15,1.0);tube(ch,stripe,bx,by-1.8,dz-1.8,.03,1.7);}
   break;}
  case 1:{
   // a three-tier chocolate fountain on a copper plinth and a giant wrapper bar leaning beside it
   const fx=side*(11.9+rx(1)*1.6),fz=-5.4-(k%3)*2.2;
   rect(ch,bronze,fx,2.0,fz,3.4,.5,3.4);
   for(let t=0;t<3;t++){const y=2.6+t*1.55,q=1.55-t*.38;
    tube(ch,bronze,fx,y,fz,q*.60,.34);tube(ch,hazel,fx,y+.19,fz,q*.76,.07);tube(ch,cocoa,fx,y+.40,fz,q*.26,1.05);}
   bulb(ch,hazel,fx,7.25,fz,.70,.30,.70);
   for(let j=0;j<5;j++)bulb(ch,furnace,fx-1.4+j*.70,1.05,fz+1.55,.13,.20,.13);
   const bx=side*(13.8+rx(3)*1.6),bz=-2.6-(k%2)*5.6,bk=group(ch,bx,0,bz);bk.rotation.z=side*.20;
   rect(bk,bronze,0,4.6,0,3.4,4.8,.55);rect(bk,cocoa,0,4.6,.30,3.0,4.4,.16);
   for(let r=0;r<3;r++)for(let c2=0;c2<2;c2++)rect(bk,hazel,(c2-.5)*1.4,3.2+r*1.4,.40,1.28,1.26,.10);
   break;}
  case 2:{
   // a giant vanity mirror in a neon ring, and a lipstick tower beside it
   const mx=side*(11.6+rx(1)*1.4),mz=-4.8-(k%2)*3.0;
   tube(ch,chrome,mx,3.4,mz,.35,6.8);
   const big=mesh(ch,disc,glass,mx,9.4,mz,2.5,.34,2.5);big.rotation.x=Math.PI*.5;
   round(ch,cyan,mx,9.4,mz,2.62,2.62,1);round(ch,hotPink,mx,9.4,mz-.14,3.02,3.02,1);
   const hi=rect(ch,cyan,mx-.9,10.4,mz+1.02,.20,2.4,.02) as any;hi.rotation.z=-.30;
   for(let j=0;j<10;j++){const a=j/10*6.2832;bulb(ch,j%2?warm:hotPink,mx+Math.cos(a)*2.62,9.4+Math.sin(a)*2.62,mz+.22,.15,.15,.10);}
   const lx=side*(14.0+rx(5)*1.4),lz=-3.2-(k%2)*4.6;
   tube(ch,chrome,lx,3.0,lz,.62,6.0);tube(ch,hotPink,lx,6.5,lz,.44,.9);
   bulb(ch,hotPink,lx,7.3,lz,.44,.5,.44);bulb(ch,berry,lx,7.7,lz,.22,.30,.22);
   break;}
  case 3:{
   // a floating stage with a glowing rim, marquee bulbs overhead and a cluster of balloons
   const sx=side*(12.4+rx(1)*1.6),sz=-5.0-(k%2)*3.4;
   tube(ch,navy,sx,3.0,sz,.42,6.0);
   const deck=mesh(ch,disc,plank,sx,6.2,sz,3.3,.30,3.3);deck.rotation.x=Math.PI*.5;
   round(ch,ice,sx,6.5,sz,3.0,3.0,1);
   for(let j=0;j<8;j++){const a=j/8*6.2832;bulb(ch,j%2?lemon:bubble,sx+Math.cos(a)*3.0,6.2,sz+Math.sin(a)*3.0,.22,.30,.22);}
   for(let j=0;j<4;j++){const a=j/4*6.2832+1.1;const sp=bulb(ch,halo,sx+Math.cos(a)*1.3,9.6,sz+Math.sin(a)*1.3,.95,.12,.95);sp.rotation.z=a;}
   for(let b2=0;b2<4;b2++){const bx=side*(10.8+rx(7+b2)*3.4),by=10.8+rx(5+b2)*2.4;
    bulb(ch,[bubble,berry,lemon,mint][b2%4],bx,by,sz-2.4,1.0,1.2,1.0);tube(ch,stripe,bx,by-1.9,sz-2.4,.028,1.8);}
   break;}
  case 4:{
   // a hot-air balloon drifting over the rooftops and a string of lanterns
   const bx=side*(10.6+rx(1)*3.4),by=11.2+rx(3)*2.6,bz=-6.0-(k%2)*4.4;
   bulb(ch,brickRed,bx,by,bz,1.55,1.85,1.55);bulb(ch,cream,bx,by-1.15,bz,1.05,1.0,1.05);
   for(const q of [-1,1])tube(ch,zinc,bx+q*.42,by-2.35,bz,.024,.9);
   rect(ch,wood,bx,by-3.0,bz,.86,.62,.86);rect(ch,zinc,bx,by-2.62,bz,.90,.10,.90);
   for(let j=0;j<4;j++)bulb(ch,j%2?cafe:cream,bx+(j-1.5)*.20,by-2.8,bz+.46,.12,.14,.10);
   for(let j=0;j<6;j++)bulb(ch,cafe,side*(6.2+j*1.5),8.4-Math.sin(j*.8)*.30,bz+1.2,.13,.15,.12);
   break;}
  case 5:{
   // hanging aisle signs, a lit checkout counter and a bunch of shop balloons
   for(let j=0;j<2;j++){
    const sz=-3.6-j*6.4,sx=side*(5.9+rx(j)*.5);
    rect(ch,tag,sx,5.5,sz,.16,.88,2.5);rect(ch,snow,sx-side*.10,5.5,sz,.06,.62,2.2);
    for(const zz2 of [-1.02,1.02])tube(ch,storeSteel,sx,6.5,sz+zz2,.03,.9);
   }
   const cx=side*(12.2+rx(3)*1.6),cz=-5.0-(k%2)*3.2;
   rect(ch,storeCream,cx,1.4,cz,2.6,2.8,2.2);rect(ch,storeSteel,cx,2.92,cz,2.9,.28,2.5);
   rect(ch,shelfRed,cx,3.34,cz,.2,.8,2.0);
   rect(ch,glass,cx-side*1.34,1.9,cz,2.0,1.3,.06);rect(ch,cyan,cx-side*1.36,1.9,cz,1.8,1.1,.03);
   for(let b2=0;b2<3;b2++){const bx=side*(10.4+rx(7+b2)*3.0),by=8.6+rx(5+b2)*1.8;
    bulb(ch,[shelfRed,lemon,mint][b2%3],bx,by,cz-2.4,.95,1.1,.95);tube(ch,stripe,bx,by-1.7,cz-2.4,.028,1.6);}
   break;}
  default:{
   // a karst cliff with a waterfall, a carved tiki totem and a surfboard rack
   const cx=side*(14.2+rx(1)*2.2),cz=-8.0-(k%2)*3.6;
   for(let j=0;j<3;j++)bulb(ch,j%2?bamboo:wood,cx+(j-1)*2.7,4.4+rx(3+j)*1.8,cz,3.0,5.2+rx(5+j)*1.6,2.8);
   rect(ch,snow,cx,5.2,cz+2.5,.92,9.0,.16);rect(ch,halo,cx,5.2,cz+2.62,.44,8.6,.10);
   bulb(ch,snow,cx,1.0,cz+2.7,1.6,.55,1.2);
   const tx=side*(11.4+rx(7)*1.4),tz=-4.4-(k%2)*3.8;
   for(let j=0;j<4;j++){const y=1.4+j*1.5;rect(ch,wood,tx,y,tz,1.5,1.4,1.5);bulb(ch,j%2?thatch:leafy,tx,y+.2,tz,1.05,.9,1.05);
    if(j%2===0){bulb(ch,dark,tx-side*.52,y+.3,tz,.16,.20,.20);bulb(ch,dark,tx+side*.52,y+.3,tz,.16,.20,.20);}}
   bulb(ch,flame,tx,7.8,tz,.34,.5,.34);bulb(ch,flameCore,tx,7.92,tz,.2,.3,.2);
   for(let j=0;j<3;j++){const bxs=side*(10.2+j*.9),bzs=tz+2.6+j*.7;const sb=bulb(ch,[lemon,hotPink,mint][j],bxs,2.2,bzs,.34,1.5,.14) as any;sb.rotation.z=side*.16;}
   break;}
 }
};
for(let k=0;k<8;k++){
  const ch=group(sc);chunks.push(ch);const edge=[stripe,bronze,hotPink,ice,zinc,tag,leafy][w],track=[bubble,hazel,navy,blue,zinc,tile,thatch][w];
  rect(ch,themeRoad,0,-.17,-7.5,w===3?7.35:8.65,.26,15);
  // An AO strip along each side of the track: the road goes dark where it meets the wall or the rail,
  // which is what makes the track read as a surface with depth instead of a floating slab.
  for(const side of [-1,1]){
   const strip=mesh(ch,aoGeo,aoMat,side*(w===3?3.05:3.58),-.02,-7.5,1,1,1);strip.rotation.x=-Math.PI/2;strip.rotation.z=side<0?Math.PI:0;
  }
  for(const side of [-1,1]){
   rect(ch,edge,side*(w===3?3.65:4.18),.018,-7.5,.105,.075,15);
   switch(w){
    case 0:{
     rect(ch,wall,side*7.8,-.35,-7.5,7.2,.43,15);
     for(let n=0;n<3;n++){
      const z=-2.7-5*n, x=side*(5.0+(n%2)*1.1),s=[1.15,1.57,.95][(k+n)%3],y=2.05+random(k*11+n)*1.85;
      const color=[bubble,mint,berry,lemon][(k+n+(side<0?1:0))%4];
      bulb(ch,[mint,bubble,berry][(k+n)%3],side*8.8,.08,z,2.5,1.18+random(k+n)*1.15,2.87);
      if(n===1){
       // D31: a giant spiral lollipop on a striped pole behind the front row, and a balloon drifting over it.
       const big=group(ch,side*(11.4+random(k+n)*1.6),0,z-1.2);
       tube(big,snow,0,2.9,0,.19,5.8);
       for(let st=0;st<6;st++)tube(big,[hotPink,lemon][st%2],0,.9+st*.85,0,.20,.16);
       const lolly=mesh(big,disc,[bubble,mint,berry,lemon][(k+n)%4],0,6.55,0,1.62,.40,1.62);lolly.rotation.x=Math.PI*.5;
       for(let r2=1;r2<=3;r2++)round(big,snow,0,6.55,.19,1.62*r2*.30,1.62*r2*.30,.95);
       for(let b2=0;b2<7;b2++){const a2=b2*.9;const sl=rect(big,snow,Math.sin(a2)*1.28,6.55+Math.cos(a2)*1.28,.18,.26,.52,.16);sl.rotation.z=-a2+.40;}
       const by=7.6+random(k*5+n)*1.7;
       bulb(ch,[bubble,lemon,berry,mint][(k+n+1)%4],side*(9.2+random(k+n*3)*1.5),by,z+1.1,1.05,1.22,1.05);
       bulb(ch,stripe,side*(9.2+random(k+n*3)*1.5),by+1.16,z+1.1,.30,.22,.30);
       tube(ch,stripe,side*(9.2+random(k+n*3)*1.5),by-2.0,z+1.1,.03,1.9);
      }
      if(n%2===0){
       tube(ch,snow,x,y*.45,z,.12,y*1.05);const sweet=group(ch,x,y,z);sweet.rotation.set(.1,side*-.17,side*.1);
       const disk=mesh(sweet,disc,color,0,0,0,s,.31,s);disk.rotation.x=Math.PI*.5;
       for(let b=0;b<3;b++)round(sweet,snow,0,0,.16,s*(.29+.255*b),s*(.29+.255*b),.9);
       for(let b=0;b<5;b++){const a=b*1.25;const sl=rect(sweet,snow,Math.sin(a)*s*.81,Math.cos(a)*s*.81,.15,s*.12,s*.33,.12);sl.rotation.z=-a+.40;}
      }else{
       mesh(ch,gumGeo,color,x,1.06,z,s*.78,.79,s*.77);for(let d=0;d<5;d++)bulb(ch,stripe,x+Math.sin(d*2.4)*s*.59,1.43+.37*Math.cos(d*2.4),z+.55+s*.20*Math.cos(d*1.29),.071);
      }
     }
     break;}
    case 1:{
     rect(ch,cocoa,side*7.65,-.13,-7.5,6.9,.18,15);rect(ch,wall,side*11.65,5.8,-7.5,4.8,12.5,15);
     for(let n=0;n<3;n++){
      const z=-2.3-5.1*n, x=side*(5.55+random(k+n+side)*.78);
      const pile=group(ch,x,.22,z);pile.rotation.y=side*(.17+random(k*3+n)*.4);
      for(let row=0;row<3-(n%2);row++)for(let col=0;col<2;col++){
       rect(pile,dark,(col-.5)*.82,.29+row*.58,0,.79,.57,1.23);
       rect(pile,[hazel,cocoa][(row+col)%2],(col-.5)*.82,.52+row*.58,.012,.72,.13,1.12);
      }
      rect(ch,furnace,side*9.21,1.86,z,.08,2.22,.58);rect(ch,bronze,side*8.92,2.99,z,.55,.16,1.0);
      tube(ch,bronze,side*8.63,2.94,z-1.38,.132,5.9);
     }
     // D31: tall copper vats with a glossy chocolate surface, lit portholes and a moulded-bars conveyor.
     for(let n=0;n<2;n++){
      const vx=side*(10.3+random(k*3+n+side)*1.3),vz=-3.2-7.4*n;
      tube(ch,bronze,vx,4.1,vz,1.02,8.2);
      tube(ch,dark,vx,8.28,vz,1.16,.30);
      bulb(ch,hazel,vx,8.30,vz,.94,.26,.94);
      for(let q2=0;q2<3;q2++)bulb(ch,furnace,vx-side*.92,2.3+q2*1.55,vz,.17,.30,.30);
      rect(ch,bronze,vx,1.02,vz,2.4,.22,2.4);
      rect(ch,dark,vx-side*1.42,1.15,vz,2.6,.14,.62);
      for(let b3=0;b3<4;b3++)rect(ch,[hazel,cocoa][b3%2],vx-side*1.42,.35+.42*b3,vz,.34,.34,.52);
     }
     const p1=tube(ch,bronze,side*7.05,3.88,-7.5,.31,15);p1.rotation.x=Math.PI/2;
     const p2=tube(ch,dark,side*6.91,4.59,-7.5,.39,15);p2.rotation.x=Math.PI/2;
     for(let n=0;n<3;n++){const q=tube(ch,bronze,side*7.05,3.88,-3-5*n,.41,.35);q.rotation.x=Math.PI/2;}
     break;}
    case 2:{
     rect(ch,wall,side*7.7,.02,-7.5,6.55,.28,15);
     rect(ch,vanity,side*10.1,5.97,-7.5,2.0,12,15);
     const m=group(ch,side*5.78,0,-5.2-(k%2)*2.1);m.rotation.y=-side*.59;
     rect(m,vanity,0,.53,0,2.88,1.06,.91);rect(m,chrome,0,1.09,0,3.16,.13,1.13);rect(m,chrome,0,2.55,-.25,2.71,3.11,.19);
     rect(m,glass,0,2.55,-.119,2.48,2.92,.065);const hi=rect(m,cyan,-.76,2.76,-.071,.064,2.56,.016);hi.rotation.z=-.24;
     for(let j=0;j<6;j++)for(const s of [-1,1])bulb(m,warm,s*1.32,1.14+j*.55,-.077,.079);
     for(let j=0;j<5;j++)bulb(m,warm,(j-2)*.49,4.12,-.07,.08);
     for(let j=0;j<3;j++){const matl=[hotPink,bubble,berry][j];tube(m,chrome,(j-1)*.57,1.29,.25,.13,.29);tube(m,matl,(j-1)*.57,1.53,.25,.092,.28);}
     const make=group(ch,side*5.02,0,-1.8);make.scale.setScalar(1.79);model(make,2,p,gold,cyan);make.rotation.y=side*-.38;
     // D31: giant lipsticks and a neon halo behind the vanity mirrors.
     for(let n=0;n<2;n++){
      const lx=side*(9.2+random(k*5+n+side)*1.3),lz=-3.4-7.2*n;
      tube(ch,chrome,lx,2.2,lz,.80,4.4);
      tube(ch,hotPink,lx,4.90,lz,.58,1.25);
      const lip=mesh(ch,disc,hotPink,lx,5.70,lz,.58,.34,.58);
      bulb(ch,cyan,lx,6.02,lz,.30,.24,.30);
      const halo2=round(ch,cyan,lx,4.30,lz,1.08,1.08,1);halo2.rotation.x=Math.PI/2;
      const halo3=round(ch,berry,lx,4.30,lz,.78,.78,1);halo3.rotation.x=Math.PI/2;
     }
     rect(ch,hotPink,side*9.055,2.02,-7.5,.061,.062,15);rect(ch,cyan,side*9.055,5.64,-7.5,.061,.064,15);
     break;}
    case 4:{
     // Zinc-roofed, warm-lit buildings below the running level.
     rect(ch,slate,side*6.24,-.30,-7.5,.31,.65,15);
     for(let n=0;n<3;n++){
      const z=-2.45-5.0*n, x=side*(7.57+random(k+n+side)*.62), roof=group(ch,x,-.045+random(k+n*7)*.39,z);
      const limestone=(n+k)%2?parisWall:cream;
      rect(roof,limestone,0,-3.31,0,4.8,5.9,4.94);
      rect(roof,slate,0,-.43,0,4.92,.15,5.02);
      for(const ss of [-1,1]){const slab=rect(roof,slate,ss*1.14,.26,0,2.68,.145,5.06);slab.rotation.z=-ss*.43;}
      rect(roof,zinc,0,.83,0,.13,.09,5.10);
      for(let j=0;j<3;j++){
       const zz=-1.57+1.47*j, dx=-side*1.28;
       rect(roof,limestone,dx,.30,zz,.54,.43,.55);rect(roof,cafe,dx-side*.19,.35,zz,.15,.29,.33);
       const a=rect(roof,slate,dx,.58,zz+.153,.60,.10,.38);a.rotation.x=.37;
       const b=rect(roof,slate,dx,.58,zz-.153,.60,.10,.38);b.rotation.x=-.37;
      }
      const chimX=(n%2?.48:-.49);rect(roof,brickRed,chimX,1.08,-1.72,.39,.86,.49);rect(roof,limestone,chimX,1.54,-1.72,.49,.11,.60);
      for(let j=0;j<3;j++)rect(roof,slate,side*-2.41,-1.3,-1.5+j*1.5,.055,.18,.97);
      if(n===1){const lamp=group(ch,side*4.31,0,z);tube(lamp,iron,0,1.22,0,.047,2.44);tube(lamp,iron,0,.14,0,.113,.27);bulb(lamp,cafe,0,2.52,0,.119,.16,.116);bulb(lamp,iron,0,2.65,0,.145,.072,.145);}
     }
     // D31: a second ring of taller Haussmann blocks with lit windows, a string of café lights over
     // the gap and a chimney plume.
     for(let n=0;n<2;n++){
      const bx=side*(12.6+random(k+side)*2.0),bz=-3.4-7.4*n,bk=group(ch,bx,0,bz);
      rect(bk,(n+k)%2?parisWall:cream,0,3.5,0,4.8,7.0,5.4);
      rect(bk,slate,0,7.05,0,5.1,.40,5.7);
      rect(bk,zinc,0,7.34,0,.18,.18,5.8);
      for(let j=0;j<3;j++)for(let r3=0;r3<3;r3++)rect(bk,(j+r3)%2?cafe:glass,-side*2.42,.8+r3*2.1,-1.7+j*1.7,.06,1.0,.80);
      rect(bk,brickRed,side*.9,7.9,-1.2,.5,1.1,.5);
     }
     for(let n=0;n<2;n++){
      const gz=-1.4-7.2*n;
      tube(ch,iron,side*4.42,3.32,gz+2.2,.045,1.2);
      for(let j=0;j<5;j++)bulb(ch,cafe,side*(4.62+j*1.5),3.62-Math.sin(j*.9)*.24,gz+2.2,.11,.13,.11);
     }
     if(k%2===0){const marker=group(ch,side*4.62,1.08,-8.4);marker.rotation.y=side*.42;marker.scale.setScalar(.64);model(marker,4,p,gold,warm);}
     break;}
    case 5:{
     // Supermarket aisle: cream shelf walls with a red header and rows of colourful products.
     rect(ch,storeCream,side*9.9,-.12,-7.5,4.4,.34,15);
     for(let n=0;n<3;n++){
      const z=-2.45-4.95*n, x=side*(6.3+random(k+n+side)*.42);
      const shelf=group(ch,x,0,z);shelf.rotation.y=-side*.07;
      rect(shelf,storeCream,0,2.4,0,.72,4.8,4.5);
      rect(shelf,shelfRed,0,4.72,0,.90,.46,4.62);
      rect(shelf,storeSteel,0,4.44,0,.86,.10,4.56);
      for(let j=0;j<4;j++)rect(shelf,tag,-side*.46,4.70,-1.7+j*1.15,.05,.30,.26);
      for(let row=0;row<4;row++){
       const y=.40+row*1.02;
       rect(shelf,storeSteel,-side*.46,y,0,.90,.09,4.46);
       for(let j=0;j<7;j++){
        const zz=-1.86+j*.62;if((k+n+row+j)%5===0)continue;
        const hh=.40+random(k*3+j+n*5+row)*.38;
        rect(shelf,[bubble,lemon,mint,berry,hotPink][(k+j+row)%5],-side*.42,y+.06+hh*.5,zz,.40,hh,.46);
       }
      }
      // A parked cart in the aisle.
      if(n===1&&(k+(side<0?1:0))%2===0){const cart=group(ch,side*4.86,0,z-1.2);cart.rotation.y=side*.5;
       rect(cart,storeSteel,0,.85,0,1.0,.62,.78);rect(cart,shelfRed,0,1.2,0,1.06,.08,.84);
       for(const sx of [-1,1])for(const sz of [-1,1])bulb(cart,dark,sx*.4,.14,sz*.3,.13,.13,.10);}
     }
     // D31: hanging sale banners with a price stripe, and a lit freezer chest against the wall.
     for(let n=0;n<2;n++){
      const z2=-3.2-7.0*n,bx2=side*6.05;
      rect(ch,shelfRed,bx2,4.62,z2,.12,1.10,3.2);
      rect(ch,snow,bx2-side*.07,4.62,z2,.06,.70,2.78);
      rect(ch,tag,bx2-side*.09,4.94,z2,.05,.26,1.6);
      for(const zz2 of [-1.35,1.35])tube(ch,storeSteel,bx2,5.62,z2+zz2,.03,.92);
      const frz=group(ch,side*(11.4+random(k+n+side)*1.3),0,z2-.6);
      rect(frz,storeCream,0,1.55,0,2.3,3.1,1.7);
      rect(frz,glass,0,1.80,-side*.86,2.0,1.75,.06);
      rect(frz,cyan,0,1.80,-side*.90,1.78,1.5,.03);
      rect(frz,storeSteel,0,1.80,-side*.92,2.2,.12,.04);
     }
     break;}
    case 6:{
     // Jungle shore: shallow turquoise water beside the track, a sand bank with palms and huts, torches.
     rect(ch,sand,side*9.9,-.30,-7.5,6.6,.44,15);
     rect(ch,sea,side*5.5,-.26,-7.5,2.6,.34,15);
     rect(ch,snow,side*4.36,-.16,-7.5,.52,.30,15);
     for(let n=0;n<3;n++){
      const z=-2.5-4.95*n, x=side*(7.7+random(k+n+side)*1.1);
      if((k+n+(side<0?1:0))%3===0){
       // A thatched hut on stilts: bamboo walls with poles, a dark doorway with windows, and a wide
       // thatch roof — two slabs that really meet at a ridge and reach past the walls, so it reads as
       // a hut from the track (before, the two slabs crossed at the middle and covered half a wall).
       const hut=group(ch,side*(8.75+random(k+n+side)*1.0),0,z);hut.rotation.y=-side*.14;
       for(const zz of [-1.15,1.15])rect(hut,wood,0,.70,zz,.22,1.40,.22);
       rect(hut,bamboo,0,1.85,0,2.9,1.4,3.3);
       for(const bz of [-1.02,0,1.02])rect(hut,bamboo,-side*1.44,1.85,bz,.10,1.36,.13);
       rect(hut,wood,0,1.06,0,3.0,.20,3.42);
       rect(hut,dark,0,2.44,0,2.94,.16,3.34);
       for(const s2 of [-1,1]){const sl=rect(hut,thatch,s2*.975,3.07,0,.52,2.36,3.98);sl.rotation.z=s2*side*.983;}
       rect(hut,thatch,0,3.98,0,.95,.34,4.20);                 // the thatch ridge cap
       for(const s2 of [-1,1])rect(hut,thatch,s2*1.83,2.30,0,.34,.26,4.04);   // the eave fringe
       rect(hut,dark,-side*1.47,1.8,0,.08,1.3,1.0);            // the doorway
       for(const wz of [-1.0,1.0])rect(hut,dark,-side*1.45,2.0,wz,.07,.52,.56);   // two dark windows
       for(const wz of [-1.36,1.32])rect(hut,wood,-side*1.45,1.7,wz,.09,1.3,.09);  // door posts
      }else{
       // A coconut palm: a leaning trunk with a crown of eight fronds, each ending in a drooping tip.
       const palm=group(ch,x,-.05,z);
       const trunk=rect(palm,wood,0,3.1,0,.30,6.2,.30);trunk.rotation.z=side*.10;
       const kx=-side*.28,ky=6.14;
       for(let f=0;f<8;f++){const a=f/8*Math.PI*2,tilt=.30+(f%2)*.15;
        const fr=rect(palm,f%2?leafy:leafy2,kx,ky,0,2.5,.10,.76);fr.rotation.set(0,a,-tilt);fr.translateX(1.25);
        const tip=rect(palm,f%2?leafy2:leafy,kx,ky,0,1.5,.085,.58);tip.rotation.set(0,a,-tilt-.52);tip.translateX(2.12);}
       bulb(palm,wood,kx+side*.22,ky-.34,0,.30,.28,.30);
      }
      // A festival torch: a bamboo pole with a bound straw head and a tall glowing flame.
      const tx=side*(6.35+random(k+n*3)*.2);
      tube(ch,wood,tx,1.34,z,.085,2.68);
      rect(ch,thatch,tx,2.60,z,.36,.22,.36);
      bulb(ch,flame,tx,2.88,z,.26,.39,.26);bulb(ch,flameMid,tx,2.99,z,.17,.27,.17);bulb(ch,flameCore,tx,3.07,z,.10,.18,.10);
     }
     // D31: a second row of palms and bushes on the shoreline, and a beach parasol on the sand.
     for(let n=0;n<2;n++){
      const pz=-3.0-7.2*n,px=side*(12.0+random(k*3+n+side)*1.8),pl=group(ch,px,-.06,pz);
      const tr2=rect(pl,wood,0,3.5,0,.26,7.0,.26);tr2.rotation.z=side*.15;
      const kx2=-side*.38,ky2=6.88;
      for(let f2=0;f2<7;f2++){const a3=f2/7*Math.PI*2,tl2=.34+(f2%2)*.17;
       const fr2=rect(pl,f2%2?leafy:leafy2,kx2,ky2,0,2.9,.10,.82);fr2.rotation.set(0,a3,-tl2);fr2.translateX(1.45);
       const tp2=rect(pl,f2%2?leafy2:leafy,kx2,ky2,0,1.7,.09,.62);tp2.rotation.set(0,a3,-tl2-.55);tp2.translateX(2.45);}
      bulb(pl,wood,kx2+side*.24,ky2-.36,0,.30,.28,.30);
      bulb(ch,leafy,side*(5.95+random(k+n)*.9),-.24,pz+2.2,1.15,.66,1.45);
      bulb(ch,leafy2,side*(6.95+random(k+n*3)*.8),-.26,pz-2.6,.86,.52,1.10);
      const um=group(ch,side*(5.4+random(k+n*5)*.7),.0,pz+4.1);um.rotation.z=side*.12;
      tube(um,wood,0,1.15,0,.05,2.3);
      for(let j=0;j<6;j++){const a4=j/6*Math.PI*2;const seg=rect(um,j%2?hotPink:stripe,Math.cos(a4)*.62,2.36,Math.sin(a4)*.62,1.35,.10,.92);seg.rotation.y=-a4;seg.rotation.z=.2;}
      bulb(um,lemon,0,2.62,0,.16);
     }
     break;}
    default:{
     for(let n=0;n<3;n++){
      const z=-2.7-n*5.0,x=side*(6.0+random(k+n+side)*1.9);
      cld(ch,x,-.62,z,1.47+random(k*3+n)*.52,n%2===1);
      cld(ch,side*(11.0+random(n+side)*2.6),1.7+random(k+n)*2.8,z-3,2.35);
      if(n!==1){
       const f=group(ch,side*(5.25+n*.54),2.82+n*.44,z-2.2); f.rotation.y=side*-.31;
       if((n+k+(side<0?1:0))%2){
        rect(f,navy,0,0,0,1.66,1.05,.20);rect(f,ice,0,.59,.02,1.66,.25,.21).rotation.z=side*.22;
        for(let j=0;j<5;j++)rect(f,halo,(j-2)*.255,.58+(j-2)*.054,.148,.105,.14,.02).rotation.z=-.28;
        for(let j=0;j<3;j++)rect(f,ice,0,.18-j*.22,.119,1.12,.052,.015);
       }else{
        tube(f,blue,0,-.11,0,.18,1.08).rotation.z=.24;bulb(f,navy,-.16,.55,0,.31,.39,.31);round(f,halo,-.15,.56,.21,.26,.29,.6);
       }
      }
     }
     // D31: a pale moon, floating spotlights and glittering ice platforms in the far row.
     if(k%2===0){
      const mx=side*(13.4+random(k+side)*2.0),my=9.2+random(k*3)*2.6;
      bulb(ch,halo,mx,my,-9.0,2.15,2.15,2.15);
      bulb(ch,snow,mx,my,-9.0,1.55,1.55,1.55);
     }
     for(let n=0;n<2;n++){
      const sx2=side*(11.2+random(k+n+side)*1.8),sz2=-2.8-7.6*n;
      tube(ch,navy,sx2,3.6,sz2,.10,7.2);
      rect(ch,navy,sx2,7.24,sz2,1.6,.42,1.0);
      bulb(ch,halo,sx2-side*.42,6.94,sz2,.36,.36,.36);
      rect(ch,ice,sx2-side*1.25,1.15,sz2,2.1,.24,2.1);
      rect(ch,plank,sx2-side*1.25,1.34,sz2,1.7,.08,1.7);
     }
     break;}
   }
   // D33: one big far landmark per world on every other chunk — the frame fills up, the lane stays clear.
   if(k%2===0)landmark(ch,w,side,k);
   // D31: the world's own air: glitter for the candy/make-up aisles, cocoa steam for the chocolate
   // factory, ice glitter for the sky studio, chimney smoke for Paris, fireflies over the island.
   if(w===0)beads(ch,sparkleMat,24,i=>[side*(4.5+random(k*3+i+side)*8.0),1.1+random(k+i*3)*5.8,-1.0-random(k*5+i*3+side)*13.6,.10+random(i*7+k)*.14]);
   else if(w===1)beads(ch,smokeMat,12,i=>[side*(9.6+random(k+i+side)*3.4),4.9+random(k*3+i)*4.2,-1.5-random(k*7+i*2+side)*12.4,.55+random(i*5+k)*.8]);
   else if(w===2)beads(ch,sparklePink,26,i=>[side*(4.4+random(k*9+i+side)*6.6),1.2+random(k*3+i*5)*5.6,-1.0-random(k*3+i*9+side)*13.4,.09+random(i*11+k)*.13]);
   else if(w===3)beads(ch,snowMat,20,i=>[side*(5.0+random(k*3+i*2+side)*8.4),2.2+random(k+i*11)*6.4,-1.0-random(k*7+i*5+side)*13.4,.11+random(i*3+k)*.15]);
   else if(w===4)beads(ch,smokeMat,12,i=>[side*(8.4+random(k+i*3+side)*3.6),4.5+random(k*5+i)*3.4,-1.5-random(k*11+i*2+side)*12.4,.45+random(i*7+k)*.7]);
   else if(w===5)beads(ch,sparkleMat,18,i=>[side*(4.9+random(k*5+i+side)*7.2),4.4+random(k+i*7)*2.2,-1.0-random(k*3+i*3+side)*13.6,.08+random(i*5+k)*.10]);
   else beads(ch,fireMat,20,i=>[side*(4.9+random(k*7+i+side)*7.6),.9+random(k+i*5)*4.2,-1.0-random(k*9+i*7+side)*13.6,.09+random(i*9+k)*.13]);
  }
  for(let lane=-1;lane<=1;lane++){
   const x=lane*2.55;
   if(w===0){
    rect(ch,track,x,-.022,-7.5,1.95,.16,15);
    for(let j=0;j<9;j++)rect(ch,[stripe,cream][(j+lane+2)%2],x,.063,-j*1.68-.83,1.77,.039,1.51);
   }else if(w===1){
    rect(ch,hazel,x,.026,-7.5,1.95,.17,15);for(let j=0;j<10;j++)rect(ch,cocoa,x,.126,-j*1.5-.73,1.81,.062,1.33);
    for(const side of [-1,1])rect(ch,bronze,x+side*.92,.147,-7.5,.11,.10,15);
   }else if(w===2){
    rect(ch,themeRoad,x,-.027,-7.5,2.43,.14,15);for(const side of [-1,1])rect(ch,lane===0?hotPink:cyan,x+side*1.16,.058,-7.5,.041,.022,15);
    for(let j=0;j<6;j++)rect(ch,track,x,.051,-j*2.5-1.1,2.3,.012,.043);
   }else if(w===4){
    rect(ch,zinc,x,.028,-7.5,2.40,.13,15);
    for(let j=0;j<10;j++){rect(ch,slate,x,.100,-j*1.5-.72,2.35,.028,1.47);rect(ch,zinc,x,.118,-j*1.5-.72,2.35,.02,.036);}
    for(const side of [-1,1])rect(ch,cafe,x+side*1.07,.114,-7.5,.036,.020,15);
   }else if(w===5){
    rect(ch,tile,x,.0,-7.5,2.34,.16,15);
    for(let j=0;j<11;j++)rect(ch,j%2?storeCream:snow,x,.088,-j*1.37-.68,2.2,.032,1.24);
    for(const side of [-1,1])rect(ch,shelfRed,x+side*1.10,.10,-7.5,.075,.045,15);
   }else if(w===6){
    rect(ch,sand,x,-.01,-7.5,2.4,.16,15);
    for(let j=0;j<10;j++)rect(ch,j%2?thatch:cream,x,.068,-j*1.5-.72,2.28,.032,1.34);
    for(const side of [-1,1])rect(ch,wood,x+side*1.12,.11,-7.5,.085,.05,15);
   }else{
    rect(ch,themeRoad,x,.0,-7.5,2.28,.16,15);for(let j=0;j<11;j++)rect(ch,j%3?ice:plank,x,.095,-j*1.365-.67,2.14,.04,1.30);
    for(const side of [-1,1])rect(ch,track,x+side*1.06,.114,-7.5,.105,.07,15);
   }
  }
  if(k%2===0){
   const cross=(x:number,y:number,z:number)=>{const a=group(ch,x,y,z);(ch.userData.cross??=[]).push(a);return a;};
   if(w===0){const a=cross(0,.04,-10.9);mesh(a,new T.TorusGeometry(4.25,.45,10,42,Math.PI),mint,0,0,0,1,1,1);mesh(a,new T.TorusGeometry(3.71,.19,10,39,Math.PI),lemon,0,0,.022,1,1,1);for(let j=0;j<=8;j++){const t=j*Math.PI/8;bulb(a,stripe,4.25*Math.cos(t),4.25*Math.sin(t),.39,.16);}}
   if(w===1){const a=cross(0,4.8,-11.7);rect(a,dark,0,0,0,12.8,.45,.64);rect(a,bronze,0,-.23,.19,12.8,.11,.42);for(const x of [-5.9,5.9])rect(a,hazel,x,-2.25,0,.42,4.6,.67);for(let j=-3;j<=3;j++)bulb(a,furnace,j*1.6,-.26,.31,.101);}
   if(w===2){const a=cross(0,5.35,-12.8);rect(a,vanity,0,0,0,10.7,.29,.53);rect(a,hotPink,0,.155,.13,10.7,.052,.17);for(const x of [-5.15,5.15]){rect(a,vanity,x,-2.53,0,.27,5.33,.53);rect(a,hotPink,x,-2.24,.295,.053,4.2,.054);}}
   if(w===3){const a=cross(0,4.63,-13.25);rect(a,navy,0,0,0,8.1,.103,.19);for(let j=-4;j<=4;j++){const o=group(a,j*.85,-.22,.1);bulb(o,navy,0,0,0,.24,.13,.17);bulb(o,halo,0,-.067,.105,.135,.044,.065);}}
   if(w===5){const a=cross(0,5.05,-11.2);rect(a,shelfRed,0,0,0,10.6,.44,.62);rect(a,storeCream,0,.42,.12,10.6,.08,.42);for(let j=-4;j<=4;j++)bulb(a,light,j*1.15,-.30,.28,.115);}
   if(w===6){const a=cross(0,5.2,-11.6);rect(a,leafy,0,0,0,10.8,.22,.44);for(let j=-5;j<=5;j++){const o=group(a,j*1.02,-.28,.05);bulb(o,j%2?leafy2:leafy,0,0,0,.52,.15,.34);}for(const x of [-4.9,4.9]){bulb(a,flame,x,-.1,.2,.2,.26,.2);bulb(a,flameCore,x,-.06,.2,.1,.14,.1);}}
  }
  for(const a of ch.userData.cross??[]){const use=new Map<any,any>();a.traverse((o:any)=>{if(!o.material)return;if(!use.has(o.material)){const clone=o.material.clone();clone.transparent=true;clone.depthWrite=false;use.set(o.material,clone);}o.material=use.get(o.material);});a.userData.mats=[...use.values()];}
  // Casters and receivers inside a chunk: the tall props (walls, huts, palms, shelves) throw a shadow
  // and the road takes it. The flags ride into the merged InstancedMeshes (see batch()).
  ch.traverse((o:any)=>{if(!o.isMesh)return;if(o.material===themeRoad||o.material===aoMat)o.receiveShadow=true;else if(o.position.y>.55)o.castShadow=true;});
  batch(ch);
 }
 const modelTrain=buildVehicle(sc,w,CARS_TRAIN);const trainPools:Record<number,any[]>={};let roof:any={};
 // Three vehicle sizes (bus / train / long train), four name variants each. The sign materials are
 // swapped per clone, so every copy still points at its own town-name plate.
 for(const cars of [CARS_BUS,CARS_TRAIN,CARS_LONG]){
  const base=cars===CARS_TRAIN?modelTrain:buildVehicle(sc,w,cars);const signs=signMats.get(base)||{},theme=trainThemes[w];
  const pool=[base];
  for(let i=1;i<4;i++){const copy=base.clone(true);signMats.set(copy,signs);sc.add(copy);pool.push(copy);}
  if(signs.side)for(let i=0;i<4;i++){
   if(i===1)continue;
   const label=labelsFor(w)[(w*2+1+i)%labelsFor(w).length];
   const named=new T.MeshBasicMaterial({map:texture(1024,128,c=>paintTrainSign(c,theme.glass,theme.trim,label)),toneMapped:false,fog:false});
   const namedFront=new T.MeshBasicMaterial({map:texture(512,128,c=>paintTrainSign(c,theme.glass,theme.trim,label,512,128)),toneMapped:false,fog:false});
   pool[i].traverse((o:any)=>{if(o.material===signs.side)o.material=named;else if(o.material===signs.front)o.material=namedFront;});
   trainLabels.set(pool[i],label);
  }
  trainPools[cars]=pool;
 }
 // Measure each roof once: the engine's roof lengths mirror the visual length of the three sizes.
 {const size=[CARS_BUS,CARS_TRAIN,CARS_LONG],names=['bus','train','long'];
  for(let k=0;k<3;k++){const bx=new T.Box3().setFromObject(trainPools[size[k]][0]);roof[names[k]]={y:+bx.max.y.toFixed(2),nose:+bx.max.z.toFixed(2),tail:+bx.min.z.toFixed(2)};}}
 const trainList=Object.values(trainPools).flat();
 const horizon=group(sc,0,-3.45,-46.4);
 if(w===4){
  // Distant Eiffel Tower: four splayed feet, two decks and layered steel cross-bracing.
  const steel=mat(0x4a2735,.58,.24), edge=mat(0xcb8a5b,.41,.45), lit=soft(0xffc574), goldDeck=mat(0x8e503e,.58);
  const tower=group(horizon,.4,0,0);tower.rotation.y=.24;
  const levels:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[0,5.35],[3.6,3.71],[6.15,2.70],[8.45,1.83],[11.38,1.18],[14.05,.72],[16.40,.40],[17.15,.33]];
  const pole=(p:any,m:any,a:number[],b:number[],width:number)=>{const aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa),o=box(p,m,(aa.x+bb.x)/2,(aa.y+bb.y)/2,(aa.z+bb.z)/2,width,v.length(),width);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());};
  for(let j=0;j<levels.length-1;j++){
   const [y,r]=levels[j],[y2,r2]=levels[j+1];
   for(const s of [-1,1])for(const z of [-1,1]){
    pole(tower,steel,[s*r,y,z*r],[s*r2,y2,z*r2],j<2?.24:.14);
    if(j>=2){pole(tower,edge,[s*r,y,z*r],[-s*r2,y2,z*r2],.062);pole(tower,edge,[s*r,y,z*r],[s*r2,y2,-z*r2],.062);}
    else{const q=(y+y2)/2, mid=(r+r2)*.5;pole(tower,edge,[s*r,y,z*r],[s*r2,y2,z*r2],.073);pole(tower,steel,[s*r,y,z*r],[s*mid*.83,q,z*mid],.091);}
   }
   if(j===2||j===3||j===6){box(tower,goldDeck,0,y,0,r*2.14,.23,r*2.14);for(const s of [-1,1])for(let k=-2;k<=2;k++)box(tower,lit,k*r*.39,y-.16,s*r*1.08,.068,.058,.039);}
  }
  for(const z of [-3.38,3.38]){const o=mesh(tower,new T.TorusGeometry(3.4,.11,7,26,Math.PI),steel,0,.20,z,1,1.24,1);o.rotation.y=0;}
  tube(tower,steel,0,17.55,0,.115,1.28);bulb(tower,lit,0,18.19,0,.135);
  // The guests stand on the camera-facing side of the observation deck.
  box(tower,goldDeck,0,8.45,1.39,5.5,.23,2.08);
  for(const x of [-2.68,2.68])box(tower,edge,x,8.69,1.56,.067,.38,1.73);
  box(tower,edge,0,8.61,2.41,5.48,.10,.065);
  for(const [i,ladybug] of [true,false].entries()){
   const map=texture(96,148,c=>parisGuest(c,ladybug));
   const standee=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.22,side:T.DoubleSide,toneMapped:false,fog:false});
   const guest=mesh(tower,new T.PlaneGeometry(2.67,4.12),standee,(i-.5)*3.46,10.56,2.20,1,1,1);
   guest.rotation.y=-.24;
  }
  batch(tower);
 }
 if(w===5){
  // The supermarket at the end of the aisle: a cream store front under a huge red sign with its name.
  const front=mat(0xf7e9cd,.74),red=mat(0xd92f30,.5,.06),glassM=mat(0x9fc6d4,.28,.4),win=mat(0xc8e4ee,.3,.45);
  const store=group(horizon,0,0,0);
  box(store,front,0,3.3,-1.0,14.6,6.6,3.6);
  box(store,red,0,6.4,.9,14.8,2.1,.6);
  const signTex=texture(1024,160,c=>{c.fillStyle='#d92f30';c.fillRect(0,0,1024,160);c.fillStyle='#fff6e6';c.textAlign='center';c.textBaseline='middle';c.font='900 104px Arial,sans-serif';c.fillText('קופה ראשית',512,84,940);});
  mesh(store,new T.PlaneGeometry(12.2,1.86),new T.MeshBasicMaterial({map:signTex,toneMapped:false,fog:false}),0,6.4,1.24,1,1,1);
  for(const x of [-5.0,-1.7,1.7,5.0]){box(store,glassM,x,2.3,.85,2.5,3.2,.14);box(store,win,x,2.3,1.0,2.2,2.9,.05);}
  for(const x of [-7.4,7.4])box(store,storeSteel,x,1.4,1.5,1.2,2.8,1.2);
  box(store,storeSteel,0,.5,2.2,7.4,.9,2.0);
  batch(store);
 }
 if(w===6){
  // A karst island at the horizon with the carved stone sign and two palms.
  const rock=mat(0x4f8a62,.82,.02),rock2=mat(0x3d7554,.82,.02),sandM=mat(0xe9d29c,.86),palmW=mat(0x8a5a34,.72),palmL=mat(0x1f9d6a,.66),palmL2=mat(0x2fbe80,.64);
  const isl=group(horizon,0,0,0);
  for(let j=0;j<6;j++)bulb(isl,j%2?rock:rock2,(j-2.5)*4.0,4.2+Math.sin(j*1.7)*1.1,-1.2,4.2,4.8+Math.cos(j)*.7,3.4);
  box(isl,sandM,0,.5,1.6,20,1.0,3.2);
  const stoneTex=texture(1024,320,c=>{c.fillStyle='#e9d7a4';c.fillRect(0,0,1024,320);
   c.fillStyle='#d6c08c';for(let i=0;i<220;i++)c.fillRect(random(i)*1024,random(i*1.7)*320,3+random(i*3)*16,2+random(i*5)*9);
   c.fillStyle='#8a7343';c.textAlign='center';c.textBaseline='middle';c.font='900 176px Arial,sans-serif';c.fillText('הישרדות',512,168,900);});
  mesh(isl,new T.PlaneGeometry(12.6,3.94),new T.MeshBasicMaterial({map:stoneTex,toneMapped:false,fog:false}),0,9.3,2.6,1,1,1);
  for(const [px,pz] of [[-6.4,2.2],[6.4,2.2]]){tube(isl,palmW,px,2.7,pz,.14,4.6);
   for(let f=0;f<6;f++){const a=f/6*Math.PI*2;const lf=box(isl,f%2?palmL:palmL2,px+Math.cos(a)*1.5,5.2,pz+Math.sin(a)*1.5,2.6,.16,.8);lf.rotation.y=a;}}
 }
 const bill=group(sc,0,7.3,-33);if(w===3){box(bill,pink,0,0,0,9.7,5.97,.23);const pic=mesh(bill,new T.PlaneGeometry(9.35,5.62),new T.MeshBasicMaterial({color:0xffffff}),0,0,.14,1,1,1);bill.userData.pic=pic;for(const x of [-4.3,4.3])tube(bill,rail,x,-4.14,0,.09,3.2);}
 const steps={runner:shadow(sc,shadowMap,0,0,1.39,1.38,.8),chaser:shadow(sc,shadowMap,0,0,1.40,1.33,.70)};
 // Pooled contact shadows for the vehicles and the barriers (step 4): one soft rectangle of the shared
 // shadow texture under each visible train/bus/bar, so every obstacle is grounded on the track.
 const contact=Array.from({length:20},()=>{const o=shadow(sc,shadowMap,0,-99,1,1,.52);o.visible=false;return o;});
 // A soft additive halo ball: cheap glow that reads from every angle (the coin spin would turn a flat
 // billboard edge-on half the time).
 const haloMat=(color:any,opacity:number)=>new T.MeshBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const goldenHalo=haloMat(0xffe27a,.14),magnetHalo=haloMat(0x7ff2ff,.20),chiliHalo=haloMat(0xff7a3c,.22);
 // (44: the ground rows plus the rows that ride on the vehicle roofs — a long train adds six.)
 const coins=Array.from({length:44},()=>{const a=group(sc);const bore=mesh(a,disc,gold,0,0,0,.307,.083,.307);bore.rotation.x=Math.PI/2;for(const s of [-1,1]){const ring=mesh(a,new T.TorusGeometry(.244,.029,9,34),goldCore,0,0,s*.050,1,1,1);box(a,goldCore,0,0,s*.054,.103,.107,.026).rotation.z=Math.PI/4;}return a;});
// The golden coin (worth five normal ones): bigger, lit from inside and ringed with a bright halo.
const goldBright=new T.MeshStandardMaterial({color:0xffd23c,emissive:0xffa800,emissiveIntensity:.9,roughness:.22,metalness:.45,fog:false});
const goldHalo=soft(0xfff4b8),goldHalo2=soft(0xffcf4a);
const golden=Array.from({length:8},()=>{const a=group(sc),s=1.62;
 const bore=mesh(a,disc,goldBright,0,0,0,.307*s,.083*s,.307*s);bore.rotation.x=Math.PI/2;
 for(const sd of [-1,1]){const ring=mesh(a,new T.TorusGeometry(.244*s,.030*s,9,34),goldHalo,0,0,sd*.050*s,1,1,1);box(a,goldHalo,0,0,sd*.054*s,.103*s,.107*s,.026*s).rotation.z=Math.PI/4;}
 mesh(a,new T.TorusGeometry(.40*s,.020,8,36),goldHalo,0,0,0,1,1,1);
 mesh(a,new T.TorusGeometry(.50*s,.012,8,30),goldHalo2,0,0,0,1,1,1);
 for(let k=0;k<4;k++){const ang=k*Math.PI/2+.4;bulb(a,goldHalo,Math.cos(ang)*.56*s,Math.sin(ang)*.56*s,0,.048,.048,.03);}
 if(GLOW)bulb(a,goldenHalo,0,0,0,.80*s,.80*s,.34,);
 return a;});
 // Power-up pickups: a horseshoe magnet (cyan ring) and a chilli pepper (red ring), drawn on a
 // billboard so the icon reads from either camera, floating in a glowing ring above the track.
 const magnetTex=texture(128,128,c=>{
  c.clearRect(0,0,128,128);c.lineCap='butt';c.lineJoin='round';c.strokeStyle='#e5324f';c.lineWidth=21;
  c.beginPath();c.arc(64,60,29,Math.PI,0);c.moveTo(35,60);c.lineTo(35,86);c.moveTo(93,60);c.lineTo(93,86);c.stroke();
  c.fillStyle='#eef3fb';c.fillRect(25,82,20,19);c.fillRect(83,82,20,19);
  c.fillStyle='#ffffff5c';c.fillRect(29,26,7,26);c.fillRect(85,26,7,26);
 });
 const chiliTex=texture(128,128,c=>{
  c.clearRect(0,0,128,128);
  c.fillStyle='#e02b2b';c.beginPath();c.moveTo(50,40);c.bezierCurveTo(80,32,100,52,93,80);c.bezierCurveTo(86,108,48,116,28,106);c.bezierCurveTo(44,90,38,62,50,40);c.fill();
  c.fillStyle='#ff8f8f';c.beginPath();c.ellipse(64,60,6,15,-.42,0,6.3);c.fill();
  c.strokeStyle='#3f9b4a';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(50,40);c.bezierCurveTo(56,27,69,23,80,25);c.stroke();
  c.fillStyle='#ffffff4d';c.beginPath();c.ellipse(44,52,2.6,6,-.5,0,6.3);c.fill();
 });
 const powerObj=(tex:any,ring:any,halo:any,haloM:any)=>{const a=group(sc);
  const pic=mesh(a,new T.PlaneGeometry(1.42,1.42),new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.12,side:T.DoubleSide,toneMapped:false,fog:false}),0,0,0,1,1,1);
  a.userData.pic=pic;
  const r1=mesh(a,new T.TorusGeometry(.62,.034,9,34),soft(ring),0,0,0,1,1,1);
  const r2=mesh(a,new T.TorusGeometry(.83,.016,8,30),soft(halo),0,0,0,1,1,1);
  // A soft additive halo behind the ring: the pickup glows in the dark of a busy world.
  if(GLOW)bulb(a,haloM,0,0,-.02,.95,.95,.30);
  a.userData.rings=[r1,r2];return a;};
 const powers={magnet:Array.from({length:4},()=>powerObj(magnetTex,0x7ff2ff,0x4fd8ff,magnetHalo)),chili:Array.from({length:4},()=>powerObj(chiliTex,0xffbe4a,0xff5a2e,chiliHalo))};
// D38: the two power-ups as סבתא ציונה sees them — a long pole with a pair of tongs at its end for
// collecting bottles (the magnet's ten seconds) and a Hanukkah sufganiyah (the chilli's ten seconds).
// Same rings, same glow, same rules: only the picture in the middle changes.
 const poleTzTex=texture(128,128,c=>{
  c.clearRect(0,0,128,128);c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#dbe3ee';c.lineWidth=12;c.beginPath();c.moveTo(14,116);c.lineTo(78,52);c.stroke();
  c.strokeStyle='#9fb0c4';c.lineWidth=4;c.beginPath();c.moveTo(18,112);c.lineTo(80,50);c.stroke();
  c.strokeStyle='#e5324f';c.lineWidth=10;
  c.beginPath();c.moveTo(78,52);c.bezierCurveTo(94,42,104,48,104,26);c.stroke();
  c.beginPath();c.moveTo(78,52);c.bezierCurveTo(96,54,108,46,112,32);c.stroke();
  c.fillStyle='#3fa45c';c.beginPath();c.roundRect(88,62,22,40,6);c.fill();
  c.fillStyle='#ffffffd9';c.fillRect(89,76,20,11);
  c.fillStyle='#2f7f46';c.beginPath();c.roundRect(94,52,10,12,4);c.fill();
 });
 const sufgTzTex=texture(128,128,c=>{
  c.clearRect(0,0,128,128);
  const g=c.createRadialGradient(60,52,6,64,68,58);g.addColorStop(0,'#ffdc92');g.addColorStop(.65,'#f0ae54');g.addColorStop(1,'#bf7d2c');
  c.fillStyle=g;c.beginPath();c.ellipse(64,70,47,36,0,0,6.3);c.fill();
  c.fillStyle='#d6273f';c.beginPath();c.ellipse(64,54,27,15,0,0,6.3);c.fill();
  c.fillStyle='#ff627c';c.beginPath();c.ellipse(57,50,10,5,0,0,6.3);c.fill();
  c.fillStyle='#ffffffd0';for(let i=0;i<44;i++){const a=i*1.7,r=17+(i%7)*6;c.beginPath();c.arc(64+Math.cos(a)*r,72+Math.sin(a)*r*.66,1.5+(i%3)*.85,0,6.3);c.fill();}
 });
 const powersTz={magnet:Array.from({length:4},()=>powerObj(poleTzTex,0x7ff2ff,0x4fd8ff,magnetHalo)),chili:Array.from({length:4},()=>powerObj(sufgTzTex,0xffc46a,0xff7a9e,chiliHalo))};
 // Aura rings that follow the runner: a cyan ring for the magnet, a red burning ring for the chilli.
 const auraOf=(color:any,glowColor:any)=>{const g=group(sc);const m=soft(color);
  for(let k=0;k<3;k++){const ring=mesh(g,new T.TorusGeometry(1.02+k*.33,.030+k*.008,8,38),m,0,0,0,1,1,1);ring.rotation.x=Math.PI/2;}
  for(let k=0;k<8;k++){const ang=k/8*Math.PI*2;bulb(g,m,Math.cos(ang)*1.40,.10+Math.sin(k*1.7)*.14,k%2?-.40:.40,.062,.062,.062);}
  g.userData.glow=bulb(g,new T.MeshBasicMaterial({color:glowColor,transparent:true,opacity:.16,depthWrite:false,fog:false}),0,1.15,0,.92,1.12,.92);
  g.visible=false;return g;};
 const aura=auraOf(0x7ff2ff,0x8fe8ff),burn=auraOf(0xff3a16,0xff1408);
 const gateSign=texture(256,96,c=>{c.fillStyle='#3a1b4d';c.beginPath();c.roundRect(0,0,256,96,18);c.fill();c.fillStyle='#ffd75e';c.beginPath();c.roundRect(7,7,242,82,13);c.fill();
  c.fillStyle='#3a1b4d';c.beginPath();c.moveTo(34,24);c.lineTo(62,24);c.lineTo(62,46);c.lineTo(82,46);c.lineTo(48,74);c.lineTo(14,46);c.lineTo(34,46);c.closePath();c.fill();
  c.font='800 46px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('להתכופף',168,52,170);});
 const bars=Array.from({length:5},()=>{
  const a=group(sc);
  for(const side of [-1,1]){box(a,metal,side*1.0,.86,0,.15,1.72,.15);box(a,black,side*1.0,.09,0,.26,.18,.34);box(a,hazardM,side*1.0,.92,.077,.15,1.56,.02);}
  box(a,pink,0,1.74,0,2.16,.30,.16);
  box(a,stripe,0,1.60,0,2.14,.055,.17);
  box(a,hazardM,0,1.585,.086,2.14,.10,.02);
  const plate=mesh(a,new T.PlaneGeometry(1.86,.46),new T.MeshBasicMaterial({map:gateSign,toneMapped:false,fog:false}),0,1.74,.092,1,1,1);
  plate.renderOrder=2;
  a.traverse((o:any)=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true;});
  return a;
 });
 const blocks=Array.from({length:9},()=>{const a=group(sc);box(a,rust,0,.78,0,1.79,1.4,1.91);box(a,pink,0,1.48,0,1.85,.15,1.96);box(a,black,0,.15,0,1.88,.21,1.92);box(a,metal,0,.49,.989,1.84,.15,.032);box(a,hazardM,0,1.16,.962,1.80,.22,.02);for(const k of [-1,1])bulb(a,soft(0xffd285),k*.61,.48,1.014,.117,.096,.053);const pr=group(a,0,1.50,0);pr.scale.setScalar(.58);model(pr,w,p,goldCore,light);a.traverse((o:any)=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true;});return a;});
 // Pooled speed lines for the top tiers and the chilli (step 7): 20 thin streaks on one InstancedMesh,
 // drawn only while the pace is high.
 const lineMat=new T.MeshBasicMaterial({color:0xfff3d0,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 const lines=new T.InstancedMesh(gbox,lineMat,20);lines.frustumCulled=false;lines.visible=false;sc.add(lines);
 // D30: the decorative walkers of this world ("החיפושית המופלאה" and "הישרדות" only). Each one is a
// full character on the same rig as the runner, walking on her own path beside the lanes. They are
// pure scenery: the engine knows nothing about them, so they never collide with the runner, block a
// lane or end a run.
setLowPoly(true);
const walkers=(worldWalkers[w]||[]).map(k=>{
 const h=makeRaceHuman(sc,k.girl,k.look,false,undefined,hairOf(starter,k.girl));
 h.root.visible=false;h.root.traverse((o:any)=>{if(o.isMesh)o.castShadow=true;});
 return {h,k};
});
setLowPoly(false);
out.dataset.trainRoof=JSON.stringify(roof);
 out.dataset.quality=quality().tier;
 return {renderer,sc,camera,chunks,trainPools,trainList,trainSeq:{} as Record<number,number>,shadowTex:shadowMap.uuid,runner:null,chaser:null,toto:null,pet:null,petKey:"",bottles:null,humanKey:"",bill,coins,golden,blocks,bars,steps,contact,powers,powersTz,aura,burn,poster:null,w,roof,cx:undefined as number|undefined,chaseY:0,pt:0,env,sun,lines,fov:54,prevRoof:0,prevBumps:0,prevAir:0,prevFall:0,shake:0,squash:0,dip:0,walkers,npcKey:"",twinkle};
}

/** D38: what סבתא ציונה collects instead of gold coins. Small and large soft-drink bottles and cans
 *  stand in for the ordinary coin (still worth 10) and a bottle of beer for the golden one (still 50).
 *  Built the first time one of her runs is drawn, so the other five girls never pay for them. */
function buildBottles(sc:any){
 const glass=(c:number,rough=.24)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:.05});
 const label=new T.MeshStandardMaterial({color:0xfff8ec,roughness:.8});
 const silver=new T.MeshStandardMaterial({color:0xd9dee6,roughness:.3,metalness:.6});
 const kinds=[0x3fa45c,0xe0463f,0x2f7fd0,0xf0b13a],mats=kinds.map(c=>glass(c));
 const bottle=(m:any,big:number)=>{const a=group(sc),r=big?.165:.125;
  mesh(a,rod,m,0,-.06,0,r,.34,r);
  mesh(a,rod,m,0,.135,0,r*.55,.13,r*.55);
  mesh(a,rod,m,0,.225,0,r*.34,.10,r*.34);
  mesh(a,disc,silver,0,.285,0,r*.36,.026,r*.36);
  box(a,label,0,-.09,r*.93,r*1.5,.17,.02);
  box(a,label,0,-.09,-r*.93,r*1.5,.17,.02);
  return a;};
 const can=(m:any)=>{const a=group(sc),r=.135;
  mesh(a,rod,m,0,-.06,0,r,.32,r);
  mesh(a,disc,silver,0,.085,0,r*1.02,.03,r*1.02);
  mesh(a,disc,silver,0,-.225,0,r*1.02,.02,r*1.02);
  box(a,label,0,-.03,r*.95,r*1.3,.13,.02);
  box(a,label,0,-.03,-r*.95,r*1.3,.13,.02);
  return a;};
 const bottles=Array.from({length:44},(_,i)=>i%5===4?can(mats[i%mats.length]):bottle(mats[i%mats.length],i%3===0?1:0));
 // A bottle of beer: amber glass, a gold foil neck and a bright ring — it reads as the prize.
 const amber=new T.MeshStandardMaterial({color:0x9a5a1c,roughness:.18,metalness:.1,emissive:0x321500,emissiveIntensity:.6,fog:false});
 const foil=new T.MeshStandardMaterial({color:0xf0c250,roughness:.28,metalness:.6,fog:false});
 const beers=Array.from({length:8},()=>{const a=group(sc),r=.20;
  mesh(a,rod,amber,0,-.08,0,r,.44,r);
  mesh(a,rod,amber,0,.165,0,r*.6,.16,r*.6);
  mesh(a,rod,amber,0,.275,0,r*.36,.11,r*.36);
  mesh(a,rod,foil,0,.30,0,r*.40,.09,r*.40);
  box(a,label,0,-.08,r*.93,r*1.6,.22,.02);
  box(a,label,0,-.08,-r*.93,r*1.6,.22,.02);
  mesh(a,new T.TorusGeometry(.50,.020,8,30),soft(0xfff0b8),0,0,0,1,1,1);
  if(GLOW)bulb(a,new T.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.14,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}),0,0,0,.80,.80,.34);
  return a;});
 return {bottles,beers};
}
function free(s:any){if(s.runner)disposeRaceHuman(s.runner);if(s.chaser)disposeRaceHuman(s.chaser);disposePet(s.toto);disposePet(s.pet);for(const wk of s.walkers||[])disposeRaceHuman(wk.h);const used=new Set<any>();s.sc.traverse((o:any)=>{if(o.material)for(const m of [o.material].flat()){if(!used.has(m)){used.add(m);m.map?.dispose();m.dispose();}}});s.sc.background?.dispose();
 // The shared shadow material cache is keyed by the stage's shadow texture: once the stage is gone its
 // entries can never be used again, so they are dropped too (each world switch used to leave two).
 if(s.shadowTex)for(const k of [...shadowMats.keys()])if(k.indexOf(s.shadowTex)===0){try{shadowMats.get(k).dispose();}catch{/* already disposed with the scene */}shadowMats.delete(k);}
 // The pre-filtered environment and the roughness maps of the world surfaces are not reachable from
 // the material walk above (a roughnessMap is a second texture, and the env is a render target), so
 // they are released here — one PMREM target per stage would otherwise sit on the GPU forever.
 if(s.env?.dispose)try{s.env.dispose();}catch{/* gone with the context */}
 if(s.bloom?.dispose)try{s.bloom.dispose();}catch{/* gone with the context */}
 s.sc.traverse((o:any)=>{if(o.material)for(const m of [o.material].flat())m.roughnessMap?.dispose?.();});
 if(s.lines?.geometry&&s.lines.geometry!==gbox)try{s.lines.geometry.dispose();}catch{/* shared */ }
 // The renderer goes last: renderer.dispose() tears down the WebGL context, and a texture or render
 // target released after it has nothing left to free (three.js talks to a dead context) — so every
 // GPU resource above is disposed while the context is still alive.
 s.renderer.dispose();
}
/** Where a track position (lane,z) sits on screen, 0..1 in the 3D canvas. Used so a collected coin
 *  flies out of the exact spot on the track where it was picked up. */
export function projectTrack(out:HTMLCanvasElement,lane:number,z:number,y=1.01):[number,number]|null{
 const s=state.get(out);if(!s||s===false||!s.camera)return null;
 const v=new T.Vector3(lane*2.55,y,(z-1)*28).project(s.camera);
 return [v.x*.5+.5,.5-v.y*.5];
}
export function release3D(out:HTMLCanvasElement){const s=state.get(out);if(s)free(s);state.delete(out);}
export function render3D(out:HTMLCanvasElement,r:Race,p:Profile,images:Record<string,HTMLImageElement>,preview=false,front=false){
 let s=state.get(out);if(s===false)return false;
 try{if(!s||s.w!==r.world){if(s)free(s);s=null;s=makeStage(out,r.world);state.set(out,s);}
 const {camera,chunks,sc,renderer,coins,golden,blocks,bars,steps,bill,trainPools,trainList,powers,powersTz,aura,burn,contact,lines}=s;
 // D39: her pet is part of what has to be rebuilt when the profile changes (she can pick another).
 const pet=petOf(p,r.runner),petKind=pet?pet.id:'none';
 const key=[r.runner,preview?'':r.chaser,Number(!!images[r.runner]?.naturalWidth),Number(!!images[r.chaser]?.naturalWidth),hairIndex(p,r.runner),petKind,...Object.values(outfitFor(p,r.runner))].join('.');
 // D38: who chases her decides what runs behind her — the policewoman, or Toto the white Maltese.
 const dog=r.chaser==='toto'&&!preview;
 if(s.humanKey!==key){if(s.runner)disposeRaceHuman(s.runner);if(s.chaser)disposeRaceHuman(s.chaser);disposePet(s.toto);disposePet(s.pet);
 s.runner=makeRaceHuman(sc,r.runner,outfitFor(p,r.runner),false,images[r.runner],hairOf(p,r.runner));s.chaser=preview||dog?null:makeRaceHuman(sc,r.chaser as any,outfitFor(p,r.runner),true,undefined);s.toto=dog?makePet('maltese',sc,1.7):null;s.humanKey=key;
 // Both figures cast a real shadow on the track (step 4). Set once, when the figure is built.
 for(const h of [s.runner,s.chaser])if(h)h.root.traverse((o:any)=>{if(o.isMesh)o.castShadow=true;});
 if(s.toto)s.toto.root.traverse((o:any)=>{if(o.isMesh)o.castShadow=true;});
 // D39: her own pet runs behind her (null when she picked "בלי חיית מחמד").
 // The pets are small animals, not people: a cat reads best a little larger than life-size next to the
 // 1.34-scaled runner, the Maltese a bit bigger again, and Adi's parrot flies above her shoulder.
 const petScale:Record<string,number>={cat:1.2,maltese:1.35,parrot:1.3,dog:1.15};
 s.pet=pet?makePet(pet.id as any,sc,petScale[pet.id]||1.2):null;s.px=undefined;
 if(s.pet)s.pet.root.traverse((o:any)=>{if(o.isMesh)o.castShadow=true;});}
 const {runner,chaser,toto,pet:pet3}=s;
 if(bill.userData.pic&&images.poster?.naturalWidth&&!s.poster){s.poster=new T.Texture(images.poster);s.poster.colorSpace=T.SRGBColorSpace;s.poster.needsUpdate=true;bill.userData.pic.material.map=s.poster;bill.userData.pic.material.needsUpdate=true;const aspect=images.poster.naturalWidth/images.poster.naturalHeight;bill.userData.pic.scale.y=(9.35/aspect)/5.62;}
 const t=r.t, drift=preview?t*7.28:r.travel*28,x=r.visualLane*2.55,j=height(r)/48;
 // stare: the cop stands and looks at the camera before the chase; fall: the runner is going down;
 // catch: the cop has reached her and holds her; then she turns to the camera and smiles.
 const stare=!preview&&r.stare>0, fallP=r.fall>0?1-r.fall/FALL_TIME:0, catchP=r.catchT>0?Math.min(1,r.catchT/CATCH_TIME):0, dt=Math.min(.05,Math.max(0,r.t-(s.pt||r.t)));s.pt=r.t;
 const down=fallP>0?fallP:(catchP>0?1:0);
 const aspect=out.clientWidth/out.clientHeight; if(aspect>0 && Math.abs(camera.aspect-aspect)>.005){camera.aspect=aspect;camera.updateProjectionMatrix();}
 // ---- camera juice (step 7) ----
 // The lens opens up with the pace (54° at a stroll, ~60° at the top tier) and a little more while the
 // chilli is burning, eased rather than snapped, so the frame itself says the speed went up.
 const speedT=Math.min(1,Math.max(0,(r.tier-3)/(MAX_TIER-3))),wantFov=54+6.4*speedT+(r.chiliT>0?2.4:0);
 s.fov=(s.fov||54)+(wantFov-(s.fov||54))*Math.min(1,dt*5);
 if(Math.abs(s.fov-camera.fov)>.02){camera.fov=s.fov;camera.updateProjectionMatrix();}
 const bank=Math.max(-1,Math.min(1,r.lane-r.visualLane));
 const vz=Math.max(preview?8.35:10.0,(preview?5.5:7.05)/Math.max(.30,camera.aspect));
 if(front){camera.position.set(0,4.25,-vz);camera.lookAt(0,1.75,7.5);}
 else {camera.position.set(0,preview?4.55:5.75,vz);camera.lookAt(0,1.60,-13.4);}
 // A roof landing springs the camera down (s.dip, set below), a bump or a crash kicks it for ~120 ms
 // (s.shake), and a lane switch rolls the horizon ~2° into the cut.
 if(!preview){
  const dipP=s.dip||0,shakeP=s.shake||0;
  camera.position.y-=.26*dipP;
  if(shakeP>0.001){camera.position.x+=(Math.sin(t*97)*.075+Math.sin(t*61)*.035)*shakeP;camera.position.y+=Math.cos(t*83)*.055*shakeP;}
  camera.rotateZ(-bank*.035);
  s.dip=dipP*Math.exp(-dt*7);s.shake=shakeP*Math.exp(-dt*26);
 }
 for(let k=0;k<chunks.length;k++){const ch=chunks[k];ch.position.z=((drift+120-k*15)%120)-90;for(const a of ch.userData.cross??[]){const z=a.position.z+ch.position.z,d=front?z:-z;const opacity=Math.min(1,Math.max(0,(d-3.1)/4.7));a.visible=opacity>.008;for(const m of a.userData.mats)m.opacity=opacity;}}
 // D30: the walkers stroll beside the track: two walk towards the camera, one walks away towards the
 // horizon, and one stays on her spot, swaying and waving at the runner. They are scenery only — the
 // engine has never heard of them, so they cannot block a lane or end a run.
 const npcState:any[]=[];
 for(const {h,k} of s.walkers||[]){
  const span=54,run=((((t*(k.mode==='sway'?.9:k.speed))+k.phase)%span)+span)%span;
  const z=k.mode==='sway'?-(10+k.phase*.35):k.mode==='away'?3-run:-47+run;
  const x=k.side*(4.35+(k.near?.32:.86));
  h.root.visible=z>-70&&z<9.5;
  h.root.position.set(x,0,z);
  if(k.mode==='sway')h.root.rotation.set(0,Math.sin(t*.62+k.phase)*.80,Math.sin(t*1.25+k.phase)*.05);
  else if(k.mode==='away')h.root.rotation.set(0,Math.PI+Math.sin(t*.5+k.phase)*.12,0);
  else h.root.rotation.set(0,Math.sin(t*.7+k.phase)*.26,0);
  strollHuman(h,k.mode==='sway'?t*1.15+k.phase:t*(.30+k.speed*.16)+k.phase,
   k.mode==='away'?Math.sin(t*.6+k.phase)*1.05:Math.sin(t*.55+k.phase)*.32,
   k.mode==='sway'?Math.max(0,Math.sin(t*1.15+k.phase)):0);
  if(DEBUG)npcState.push({girl:k.girl,side:k.side,mode:k.mode,x:+x.toFixed(2),z:+z.toFixed(2),on:h.root.visible?1:0});
 }
 runner.root.position.x=x;runner.root.position.z=preview?-1.8:0;steps.chaser.visible=!preview;
 runner.root.rotation.y=Math.PI+(preview?.20:.08)+(r.lane-r.visualLane)*.13;
 runner.root.rotation.x=-1.30*down*down*(3-2*down);   // she pitches forward, face down the track
 runner.root.rotation.z=preview?0:-bank*.15;         // her body banks into the lane switch
 moveRaceHuman(runner,t,j,r.lane-r.visualLane,false,preview,front,crouchAmount(r),0,down,0,runTraits[r.runner]?.limp||0);
 // Squash and stretch: the body stretches off the launch and squashes for a beat on the landing.
 if(!preview){
  const airNow=r.air;
  if(s.prevAir>0&&airNow<=0)s.squash=1;else if(s.prevAir<=0&&airNow>0)s.squash=-.7;
  s.prevAir=airNow;
  const sk=s.squash||0;s.squash=sk*Math.exp(-dt*15);
  if(Math.abs(sk)>.012){runner.root.scale.y*=1-.15*sk;runner.root.scale.x*=1+.10*sk;runner.root.scale.z*=1+.10*sk;}
  // A roof landing (roof back to 0 from above) springs the camera down.
  if(s.prevRoof>0&&r.roof<=0)s.dip=1;
  s.prevRoof=r.roof;
  // A bump (side brush) or the start of the fall: a short micro-shake.
  if(r.bumps!==s.prevBumps){s.prevBumps=r.bumps;s.shake=1;}
  if(fallP>0&&s.prevFall<=0)s.shake=Math.max(s.shake||0,.9);
  s.prevFall=fallP;
 }
 // The shadow frustum is tight around the runner: the sun rides with her, so the same 1024² map covers
 // the stretch of track she can actually see instead of the whole world.
 if(s.sun&&s.sun.castShadow){
  s.sun.position.set(x-6,13.5,-16);
  s.sun.target.position.set(x*.55,.6,-4.5);s.sun.target.updateMatrixWorld();
 }
 runner.root.position.y+=r.roof/48;   // up on a train roof she runs along the roof, not on the track
 steps.runner.position.x=x;steps.runner.position.z=runner.root.position.z;steps.runner.material.opacity=.77-j*.19;
 // Power-up auras: the magnet ring spins around her, the chilli pepper burns red around her.
 const auraOn=!preview&&r.magnetT>0, burnOn=!preview&&r.chiliT>0;
 aura.visible=auraOn;burn.visible=burnOn;
 if(auraOn){aura.position.set(x,r.roof/48+.06,runner.root.position.z);aura.rotation.y=t*2.6;aura.scale.setScalar(1+.07*Math.sin(t*6.2));if(aura.userData.glow)aura.userData.glow.material.opacity=.10+.10*Math.abs(Math.sin(t*3.4));}
 if(burnOn){burn.position.set(x,r.roof/48+.06,runner.root.position.z);burn.rotation.y=t*7.6;burn.scale.setScalar(1+.13*Math.sin(t*13));if(burn.userData.glow)burn.userData.glow.material.opacity=.22+.34*Math.abs(Math.sin(t*9.5));}
 if(DEBUG){const box=new T.Box3().setFromObject(runner.root);out.dataset.runnerTop=box.max.y.toFixed(2);out.dataset.runnerHeight=(box.max.y-box.min.y).toFixed(2);}
 if(chaser||toto){
  // She follows the runner: the same lane, slightly to the side, a short gap behind her, cutting across lanes with a little lag.
  const target=x*.98+.72;
  const lunge=Math.max(0,Math.min(1,down*1.6))*Math.max(.35,Math.min(1,catchP*1.6));
  if(s.cx===undefined||stare)s.cx=stare?0:(catchP>0?x:target);
  s.cx+=(target-s.cx)*Math.min(1,dt*12);
  const gap=stare?1.45:1.02-.62*lunge;
  // Face-on to the camera while she stares and while she smiles at the end; otherwise she runs after the runner.
  const smile=Math.max(0,Math.min(1,(catchP-.35)/.30));
  const turn=Math.min(1,r.t/.22)*(1-smile);
  // When the runner climbs onto a vehicle roof the chaser climbs up after her and runs along the
  // roof a short beat behind (a little lag, so it reads as following rather than teleporting).
  const roofY=preview||stare?0:r.roof/48;
  s.chaseY=(s.chaseY||0)+(roofY-(s.chaseY||0))*Math.min(1,dt*(stare?20:7));
  if(chaser){
   chaser.root.rotation.y=stare?.10:.10+(Math.PI+.10)*turn;
   if(DEBUG){const d=dbg();if(d&&d.forceChaserRot!==undefined)chaser.root.rotation.y=d.forceChaserRot;}
   moveRaceHuman(chaser,stare?performance.now()/1000:t,0,stare||smile>.5?0:.16,true,false,front,0,stare?1:0,0,lunge*(1-stare));
   chaser.root.position.set(stare?.04:s.cx,stare?0:s.chaseY,gap);
  } else if(toto){
   // D38: Toto the Maltese plays the policewoman's beats — he waits facing the camera while she
   // stares, runs a little to her side behind her, and leaps up onto her at the catch.
   toto.root.rotation.y=stare?.04:.04+Math.PI*turn;
   toto.root.position.set(stare?.04:s.cx-.62,stare?0:s.chaseY,gap);
   movePet(toto,stare?performance.now()/1000:t,0,(stare||smile>.5)?1:0);
   toto.root.position.y+=.34*lunge;
   toto.root.rotation.x=stare?0:-.09;
  }
  const chaseRoot=chaser?chaser.root:toto.root;
  steps.chaser.position.x=chaseRoot.position.x;steps.chaser.position.z=chaseRoot.position.z;
  steps.chaser.scale.setScalar(chaser?1:.68);
  if(DEBUG){out.dataset.chaserX=chaseRoot.position.x.toFixed(2);out.dataset.chaserZ=chaseRoot.position.z.toFixed(2);
   out.dataset.chaserLane=(chaseRoot.position.x/2.55).toFixed(2);
   out.dataset.chaserFacing=stare||smile>.5?'camera':'away';out.dataset.smile=smile.toFixed(2);out.dataset.catchP=catchP.toFixed(2);}
 }
 if(pet3){
  // D39: her pet trails a step behind her on her own side of the lane — decoration only (no hitbox,
  // no lane, nothing the engine knows about). On a vehicle roof it climbs up with her.
  const pz=preview?-1.85:1.62;
  const wantX=preview?1.05:x*.98-.92;
  if(s.px===undefined)s.px=wantX;
  s.px+=(wantX-s.px)*Math.min(1,dt*(preview?1:9));
  pet3.root.position.set(s.px,0,pz);
  pet3.root.rotation.y=preview?Math.PI*.88:Math.PI+.10;
  movePet(pet3,t,preview?0:r.roof/48,0);
 }
 if(DEBUG&&out.dataset.pet!==petKind)out.dataset.pet=petKind;
 if(DEBUG){out.dataset.phase=stare?'stare':fallP>0?'fall':catchP>0?'catch':r.status==='end'?'end':'run';out.dataset.fall=fallP.toFixed(3);
  out.dataset.roof=String(Math.round(r.roof));out.dataset.ride=r.ride?'1':'0';out.dataset.altitude=(altitude(r)/48).toFixed(2);
  out.dataset.runnerY=runner.root.position.y.toFixed(3);out.dataset.limp=String(runTraits[r.runner]?.limp||0);
  const it=r.items.map(e=>[e.type,e.lane,Math.round(e.z*100)/100,e.special?1:0,e.roof?1:0]);const js=JSON.stringify(it);if(out.dataset.items!==js)out.dataset.items=js;}
 if(chaser||toto){const d=DEBUG?(dbg()||{}):null;
  const cr=chaser?chaser.root:toto.root;
  cr.visible=!d?.hideChaser;runner.root.visible=!d?.hideRunner;
  if(d){out.dataset.chaserY=(cr.position.y||0).toFixed(2);out.dataset.chaserRot=cr.rotation.y.toFixed(2);
   const cb=new T.Box3().setFromObject(cr);out.dataset.chaserBox=[cb.min.x,cb.max.x,cb.max.y].map(v=>v.toFixed(2)).join(',');
   const rb=new T.Box3().setFromObject(runner.root);out.dataset.runnerBox=[rb.min.x,rb.max.x,rb.max.y].map(v=>v.toFixed(2)).join(',');}}
 let nc=0,nb=0,nr=0,ng=0,nm=0,nch=0,nct=0;const liveTrains=[],usedTrains=new Set<any>();
 // D38: סבתא ציונה collects bottles and cans (a beer bottle for the golden one) and her two powers wear
 // the pole and the sufganiyah — the items, their values and the rules are the same for every runner.
 const tz=skinOf(r.runner)==='bottles';
 if(tz&&!s.bottles)s.bottles=buildBottles(sc);
 const btl=s.bottles?s.bottles.bottles:null,beer=s.bottles?s.bottles.beers:null;let nbt=0,nbe=0;
 for(const row of [coins,golden,blocks,bars,trainList,powers.magnet,powers.chili,powersTz.magnet,powersTz.chili,contact])for(const a of row)a.visible=false;
 if(btl)for(const a of btl)a.visible=false;if(beer)for(const a of beer)a.visible=false;
 for(const item of r.items){
  const z=(item.z-1)*28;
  if(item.type==='train'){
   const cars=carsOf(item),len=6.15+(cars-1)*3.216;
   // The train hangs back from its cab toward the horizon, so cull by the whole train, not its nose.
   if(z-len>9.8||z<-73)continue;
   const pool=trainPools[cars]||trainPools[CARS_TRAIN];if(!pool)continue;
   let sl=(trainSlots.get(item) as any)||null;
   if(!sl){const idx=s.trainSeq[cars]=(s.trainSeq[cars]||0);s.trainSeq[cars]=idx+1;sl={slot:[0,2,1,3][idx%4]};trainSlots.set(item,sl);}
   let a=pool[sl.slot];
   if(!a||usedTrains.has(a)){const k=pool.findIndex((m:any)=>!usedTrains.has(m));if(k<0)continue;sl.slot=k;a=pool[k];}
   usedTrains.add(a);
   a.visible=true;a.position.set(item.lane*2.55,.06,z);
   // A pooled contact shadow under the whole train (the cab is the nose; the cars trail behind it).
   if(nct<contact.length){const c=contact[nct++];const span=cars*3.216;c.visible=true;c.position.set(item.lane*2.55,.019,z-.5-span*.5);c.scale.set(2.95,span*1.10,1);}
   if(DEBUG)liveTrains.push({lane:item.lane,z:+item.z.toFixed(3),y:a.position.y,label:trainLabels.get(a)||'',cars,kind:cars===CARS_BUS?'bus':cars===CARS_LONG?'long':'train'});
   continue;
  }
  if(z<-73||z>4.5)continue;
  if(item.type==='magnet'||item.type==='chili'){
   // A power-up pickup: the icon floats in its ring, spinning slowly and bobbing above the track.
   const pool=tz?(item.type==='magnet'?powersTz.magnet:powersTz.chili):(item.type==='magnet'?powers.magnet:powers.chili);
   const a=item.type==='magnet'?pool[nm++]:pool[nch++];if(!a)continue;
   a.visible=true;a.position.set(item.lane*2.55,1.34+Math.sin(t*3.1+item.z*12)*.11,z);
   a.rotation.y=Math.sin(t*1.9+item.z*5)*.32;a.rotation.z=Math.sin(t*2.6+item.z*7)*.12;
   for(const ring of a.userData.rings)ring.rotation.z=t*2.4+item.z*4;
   if(a.userData.pic)a.userData.pic.scale.setScalar(1+.06*Math.sin(t*6+item.z*9));
   continue;
  }
  const a=item.type==='coin'
   ?(tz?(item.special?beer?.[nbe++]:btl?.[nbt++]):(item.special?golden[ng++]:coins[nc++]))
   :item.type==='bar'?bars[nr++]:blocks[nb++];if(!a)continue;
  // A coin lying on a vehicle's roof is lifted by the roof's own height (the same ROOF_HEIGHT/48 that
  // lifts the runner up there), so the row reads as sitting on the roof instead of floating in it.
  const lift=item.roof?ROOF_HEIGHT/48:0;
  a.visible=true;a.position.set(item.lane*2.55,item.type==='coin'?(tz?1.0:(item.special?1.13:1.01))+lift+Math.sin(t*2+item.z*15)*.033:0,z);
  if(item.type==='coin'){a.rotation.y=t*(item.special?3.6:2)+item.z*3;if(item.special)a.scale.setScalar(1+.07*Math.sin(t*7+item.z*9));}
  else if(nct<contact.length){   // a barrier is grounded too: a wide, short contact shadow under it
   const c=contact[nct++];const bar=item.type==='bar';c.visible=true;c.position.set(item.lane*2.55,.019,z-(bar?.1:.35));c.scale.set(bar?3.1:2.6,bar?1.0:2.7,1);}
 }
 // Speed lines (step 7): thin additive streaks that rush at the camera at the top tiers and while the
 // chilli burns. One InstancedMesh, nothing allocated per frame.
 if(lines){
  const hot=!preview&&(r.chiliT>0||r.tier>=MAX_TIER-2);
  lines.visible=!!hot;
  if(hot){
   const n=lines.count;for(let i=0;i<n;i++){
    const ph=(t*(1.7+((i*37)%9)/6)+i*.137)%1;                  // 0 → near the horizon, 1 → past the camera
    const zz=8-ph*34, side=i%2?1:-1, lx=side*(3.2+((i*53)%7)*.42), ly=.5+((i*29)%5)*.55;
    lines.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(lx,ly,zz),new T.Quaternion(),new T.Vector3(.06,.06,2.4+ph*3.2)));
   }
   lines.instanceMatrix.needsUpdate=true;
  }
 }
 if(DEBUG){const trainState=JSON.stringify(liveTrains);if(out.dataset.trainPositions!==trainState)out.dataset.trainPositions=trainState;out.dataset.trainTheme=trainThemes[r.world].tag;}
 if(DEBUG){const npcJson=JSON.stringify(npcState);if(out.dataset.npcs!==npcJson)out.dataset.npcs=npcJson;}
 if(DEBUG){const checkKey=`${r.lane}:${Math.round(r.visualLane*10)}:${front}:${r.air>0}:${camera.aspect.toFixed(3)}`;
  if(s.checkKey!==checkKey){s.checkKey=checkKey;camera.updateMatrixWorld();const projected=new T.Vector3();runner.root.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(runner.root);const lo=bound.min,hi=bound.max;
  let left=1,right=-1,bottom=1,upper=-1;for(const X of [lo.x,hi.x])for(const Y of [lo.y,hi.y])for(const Z of [lo.z,hi.z]){projected.set(X,Y,Z).project(camera);left=Math.min(left,projected.x);right=Math.max(right,projected.x);bottom=Math.min(bottom,projected.y);upper=Math.max(upper,projected.y);}
  out.dataset.lane=String(r.lane);out.dataset.view=front?'front':'back';out.dataset.framed=String(left>-.98&&right<.98&&bottom>-.98&&upper<.98);}}
 if(DEBUG){const d=dbg();if(d&&d.cam){camera.position.set(d.cam[0],d.cam[1],d.cam[2]);camera.lookAt(d.cam[3],d.cam[4],d.cam[5]);camera.updateMatrixWorld();}}
 // D31: the glitter/steam/smoke of the world breathes: one shared material per effect, pulsed here
 // (no per-instance work, so the whole cloud twinkles for the price of five assignments).
 for(const [m,base,amp,rate,ph] of s.twinkle||[])m.opacity=base+amp*Math.sin(t*rate+ph);
 // The canvas backing store may have been resized (a wider window, a phone turned): follow it.
 if(s.wPx!==out.width||s.hPx!==out.height){s.wPx=out.width;s.hPx=out.height;renderer.setSize(out.width,out.height,false);}
 // The optional bloom (off unless the knob is on): any failure in the extra passes drops back to the
 // plain single render rather than losing the frame.
 if(quality().bloom){
  try{
   if(!s.bloom)s.bloom=makeBloom(renderer,sc,camera,out.width,out.height);
   else if(s.bloomW!==out.width||s.bloomH!==out.height)s.bloom.setSize(out.width,out.height);
   s.bloomW=out.width;s.bloomH=out.height;s.bloom.render();
  }catch(err){if(DEBUG)console.warn('bloom off:',err);try{s.bloom?.dispose();}catch{/* ignore */}s.bloom=null;renderer.render(sc,camera);}
 }else{renderer.render(sc,camera);}
 // Test-only: the draw calls and triangles of the frame just rendered, so a harness can prove a new
 // piece of scenery did not cost more than it is worth (renderer.info resets on every render()).
 if(DEBUG){const n=String(renderer.info.render.calls);if(out.dataset.draws!==n)out.dataset.draws=n;const q=String(renderer.info.render.triangles);if(out.dataset.tris!==q)out.dataset.tris=q;
  const sm=String(shadowMats.size);if(out.dataset.shadowMats!==sm)out.dataset.shadowMats=sm;}
 return true;
 }catch(err){if(DEBUG)console.warn('render3D fell back to 2D:',err);if(s&&s.renderer)free(s);state.set(out,false);return false;}
}
