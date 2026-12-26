/** Graphics quality tiers (the graphics-upgrade plan, step 1).
 *
 *  One place that decides how much the 3D stage may spend on this device: the resolution cap
 *  (renderScale), whether the sun casts real shadows, whether the hero surfaces get the expensive
 *  physical material, whether additive glow sprites are drawn, and the optional half-res bloom.
 *
 *  The default is the device class, and it can be overridden for a run without a rebuild:
 *    - `?q=low|mid|high` in the page address, or
 *    - `localStorage['pink-sprint.quality.v1'] = 'low'|'mid'|'high'` (the settings/debug knob), or
 *    - `window.__psQuality = 'low'` before the bundle loads (the test seam), or
 *    - `window.__psBloom = true|false` for the bloom knob alone.
 *  `?q=auto` / an empty value goes back to the device class.
 */
export type Tier='high'|'mid'|'low';
export type Quality={
 /** Which tier is in force (after the override). */
 tier:Tier;
 /** DPR cap for the drawing buffers: min(devicePixelRatio, dprCap). */
 dprCap:number;
 /** Hard ceiling on one drawing buffer, in pixels — a 4K tablet must not allocate 20 M of them. */
 maxPixels:number;
 /** Does the sun cast a real shadow map? */
 shadows:boolean;
 /** Shadow map size (square). */
 shadowSize:number;
 /** MeshPhysicalMaterial (clearcoat) on the hero glossy surfaces, instead of MeshStandardMaterial. */
 physical:boolean;
 /** Additive glow sprites on coins, power-ups, headlights and neon. */
 glow:boolean;
 /** The optional thresholded half-res bloom behind the bloom knob (off by default). */
 bloom:boolean;
 /** Anisotropic filtering for the world textures (the track and walls at a grazing angle). */
 anisotropy:number;
};
const TIERS:Record<Tier,Quality>={
 high:{tier:'high',dprCap:2,maxPixels:5.0e6,shadows:true,shadowSize:1024,physical:true,glow:true,bloom:false,anisotropy:8},
 mid:{tier:'mid',dprCap:1.5,maxPixels:2.6e6,shadows:true,shadowSize:512,physical:true,glow:true,bloom:false,anisotropy:4},
 low:{tier:'low',dprCap:1,maxPixels:1.2e6,shadows:false,shadowSize:512,physical:false,glow:false,bloom:false,anisotropy:2}
};
const KEY='pink-sprint.quality.v1';
const clean=(v:any):Tier|null=>v==='high'||v==='mid'||v==='low'?v:null;
function stored():Tier|null{try{return clean(localStorage.getItem(KEY));}catch{return null;}}
function fromUrl():Tier|null{try{return clean(new URLSearchParams(location.search).get('q'));}catch{return null;}}
/** The device class. Read only what is reliable: `deviceMemory` (GB, coarse) and the phone flag.
 *  `hardwareConcurrency` is only trusted on a phone, because a small CI/VM box can report 2 cores
 *  while being a perfectly capable desktop. */
export function deviceTier():Tier{
 const n:any=typeof navigator!=='undefined'?navigator:{};
 const mem=typeof n.deviceMemory==='number'?n.deviceMemory:0;
 const cores=typeof n.hardwareConcurrency==='number'?n.hardwareConcurrency:0;
 const phone=/Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent||'');
 if(mem&&mem<=2)return 'low';
 if(phone&&cores&&cores<=2)return 'low';
 if(mem&&mem<=4)return 'mid';
 if(phone&&cores&&cores<=4)return 'mid';
 return 'high';
}
/** The tier an override asks for, or null when none does. */
export function tierOverride():Tier|null{
 if(typeof window==='undefined')return null;
 return clean((window as any).__psQuality)||fromUrl()||stored();
}
export function activeTier():Tier{return tierOverride()||deviceTier();}
/** The bloom knob on its own: `?bloom=1|0`, `localStorage['…quality.v1.bloom']`, or `window.__psBloom`. */
export function bloomKnob():boolean|undefined{
 if(typeof window==='undefined')return undefined;
 const live=(window as any).__psBloom;
 if(live!==undefined&&live!==null)return !!(live===true||live==='1'||live===1);
 try{const u=new URLSearchParams(location.search).get('bloom');if(u==='1'||u==='on')return true;if(u==='0'||u==='off')return false;}catch{/* no location */}
 try{const s=localStorage.getItem(KEY+'.bloom');if(s==='1')return true;if(s==='0')return false;}catch{/* no storage */}
 return undefined;
}
export function quality():Quality{
 const q={...TIERS[activeTier()]};
 const b=bloomKnob();
 if(b!==undefined)q.bloom=b;
 return q;
}
/** The drawing-buffer size for a canvas shown at `cssW`×`cssH` CSS pixels, under the tier's DPR cap
 *  and pixel ceiling. This is the single rule the 2D and 3D canvases both follow, so a big desktop
 *  screen gets one device pixel per device pixel instead of a stretched 448×936 store. */
export function bufferSize(cssW:number,cssH:number,dpr:number,q:Quality):[number,number]{
 const scale=Math.min(Math.max(1,dpr||1),q.dprCap);
 let w=Math.max(1,Math.round(cssW*scale)),h=Math.max(1,Math.round(cssH*scale));
 const px=w*h;
 if(q.maxPixels>0&&px>q.maxPixels){const k=Math.sqrt(q.maxPixels/px);w=Math.max(1,Math.floor(w*k));h=Math.max(1,Math.floor(h*k));}
 return [w,h];
}
