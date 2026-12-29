import React,{useEffect,useRef,useState} from 'react';
import {useLocalState} from '@instinct/files';
import {introVideo,introPoster} from './introMedia';

/** The explainer video, on demand only: it never opens by itself (the first run teaches the controls
 *  in the game), and the inlined video is not decoded until the play button is pressed — decoding
 *  ~800 KB of base64 on the page's first paint was a large part of the load. */
export function Intro({replay}:{replay:number}){
 const [seen,write,saved]=useLocalState('pink-sprint.intro.v1',false);
 const [open,setOpen]=useState(false),[started,setStarted]=useState(false),[error,setError]=useState(false),[media,setMedia]=useState<string>();
 const modal=useRef<HTMLDialogElement>(null),video=useRef<HTMLVideoElement>(null),opener=useRef<HTMLElement|null>(null);
 const launch=()=>{opener.current=document.activeElement as HTMLElement|null;setStarted(false);setError(false);setOpen(true);};
 useEffect(()=>{if(replay>0)launch();},[replay]);
 // A browser that cannot show a modal dialog must still be able to show the explainer: fall back to
 // the plain `open` attribute instead of letting showModal() throw into the page.
 useEffect(()=>{const box=modal.current;if(!box)return;
  if(open&&!box.open){try{box.showModal();}catch{try{box.setAttribute('open','');}catch{/* no dialog support at all */}}}
  if(!open&&box.open){try{box.close();}catch{try{box.removeAttribute('open');}catch{/* ignore */}}}
 },[open]);
 // The decoded Blob URL lives exactly as long as the dialog is open.
 useEffect(()=>{if(open)return;if(media){URL.revokeObjectURL(media);setMedia(undefined);}setStarted(false);setError(false);},[open,media]);
 /** Decode the inlined video into a local Blob. A decode failure (no atob, corrupt data) is a message
  *  in the dialog, never a page error. */
 const decode=()=>{
  try{
   const binary=atob(introVideo.slice(introVideo.indexOf(',')+1)),bytes=new Uint8Array(binary.length);
   for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
   return URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
  }catch{return '';}
 };
 const start=()=>{const el=video.current;if(!el)return;el.muted=false;setError(false);void el.play().then(()=>setStarted(true)).catch(()=>setError(true));};
 const play=()=>{
  setError(false);
  let url=media;
  if(!url){
   url=decode();if(!url){setError(true);return;}
   // The src is set on the element right here, synchronously inside the click handler, and play()
   // is called in the same tick: iOS Safari only allows a video to start WITH SOUND while the user
   // gesture is still live. Setting the src on the next render (a state update) loses the gesture
   // and the clip opens silent or refuses to start.
   const el=video.current;
   if(el)el.src=url;
   setMedia(url);   // the state stays in sync so the cleanup still revokes this Blob URL on close
  }
  start();
 };
 const dismiss=()=>{video.current?.pause();if(!seen&&saved.ready)write(true);setOpen(false);setStarted(false);requestAnimationFrame(()=>{if(opener.current?.matches('button'))opener.current.focus({preventScroll:true});else document.querySelector<HTMLButtonElement>('.ps-launch button')?.focus({preventScroll:true});});};
 return <dialog ref={modal} className="ps-intro" aria-labelledby="ps-intro-title" onCancel={e=>{e.preventDefault();dismiss();}}>
  {open&&<><div className="ps-intro-head"><div><p>✦ ברוכות וברוכים הבאים</p><h2 id="ps-intro-title">איך משחקים</h2></div><button type="button" aria-label="סגירת סרטון ההסבר" onClick={dismiss}>×</button></div>
  <div className="ps-intro-screen"><video ref={video} playsInline preload="metadata" controls={started} poster={introPoster} aria-label="סרטון ההסבר של שמוליק עם כתוביות בעברית" onEnded={dismiss} onError={()=>setError(true)}/></div>
  <ul className="ps-intro-hints" aria-hidden="true"><li><span>↔</span>החלקה = החלפת מסלול</li><li><span>↑</span>למעלה = קפיצה</li><li><span>↓</span>למטה = התכופפות</li></ul>
  <div className="ps-intro-actions">{!started&&<button className="ps-primary" type="button" onClick={play}>▶ להפעלה עם קול</button>}<button className="ps-secondary" type="button" onClick={dismiss}>{started?'להמשיך למשחק':'דלגו למשחק'}</button></div>
  {error&&<p className="ps-intro-warning" role="status">הסרטון לא הופעל. נסו ללחוץ שוב, או דלגו למשחק.</p>}</>}
 </dialog>;
}
