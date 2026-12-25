import {ADMIN_PHOTO} from './adminPhoto';
import React,{useEffect,useRef,useState} from 'react';
import {girls,hairTraits,getGirl,garmentsWith,type GirlId,type Profile} from './data';

/** The admin code is not in this repo and not in the source. build.mjs inlines a stretched digest of
 *  the code it was given at build time (PS_ADMIN_CODE, or a gitignored game-source/adminCode.local);
 *  a build without one gets '0', which no input can match, so the public build has no reachable
 *  panel. The digest is salted and stretched (ADMIN_ROUNDS rounds) so the code cannot be read out of
 *  the bundle, and working through the code space by hand costs minutes per guess. */
declare const __PS_ADMIN_DIGEST__: string;
declare const __PS_ADMIN_PHOTO_URL__: string;
const ADMIN_DIGEST=typeof __PS_ADMIN_DIGEST__==='string'?__PS_ADMIN_DIGEST__:'0';
/** Where the build put the owner's portrait next to index.html ('' when it ships none, like the public
 *  build). The page never inlines it: the admin panel asks for the file only when it is opened. */
const PHOTO_URL=typeof __PS_ADMIN_PHOTO_URL__==='string'?__PS_ADMIN_PHOTO_URL__:'';
/** Is the panel reachable in this build at all? */
export const adminEnabled=ADMIN_DIGEST!==''&&ADMIN_DIGEST!=='0';
const ADMIN_ROUNDS=48000;
/** The same stretch build.mjs runs on the code it was given. */
export function adminDigest(code:string){
 let h=0x811c9dc5>>>0;const s='ps-admin::'+code;
 for(let r=0;r<ADMIN_ROUNDS;r++)for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;h=((h<<7)|(h>>>25))>>>0;}
 return h.toString(16).padStart(8,'0');
}
/** Admin mode: once the admin code has been entered, the run's policewoman close-ups show the owner's
 *  real portrait instead of the drawn one. The flag lives on this device only (localStorage). */
const ADMIN_KEY='ps_admin_v1';
export const adminOn=()=>{try{return localStorage.getItem(ADMIN_KEY)==='1';}catch{return false;}};
export const setAdmin=(on:boolean)=>{try{on?localStorage.setItem(ADMIN_KEY,'1'):localStorage.removeItem(ADMIN_KEY);}catch{/* ignore */}};

/** The little code prompt that stands in front of the admin panel (4 digits, same style as the gate). */
export function AdminCode({onOk,onCancel}:{onOk:()=>void;onCancel:()=>void}){
 const [buf,setBuf]=useState(''),[err,setErr]=useState(''),[shake,setShake]=useState(false);
 const ref=useRef<HTMLInputElement>(null);
 useEffect(()=>{ref.current?.focus();},[]);
 const submit=()=>{
  if(adminEnabled&&adminDigest(buf)===ADMIN_DIGEST){setAdmin(true);onOk();return;}
  setErr(adminEnabled?'קוד שגוי':'ניהול אינו זמין בגרסה הזאת');setShake(true);setBuf('');
  setTimeout(()=>setShake(false),380);
 };
 return <div className="ps-admin-gate" role="dialog" aria-label="קוד ניהול">
  <div className={'ps-admin-card'+(shake?' ps-admin-shake':'')}>
   <h2>ניהול</h2>
   <p>הזיני קוד ניהול</p>
   <input ref={ref} className="ps-admin-code" type="password" inputMode="numeric" autoComplete="off"
     aria-label="קוד ניהול" value={buf} onChange={e=>{setBuf(e.target.value.replace(/\D/g,'').slice(0,8));setErr('');}}
     onKeyDown={e=>{if(e.key==='Enter')submit();}}/>
   <div className="ps-admin-row">
    <button type="button" className="ps-primary" onClick={submit}>כניסה</button>
    <button type="button" className="ps-secondary" onClick={onCancel}>ביטול</button>
   </div>
   <p className="ps-admin-err" role="status">{err}</p>
  </div>
 </div>;
}

/** The hidden admin panel: every character with its lock state, price and hair trait, a coin editor
 *  that writes straight to the saved profile, an unlock-all button, and — only here — the owner's
 *  private reference photo, loaded when the panel opens and never as part of the normal game. */
export function Admin({profile,write,onClose}:{profile:Profile;write:(next:Profile|((p:Profile)=>Profile))=>void;onClose:()=>void}){
 const [coins,setCoins]=useState(String(profile.coins));
 const [said,setSaid]=useState('');
 const [photo,setPhoto]=useState<string|null>(null),[photoErr,setPhotoErr]=useState('');
 const [preview,setPreview]=useState<GirlId>(profile.runner);
 const [admin,setAdminState]=useState(adminOn());
 useEffect(()=>{let live=true;
  if(ADMIN_PHOTO){setPhoto(ADMIN_PHOTO);return;}
  // No portrait was inlined (the public build ships none), so look for the sibling file the build
  // copies next to index.html — and say straight away when this build simply has no portrait.
  if(!PHOTO_URL){setPhotoErr('התמונה הפרטית אינה זמינה בגרסה הזאת');return;}
  fetch(PHOTO_URL).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.blob();})
   .then(b=>{if(live)setPhoto(URL.createObjectURL(b));})
   .catch(()=>{if(live)setPhotoErr('התמונה הפרטית אינה זמינה בגרסה הזאת');});
  return()=>{live=false;};
 },[]);
 useEffect(()=>{setCoins(String(profile.coins));},[profile.coins]);
 const setBank=()=>{
  const n=Math.max(0,Math.floor(Number(coins)||0));
  write(p=>({...p,coins:n}));setCoins(String(n));setSaid(`הבנק עודכן ל־${n} מטבעות`);
 };
 // Opening every girl must hand over the clothes each of them arrives in, the same way unlock() does.
 const unlockAll=()=>{const ids=girls.map(g=>g.id);write(p=>({...p,garments:garmentsWith(p,ids),owned:ids}));setSaid('כל הדמויות פתוחות');};
 const girl=getGirl(preview);
 return <div className="ps-admin" role="dialog" aria-label="פאנל ניהול" data-admin="open">
  <div className="ps-admin-body">
   <header className="ps-admin-head">
    <div><h2>פאנל ניהול</h2><p>נגיעה בכפתור הסגירה חוזרת למשחק</p></div>
    <button type="button" className="ps-admin-x" aria-label="סגירה" onClick={onClose}>✕</button>
   </header>
   <section className="ps-admin-sec" aria-label="בנק מטבעות">
    <h3>בנק מטבעות</h3>
    <div className="ps-admin-row">
     <input className="ps-admin-num" type="number" min={0} step={10} inputMode="numeric" aria-label="מספר מטבעות"
       value={coins} onChange={e=>setCoins(e.target.value.replace(/[^\d]/g,''))}/>
     <button type="button" className="ps-primary" onClick={setBank}>החילי</button>
    </div>
    <div className="ps-admin-quick">
     {[0,500,1000,5000,50000].map(v=><button type="button" key={v} onClick={()=>setCoins(String(v))}>{v.toLocaleString('he-IL')}</button>)}
    </div>
    <p className="ps-admin-note">בבנק עכשיו: <b data-val="admin-bank">{profile.coins.toLocaleString('he-IL')}</b> מטבעות</p>
   </section>
   <section className="ps-admin-sec" aria-label="פתיחת כל הדמויות">
    <h3>דמויות</h3>
    <div className="ps-admin-chars">
     {girls.map(g=>{const owned=profile.owned.includes(g.id),t=hairTraits[g.id];
      return <button type="button" key={g.id} className={'ps-admin-char'+(g.id===preview?' ps-admin-picked':'')}
        data-girl={g.id} data-owned={owned?'1':'0'} aria-pressed={g.id===preview} onClick={()=>setPreview(g.id)}>
        <img src={g.photo} alt=""/>
        <span><b>{g.name}</b><small data-val="price">{g.price?g.price.toLocaleString('he-IL'):'חינם'}</small>
        <small data-val="hair">{t.label}</small>
        <em className={owned?'ps-admin-open':'ps-admin-locked'}>{owned?'פתוחה':'נעולה'}</em></span>
       </button>;})}
    </div>
    <div className="ps-admin-preview" aria-label={'תצוגה מקדימה של '+girl.name}>
     <img src={girl.photo} alt={girl.name}/>
     <div><b>{girl.name}</b>
      <small>מזהה: {girl.id}</small>
      <small>שיער: {hairTraits[girl.id].label}</small>
      <small>מחיר: {girl.price?`${girl.price.toLocaleString('he-IL')} מטבעות`:'חינם'} · {profile.owned.includes(girl.id)?'פתוחה':'נעולה'}</small>
     </div>
    </div>
    <div className="ps-admin-row">
     <button type="button" className="ps-primary" onClick={unlockAll}>לפתוח את כולן</button>
    </div>
   </section>
   <section className="ps-admin-sec ps-admin-ref" aria-label="תמונת מקור פרטית">
    <h3>תמונת מקור פרטית</h3>
    {photo?<img className="ps-admin-photo" src={photo} alt="תמונת מקור פרטית"/>:null}
    {!photo&&!photoErr?<p className="ps-admin-note">טוענת…</p>:null}
    {photoErr?<p className="ps-admin-note">{photoErr}</p>:null}
    <p className="ps-admin-note">התמונה נטענת רק בפאנל הזה ואינה נטענת במשחק עצמו.</p>
   </section>
   <section className="ps-admin-sec" aria-label="מצב ניהול">
    <h3>מצב ניהול</h3>
    <p className="ps-admin-note">במצב ניהול השוטרת בתקריב הפתיחה ובסיום הריצה מוצגת עם התמונה האמיתית במקום הציור.</p>
    <div className="ps-admin-row">
     {admin
      ?<button type="button" className="ps-secondary" data-val="admin-off" onClick={()=>{setAdmin(false);setAdminState(false);setSaid('מצב ניהול כבוי');}}>כיבוי מצב ניהול</button>
      :<button type="button" className="ps-primary" data-val="admin-on" onClick={()=>{setAdmin(true);setAdminState(true);setSaid('מצב ניהול פעיל');}}>הפעלת מצב ניהול</button>}
    </div>
    <p className="ps-admin-note">מצב ניהול עכשיו: <b data-val="admin-mode">{admin?'פעיל':'כבוי'}</b></p>
   </section>
   {said?<p className="ps-admin-said" role="status">{said}</p>:null}
  </div>
 </div>;
}
