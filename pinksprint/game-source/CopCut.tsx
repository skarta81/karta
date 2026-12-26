import React,{useEffect,useRef} from 'react';
import {drawCopCut} from './copArt';
import {STARE_TIME,CATCH_TIME} from './engine';
import {DEBUG} from './debug';

type Kind='stare'|'smile';
const TAGS:Record<Kind,string>={stare:'השוטרת מסתכלת עלייך…',smile:'תפסתי אותך!'};
/** How long the cut-in plays: the stare lasts as long as the stare beat, the grin a little shorter. */
const DUR:Record<Kind,number>={stare:STARE_TIME*1000,smile:CATCH_TIME*680};

/** The policewoman's close-up, pushed in towards the camera at the start of the run (a cool stare) and
 *  right after the catch (a grin). Normally she is drawn on a canvas; in admin mode (`photo`) her real
 *  portrait is shown instead. */
export function CopCut({kind,className,photo}:{kind:Kind;className?:string;photo?:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  if(photo)return;   // admin mode: the portrait image animates with CSS, no canvas needed
  const cv=ref.current;if(!cv)return;const c=cv.getContext('2d');if(!c)return;
  let id=0,frames=0;const t0=performance.now(),dur=DUR[kind];
  // The cut is a one-shot push-in: once it has played out the loop stops instead of repainting the
  // same last frame for as long as the result screen stays open.
  const frame=(now:number)=>{
   const p=Math.min(1,(now-t0)/dur);drawCopCut(c,kind,p,cv.width);
   if(DEBUG)cv.dataset.cutFrames=String(++frames);
   if(p<1)id=requestAnimationFrame(frame);else id=0;
  };
  id=requestAnimationFrame(frame);
  return()=>cancelAnimationFrame(id);
 },[kind,photo]);
 const cls='ps-copcut ps-copcut-'+kind+(className?' '+className:'');
 if(photo)return <div className={cls} data-cut={kind} data-copcut-mode="photo" aria-hidden="true">
  <img className="ps-copcut-photo" src={photo} alt=""/>
  <span className="ps-copcut-tag">{TAGS[kind]}</span>
 </div>;
 return <div className={cls} data-cut={kind} data-copcut-mode="drawn" aria-hidden="true">
  <canvas ref={ref} width={560} height={560} data-copcut={kind}/>
  <span className="ps-copcut-tag">{TAGS[kind]}</span>
 </div>;
}
