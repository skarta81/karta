import React,{useEffect,useMemo,useRef,useState} from 'react';
import {girls,hairTraits,getGirl,type GirlId,type Profile} from './data';

/** djb2 hash — the same check the entry gate uses, so no plain code sits in the bundle. */
function djb2(s:string){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h;}
const ADMIN_HASH=0; // access code hash removed from the public repo               // djb2 of the admin access code (the code itself is not stored)

/** The little code prompt that stands in front of the admin panel (4 digits, same style as the gate). */
export function AdminCode({onOk,onCancel}:{onOk:()=>void;onCancel:()=>void}){
 const [buf,setBuf]=useState(''),[err,setErr]=useState(''),[shake,setShake]=useState(false);
 const ref=useRef<HTMLInputElement>(null);
 useEffect(()=>{ref.current?.focus();},[]);
 const submit=()=>{
  if(djb2(buf)===ADMIN_HASH){onOk();return;}
  setErr('קוד שגוי');setShake(true);setBuf('');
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
 *  private reference photo, fetched when the panel opens and never as part of the normal game. */
export function Admin({profile,write,onClose}:{profile:Profile;write:(next:Profile|((p:Profile)=>Profile))=>void;onClose:()=>void}){
 const [coins,setCoins]=useState(String(profile.coins));
 const [said,setSaid]=useState('');
 const [photo,setPhoto]=useState<string|null>(null),[photoErr,setPhotoErr]=useState('');
 const [preview,setPreview]=useState<GirlId>(profile.runner);
 useEffect(()=>{
  let alive=true,url='';
  fetch('policewoman.jpg',{cache:'no-store'}).then(r=>r.ok?r.blob():Promise.reject(new Error('missing')))
   .then(b=>{if(!alive)return;url=URL.createObjectURL(b);setPhoto(url);})
   .catch(()=>{if(alive)setPhotoErr('התמונה הפרטית לא נמצאה');});
  return ()=>{alive=false;if(url)URL.revokeObjectURL(url);};
 },[]);
 useEffect(()=>{setCoins(String(profile.coins));},[profile.coins]);
 const shine=useMemo(()=>({card:{animation:'ps-admin-in .26s ease-out'}}),[]);
 const setBank=()=>{
  const n=Math.max(0,Math.floor(Number(coins)||0));
  write(p=>({...p,coins:n}));setCoins(String(n));setSaid(`הבנק עודכן ל־${n} מטבעות`);
 };
 const unlockAll=()=>{write(p=>({...p,owned:girls.map(g=>g.id)}));setSaid('כל הדמויות פתוחות');};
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
   {said?<p className="ps-admin-said" role="status">{said}</p>:null}
  </div>
 </div>;
}
