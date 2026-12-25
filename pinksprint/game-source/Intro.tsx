import React,{useEffect,useRef,useState} from 'react';
import {useLocalState} from '@instinct/files';
import {introVideo,introPoster} from './introMedia';

export function Intro({replay}:{replay:number}){
 const [seen,write,saved]=useLocalState('pink-sprint.intro.v1',false);
 const [open,setOpen]=useState(false),[started,setStarted]=useState(false),[error,setError]=useState(false),[media,setMedia]=useState<string>();
 const autoChecked=useRef(false),modal=useRef<HTMLDialogElement>(null),video=useRef<HTMLVideoElement>(null),opener=useRef<HTMLElement|null>(null);
 const launch=()=>{opener.current=document.activeElement as HTMLElement|null;setStarted(false);setError(false);setOpen(true);};
 useEffect(()=>{if(!saved.ready||autoChecked.current)return;autoChecked.current=true;if(!seen)launch();},[saved.ready,seen]);
 useEffect(()=>{if(replay>0)launch();},[replay]);
 useEffect(()=>{const box=modal.current;if(!box)return;if(open&&!box.open)box.showModal();if(!open&&box.open)box.close();},[open]);
 useEffect(()=>{if(!open)return;
  // A local media Blob is supported by the playback policy without a network asset or share link.
  const binary=atob(introVideo.slice(introVideo.indexOf(',')+1)),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));setMedia(url);
  return()=>{URL.revokeObjectURL(url);setMedia(undefined);};
 },[open]);
 const dismiss=()=>{video.current?.pause();if(!seen&&saved.ready)write(true);setOpen(false);setStarted(false);requestAnimationFrame(()=>{if(opener.current?.matches('button'))opener.current.focus({preventScroll:true});else document.querySelector<HTMLButtonElement>('.ps-launch button')?.focus({preventScroll:true});});};
 const play=()=>{const el=video.current;if(!el)return;el.muted=false;setError(false);void el.play().then(()=>setStarted(true)).catch(()=>setError(true));};
 return <dialog ref={modal} className="ps-intro" aria-labelledby="ps-intro-title" onCancel={e=>{e.preventDefault();dismiss();}}>
  {open&&<><div className="ps-intro-head"><div><p>✦ ברוכות וברוכים הבאים</p><h2 id="ps-intro-title">הכירו את ספרינט ורוד</h2></div><button type="button" aria-label="סגירת סרטון ההסבר" onClick={dismiss}>×</button></div>
  <div className="ps-intro-screen"><video ref={video} playsInline preload="metadata" controls={started} poster={introPoster} src={media} aria-label="סרטון ההסבר של שמוליק עם כתוביות בעברית" onEnded={dismiss} onError={()=>setError(true)}/></div>
  <div className="ps-intro-actions">{!started&&<button className="ps-primary" type="button" disabled={!media} onClick={play}>▶ להפעלה עם קול</button>}<button className="ps-secondary" type="button" onClick={dismiss}>{started?'להמשיך למשחק':'דלגו למשחק'}</button></div>
  {error&&<p className="ps-intro-warning" role="status">הסרטון לא הופעל. נסו ללחוץ שוב, או דלגו למשחק.</p>}</>}
 </dialog>;
}
