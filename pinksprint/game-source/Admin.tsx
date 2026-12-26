import {ADMIN_PHOTO} from './adminPhoto';
import React,{useEffect,useRef,useState} from 'react';
import {girls,hairTraits,getGirl,garmentsWith,type GirlId,type Profile} from './data';
import {mergeRecords,removeRecord,editRecord,setRecord,dateKey,dateLabel,NAME_MAX,type ScoreRecord} from './records';
import {scoresConfig,sharedConfigured,fetchRemoteScores,editRemoteScores} from './scores';

/** The admin code is not in this repo and not in the source. build.mjs inlines a stretched digest of
 *  the code it was given at build time (PS_ADMIN_CODE, or a gitignored game-source/adminCode.local);
 *  a build without one gets '0', which no input can match, so the public build has no reachable
 *  panel. The digest is salted and stretched (ADMIN_ROUNDS rounds) so the code cannot be read out of
 *  the bundle, and working through the code space by hand costs minutes per guess. */
declare const __PS_ADMIN_DIGEST__: string;
declare const __PS_ADMIN_PHOTO_URL__: string;
const ADMIN_DIGEST=typeof __PS_ADMIN_DIGEST__==='string'?__PS_ADMIN_DIGEST__:'0';
/** Where the build put the owner's portrait next to index.html ('' when it ships none, like the public
 *  build). The page never inlines it: the admin panel asks for the file only when it is opened, and so
 *  do the admin-mode close-ups in a run (App.tsx), which fall back to this file when no portrait was
 *  inlined. */
export const PHOTO_URL=typeof __PS_ADMIN_PHOTO_URL__==='string'?__PS_ADMIN_PHOTO_URL__:'';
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

/** The leaderboard editor inside the admin panel. A player's run can only add its own row; here the
 *  admin can repair the shared table by hand — delete a row, fix a name, fix a distance, or add one.
 *  Every change goes through the same scores.ts shared-basket write as a save (read, merge, POST), and the
 *  device's copy is updated with the result so a deleted row cannot come back on the next load. */
export function AdminRecords({records,onRecords}:{records:ScoreRecord[];onRecords:(list:ScoreRecord[])=>void}){
 const cfg=scoresConfig(),shared=sharedConfigured(cfg);
 const [busy,setBusy]=useState(false),[note,setNote]=useState('');
 const [edit,setEdit]=useState<{name:string;date:string;nameV:string;distV:string}|null>(null);
 const [del,setDel]=useState<{name:string;date:string;distance:number}|null>(null);
 const [addName,setAddName]=useState(''),[addDist,setAddDist]=useState(''),[addDate,setAddDate]=useState(dateKey());
 const rows=records;
 /** A typed distance in metres. An empty or blank field is not 0 m: Number('') is 0, which would
  *  quietly write a 0 m record. Blank (or anything that is not a positive whole number) is refused. */
 const parseDistance=(raw:string)=>{
  const text=raw.trim();if(!text)return NaN;
  const n=Number(text);return Number.isFinite(n)&&n>0?Math.floor(n):NaN;
 };
 // One write path for all four actions: the mutation is applied to the freshest shared board, the
 // POST replaces the basket, and the device's list becomes the same list.
 const apply=async(mutate:(list:ScoreRecord[])=>ScoreRecord[],done:string)=>{
  if(busy)return false;
  setBusy(true);setNote('');
  if(!shared){
   onRecords(mutate(rows));
   setBusy(false);setNote(`${done} — במכשיר הזה בלבד (אין גישה לטבלה המשותפת).`);
   return true;
  }
  const res=await editRemoteScores(mutate,rows,cfg).catch(()=>null);
  setBusy(false);
  if(res&&res.ok){onRecords(res.records);setNote(`${done} — הטבלה המשותפת והמכשיר מעודכנים.`);return true;}
  setNote('העדכון לא נשמר: הטבלה המשותפת לא זמינה כרגע. נסי שוב.');
  return false;
 };
 const saveEdit=async()=>{
  if(!edit)return;
  const name=edit.nameV.replace(/\s+/g,' ').trim().slice(0,NAME_MAX),distance=parseDistance(edit.distV);
  if(!name){setNote('צריך שם כדי לשמור את השורה.');return;}
  if(!Number.isFinite(distance)){setNote('המרחק חייב להיות מספר חיובי במטרים.');return;}
  if(await apply(l=>editRecord(l,edit.name,edit.date,{name,distance}),`השורה עודכנה ל־${name}, ${distance} מ׳`))setEdit(null);
 };
 const doDelete=async()=>{
  if(!del)return;
  if(await apply(l=>removeRecord(l,del.name,del.date),`השורה של ${del.name} (${del.distance} מ׳) נמחקה`))setDel(null);
 };
 const doAdd=async()=>{
  const name=addName.replace(/\s+/g,' ').trim().slice(0,NAME_MAX),distance=parseDistance(addDist),date=addDate||dateKey();
  if(!name){setNote('צריך שם כדי להוסיף שיא.');return;}
  if(!Number.isFinite(distance)){setNote('המרחק חייב להיות מספר חיובי במטרים.');return;}
  if(await apply(l=>setRecord(l,name,distance,date),`השיא של ${name} (${distance} מ׳) נוסף`)){setAddName('');setAddDist('');}
 };
 const refresh=async()=>{
  if(busy)return;setBusy(true);setNote('');
  const res=await fetchRemoteScores(cfg).catch(()=>null);
  setBusy(false);
  if(res&&res.ok){onRecords(mergeRecords(records,res.records));setNote('הטבלה נטענה מחדש מהטבלה המשותפת.');return;}
  setNote('לא הצלחתי לקרוא את הטבלה המשותפת כרגע.');
 };
 return <section className="ps-admin-sec ps-admin-recs-sec" aria-label="עריכת שיאים" data-panel="records">
  <h3>שיאים בטבלה</h3>
  <p className="ps-admin-note">{shared
   ? 'כאן עורכים את הטבלה המשותפת עצמה: מחיקה, שם, מרחק או שיא ידני. כל שינוי נכתב ישר לטבלה המשותפת.'
   : 'אין גישה לטבלה המשותפת בגרסה הזאת — שינויים יישמרו במכשיר הזה בלבד.'}</p>
  <div className="ps-admin-row">
   <button type="button" className="ps-secondary" data-val="rec-refresh" disabled={busy||!shared} onClick={()=>void refresh()}>רענון מהטבלה</button>
   <span className="ps-admin-note" data-val="rec-count">{rows.length} שורות</span>
  </div>
  <div className="ps-admin-recs" data-recs-open="1">
   {rows.length?rows.map(r=>{
    const key=r.name+'|'+r.date,editing=edit&&edit.name===r.name&&edit.date===r.date;
    const cut=del&&del.name===r.name&&del.date===r.date;
    return <div className="ps-admin-rec" key={key} data-name={r.name} data-distance={r.distance} data-date={r.date}>
     {editing
      ?<div className="ps-admin-rec-edit">
        <div className="ps-admin-row">
         <input className="ps-admin-rec-in" data-val="rec-edit-name" aria-label="שם חדש" type="text" maxLength={NAME_MAX} placeholder="שם"
           value={edit.nameV} onChange={e=>setEdit(x=>x&&{...x,nameV:e.target.value})} disabled={busy}/>
         <input className="ps-admin-rec-in ps-admin-rec-num" data-val="rec-edit-dist" aria-label="מרחק חדש במטרים" type="number" min={0} step={1} placeholder="מרחק"
           value={edit.distV} onChange={e=>setEdit(x=>x&&{...x,distV:e.target.value.replace(/[^\d]/g,'')})} disabled={busy}/>
        </div>
        <div className="ps-admin-row">
         <button type="button" className="ps-primary" data-val="rec-edit-save" disabled={busy} onClick={()=>void saveEdit()}>שמירת השורה</button>
         <button type="button" className="ps-secondary" data-val="rec-edit-cancel" disabled={busy} onClick={()=>{setEdit(null);setNote('');}}>ביטול</button>
        </div>
       </div>
      :cut
       ?<div className="ps-admin-rec-cut">
         <span className="ps-admin-rec-what">למחוק את {r.name} ({r.distance.toLocaleString('he-IL')} מ׳, {dateLabel(r.date)})?</span>
         <div className="ps-admin-row">
          <button type="button" className="ps-primary" data-val="rec-del-confirm" disabled={busy} onClick={()=>void doDelete()}>מחיקה</button>
          <button type="button" className="ps-secondary" data-val="rec-del-cancel" disabled={busy} onClick={()=>{setDel(null);setNote('');}}>ביטול</button>
         </div>
        </div>
       :<>
         <span className="ps-admin-rec-what">
          <b>{r.name}</b>
          <small data-val="rec-dist">{r.distance.toLocaleString('he-IL')} מ׳</small>
          <small className="ps-admin-rec-date" data-val="rec-date">{dateLabel(r.date)}</small>
         </span>
         <div className="ps-admin-row">
          <button type="button" className="ps-secondary" data-act="edit" disabled={busy} onClick={()=>{setDel(null);setNote('');setEdit({name:r.name,date:r.date,nameV:r.name,distV:String(r.distance)});}}>עריכה</button>
          <button type="button" className="ps-secondary ps-admin-rec-del" data-act="del" disabled={busy} onClick={()=>{setEdit(null);setNote('');setDel({name:r.name,date:r.date,distance:r.distance});}}>מחיקה</button>
         </div>
        </>}
    </div>;
   }):<p className="ps-admin-note" data-val="rec-empty">אין שיאים בטבלה.</p>}
  </div>
  <div className="ps-admin-rec-add" data-val="rec-add-form">
   <h4>הוספת שיא ידנית</h4>
   <div className="ps-admin-row">
    <input className="ps-admin-rec-in" data-val="rec-add-name" aria-label="שם" type="text" maxLength={NAME_MAX} placeholder="שם"
      value={addName} onChange={e=>setAddName(e.target.value)} disabled={busy}/>
    <input className="ps-admin-rec-in ps-admin-rec-num" data-val="rec-add-dist" aria-label="מרחק במטרים" type="number" min={0} step={1} placeholder="מרחק"
      value={addDist} onChange={e=>setAddDist(e.target.value.replace(/[^\d]/g,''))} disabled={busy}/>
   </div>
   <div className="ps-admin-row">
    <input className="ps-admin-rec-in" data-val="rec-add-date" aria-label="תאריך" type="date" value={addDate}
      onChange={e=>setAddDate(e.target.value)} disabled={busy}/>
    <button type="button" className="ps-primary" data-val="rec-add" disabled={busy} onClick={()=>void doAdd()}>הוספת שיא</button>
   </div>
  </div>
  <p className="ps-admin-note" data-val="admin-rec-note" role="status">{note}</p>
 </section>;
}

/** The hidden admin panel: every character with its lock state, price and hair trait, a coin editor
 *  that writes straight to the saved profile, an unlock-all button, and — only here — the owner's
 *  private reference photo, loaded when the panel opens and never as part of the normal game. */
export function Admin({profile,write,records,onRecords,onAdminChange,onClose}:{profile:Profile;write:(next:Profile|((p:Profile)=>Profile))=>void;records:ScoreRecord[];onRecords:(list:ScoreRecord[])=>void;onAdminChange?:(on:boolean)=>void;onClose:()=>void}){
 const [coins,setCoins]=useState(String(profile.coins));
 const [said,setSaid]=useState('');
 const [pane,setPane]=useState<'panel'|'records'>('panel');
 const [photo,setPhoto]=useState<string|null>(null),[photoErr,setPhotoErr]=useState('');
 const [preview,setPreview]=useState<GirlId>(profile.runner);
 const [admin,setAdminState]=useState(adminOn());
 useEffect(()=>{let live=true,url='';
  if(ADMIN_PHOTO){setPhoto(ADMIN_PHOTO);return;}
  // No portrait was inlined (the public build ships none), so look for the sibling file the build
  // copies next to index.html — and say straight away when this build simply has no portrait.
  if(!PHOTO_URL){setPhotoErr('התמונה הפרטית אינה זמינה בגרסה הזאת');return;}
  fetch(PHOTO_URL).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.blob();})
   .then(b=>{if(!live)return;url=URL.createObjectURL(b);setPhoto(url);})
   .catch(()=>{if(live)setPhotoErr('התמונה הפרטית אינה זמינה בגרסה הזאת');});
  // Leaving the panel frees the Blob URL: the portrait is fetched again the next time it is opened.
  return()=>{live=false;if(url)URL.revokeObjectURL(url);};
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
   <nav className="ps-admin-tabs" aria-label="לשוניות הניהול">
    <button type="button" data-pane="panel" aria-pressed={pane==='panel'} onClick={()=>{setPane('panel');setSaid('');}}>ניהול</button>
    <button type="button" data-pane="records" aria-pressed={pane==='records'} onClick={()=>{setPane('records');setSaid('');}}>♛ שיאים</button>
   </nav>
   {pane==='panel'&&<>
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
      ?<button type="button" className="ps-secondary" data-val="admin-off" onClick={()=>{setAdmin(false);setAdminState(false);onAdminChange?.(false);setSaid('מצב ניהול כבוי');}}>כיבוי מצב ניהול</button>
      :<button type="button" className="ps-primary" data-val="admin-on" onClick={()=>{setAdmin(true);setAdminState(true);onAdminChange?.(true);setSaid('מצב ניהול פעיל');}}>הפעלת מצב ניהול</button>}
    </div>
    <p className="ps-admin-note">מצב ניהול עכשיו: <b data-val="admin-mode">{admin?'פעיל':'כבוי'}</b></p>
   </section>
   </>}
   {pane==='records'&&<AdminRecords records={records} onRecords={onRecords}/>}
   {said?<p className="ps-admin-said" role="status">{said}</p>:null}
  </div>
 </div>;
}
