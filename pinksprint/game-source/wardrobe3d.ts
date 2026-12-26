import * as T from './vendor/three.js';
import {hairTraits,hairOf,starter,type GirlId,type Outfit,type HairLook} from './data';
import {DEBUG} from './debug';

type Ring=[y:number,rx:number,rz:number,x?:number,z?:number];
const wardrobeState=new WeakMap<HTMLCanvasElement,any>();
const glWatched=new WeakSet<HTMLCanvasElement>();
const ell=new T.SphereGeometry(1,26,18), ringGeo=new T.TorusGeometry(1,.045,8,28), deck=new T.PlaneGeometry(25,25);
// D30: a light version of the same rig for the background walkers: the same shapes, a fifth of the
// polygons. The hero and the wardrobe keep the full-resolution spheres.
const ellLow=new T.SphereGeometry(1,12,8);
let LOWPOLY=false;
export const setLowPoly=(v:boolean)=>{LOWPOLY=v;};
const M=(color:number,roughness=.76,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(p:any,g:any,m:any,x=0,y=0,z=0,a=1,b=1,c=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;}
const ellipsoid=(p:any,m:any,x:number,y:number,z:number,a:number,b:number,c:number)=>mesh(p,LOWPOLY?ellLow:ell,m,x,y,z,a,b,c);
function line(parent:any,m:any,p:number[][],r=.004){const curve=new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v)));return mesh(parent,new T.TubeGeometry(curve,LOWPOLY?Math.min(16,4*p.length):Math.min(28,4*p.length),r,LOWPOLY?4:7,false),m);}
function surf(parent:any,m:any,rings:Ring[],start=0,end=Math.PI*2,fold=.0){
 const count=42, loops=(rings.length-1)*5;
 const vert:number[]=[],uv:number[]=[],idx:number[]=[];
 const ys=rings.map(a=>a[0]);const rs=new T.CatmullRomCurve3(rings.map(a=>new T.Vector3(a[0],a[1],a[2])),false,'centripetal');
 const xz=new T.CatmullRomCurve3(rings.map(a=>new T.Vector3(a[3]||0,a[0],a[4]||0)),false,'centripetal');
 for(let j=0;j<=loops;j++){const t=j/loops,a=rs.getPoint(t),c=xz.getPoint(t);
  for(let i=0;i<=count;i++){const q=start+(end-start)*i/count,f=1+fold*(Math.sin(q*8+t*2)*.55+Math.sin(q*13-t*4)*.45);vert.push(c.x+Math.sin(q)*Math.max(.0007,a.y)*f,a.x,c.z+Math.cos(q)*Math.max(.0007,a.z)*f);uv.push(i/count,(a.x-ys[0])*3);}}
 for(let j=0;j<loops;j++)for(let i=0;i<count;i++){const k=j*(count+1)+i;idx.push(k,k+1,k+count+1,k+1,k+count+2,k+count+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vert,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,m);
}
function canvasTexture(w:number,h:number,fn:(c:CanvasRenderingContext2D)=>void){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d')!);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function cloth(color:number,look:string){
 const tex=canvasTexture(128,128,c=>{c.fillStyle='#dcdcdc';c.fillRect(0,0,128,128);let seed=39018;
 for(let i=0;i<3700;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const x=(seed>>>8)&127,y=(seed>>>17)&127;const v=seed%7;c.fillStyle=v%2?`rgba(255,255,255,${.05+v*.026})`:`rgba(17,15,20,${.04+v*.023})`;c.fillRect(x,y,look==='fur'?2:1,look==='fur'?3+v:1);}
 if(look==='denim'){c.strokeStyle='#1d1b1839';c.lineWidth=.4;for(let j=-128;j<128;j+=3){c.beginPath();c.moveTo(j,0);c.lineTo(j+128,128);c.stroke();}}
 if(look==='rib'){c.strokeStyle='#86859061';c.lineWidth=.7;for(let j=0;j<128;j+=4){c.beginPath();c.moveTo(j,0);c.lineTo(j,128);c.stroke();}}
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1.4);tex.anisotropy=4;
 const m=M(color,look==='fur'?1:look==='leather'?.35:.84);m.map=tex;return m;
}
// Horizontal stripes (e.g. a striped knit top): the canvas keeps the real colours so the material
// runs with a white tint and the stripes read the same on every body part.
function striped(a:number,b:number,band=8,gap=18){
 const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
 const tex=canvasTexture(64,72,c=>{c.fillStyle=hex(a);c.fillRect(0,0,64,72);c.fillStyle=hex(b);for(let y=6;y<72;y+=gap)c.fillRect(0,y,64,band);});
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1.4);tex.anisotropy=4;
 const m=M(0xf7f3ee,.86);m.map=tex;m.color.set(0xffffff);return m;
}
function clothingMaterials(){
 return { cap:M(0x1a2540,.52),capBand:M(0x15171d,.34),skin:M(0xb77a60,.64),flush:M(0xaf6e5b,.63),lip:M(0xa35855,.68),hair:M(0x3e2b27,.59),strand:M(0x6b4936,.53),eye:M(0xe3d9d0),pupil:M(0x4a3431,.45),brow:M(0x493334),gold:M(0xcfa674,.34,.64),white:cloth(0xf3eee9,'jersey'),black:cloth(0x2e2b33,'rib'),knit:cloth(0x38313e,'jersey'),fur:cloth(0xb97891,'fur'),furHi:cloth(0xe4aab8,'fur'),trench:cloth(0xcfb18b,'jersey'),trenchTrim:M(0xad825a,.74),leather:cloth(0x75432b,'leather'),leatherTrim:M(0x9b5e40,.47),fastener:M(0xc4ab94,.4,.56),denim:cloth(0x446486,'denim'),gray:cloth(0x73747b,'denim'),sweat:cloth(0x92909a,'jersey'),leggings:cloth(0x322c3a,'jersey'),sole:M(0x524238),snea:M(0x292831,.66),cream:M(0xe2d7c8,.72),pink:M(0xb55582,.57),seam:M(0xa58a78,.78),darkSeam:M(0x504254,.86),
  // new garments: striped shirts, dark fur, black leather, sweatpants, indigo/light denim, sneakers
  stripeBrown:striped(0x5b3838,0xd8a3ae,2,18),stripeNavy:striped(0x1a2438,0xeae2be,8,18),cocoa:M(0x3f2627,.82),navy:M(0x141c2d,.82),
  furDark:cloth(0x3d251d,'fur'),furDarkHi:cloth(0x74493a,'fur'),leatherBlack:cloth(0x1b1b20,'leather'),leatherGloss:M(0x2b2b32,.22),snap:M(0xd4d7db,.32,.65),
  sweatTeal:cloth(0x14323c,'jersey'),sweatHeather:cloth(0xc7cad0,'jersey'),indigo:cloth(0x182533,'denim'),lightDenim:cloth(0x86b2d5,'denim'),
  gum:M(0x6a5546,.82),suedeGrey:cloth(0x94938f,'fur'),uggTan:cloth(0xc89667,'jersey'),uggBraid:M(0xe6e2da,.86),foam:M(0xf2f0e7,.72),meshBlack:cloth(0x1c1e22,'jersey'),stripeWhite:M(0xf4f5f7,.66),heelWhite:M(0xe1e5ee,.7)};
}
function setup(out:HTMLCanvasElement){
 // A lost WebGL context stops the 3D mirror until the browser gives it back: mark it dead so
 // renderWardrobe returns false (2D art draws), and clear that on restore so it rebuilds.
 if(!glWatched.has(out)){glWatched.add(out);
  out.addEventListener('webglcontextlost',(ev:Event)=>{ev.preventDefault();const s=wardrobeState.get(out);if(s&&s!==false){try{s.R.dispose();}catch{/* gone with the context */}}wardrobeState.set(out,false);},false);
  out.addEventListener('webglcontextrestored',()=>{wardrobeState.delete(out);},false);}
 const ctx=out.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});if(!ctx)throw new Error('No WebGL 2');
 const R=new T.WebGLRenderer({canvas:out,context:ctx,antialias:true,alpha:false});R.setSize(out.width,out.height,false);R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.34;
 const scene=new T.Scene();scene.background=new T.Color(0xeadadd);scene.fog=new T.Fog(0xe5d0d6,3.6,8.8);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.07,24);
 const hemi=new T.HemisphereLight(0xfff7ea,0xaf758c,2.0);scene.add(hemi);
 const a=new T.DirectionalLight(0xffeee6,2.65);a.position.set(-3,5,4.6);scene.add(a);const b=new T.DirectionalLight(0xe4eeff,1.22);b.position.set(3,2,-2);scene.add(b);
 const floor=mesh(scene,deck,M(0xc5a7ae,.84),0,-.015,0);floor.rotation.x=-Math.PI/2;
 const wall=new T.MeshBasicMaterial({map:canvasTexture(512,512,c=>{
  const g=c.createLinearGradient(0,0,430,512);g.addColorStop(0,'#ccaaad');g.addColorStop(.42,'#f1e1df');g.addColorStop(.67,'#faf0e9');g.addColorStop(1,'#c4a4b2');c.fillStyle=g;c.fillRect(0,0,512,512);c.fillStyle='#f8e9dc';c.fillRect(46,0,4,512);c.fillRect(461,0,4,512);c.fillStyle='#bb909d55';c.fillRect(25,0,1,512);c.fillRect(485,0,1,512);
 })});wall.fog=false;mesh(scene,deck,wall,0,1.20,-1.6,.158,.104,1);
 const faint=new T.MeshBasicMaterial({map:canvasTexture(96,96,c=>{const g=c.createRadialGradient(48,48,3,48,48,47);g.addColorStop(0,'#48313a9f');g.addColorStop(1,'#48313a00');c.fillStyle=g;c.fillRect(0,0,96,96);}),transparent:true,depthWrite:false});
 const sh=mesh(scene,new T.PlaneGeometry(.91,.65),faint,0,-.011,.06);sh.rotation.x=-Math.PI/2;
 const root=new T.Group();scene.add(root);
 const mats=clothingMaterials();
 return {R,scene,camera,root,mats};
}
/** Hair that reads from behind, in the five cuts the wardrobe offers (D32): a loose sheet (straight or
 *  wavy), a cascade of curls, a high ponytail, a braid or a bun. Every cut also gets a little crown
 *  volume and side strands so the silhouette matches the front view. */
function dressHair(h:any,trunk:any,m:any,hair:{style:string;kind:string;len:number}){
 const style=hair.style,kind=hair.kind,len=hair.len;
 if(style==='ponytail'||style==='braid'||style==='bun'){
  // Brushed back off the face: a snug cap with a sheen line that runs back to the tie.
  ellipsoid(h,m.hair,0,.026,-.026,.088,.098,.086);
  for(const si of [-1,1])line(h,m.strand,[[si*.030,.112,.020],[si*.036,.106,-.036],[si*.024,.092,-.082]],.0045);
  if(style==='ponytail'){
   const tieY=.070,tieZ=-.100;
   // the tie, then a tail that leaves the back of the head, swings out and falls past the shoulders
   mesh(h,ringGeo,m.strand,0,tieY,tieZ,.031,.035,.030);
   ellipsoid(h,m.hair,0,tieY+.006,tieZ-.020,.040,.036,.034);
   const drop=len*.78+.10;
   for(let j=0;j<7;j++){const t=j/6,y=tieY-.012-t*drop,z=tieZ-.030-Math.sin(t*2.6)*.034-t*.012,r=.054-.024*t;
    ellipsoid(trunk,m.hair,Math.sin(t*3.1)*.012,y,z,r,r*1.22,r*.88);
    if(j%2===0)ellipsoid(trunk,m.strand,Math.sin(t*3.1)*.012-.006,y-.012,z+.030,r*.34,r*.52,r*.30);}
  }else if(style==='braid'){
   // A plait: lobes that cross left and right down the middle of the back, a tie, and a short tuft.
   const drop=len*.74+.06;
   for(let j=0;j<7;j++){const t=j/6,y=-.030-t*drop,sg=j%2?1:-1,r=.036-.010*t;
    const lobe=ellipsoid(trunk,m.hair,sg*.017,y,-.118-t*.014,r*1.14,r*.86,r*.92);lobe.rotation.z=sg*.45;
    ellipsoid(trunk,m.strand,sg*.006,y+.004,-.136-t*.014,r*.42,r*.36,r*.30);}
   ellipsoid(trunk,m.strand,0,-.030-drop-.026,-.126,.028,.020,.026);
   for(const si of [-1,1])ellipsoid(trunk,m.hair,si*.012,-.030-drop-.052,-.126,.016,.032,.016);
  }else{
   // A bun high on the back of the head, the band that holds it and a couple of loose wisps.
   ellipsoid(h,m.hair,0,.104,-.070,.074,.070,.072);
   ellipsoid(h,m.strand,0,.056,-.062,.052,.026,.058);
   line(h,m.strand,[[-.048,.112,-.040],[-.022,.142,-.052],[.020,.138,-.062],[.046,.104,-.060]],.006);
   for(const si of [-1,1])line(h,m.strand,[[si*.062,.030,-.020],[si*.072,-.014,-.026],[si*.058,-.052,-.030]],.007);
  }
  return;
 }
 const rows=kind==='curls'?7:5;
 for(let i=0;i<rows;i++){
  const t=rows===1?0:i/(rows-1), y=1.58-.085-len*t*.94;
  const taper=1-.34*t, wob=kind==='wavy'?Math.sin(t*Math.PI*3.1)*.030:0;
  const z=-.052-.016*t+(kind==='curls'?Math.cos(t*8.4)*.024:0);
  const w=(kind==='curls'?.050:.064)*taper, d=(kind==='curls'?.042:.056)*taper;
  if(kind==='curls'){
   for(const si of [-1,1]){
    ellipsoid(trunk,m.hair,si*.034*taper+wob*.4,y,z+(si*.018),w,d,(len/rows)*.72+w*.1);
    ellipsoid(trunk,m.strand,si*.031*taper-wob*.3,y-.016,z+.026+si*.012,w*.46,d*.5,w*.5);
   }
   ellipsoid(trunk,m.hair,wob,y-.01,z-.012,w*1.5,d*.9,(len/rows)*.78);
  }else{
   ellipsoid(trunk,m.hair,wob,y,z,w+ .006,d,(len/rows)*.62+w*.22);
   if(kind==='wavy')ellipsoid(trunk,m.strand,-wob*1.2,y-.012,z+.026,Math.abs(wob)+w*.34,d*.46,(len/rows)*.5);
  }
 }
 // crown volume over the skull so the hairline sits naturally under the crown
 ellipsoid(h,m.hair,0,.030,-.020,.086,.078,.078);
 if(kind==='curls'){
  for(const si of [-1,1])for(let j=0;j<4;j++){
   const a=j/3;
   ellipsoid(h,m.hair,si*(.058+.014*a),.040-.090*a,-.016-.020*a,.030+.010*a,.030,.027);
   ellipsoid(h,m.strand,si*(.055+.014*a),.050-.090*a,.002-.020*a,.015,.015,.013);
  }
 }else if(kind==='wavy'){
  for(const si of [-1,1])line(h,m.hair,[[si*.062,.076,-.008],[si*.082,.020,-.018],[si*.066,-.042,-.030],[si*.086,-.100,-.038],[si*.070,-.152,-.048]],.017);
 }else{
  for(const si of [-1,1])line(h,m.hair,[[si*.070,.064,-.012],[si*.083,.006,-.020],[si*.077,-.054,-.028]],.014);
 }
}
function rebuild(s:any,id:GirlId,o:Outfit,police=false,im?:HTMLImageElement,fitting=false,hair?:HairLook){
 const p=s.root,m=s.mats, pos=police?-1:Math.max(0,(['mia','adi','noy','shaked'] as string[]).indexOf(id));
 p.traverse((n:any)=>{if(n.geometry&&n.geometry!==ell&&n.geometry!==ellLow&&n.geometry!==ringGeo)n.geometry.dispose();if(n.userData.fittedPortrait){n.material.map?.dispose();n.material.dispose();}});p.clear();
 const trunk=new T.Group();p.add(trunk);const arms:any[]=[],legs:any[]=[];
 function lift(nodes:any[],x:number,y:number,z:number){const pivot=new T.Group();pivot.position.set(x,y,z);p.add(pivot);for(const node of nodes){node.position.sub(pivot.position);pivot.add(node);}return pivot;}
 if(police){m.knit.color.set(0x1b1c21);m.black.color.set(0x1b1c21);m.leggings.color.set(0x1d202a);m.cream.color.set(0x6c7286);m.white.color.set(0x2b2e38);}
 const look=hair||hairOf(starter,id);
 const hairColor=police?0x6d3a26:new T.Color(look.color||'#3a2823').getHex(), strand=police?0xa56d43:new T.Color(look.strand||'#6d4a36').getHex(), skin=police?0xd9a189:[0xc68569,0xb9795f,0xc58669,0xbf8067][pos];
 m.hair.color.set(hairColor);m.strand.color.set(strand);m.skin.color.set(skin);
 // A cut that is tied back (ponytail / braid / bun) leaves the cheeks clear: the long side locks of
 // the loose cuts are cut short so the face is framed, not hidden.
 const tied=!police&&(look.style==='ponytail'||look.style==='braid'||look.style==='bun');
 // Natural adult proportions, sculpted face, and a separate recognizable portrait in the UI.
 const h=new T.Group();h.position.set(0,1.58,.004);trunk.add(h);
 const first=p.children.length;
 ellipsoid(h,m.hair,0,.004,-.031,.092,.113,.084);ellipsoid(h,m.skin,0,-.007,.011,.077,.100,.072);
 ellipsoid(h,m.skin,0,-.052,.031,.067,.050,.051);ellipsoid(h,m.skin,0,-.082,.041,.041,.024,.034);
 ellipsoid(h,m.skin,0,-.011,.079,.014,.028,.014).rotation.x=-.31;ellipsoid(h,m.skin,0,-.028,.087,.018,.010,.013);
 for(const si of [-1,1]){
  ellipsoid(h,m.skin,si*.076,-.008,.009,.014,.023,.012);
  ellipsoid(h,m.eye,si*.030,.012,.072,.015,.0035,.004);ellipsoid(h,m.pupil,si*.030,.012,.076,.005,.004,.002);
  line(h,m.brow,[[si*.016,.025,.077],[si*.03,.028,.074],[si*.049,.026,.064]],.0025);
  const ear=mesh(h,ringGeo,m.gold,si*.076,-.037,.018,.009,.012,.006);ear.rotation.y=si*.30;
 }
 line(h,m.lip,[[-.020,-.053,.073],[-.009,-.055,.079],[0,-.054,.080],[.010,-.055,.078],[.019,-.053,.073]],.0021);
 const cap=ellipsoid(h,m.hair,-.002,.048,-.018,.088,.071,.077);cap.rotation.z=-.15;
 for(const si of [-1,1]){const lock=ellipsoid(h,m.hair,si*.078,-.055,-.027,.037,.118,.063);lock.rotation.z=-si*.13;
  const lower=ellipsoid(h,m.hair,si*.073,tied?-.086:(id==='mia'?-.112:-.139),-.046,.032,tied?.070:(id==='mia'?.092:.119),.065);lower.rotation.z=si*.13;
  for(let k=0;k<4;k++){const x=si*(.056+k*.010),z=.020-k*.008;line(h,m.strand,[[x*.63,.097,-.016],[x,.045,z],[x+si*.012,-.023,z-.008],[x+si*.006,-.095,z-.016],[x-si*.005,-.147,z-.036]],.0015+k*.00014);}
 }
 line(h,m.strand,[[-.041,.096,.013],[-.026,.098,.048],[-.013,.095,.062],[0,.087,.067],[.010,.080,.063]],.0023);
 surf(p,m.skin,[[1.389,.072,.044,0,-.006],[1.424,.050,.041,0,-.007],[1.510,.043,.040,0,.006],[1.534,.052,.043,0,.014]]);
 const top=o.top===0?m.white:o.top===1?m.black:o.top===2?m.knit:o.top===3?m.stripeBrown:m.stripeNavy;
 const torso:Ring[]=[[.878,.138,.080],[.913,.148,.095],[.983,.132,.081],[1.058,.108,.071],[1.129,.120,.075],[1.205,.138,.092,0,.006],[1.276,.153,.085,0,.001],[1.332,.170,.063],[1.379,.167,.054],[1.411,.111,.052,0,.006],[1.421,.058,.049,0,.014]];
 const size=o.top===0?1.06:o.top>=3?1.04:1;surf(p,top,torso.map(([y,x,z,dx,dz])=>[y,x*size,z*size,dx,dz]),0,Math.PI*2,.022);
 const neck=mesh(p,ringGeo,o.top===0?m.cream:o.top===3?m.cocoa:o.top===4?m.navy:m.darkSeam,0,1.421,.014,.058,.051,.044);neck.rotation.x=Math.PI/2;
 if(o.top===1){
  // A natural high-neck tank with open shoulders and a visibly different silhouette.
  p.children[p.children.length-2].visible=false;neck.visible=false;
  surf(p,m.skin,torso.slice(6));surf(p,top,[...torso.slice(0,7),[1.320,.133,.064],[1.356,.113,.056],[1.387,.087,.052,0,.014],[1.399,.054,.054,0,.015]]);
 }
 const outer=o.coat===1?m.fur:o.coat===2?m.trench:o.coat===3?m.leather:o.coat===4?m.furDark:m.leatherBlack;
 if(o.coat===1){
  m.fur.side=T.DoubleSide;
  const coat:Ring[]=[[.862,.159,.097],[.900,.169,.107],[1.033,.153,.098],[1.138,.147,.103],[1.240,.179,.105],[1.348,.188,.081],[1.390,.165,.074],[1.413,.114,.056],[1.422,.071,.056]];
  surf(p,m.fur,coat,.47,Math.PI*2-.47,.075);
  for(const si of [-1,1]){line(p,m.furHi,[[si*.041,1.417,.072],[si*.075,1.352,.118],[si*.080,1.283,.132],[si*.073,1.16,.113],[si*.067,1.02,.105],[si*.074,.89,.104]],.018);
   line(p,m.furHi,[[si*.152,1.05,.015],[si*.142,1.015,.064],[si*.121,.984,.090]],.006);
  }
 }else if(o.coat===2||o.coat===3){
  const long=o.coat===2, trim=long?m.trenchTrim:m.leatherTrim;
  outer.side=T.DoubleSide;
  const shell:Ring[]=[...(long?[[.579,.242,.146],[.607,.228,.133],[.744,.207,.129],[.868,.185,.119]] as Ring[]:[[.878,.158,.109],[.905,.166,.107]] as Ring[]),[1.025,.153,.103],[1.127,.146,.104],[1.227,.174,.106],[1.337,.186,.084],[1.382,.162,.074],[1.411,.111,.056],[1.422,.073,.055]];
  surf(p,outer,shell,long?.042:.11,long?Math.PI*2-.042:Math.PI*2-.11,long?.035:.026);
  for(const si of [-1,1]){
   line(p,trim,[[si*.061,1.409,.074],[si*.118,1.349,.083],[si*.092,1.306,.104],[si*.102,1.288,.115],[si*.038,1.214,.122]],long?.012:.010);
   line(p,trim,[[si*.122,1.022,.079],[si*.095,1.007,.092],[si*.071,.997,.105]],.004);
   if(long)for(const y of [.787,.883,1.116,1.176])ellipsoid(p,m.trenchTrim,si*.043,y,.127,.009,.009,.004);
  }
  if(long){
   surf(p,trim,[[1.044,.155,.111],[1.068,.156,.112],[1.079,.153,.109]],0,Math.PI*2,.0);
   line(p,m.fastener,[[-.026,1.04,.116],[.026,1.04,.117],[.026,1.075,.116],[-.026,1.075,.117],[-.026,1.04,.116]],.004);
   line(p,trim,[[.010,1.04,.119],[.026,1.04,.117]],.005);
  }else{
   surf(p,trim,[[.875,.158,.111],[.902,.168,.112]],.11,Math.PI*2-.11,.0);
   line(p,m.fastener,[[.038,1.266,.115],[.022,1.216,.116],[.004,1.131,.109],[-.014,1.026,.108],[-.028,.897,.110]],.0035);
  }
 }else if(o.coat===4){
  // Cropped dark-brown faux-fur jacket: wide fold-over collar, long full sleeves, cropped body.
  m.furDark.side=T.DoubleSide;
  const coat:Ring[]=[[.906,.152,.098],[.942,.166,.107],[1.033,.154,.099],[1.138,.147,.103],[1.240,.178,.105],[1.348,.188,.081],[1.390,.165,.074],[1.413,.114,.056],[1.422,.071,.056]];
  surf(p,m.furDark,coat,.42,Math.PI*2-.42,.085);
  surf(p,m.furDark,[[1.232,.196,.120],[1.286,.206,.112],[1.340,.202,.092],[1.388,.172,.078],[1.416,.120,.060]],0,Math.PI*2,.07);
  for(const si of [-1,1]){
   line(p,m.furDarkHi,[[si*.040,1.412,.078],[si*.080,1.338,.128],[si*.086,1.250,.140],[si*.078,1.150,.120],[si*.072,1.045,.108]],.016);
   line(p,m.furDarkHi,[[si*.152,1.048,.018],[si*.140,1.012,.068],[si*.118,.978,.094]],.006);
  }
  line(p,m.furDark,[[0,1.244,.126],[0,1.140,.114],[0,1.030,.106],[0,.914,.110]],.010);
 }else if(o.coat===5){
  // Black leather biker jacket: notched lapels, silver snaps, asymmetrical front zip.
  outer.side=T.DoubleSide;
  const shell:Ring[]=[[.902,.156,.107],[.930,.168,.109],[1.025,.153,.103],[1.127,.146,.104],[1.227,.174,.106],[1.337,.186,.084],[1.382,.162,.074],[1.411,.111,.056],[1.422,.073,.055]];
  surf(p,outer,shell,.10,Math.PI*2-.10,.022);
  for(const si of [-1,1]){
   line(p,m.leatherGloss,[[si*.061,1.408,.076],[si*.122,1.348,.086],[si*.090,1.302,.108],[si*.104,1.282,.118],[si*.040,1.212,.124]],.013);
   line(p,m.leatherGloss,[[si*.068,1.400,.042],[si*.148,1.366,.024],[si*.150,1.356,.008]],.011);
   ellipsoid(p,m.snap,si*.092,1.288,.124,.008,.008,.004);
   ellipsoid(p,m.snap,si*.060,1.214,.130,.007,.007,.004);
   ellipsoid(p,m.snap,si*.146,1.352,.010,.006,.006,.004);
   line(p,m.snap,[[si*.120,1.024,.082],[si*.096,1.009,.095],[si*.070,.999,.108]],.004);
  }
  line(p,m.snap,[[.040,1.272,.118],[.024,1.216,.120],[.006,1.132,.112],[-.012,1.030,.110],[-.028,.916,.112]],.005);
  surf(p,outer,[[.900,.158,.109],[.928,.170,.111]],.10,Math.PI*2-.10,.0);
 }
 if(im?.naturalWidth)portraitSurface(h,im,fitting?id:undefined);
 // A distinct hair mesh per girl, in the cut she picked: loose straight / wavy / curls, ponytail, braid or bun.
 if(!police)dressHair(h,trunk,m,look);
 if(police){
  // Peaked police cap: navy crown that flares at the top, black band, glossy visor and a gold badge.
  // It sits high on the forehead so the portrait face stays fully visible in the stare beat.
  ellipsoid(h,m.cap,0,.092,-.004,.094,.036,.086);ellipsoid(h,m.cap,0,.116,-.008,.101,.022,.092);
  ellipsoid(h,m.capBand,0,.066,.002,.092,.015,.084);
  const visor=ellipsoid(h,m.capBand,0,.060,.080,.079,.008,.056);visor.rotation.x=.34;
  ellipsoid(h,m.capBand,0,.062,.080,.079,.007,.052).rotation.x=.34;
  ellipsoid(h,m.gold,0,.079,.089,.012,.015,.007);
  // short auburn locks escaping under the cap, framing the face like in the photo
  for(const si of [-1,1]){ellipsoid(h,m.strand,si*.075,-.006,-.030,.021,.062,.030).rotation.z=-si*.14;ellipsoid(h,m.strand,si*.070,-.086,-.034,.024,.055,.028).rotation.z=si*.10;}
  ellipsoid(p,m.gold,-.067,1.279,.092,.021,.024,.007);line(p,m.knit,[[-.132,1.326,.047],[-.147,1.342,.041],[-.161,1.343,.029]],.014);line(p,m.knit,[[.132,1.326,.047],[.147,1.342,.041],[.161,1.343,.029]],.014);
 }
 for(const v of p.children.slice(first))trunk.add(v);
 for(const si of [-1,1]){
  const armStart=p.children.length;
  const out=(base:number)=>si*base;
  const arm=(wear:number):Ring[]=>[[.884,.026,.023,out(.234),.037],[.944,.027,.026,out(.236),.012],[1.019,.033,.028,out(.229),-.006],[1.095,.038,.034,out(.220),-.023],[1.155,.037,.033,out(.204),-.023],[1.223,.043,.043,out(.193),-.01],[1.284,.049,.044,out(.177),-.009],[1.341,.048,.040,out(.154),-.004],[1.355,.021,.014,out(.132),-.001]].map(([y,a,b,x,z])=>[y,a*wear,b*wear,x,z]);
  surf(p,m.skin,arm(1));ellipsoid(p,m.skin,out(.237),.867,.043,.022,.047,.023).rotation.x=-.19;ellipsoid(p,m.skin,out(.220),.875,.063,.010,.026,.009).rotation.z=-si*.27;
  if(o.coat)surf(p,outer,arm(o.coat===1?1.63:o.coat===4?1.56:o.coat===5?1.36:1.40),0,Math.PI*2,o.coat===1?.07:o.coat===4?.065:.027);
  else if(o.top===2)surf(p,m.knit,arm(1.115),0,Math.PI*2,.03);
  else if(o.top>=3)surf(p,top,arm(1.07),0,Math.PI*2,.03);
  else if(o.top===0)surf(p,m.white,arm(1.27).filter(a=>a[0]>1.155),0,Math.PI*2,.03);
  arms.push(lift(p.children.slice(armStart),si*.151,1.329,-.002));
  const legStart=p.children.length;
  const pt=[m.denim,m.gray,m.sweat,m.leggings,m.sweatTeal,m.sweatHeather,m.indigo,m.lightDenim][o.pants]||m.denim,wide=o.pants!==3&&o.pants!==6,px=(wide?.096:.067);
  const ankle=out(.089)+(si===1?.021:0),foot=si===1?.057:0;
  ellipsoid(p,m.skin,ankle,.122,foot,.043,.083,.041);
  surf(p,pt,[[wide?.132:.137,px,wide?.089:.049,ankle,foot-.011],[.207,px*(wide?1.02:.82),wide?.086:.054,ankle,foot-.022],[.355,wide?.091:.055,wide?.078:.056,out(.095),foot-.015],[.477,wide?.093:.060,wide?.087:.064,out(.089),.027+foot*.40],[.591,wide?.095:.072,wide?.092:.070,out(.082),.009],[.733,wide?.101:.077,wide?.092:.079,out(.074),-.008],[.857,wide?.100:.093,wide?.093:.087,out(.069),-.009],[.916,.090,.078,out(.066),-.009]],0,Math.PI*2,wide?.047:.016);
  if(o.pants<2||o.pants===6||o.pants===7){line(p,o.pants===1?m.darkSeam:m.seam,[[out(.139),.883,.066],[out(.169),.760,.046],[out(.176),.544,.069],[ankle+out(.078),.35,.039+foot],[ankle+out(.080),.138,.034+foot]],.0018);
   line(p,m.seam,[[ankle-.067,.148,.049+foot],[ankle,.145,.070+foot],[ankle+.065,.148,.049+foot]],.0013);}
  if(o.socks){surf(p,m.white,[[.051,.043,.041,ankle,foot],[.092,.046,.046,ankle,foot],[.139,.048,.043,ankle,foot],[.171,.043,.041,ankle,foot]]);line(p,m.snea,[[ankle-.007,.112,foot+.045],[ankle,.109,foot+.048],[ankle+.017,.121,foot+.043]],.0021);}
  const shoe=new T.Group();shoe.position.set(ankle,0,foot);shoe.rotation.y=si*.11;p.add(shoe);
  if(o.shoes){
   if(o.shoes===1){
    ellipsoid(shoe,m.sole,0,.026,.044,.057,.022,.108);ellipsoid(shoe,m.snea,0,.056,.042,.055,.043,.103);ellipsoid(shoe,m.darkSeam,0,.053,.107,.051,.029,.041);ellipsoid(shoe,m.snea,0,.084,-.007,.049,.046,.046);
    for(let k=0;k<3;k++){for(const side of [-1,1])line(shoe,m.cream,[[side*.047,.065,k*.014+.020],[side*.055,.049,k*.014+.032]],.0034);line(shoe,m.cream,[[-.023,.089,k*.012+.045],[0,.098,k*.012+.046],[.022,.085,k*.012+.045]],.0019);}
   }else if(o.shoes===2){
    // Adidas Samba OG: white leather upper, grey suede toe cap, black stripes, gum sole.
    ellipsoid(shoe,m.gum,0,.022,.048,.057,.019,.110);ellipsoid(shoe,m.stripeWhite,0,.052,.042,.054,.039,.102);
    ellipsoid(shoe,m.suedeGrey,0,.046,.112,.052,.030,.044);ellipsoid(shoe,m.meshBlack,0,.078,-.048,.040,.026,.030);
    ellipsoid(shoe,m.cream,0,.088,-.006,.046,.030,.040);ellipsoid(shoe,m.foam,0,.096,.030,.016,.012,.010);
    for(const side of [-1,1])for(let k=0;k<3;k++)line(shoe,m.meshBlack,[[side*.054,.064,.010+k*.020],[side*.050,.030,.024+k*.018]],.0055);
    for(let k=0;k<3;k++)line(shoe,m.stripeWhite,[[-.028,.090,k*.016+.036],[0,.099,k*.016+.037],[.028,.088,k*.016+.036]],.003);
   }else if(o.shoes===3){
    // Adidas Campus 00s: grey suede upper, white stripes, thick cream midsole, gum outsole.
    ellipsoid(shoe,m.gum,0,.012,.048,.058,.010,.113);ellipsoid(shoe,m.foam,0,.036,.048,.057,.023,.112);
    ellipsoid(shoe,m.suedeGrey,0,.072,.038,.055,.050,.100);ellipsoid(shoe,m.suedeGrey,0,.086,-.030,.049,.046,.050);
    ellipsoid(shoe,m.stripeWhite,0,.096,-.012,.042,.026,.038);
    for(const side of [-1,1])for(let k=0;k<3;k++)line(shoe,m.stripeWhite,[[side*.052,.082,.006+k*.020],[side*.050,.040,.020+k*.018]],.0062);
    for(let k=0;k<3;k++)line(shoe,m.stripeWhite,[[-.024,.102,k*.014+.034],[0,.110,k*.014+.035],[.024,.100,k*.014+.034]],.0032);
   }else if(o.shoes===4){
    // UGG Tazz platform mule: tan suede clog, braided cream trim, chunky tan platform sole.
    ellipsoid(shoe,m.uggTan,0,.028,.048,.056,.030,.110);ellipsoid(shoe,m.foam,0,.050,.048,.058,.009,.112);
    ellipsoid(shoe,m.uggTan,0,.078,.056,.051,.038,.078);ellipsoid(shoe,m.uggTan,0,.072,-.038,.026,.028,.016);
    const trim=mesh(shoe,ringGeo,m.uggBraid,0,.098,.030,.050,.046,.050);trim.rotation.x=Math.PI*.47;
    for(const side of [-1,1])for(let k=0;k<4;k++)line(shoe,m.suedeGrey,[[side*.050,.090+k*.004,.008-k*.014],[side*.052,.102+k*.004,-.002-k*.014]],.003);
   }else{
    // Adidas running shoe: black mesh upper, three white stripes, white heel counter, thick white midsole.
    ellipsoid(shoe,m.meshBlack,0,.012,.048,.058,.010,.113);ellipsoid(shoe,m.foam,0,.036,.048,.057,.025,.112);
    ellipsoid(shoe,m.meshBlack,0,.070,.040,.054,.048,.100);ellipsoid(shoe,m.heelWhite,0,.074,-.044,.034,.040,.032);
    for(const side of [-1,1])for(let k=0;k<3;k++)line(shoe,m.stripeWhite,[[side*.052,.078,.010+k*.020],[side*.050,.040,.024+k*.018]],.006);
    for(let k=0;k<3;k++)line(shoe,m.meshBlack,[[-.026,.100,k*.014+.034],[0,.108,k*.014+.035],[.026,.098,k*.014+.034]],.0034);
   }
  }else{
   ellipsoid(shoe,m.pink,0,.014,.045,.056,.016,.111);ellipsoid(shoe,o.socks?m.cream:m.skin,0,.032,.041,.049,.022,.105);
   line(shoe,m.pink,[[0,.052,.102],[-.024,.062,.078],[-.046,.035,.045]],.006);line(shoe,m.pink,[[0,.052,.102],[.024,.062,.073],[.046,.035,.044]],.006);
  }
  legs.push(lift(p.children.slice(legStart),si*.074,.839,-.011));
 }
 const pt=[m.denim,m.gray,m.sweat,m.leggings,m.sweatTeal,m.sweatHeather,m.indigo,m.lightDenim][o.pants]||m.denim;surf(p,pt,[[.782,.126,.087,0,-.010],[.811,.147,.101,0,-.002],[.863,.160,.101],[.899,.147,.091],[.928,.128,.084]],0,Math.PI*2,.025);
 if(o.pants<2||o.pants===6||o.pants===7){line(p,m.seam,[[-.108,.893,.067],[0,.89,.087],[.107,.893,.067]],.0018);line(p,m.seam,[[0,.887,.094],[0,.85,.097],[.012,.821,.092]],.0014);}
 if(o.pants===4||o.pants===5){const cord=o.pants===4?m.darkSeam:m.seam;ellipsoid(p,cord,0,.850,.104,.012,.010,.008);for(const si of [-1,1])line(p,cord,[[si*.020,.846,.104],[si*.030,.800,.113],[si*.034,.766,.110]],.0038);}
 return {root:p,trunk,head:h,arms,legs};
}
const fittingFaceCrops:Record<GirlId,[number,number,number,number]>={mia:[.14,.165,.760,.806],adi:[.168,.136,.670,.834],noy:[.115,.098,.750,.852],shaked:[.120,.170,.752,.830]};
function portraitSurface(h:any,im:HTMLImageElement,fitting?:GirlId){
 const tex=canvasTexture(256,256,c=>{
  const sz=Math.min(im.naturalWidth,im.naturalHeight)*.83;
  if(fitting){const [x,y,w,v]=fittingFaceCrops[fitting];c.drawImage(im,im.naturalWidth*x,im.naturalHeight*y,im.naturalWidth*w,im.naturalHeight*v,0,0,256,256);}
  else c.drawImage(im,(im.naturalWidth-sz)*.5,(im.naturalHeight-sz)*.42,sz,sz,0,0,256,256);
  c.globalCompositeOperation='destination-in';c.translate(128,125);c.scale(fitting?.935:.87,1);
  const shade=c.createRadialGradient(0,0,57,0,0,118);shade.addColorStop(0,'#fff');shade.addColorStop(fitting?.77:.64,'#fff');shade.addColorStop(1,'#fff0');c.fillStyle=shade;c.fillRect(-162,-140,324,280);
 });
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:fitting?1:.91,polygonOffset:true,polygonOffsetFactor:-2});
 const xyz:number[]=[],uv:number[]=[],ix:number[]=[];
 for(let j=0;j<=20;j++)for(let i=0;i<=20;i++){
  const xx=(i/20*2-1)*.081, yy=(j/20*2-1)*.099-.004;
  const z=(fitting?.028:.020)+.078*Math.sqrt(Math.max(.07,1-(xx/.108)**2-((yy+.005)/.132)**2));
  xyz.push(xx,yy,z);uv.push(i/20,j/20);
  if(i<20&&j<20){const n=j*21+i;ix.push(n,n+1,n+21,n+1,n+22,n+21);}
 }
 const g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const face=mesh(h,g,m);face.userData.fittedPortrait=!!fitting;
}
const uniform:Outfit={top:2,coat:0,pants:3,socks:1,shoes:1};
function compact(node:any){
 const buckets=new Map<any,any[]>();
 for(const v of node.children){if(v.geometry&&!v.material.transparent){if(!buckets.has(v.material))buckets.set(v.material,[]);buckets.get(v.material)!.push(v);}else if(!v.geometry)compact(v);}
 const normalMatrix=new T.Matrix3(),vec=new T.Vector3();
 for(const [m,all] of buckets){if(all.length<2)continue;const pos:number[]=[],norm:number[]=[],uv:number[]=[],ix:number[]=[];
  for(const obj of all){obj.updateMatrix();normalMatrix.getNormalMatrix(obj.matrix);const g=obj.geometry,at=g.attributes,head=pos.length/3;
   for(let i=0;i<at.position.count;i++){vec.fromBufferAttribute(at.position,i).applyMatrix4(obj.matrix);pos.push(vec.x,vec.y,vec.z);vec.fromBufferAttribute(at.normal,i).applyNormalMatrix(normalMatrix);norm.push(vec.x,vec.y,vec.z);uv.push(at.uv?.getX(i)||0,at.uv?.getY(i)||0);}
   for(let i=0;i<(g.index?.count||at.position.count);i++)ix.push(head+(g.index?.getX(i)??i));
   node.remove(obj);if(g!==ell&&g!==ringGeo)g.dispose();
  }
  const joined=new T.BufferGeometry();joined.setAttribute('position',new T.Float32BufferAttribute(pos,3));joined.setAttribute('normal',new T.Float32BufferAttribute(norm,3));joined.setAttribute('uv',new T.Float32BufferAttribute(uv,2));joined.setIndex(ix);mesh(node,joined,m);
 }
}
export function makeRaceHuman(parent:any,id:GirlId,o:Outfit,police:boolean,im?:HTMLImageElement,hair?:HairLook){
 const root=new T.Group();parent.add(root);const mats=clothingMaterials();
 const human=rebuild({root,mats},id,police?uniform:o,police,im,false,hair);root.scale.setScalar(1.34);compact(root);return {...human,mats};
}
export function moveRaceHuman(b:any,t:number,jump:number,tilt:number,police:boolean,preview:boolean,front=false,crouch=0,stare=0,fall=0,grab=0,limp=0){
 // The stare: she stands square to the camera, arms at her sides, eyes on you, breathing slowly.
 if(stare>0){
  const sway=Math.sin(t*2.4);
  b.root.position.y=0;b.root.scale.set(1.34,1.34,1.34);
  b.trunk.rotation.set(.012,0,0);
  b.head.rotation.y=sway*.055;b.head.rotation.z=.03+sway*.02;
  for(let i=0;i<2;i++){const n=i?1:-1;b.arms[i].rotation.x=-.05+sway*.03;b.arms[i].rotation.z=n*(.085+.012*sway);b.legs[i].rotation.x=0;b.legs[i].rotation.z=0;}
  return;
 }
 const f=t*8.3+(police?2.25:0),v=Math.sin(f);
 // `jump` arrives as height/48; `crouch` is 0..1. Air pose: knees tucked, arms lifted. Duck pose: squashed, tucked in.
 const air=Math.min(1,jump/.5),ground=1-air,sq=1-.30*crouch;
 b.root.position.y=jump+Math.abs(v)*.042*ground;
 b.root.scale.set(1.34*(1+.05*crouch),1.34*sq,1.34*(1+.05*crouch));
 b.trunk.rotation.set(.035+.30*crouch-.15*air,Math.sin(f)*.070*(1-crouch),tilt*.042);
 // A brief over-the-shoulder look and a still, recognizable face near the start.
 const glimpse=preview?-1.68:Math.max(0,1-t/2.9);
 b.head.rotation.y=front?-.08+Math.sin(t*.86)*.10:police?1.71+Math.sin(t*.45)*.18:(preview?glimpse:1.30+glimpse*.40+Math.sin(t*.55)*.15);
 b.head.rotation.z=-v*.027*(1-air)+.10*crouch;
 for(let i=0;i<2;i++){const n=i?1:-1,swing=v*.565*ground;
  b.arms[i].rotation.x=n*v*.61*ground-.14-1.75*air+.18*crouch;b.arms[i].rotation.z=n*(.075+.44*air+.16*crouch);
  b.legs[i].rotation.x=n*swing-.04-.92*air-.42*air*i;b.legs[i].rotation.z=n*.035*air;}
 // Limp: once per stride the bad leg (i=1) drags, the shoulder drops and the whole body dips.
 if(limp>0&&air<.05){
  const hard=Math.max(0,Math.sin(f+.85))*ground*limp;
  b.legs[1].rotation.x=b.legs[1].rotation.x*.34+.20*hard;
  b.legs[1].rotation.z+=.05*hard;
  b.arms[1].rotation.x*=.55;
  b.trunk.rotation.z+=.11*hard;b.trunk.rotation.x+=.05*hard;
  b.root.position.y-=.115*hard;
 }
 // Catching her: the arms reach out in front and the body leans in over the runner.
 if(grab>0&&fall<=0){const g=Math.min(1,grab);const wob=Math.sin(t*7.5)*.04*g;
  b.root.position.y=0;b.root.scale.set(1.34,1.34,1.34);
  b.trunk.rotation.set(.20+.20*g+wob,0,0);b.head.rotation.y=wob*.5;b.head.rotation.z=-.06*g;
  for(let i=0;i<2;i++){const n=i?1:-1;
   b.arms[i].rotation.x=-.55-1.15*g+wob*(i?.6:-.6);b.arms[i].rotation.z=n*(-.02+.26*g);
   b.legs[i].rotation.x=n*(.10+.26*g);b.legs[i].rotation.z=n*.05;}
  return;
 }
 // Stumble: arms fly up and out, knees buckle, the body tips over (the root rotation is applied by the caller).
 if(fall>0){const g=Math.min(1,fall/.55);
  b.root.position.y=.015;b.root.scale.set(1.34,1.34,1.34);
  b.trunk.rotation.set(.12+.20*g,0,.05*g);b.head.rotation.y=.20*g;b.head.rotation.z=-.16*g;
  for(let i=0;i<2;i++){const n=i?1:-1;
   b.arms[i].rotation.x=-.25-1.0*g;b.arms[i].rotation.z=n*(.55+.55*g);
   b.legs[i].rotation.x=n*(.22+.30*g)-.62*g*(1+.35*i);b.legs[i].rotation.z=n*(.05+.10*g);}
 }
}
/** D30: a pedestrian's walk cycle — the same rig as the runner, but slow and easy: a short stride,
 *  the shoulders sway, the head looks around (and at the camera while `greet` waves). Used for the
 *  decorative walkers at the side of the track in "החיפושית המופלאה" and "הישרדות". */
export function strollHuman(b:any,t:number,turn:number,greet:number){
 const f=t*7.2,v=Math.sin(f),g=Math.min(1,greet);
 b.root.scale.set(1.34,1.34,1.34);
 b.root.position.y=Math.abs(v)*.030*(1-.5*g);
 b.trunk.rotation.set(.028,Math.sin(f*.5)*.030,Math.sin(f)*.052+Math.sin(t*1.3)*.020*g);
 b.head.rotation.y=turn*(1-.35*g)+Math.sin(t*.75)*.20*(1-g);
 b.head.rotation.z=Math.sin(f)*.018+.04+Math.sin(t*1.7)*.03*g;
 for(let i=0;i<2;i++){
  const n=i?1:-1,swing=v*.40;
  b.arms[i].rotation.x=n*swing-.10-.10*Math.abs(v)+.05*g;
  b.arms[i].rotation.z=n*(.10+.05*Math.abs(v))+ (i?1:-1)*.30*g;
  if(g>0&&i===1){b.arms[1].rotation.x=-1.15-.22*Math.sin(t*7.5);b.arms[1].rotation.z=-.42-.10*Math.sin(t*7.5);}
  b.legs[i].rotation.x=n*(v*.50)-.03-.10*g;b.legs[i].rotation.z=n*.022;
 }
}
export function disposeRaceHuman(h:any){
 const materials=new Set<any>(Object.values(h.mats));h.root.traverse((n:any)=>{if(n.geometry&&n.geometry!==ell&&n.geometry!==ellLow&&n.geometry!==ringGeo)n.geometry.dispose();if(n.material)materials.add(n.material);});
 for(const m of materials){m.map?.dispose();m.dispose();}h.root.removeFromParent();
}
export function renderWardrobe(out:HTMLCanvasElement,id:GirlId,o:Outfit,angle:boolean,im?:HTMLImageElement,spin=0,hair?:HairLook){
 let s=wardrobeState.get(out);if(s===false)return false;
 try{if(!s){s=setup(out);wardrobeState.set(out,s);}const key=id+'.'+Number(!!im?.naturalWidth)+'.'+Object.values(o).join('.')+'.h'+(hair?.index??-1);if(key!==s.key){rebuild(s,id,o,false,im,true,hair);s.key=key;}if(DEBUG)out.dataset.fittingPhoto=im?.naturalWidth?id:'';
 // `spin` turns the whole figure around its vertical axis (drag / auto-rotate).
 s.root.rotation.y=spin||0;if(DEBUG)out.dataset.spin=(spin||0).toFixed(2);
 const {R,scene,camera}=s;const a=out.width/out.height;camera.left=-a*.98;camera.right=a*.98;camera.top=.98;camera.bottom=-.98;camera.updateProjectionMatrix();camera.position.set(angle?1.39:.025,1.30,3.55);camera.lookAt(0,.865,0);if(s.wPx!==out.width||s.hPx!==out.height){s.wPx=out.width;s.hPx=out.height;R.setSize(out.width,out.height,false);}
 R.render(scene,camera);return true;
 }catch(err){console.warn('Wardrobe 3D unavailable',err);if(s?.R)s.R.dispose();wardrobeState.set(out,false);return false;}
}
export function releaseWardrobe(out:HTMLCanvasElement){const s=wardrobeState.get(out);if(s){const materials=new Set<any>();s.scene.traverse((n:any)=>{if(n.geometry&&n.geometry!==ell&&n.geometry!==ellLow&&n.geometry!==ringGeo&&n.geometry!==deck)n.geometry.dispose();if(n.material)materials.add(n.material);});for(const m of [...materials,...Object.values(s.mats)] as any[]){m.map?.dispose();m.dispose();}s.R.dispose();}wardrobeState.delete(out);}
