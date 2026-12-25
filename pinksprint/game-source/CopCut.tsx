import React,{useEffect,useRef} from 'react';
import {drawCopCut} from './copArt';
import {STARE_TIME,CATCH_TIME} from './engine';

type Kind='stare'|'smile';
const TAGS:Record<Kind,string>={stare:'השוטרת מסתכלת עלייך…',smile:'תפסתי אותך!'};
/** How long the cut-in plays: the stare lasts as long as the stare beat, the grin a little shorter. */
const DUR:Record<Kind,number>={stare:STARE_TIME*1000,smile:CATCH_TIME*680};

/** A real picture of the policewoman's face — an illustrated close-up, drawn on a canvas and pushed
 *  in towards the camera — at the start of the run (a cool stare) and right after the catch (a grin). */
export function CopCut({kind,className}:{kind:Kind;className?:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const cv=ref.current;if(!cv)return;const c=cv.getContext('2d');if(!c)return;
  let id=0;const t0=performance.now(),dur=DUR[kind];
  const frame=(now:number)=>{drawCopCut(c,kind,Math.min(1,(now-t0)/dur),cv.width);id=requestAnimationFrame(frame);};
  id=requestAnimationFrame(frame);
  return()=>cancelAnimationFrame(id);
 },[kind]);
 return <div className={'ps-copcut ps-copcut-'+kind+(className?' '+className:'')} data-cut={kind} aria-hidden="true">
  <canvas ref={ref} width={560} height={560} data-copcut={kind}/>
  <span className="ps-copcut-tag">{TAGS[kind]}</span>
 </div>;
}
