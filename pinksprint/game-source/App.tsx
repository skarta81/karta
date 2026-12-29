import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {FileCard,useLocalState} from '@instinct/files';
import {girls,getGirl,worlds,selections,starter,poster,cop,toto,castFor,chaserOf,skinOf,pets,petIdOf,petOf,setPet,normalizeProfile,hairStyles,hairOf,hairIndex,setHair,unlock,garmentPrices,fitOwns,fit,outfitFor,worldPrices,ownsWorld,unlockWorld,type Profile,type Girl,type GirlId,type Outfit} from './data';
import {X,foot,wardrobeArt,clamp} from './art';
import {makeRace,move,jump,crouch,crouchAmount,tick,height,speedFactor,tierSpeed,rescue,isObstacle,RUNNER_Z,FALL_TIME,CATCH_TIME,MAX_DT,CONTINUE_COST,NEAR_FLASH,NEAR_COOLDOWN,POWER_TIME,CHILI_SPEED,type Race} from './engine';
import {immersive,VW,VH,artSkyLoaded} from './immersive';
import {render3D,release3D,projectTrack,skyPainted} from './runner3d';
import {npcCount} from './npcs';
import {quality,bufferSize} from './quality';
import {renderWardrobe,releaseWardrobe} from './wardrobe3d';
import {Garment} from './Garment';
import {Intro} from './Intro';
import {CopCut} from './CopCut';
import {Admin,AdminCode,adminOn,setAdmin,PHOTO_URL} from './Admin';
import {ADMIN_PHOTO} from './adminPhoto';
import {DEBUG,dbg} from './debug';
import {loadRecords,persistRecords,addRecord,mergeRecords,recordsEqual,boardToday,boardAllTime,dateKey,dateLabel,cleanName,NAME_MAX,type ScoreRecord} from './records';
import {scoresConfig,sharedConfigured,fetchRemoteScores,pushRemoteScores} from './scores';

/** How long the figure in the designer stays at the angle a drag left her at before the slow automatic
 *  spin takes over again (the ↻ button brings it back sooner). */
const SPIN_HOLD_MS=5000;
type Mode='home'|'running'|'pause'|'end';
type Tab='track'|'girls'|'wardrobe'|'records';
const digits=new Intl.NumberFormat('he-IL');
const fmt=(v:number)=>digits.format(v);
const nums=<bdi aria-hidden="true">✦</bdi>;
/** Everything the HUD shows about the run in progress: distance, coins, speed tier, active power-up,
 *  the short shield after a paid continue, and the near-miss flash. */
const hudOf=(r:Race)=>({coins:r.coins,score:r.score,tier:r.tier,magnetT:r.magnetT,chiliT:r.chiliT,shield:r.shield,nearFlash:r.nearFlash,nearMiss:r.nearMiss});
/** The countdown second a power is showing (10..1), or 0 when it is off. */
const tickOf=(t:number)=>t>0?Math.min(10,Math.ceil(t)):0;
/** The active power-ups as one word for a data-* mirror: '', 'magnet', 'chili' or 'magnet+chili'. */
const powerName=(m:number,c:number)=>[m>0?'magnet':'',c>0?'chili':''].filter(Boolean).join('+');
/** Distance is shown in metres: 1 score unit is 1 m, written "1,234 מ׳". */
const metres=(v:number)=>`${fmt(v)} מ׳`;
/** A face chip: the photo when this build has one, and a coloured initial in her own tint when it does
 *  not. A build without the private photos ships empty strings, and an <img src=""> would draw a
 *  broken-image icon in the HUD; `onerror` covers a photo that fails to load as well. */
function Face({src,name,tint}:{src:string;name:string;tint?:string}){
 const [bad,setBad]=useState(!src);
 if(src&&!bad)return <img src={src} alt="" onError={()=>setBad(true)}/>;
 return <span className="ps-face-fallback" style={{'--face':tint||'#ff92d4'} as React.CSSProperties} aria-hidden="true">{Array.from(name)[0]||'✦'}</span>;
}

/** Match a canvas's backing store to the pixels it really covers on this screen: the CSS size times the
 *  device pixel ratio, capped by the quality tier's renderScale (2 / 1.5 / 1.0) and pixel ceiling.
 *  A 448 px canvas stretched across a wide monitor was the blurry "pixelated" look; the drawing code
 *  scales by el.width/VW and the 3D renderer is resized to the same pixels, so a bigger backing store
 *  only sharpens it. A canvas that is not laid out right now (a closed dialog, another tab) keeps the
 *  store it has: reading a zero width and multiplying it would grow the buffer on every resize. */
const fitCanvas=(el:HTMLCanvasElement|null)=>{
 if(!el)return;
 const cssW=el.clientWidth,cssH=el.clientHeight;
 if(cssW<2||cssH<2)return;
 const q=quality(),dpr=window.devicePixelRatio||1;
 const [w,h]=bufferSize(cssW,cssH,dpr,q);
 // Resizing a canvas clears its backing store, and both the still preview and the paused frame
 // are cached by a dataset key ("nothing changed, do not redraw"). Drop those keys when the size
 // really changes (a window resize, a screen rotation) so the next frame paints them again —
 // otherwise the canvas stays blank until the world or the photos change.
 let resized=false;
 if(el.width!==w){el.width=w;resized=true;}
 if(el.height!==h){el.height=h;resized=true;}
 if(resized){delete el.dataset.homeWorld;delete el.dataset.staticFrame;}
 if(DEBUG){const note=`${w}x${h}/${cssW}x${cssH}@${q.tier}`;if(el.dataset.buffer!==note)el.dataset.buffer=note;}
};

export function App(){
 // The opening splash card: it fades out on its own after ~1.2s and is then removed from the DOM.
 const [splash,setSplash]=useState(true);
 useEffect(()=>{const t=window.setTimeout(()=>setSplash(false),1400);return()=>window.clearTimeout(t);},[]);
 // Sounds are fired from the real game events (pickup / crash / jump), not from DOM text changes.
 const sfx=(name:string)=>{(window as any).__psSfx?.(name);};
 // A collected coin hops out of the track and flies into the coin box in the HUD.
 // Every coin is worth 10 points and a golden one 50; the coin that flies carries its value.
 const flyCoin=(lane:number,z:number,value=10,special=false)=>{const host=document.querySelector<HTMLElement>('.ps-stage')||document.querySelector<HTMLElement>('.ps-immersive'),field=document.querySelector<HTMLElement>('.ps-playfield'),target=document.querySelector<HTMLElement>('.ps-run-stats [data-val="coins"]');
  if(!host||!field||!target)return;const b=host.getBoundingClientRect(),f=field.getBoundingClientRect(),t=target.getBoundingClientRect();
  // The coin leaves from the exact spot on the track where it was picked up (lane + depth), not from the middle of the screen.
  let fx=.5+clamp(lane,-1,1)*.19,fy=.74,how='track';
  if(gameGL.current){const pt=projectTrack(gameGL.current,lane,z);if(pt){fx=pt[0];fy=pt[1];how='3d';}}
  const x=f.left+f.width*fx-b.left,y=f.top+f.height*fy-b.top;
  // D38: the coin a run collects is drawn as a bottle for סבתא ציונה — the flying pickup follows her skin.
  const bottle=skinOf(profile.runner)==='bottles';
  const coin=document.createElement('span');coin.className='ps-flycoin'+(special?' ps-flycoin-big':'')+(bottle?' ps-flycoin-bottle':'');coin.textContent=special?String(value):(bottle?'🍾':'✦');coin.setAttribute('aria-hidden','true');coin.dataset.skin=bottle?'bottles':'coins';
  coin.dataset.origin=`${lane.toFixed(2)},${z.toFixed(3)}`;coin.dataset.from=`${fx.toFixed(3)},${fy.toFixed(3)}`;coin.dataset.fromHow=how;coin.dataset.value=String(value);
  coin.style.left=x+'px';coin.style.top=y+'px';host.appendChild(coin);
  const dx=t.left+t.width/2-b.left-x,dy=t.top+t.height/2-b.top-y;
  // Flush the layout before the target is set: without it the first frame can already carry the final
  // transform, the CSS transition is skipped and the coin teleports instead of flying.
  void coin.offsetWidth;
  requestAnimationFrame(()=>{if(!coin.isConnected)return;coin.style.transform=`translate(${dx}px,${dy}px) scale(.42)`;coin.style.opacity='0';});
  setTimeout(()=>coin.remove(),720);
  const stat=document.querySelector<HTMLElement>('.ps-run-stats .ps-gold');if(stat){stat.classList.remove('ps-pop');void stat.offsetWidth;stat.classList.add('ps-pop');setTimeout(()=>stat.classList.remove('ps-pop'),380);}
 };
 const [introReplay,setIntroReplay]=useState(0);
 // First-run coaching: instead of opening the explainer video on its own, the first run teaches the three
 // controls (switch lane, jump, duck) one at a time, each tip going away as soon as she does it.
 const [onboarded,writeOnboarded,onboardSaved]=useLocalState('pink-sprint.onboarding.v1',false);
 const [tip,setTip]=useState<''|'move'|'jump'|'duck'>('');
 const tipRef=useRef({move:false,jump:false,duck:false,shown:'',done:false,lane0:0});
 const [stored,writeStored,save]=useLocalState<Profile>('pink-sprint.v1',starter);
 // Old saves can be missing fields (looks/scores for girls bought later); repair them on every read and write.
 const profile=useMemo(()=>normalizeProfile(stored),[stored]);
 const write=useCallback((next:Profile|((p:Profile)=>Profile))=>{writeStored((p:any)=>normalizeProfile(typeof next==='function'?next(normalizeProfile(p)):next));},[writeStored]);
 const [tab,setTab]=useState<Tab>('track'),[mode,setMode]=useState<Mode>('home');
 const [hud,setHud]=useState({coins:0,score:0,tier:0,magnetT:0,chiliT:0,shield:0,nearFlash:0,nearMiss:0}),[message,setMessage]=useState('');
 // One paid continue per run: the button lives on the result screen of a crash, and never comes back.
 const [continued,setContinued]=useState(false);
 // Coins already banked for the current run (a paid continue ends the same run twice).
 const banked=useRef(0);
 // Leaderboard: the device's records load first; the shared board (a Pantry basket, see scores.ts) is
 // fetched once on mount and merged in. Offline, everything keeps working from localStorage.
 const [records,setRecords]=useState<ScoreRecord[]>(()=>loadRecords());
 // The admin panel edits the same list: whatever it writes to the shared board is also what this
 // device keeps, so a row the admin deleted cannot be merged back in from localStorage later.
 const applyRecords=useCallback((list:ScoreRecord[])=>setRecords(persistRecords(list)),[]);
 const [shared,setShared]=useState<'idle'|'loading'|'ok'|'local'>('idle');
 // A refresh the player asked for (the „רענן” button) or the automatic one when the „שיאים” tab is
 // opened: `refreshing` disables the button, `refreshed` counts the pulls that really landed.
 const [refreshing,setRefreshing]=useState(false),[refreshed,setRefreshed]=useState(0);
 const syncBusy=useRef(false),syncAt=useRef(0);
 const [saveOpen,setSaveOpen]=useState(false),[saveName,setSaveName]=useState('');
 const [saved,setSaved]=useState<'idle'|'saving'|'saved'>('idle'),[saveNote,setSaveNote]=useState('');
 // Pull the shared board (a Pantry basket, see scores.ts) and merge it into this device's records.
 // Pantry allows only a few requests per ~10s window and answers 429 with a body that has no CORS
 // headers, so in a browser a rate limit simply rejects: fetchRemoteScores waits that out and asks
 // again. A pull that still fails is NOT an error on screen — the device keeps the records it has and
 // the note under the tables keeps saying what it said before („משותפים” if it was shared already).
 const syncShared=useCallback((force=false)=>{
  const cfg=scoresConfig();if(!sharedConfigured(cfg))return;
  const now=Date.now();
  // A tap that lands right after a pull would only burn one of those few requests and come back 429:
  // a pull nobody asked for is skipped when one just ran. The button (force) always goes through.
  if(syncBusy.current||(!force&&now-syncAt.current<4000))return;
  syncBusy.current=true;syncAt.current=now;setRefreshing(true);
  // Offline saves are queued in localStorage: when the shared board is reachable again (here or on
  // the next save) the merge is pushed, so nothing saved while offline is lost from the shared table.
  const flush=()=>{
   const merged=persistRecords(loadRecords());
   pushRemoteScores(merged,cfg).then(res=>{
    if(!res.ok)return;
    setRecords(persistRecords(mergeRecords(merged,res.records||[])));setShared('ok');
   }).catch(()=>{});
  };
  const keepLocal=()=>setShared(s=>s==='ok'?'ok':'local');
  fetchRemoteScores(cfg).then(res=>{
   if(!res.ok){keepLocal();return;}
   const merged=persistRecords(mergeRecords(loadRecords(),res.records));
   setRecords(merged);setShared('ok');setRefreshed(n=>n+1);
   if(!recordsEqual(merged,res.records))flush();
  }).catch(keepLocal).finally(()=>{syncBusy.current=false;syncAt.current=Date.now();setRefreshing(false);});
 },[]);
 // Once on load, and again every time the „שיאים” tab is opened: a record a friend just saved shows
 // up without a reload. The tab pull is skipped inside 4s of the last one (see syncShared).
 useEffect(()=>{
  if(!sharedConfigured(scoresConfig()))return;
  setShared('loading');syncShared(true);
 },[syncShared]);
 useEffect(()=>{if(tab==='records')syncShared();},[tab,syncShared]);
 const [speedFlash,setSpeedFlash]=useState<number>(0),tierRef=useRef(0),nearRef=useRef(0),bumpRef=useRef(0),tickRef=useRef(0);
 const [front,setFront]=useState(false),[warnings,setWarnings]=useState('');const viewRef=useRef(false),warningRef=useRef('');
 // The spoken obstacle call („רכבת — ימין!”) that goes with the lane chips, in both cameras.
 const [callout,setCallout]=useState('');const callRef=useRef('');
 // The policewoman cut-in (her face, close up) that plays at the start and again after the catch.
 const [cut,setCut]=useState<''|'stare'|'smile'>('');const cutRef=useRef<''|'stare'|'smile'>('');
 // Hidden admin panel: five quick taps on the coin counter, then the admin code.
 const [adminStage,setAdminStage]=useState<''|'code'|'open'>(''),tapRef=useRef({n:0,t:0});
 const adminTap=()=>{const now=Date.now(),st=tapRef.current;st.n=now-st.t<2600?st.n+1:1;st.t=now;if(st.n>=5){st.n=0;setAdminStage('code');}};
 const [confirm,setConfirm]=useState<Girl|null>(null),[bought,setBought]=useState<Girl|null>(null);
 const [confirmWorld,setConfirmWorld]=useState<number|null>(null);
 // The celebration slab (the „QUALIFIED!” banner): a new personal record, a record that was just
 // saved, and the speed-step „stage” flash share one look. Pure UI — it never changes a rule.
 const [banner,setBanner]=useState<{kind:'record'|'saved';title:string;sub:string;id:number}|null>(null);
 const bannerTimer=useRef(0);
 const showBanner=useCallback((kind:'record'|'saved',title:string,sub:string)=>{
  setBanner({kind,title,sub,id:Date.now()});
  window.clearTimeout(bannerTimer.current);
  bannerTimer.current=window.setTimeout(()=>setBanner(null),2700);
 },[]);
 // Admin mode: after the admin code, the policewoman close-ups show the real portrait (localStorage flag).
 const [admin,setAdminMode]=useState(()=>adminOn());
 const [pendingFit,setPendingFit]=useState<{kind:keyof Outfit;index:number}|null>(null);
 const [looksId,setLooksId]=useState<GirlId|null>(null),[lookCategory,setLookCategory]=useState<keyof Outfit>('top');
 // Three-dimensional turning of the figure in the designer: drag with a pointer, or let it spin on its
 // own. A drag takes the spin over and stops it — the figure stays at the angle the player chose
 // (spinHoldRef holds the automatic spin back, and the ↻ button brings it straight back sooner).
 const spinRef=useRef(0),dragRef=useRef<{x:number;a:number}|null>(null);
 const spinHoldRef=useRef(0),spinAutoRef=useRef(true);
 const [spinAuto,setSpinAuto]=useState(true);
 const grabSpin=()=>{spinHoldRef.current=Infinity;if(spinAutoRef.current){spinAutoRef.current=false;setSpinAuto(false);}};
 const letGoSpin=()=>{dragRef.current=null;spinHoldRef.current=performance.now()+SPIN_HOLD_MS;};
 const resumeSpin=()=>{spinHoldRef.current=0;if(!spinAutoRef.current){spinAutoRef.current=true;setSpinAuto(true);}};
 const imageRefs=useRef<Record<string,HTMLImageElement>>({});
 const assetsRef=useRef(0);
 const [loaded,setLoaded]=useState(0);
 const raceRef=useRef<Race|null>(null), canvas=useRef<HTMLCanvasElement>(null), mirror=useRef<HTMLCanvasElement>(null);
 const gameCanvas=useRef<HTMLCanvasElement>(null), gameDialog=useRef<HTMLDialogElement>(null), gameStage=useRef<HTMLDivElement>(null), startRef=useRef<HTMLButtonElement>(null);
 const pointer=useRef<{x:number;y:number;id:number;acted:boolean}|null>(null),focusRef=useRef<HTMLButtonElement>(null);
 const mirrorGL=useRef<HTMLCanvasElement>(null);
 const setMirrorGL=useCallback((el:HTMLCanvasElement|null)=>{if(mirrorGL.current&&mirrorGL.current!==el)releaseWardrobe(mirrorGL.current);mirrorGL.current=el;},[]);
 const homeGL=useRef<HTMLCanvasElement>(null), gameGL=useRef<HTMLCanvasElement>(null);
 const setHomeGL=useCallback((el:HTMLCanvasElement|null)=>{if(homeGL.current&&homeGL.current!==el)release3D(homeGL.current);homeGL.current=el;},[]);
 const setGameGL=useCallback((el:HTMLCanvasElement|null)=>{if(gameGL.current&&gameGL.current!==el)release3D(gameGL.current);gameGL.current=el;},[]);
 const ended=useRef<Race|null>(null), fell=useRef(false);
 const g=getGirl(profile.runner), world=worlds[profile.world]||worlds[0], race=raceRef.current;
 const wardrobeGirl=getGirl(looksId||g.id), look=outfitFor(profile,wardrobeGirl.id);
 // D32: the cut she picked (per girl, saved in the profile) and everything the renderers read from it.
 const hairLook=hairOf(profile,wardrobeGirl.id), hairIdx=hairIndex(profile,wardrobeGirl.id);
 // D39: the pet she runs with (null = she runs alone) — chosen like the hair, one per girl.
 const petIdx=petIdOf(profile,wardrobeGirl.id), petLabel=petOf(profile,wardrobeGirl.id)?.label||'';
 const hot=useRef({profile,mode,onboarded});hot.current={profile,mode,onboarded};
 // Asks the draw loop for one more frame. A still screen (home preview, pause, result) is not painted on
 // a loop at all: it is redrawn when something changes, i.e. when React renders (see the effect below).
 const wakeRef=useRef<()=>void>(()=>{});
 const finish=useCallback((r:Race)=>{
  if(ended.current===r)return;ended.current=r;
  cutRef.current='';setCut('');
  r.status='end';setHud(hudOf(r));
  // Only the coins that were not banked by an earlier end of this run: a paid continue ends the same
  // run twice, and the coins already in the bank must not be counted again.
  const add=Math.max(0,r.coins-banked.current);banked.current=r.coins;
  const best=hot.current.profile.scores?.[r.runner]||0;
  write(p=>({...p,coins:p.coins+add,scores:{...p.scores,[r.runner]:Math.max(p.scores[r.runner],r.score)}}));
  // A new personal best is worth a banner: the distance she just beat.
  if(r.score>best&&r.score>0)showBanner('record','שיא חדש!',`${getGirl(r.runner).name} · ${metres(r.score)}`);
  setMode('end');
 },[write,showBanner]);
 useEffect(()=>{if(tab!=='track')return;
  let id=0,then=0,refresh=0,pending=0,alive=true;
  const wake=()=>{if(alive&&!id)id=requestAnimationFrame(frame);};
  // The home preview is a still: build its sample race once per runner/world instead of allocating a
  // fresh one (and a fresh item list) on every animation frame.
  const home={key:'',sample:null as Race|null};
  const frame=(now:number)=>{
   id=0;
   const elapsed=Math.max(0,(now-(then||now))/1000);then=now;
   const {profile:p,mode:m}=hot.current,ims=imageRefs.current;const r=m==='home'?null:raceRef.current;
   const el=r?gameCanvas.current:canvas.current,c=el?.getContext('2d');
   if(!el||!c){id=requestAnimationFrame(frame);return;}
   // A slow frame is caught up in steps of at most MAX_DT each (two steps at the most, so a tab that
   // was hidden cannot make the game leap ahead). The engine caps a single tick at MAX_DT as well.
   pending=(r&&r.status==='running')?Math.min(pending+elapsed,MAX_DT*2):0;
   if(r&&r.status==='running'){
    let left=pending;pending=0;
    const prev=r.coins,boost=dbg()?.boost;if(boost&&r.dist<boost){r.t=Math.max(r.t,boost/36);r.dist=boost;}
    while(left>1e-9&&r.status==='running'){const step=Math.min(left,MAX_DT);left-=step;tick(r,step);}
    // Test-only mirrors of the pose/animation state (same style as the datasets the 3D renderer sets).
    // Test-only seam: `window.__psDebug.near = 1` fires one near-miss flash so a UI test can see the
    // banner without waiting for a real close call (the rule itself is covered by the engine tests).
    if(DEBUG){const d=dbg();if(d&&d.near){d.near=0;if(r.nearCool<=0){r.nearMiss++;r.nearFlash=NEAR_FLASH;r.nearCool=NEAR_COOLDOWN;}}}
    // Test-only seam: `window.__psDebug.power = 'chili' | 'magnet'` grants that power now, so a UI test
    // can see its chip / aura / red flash without waiting for the right pickup (the rules themselves
    // are covered by the engine tests).
    if(DEBUG){const d=dbg();if(d&&d.power){const k=d.power;d.power=0;if(k==='chili'){r.chiliT=POWER_TIME;r.chiliSpeed=tierSpeed(r.tier)*CHILI_SPEED;}else if(k==='magnet')r.magnetT=POWER_TIME;}}
    // Test-only seam: `window.__psDebug.crash = 1` ends the run on the spot (the same fall the engine
    // starts on a real collision), so a UI test can see the catch screen without steering for it.
    if(DEBUG){const d=dbg();if(d&&d.crash){d.crash=0;if(r.status==='running'&&r.stare<=0&&r.fall<=0){r.reason='crash';r.fall=FALL_TIME;}}}
    // Test-only seam: `window.__psDebug.stage = 2` raises the „עברת שלב” slab on its own (the same
    // flash a real speed step shows), so a UI test can photograph it without racing the track.
    if(DEBUG){const d=dbg();if(d&&d.stage){const k=Number(d.stage)||1;d.stage=0;setSpeedFlash(k);window.setTimeout(()=>setSpeedFlash(t=>t===k?0:t),1600);}}
    if(DEBUG&&gameCanvas.current){const art=gameCanvas.current;art.dataset.air=String(Math.round(r.air*100));art.dataset.duck=String(Math.round(crouchAmount(r)*100));art.dataset.stare=String(Math.round(r.stare*100));art.dataset.fall=String(r.fall>0?Math.round((1-r.fall/FALL_TIME)*100):0);art.dataset.chaser=String(r.chaser);
     art.dataset.power=powerName(r.magnetT,r.chiliT);art.dataset.powerT=Math.max(r.magnetT,r.chiliT).toFixed(2);
     art.dataset.magnetT=r.magnetT.toFixed(2);art.dataset.chiliT=r.chiliT.toFixed(2);art.dataset.shield=r.shield.toFixed(2);
     art.dataset.near=String(r.nearMiss);art.dataset.nearFlash=r.nearFlash.toFixed(2);
     art.dataset.bump=r.bump.toFixed(2);art.dataset.bumps=String(r.bumps);art.dataset.visualLane=r.visualLane.toFixed(3);}
    gameStage.current?.classList.toggle('ps-fall-shake',r.fall>0);
    if(r.tier!==tierRef.current){tierRef.current=r.tier;if(r.tier>0){const tier=r.tier;setSpeedFlash(tier);setTimeout(()=>setSpeedFlash(t=>t===tier?0:t),1600);}}
    if(!fell.current&&r.fall>0){fell.current=true;sfx('hit');}
    // A power-up picked up on the track announces itself on the pickup queue (a zero-value pickup).
    if(r.pickups.some(p=>p.power)){r.pickups=r.pickups.filter(p=>!p.power);sfx('power');}
    // A near miss: she squeezed past an obstacle — a warning chime to go with the banner.
    if(r.nearMiss!==nearRef.current){nearRef.current=r.nearMiss;sfx('near');}
    // A side brush shoved her aside: a thump and a shower of sparks off her hip.
    if(r.bumps!==bumpRef.current){bumpRef.current=r.bumps;for(let k=0;k<11;k++)r.sparks.push({x:X(r.visualLane,foot),y:foot-26-height(r),vx:(Math.random()-.5)*170,vy:-26-Math.random()*74,life:.44});sfx('bump');}
    // The last three seconds of a power count down with a beep each second.
    const beat=Math.max(tickOf(r.magnetT),tickOf(r.chiliT));
    if(beat!==tickRef.current){if(beat>0&&beat<=3)sfx('tick');tickRef.current=beat;}
    if(prev!==r.coins){for(let k=0;k<7;k++)r.sparks.push({x:X(r.visualLane,foot),y:foot-23-height(r),vx:(Math.random()-.5)*108,vy:-20-Math.random()*52,life:.4});const got=r.pickups.splice(0);if(got.length)for(const p of got){flyCoin(p.lane,p.z,p.value,p.special);sfx('coin');}else{flyCoin(r.visualLane,RUNNER_Z);sfx('coin');}}
    if(r.status==='end')finish(r);
    else if(now-refresh>68){
     // First-run coaching: one tip at a time, in order, each one gone the moment she does it.
     if(!hot.current.onboarded&&r.stare<=0){
      const t=tipRef.current;
      // Watched on the race itself, so a swipe, the on-screen buttons and the keyboard all count.
      if(r.lane!==t.lane0)t.move=true;
      if(r.air>0)t.jump=true;
      if(r.crouch>0)t.duck=true;
      const want=!t.move?'move':!t.jump?'jump':!t.duck?'duck':'' as ''|'move'|'jump'|'duck';
      if(want!==t.shown){t.shown=want;setTip(want);}
      if(!want&&!t.done){t.done=true;if(onboardSaved.ready)writeOnboarded(true);}
     }
     setHud(hudOf(r));
     // Obstacle warnings in both cameras: the three lane chips show which lanes are taken, and the
     // call-out names what is coming and on which side of the screen it is.
     const window1=(i:any)=>i.z>.52&&i.z<(i.type==='train'?1.29:.985);
     const w=[1,0,-1].map(l=>r.items.some(i=>isObstacle(i.type)&&i.lane===l&&window1(i))?'1':'0').join('');
     if(w!==warningRef.current){warningRef.current=w;setWarnings(w);}
     let hit:any=null;for(const i of r.items)if(isObstacle(i.type)&&window1(i)&&(!hit||i.z>hit.z))hit=i;
     const call=hit?`${hit.type==='train'?'רכבת':hit.type==='bar'?'קורה':'מכשול'} — ${sideName(hit.lane)}!`:'';
     if(call!==callRef.current){callRef.current=call;setCallout(call);}
     // The policewoman's face fills the screen while she stares, and again once she has caught you.
     const nextCut:''|'stare'|'smile'=r.stare>0?'stare':(r.catchT>0&&r.catchT/CATCH_TIME>.35?'smile':'');
     if(nextCut!==cutRef.current){cutRef.current=nextCut;setCut(nextCut);}
     refresh=now;}
   }
   if(r){
    if(r.status!=='running'&&el.dataset.staticFrame===String(r.t)){then=0;return;}   // nothing changed: wait to be woken
    const gl=gameGL.current&&render3D(gameGL.current,r,p,ims,false,viewRef.current);
    if(gl){if(el.dataset.renderer!=='webgl')el.dataset.renderer='webgl';}
    else {c.setTransform(el.width/VW,0,0,el.height/VH,0,0);immersive(c,r,p,ims);if(el.dataset.renderer!=='canvas')el.dataset.renderer='canvas';}
    // D30: how many decorative walkers this world has (0 in the five worlds without them) — both
    // renderers draw them from the same list, so this is the one number a test needs.
    const npcs=String(npcCount(r.world));if(el.dataset.npcWorld!==npcs)el.dataset.npcWorld=npcs;
    if(r.status!=='running')el.dataset.staticFrame=String(r.t); else delete el.dataset.staticFrame;
   }
   else {
    c.setTransform(el.width/VW,0,0,el.height/690,0,-el.height*21/690);
    const t=.85, runner=p.runner, key=runner+'|'+p.world;
    if(home.key!==key||!home.sample){home.key=key;const s=makeRace(runner,runner,p.world);s.status='pause';s.t=t;s.scroll=(t*.34)%1;
    s.items=Array.from({length:7},(_,k)=>({lane:1,z:.36+k*.1,type:'coin' as const}));s.items.push({lane:-1,z:.68,type:'train'});home.sample=s;}
    const sample=home.sample!;
    const assets=String(assetsRef.current);
    // The preview is a still: redraw it when the world, the photos or a world's backdrop picture changes.
    const sky=skyPainted+'.'+artSkyLoaded;
    if(el.dataset.homeWorld!==key||el.dataset.homeAssets!==assets||el.dataset.homeSky!==sky){
     if(homeGL.current&&render3D(homeGL.current,sample,p,ims,true)){el.dataset.renderer='webgl';}else{immersive(c,sample,p,ims,true);el.dataset.renderer='canvas';}el.dataset.homeWorld=key;el.dataset.homeAssets=assets;el.dataset.homeSky=sky;
    }
   }
   // Keep drawing only while she is running. Home, pause and the result screen stop the loop; any React
   // render (a new hud value, a mode flip, the button that was pressed) wakes it for a single frame.
   if(alive&&r&&r.status==='running')id=requestAnimationFrame(frame);else then=0;
  };
  wakeRef.current=wake;wake();
  return()=>{alive=false;cancelAnimationFrame(id);wakeRef.current=()=>{};};
 },[tab,finish]);
 // Every render is a reason to paint one more frame (the loop itself is only running while she runs).
 useEffect(()=>{wakeRef.current();});
 // The canvases follow the size they are shown at (and the screen's pixel ratio) instead of a fixed
 // 424x628 / 448x936 backing store that a wide screen stretched out of focus.
 useEffect(()=>{
  const fit=()=>{fitCanvas(canvas.current);fitCanvas(homeGL.current);fitCanvas(gameCanvas.current);fitCanvas(gameGL.current);fitCanvas(mirror.current);fitCanvas(mirrorGL.current);wakeRef.current();};
  fit();
  const els=[canvas.current,homeGL.current,gameCanvas.current,gameGL.current,mirror.current,mirrorGL.current].filter(Boolean) as HTMLCanvasElement[];
  let ro:ResizeObserver|null=null;
  if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(fit);for(const el of els)ro.observe(el);}
  window.addEventListener('resize',fit);
  return()=>{window.removeEventListener('resize',fit);ro?.disconnect();};
 },[tab,mode,loaded]);
 useEffect(()=>{const el=mirror.current;if(tab!=='wardrobe'||!el)return;const c=el.getContext('2d');
  // The figure turns on its own, slowly; a drag stops that and keeps the angle the player left her at.
  let id=0,then=0;
  const frame=(now:number)=>{
   const dt=Math.min(.06,(now-(then||now))/1000);then=now;
   const auto=!dragRef.current&&now>=spinHoldRef.current;
   if(auto)spinRef.current+=dt*.75;
   if(auto!==spinAutoRef.current){spinAutoRef.current=auto;setSpinAuto(auto);}
   const gl=mirrorGL.current;
   if(gl&&renderWardrobe(gl,wardrobeGirl.id,look,false,imageRefs.current[wardrobeGirl.id],spinRef.current,hairLook))el.dataset.renderer='webgl';
   else if(c){c.setTransform(el.width/300,0,0,el.height/210,0,0);wardrobeArt(c,imageRefs.current[wardrobeGirl.id],look,wardrobeGirl.tint,hairLook);el.dataset.renderer='canvas';}
   if(DEBUG){el.dataset.spin=spinRef.current.toFixed(2);el.dataset.spinAuto=auto?'1':'0';}
   id=requestAnimationFrame(frame);
  };
  id=requestAnimationFrame(frame);return()=>cancelAnimationFrame(id);
 }, [tab,loaded,wardrobeGirl,look,hairIdx]);
 const play=()=>{
  if(!save.ready)return;
  viewRef.current=false;setFront(false);warningRef.current='';setWarnings('');
  cutRef.current='';setCut('');
  setSaveOpen(false);setSaved('idle');setSaveNote('');setSaveName('');
  if(gameDialog.current&&!gameDialog.current.open){
   try {gameDialog.current.showModal();} catch {gameDialog.current.setAttribute('open','');}
   if(document.fullscreenEnabled && gameStage.current?.requestFullscreen){void gameStage.current.requestFullscreen().catch(()=>{});}
  }
  // Same policewoman every run: she stares you down, then gives chase.
  // D38: who chases her — the policewoman, or Toto for סבתא ציונה.
  const r=makeRace(g.id,chaserOf(g.id),profile.world);tipRef.current.lane0=r.lane;raceRef.current=r;fell.current=false;tierRef.current=0;nearRef.current=0;bumpRef.current=0;tickRef.current=0;setSpeedFlash(0);setHud(hudOf(r));banked.current=0;setContinued(false);setMode('running');
  requestAnimationFrame(()=>focusRef.current?.focus({preventScroll:true}));
 };
 const pause=useCallback(()=>{const r=raceRef.current;if(!r||r.status!=='running'||r.fall>0)return;r.status='pause';setMode('pause');},[]);
 const resume=()=>{const r=raceRef.current;if(!r||r.status!=='pause')return;r.status='running';setMode('running');requestAnimationFrame(()=>focusRef.current?.focus({preventScroll:true}));};
 // Paid continue: once per run, 5000 coins out of the bank, back on the track at the same distance
 // with two seconds of shield so she cannot be caught again on the spot.
 const doContinue=()=>{
  const r=raceRef.current;if(!r||r.status!=='end'||r.reason!=='crash'||continued)return;
  if(hot.current.profile.coins<CONTINUE_COST)return;
  if(!rescue(r))return;
  write(p=>({...p,coins:Math.max(0,p.coins-CONTINUE_COST)}));
  setContinued(true);ended.current=null;fell.current=false;cutRef.current='';setCut('');
  setHud(hudOf(r));setMode('running');
  requestAnimationFrame(()=>focusRef.current?.focus({preventScroll:true}));
 };
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{const r=raceRef.current;if(r?.status!=='running'||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='ArrowUp'||e.code==='ArrowDown'||e.code==='Space'||e.code==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(e.code==='Escape')pause();else if(e.code==='ArrowLeft')move(r,viewRef.current?1:-1);else if(e.code==='ArrowRight')move(r,viewRef.current?-1:1);else if(e.code==='ArrowDown')crouch(r);else {jump(r);if(r.air>0)sfx('jump');}
   }
  };
  const onVisibility=()=>{if(document.hidden)pause();};
  window.addEventListener('keydown',onKey);document.addEventListener('visibilitychange',onVisibility);
  return()=>{window.removeEventListener('keydown',onKey);document.removeEventListener('visibilitychange',onVisibility);};
 },[pause]);
 const leaveGame=()=>{
  if(document.fullscreenElement&&document.exitFullscreen)void document.exitFullscreen().catch(()=>{});
  gameDialog.current?.close();setMode('home');
  requestAnimationFrame(()=>startRef.current?.focus({preventScroll:true}));
 };
 // ---- save a record from the result screen ----
 // The name field opens prefilled with the last name used on this device, so a repeat player only has
 // to confirm (they can still edit it). Saving always writes localStorage first and then tries the
 // shared board; if the shared board is not configured or unreachable the score is still kept here.
 // In admin mode a run never saves a record: the admin's coins and power-ups would spoil the table,
 // and the admin panel edits the table by hand instead (delete / rename / set a distance).
 const openSave=()=>{if(admin){setSaveNote('במצב מנהל לא נשמרים שיאים.');return;}setSaveNote('');setSaved('idle');setSaveName((n:string)=>n||profile.name||'');setSaveOpen(true);};
 const saveRecord=async()=>{
  if(saved==='saving')return;
  if(admin){setSaveOpen(false);setSaveNote('במצב מנהל לא נשמרים שיאים.');return;}
  const name=cleanName(saveName);
  if(!name){setSaveNote('צריך להזין שם כדי לשמור שיא.');return;}
  const next=persistRecords(addRecord(records,name,Math.max(0,Math.round(hud.score)),dateKey()));
  // D16: the name is saved in the profile so the next save opens prefilled (still editable).
  setRecords(next);write(p=>({...p,name}));setSaveOpen(false);setSaveNote('');
  const cfg=scoresConfig();
  const slab=(sub:string)=>showBanner('saved','השיא נשמר',sub);
  if(!sharedConfigured(cfg)){
   setSaved('saved');
   setSaveNote('השיא נשמר במכשיר הזה.');
   slab(`${name} · ${metres(Math.round(hud.score))}`);
   return;
  }
  setSaved('saving');
  const res=await pushRemoteScores(next,cfg);
  if(res.ok){
   const merged=persistRecords(mergeRecords(next,res.records||[]));
   setRecords(merged);setShared('ok');setSaved('saved');setSaveNote(`השיא נשמר בטבלה המשותפת! ${name}, ${fmt(Math.round(hud.score))} למרחק.`);
   slab(`${name} · ${metres(Math.round(hud.score))}`);
  } else {
   setShared('local');setSaved('saved');setSaveNote('הטבלה המשותפת לא זמינה כרגע — השיא נשמר במכשיר הזה.');
   slab(`${name} · במכשיר הזה`);
  }
 };
 const swapTab=(next:Tab)=>{setMessage('');setConfirm(null);setConfirmWorld(null);setPendingFit(null);setMode('home');if(next==='wardrobe'){setLooksId(g.id);setLookCategory('top');}setTab(next);};
 /** Which side of the picture a lane is on in the camera she is looking through: the front camera
  *  faces her, so it mirrors the lanes. */
 const sideName=(lane:number)=>{const s=viewRef.current?-lane:lane;return s<0?'שמאל':s>0?'ימין':'מרכז';};
 const control=(dir:number)=>{const r=raceRef.current;if(r){if(dir===2)crouch(r);else if(dir===0){jump(r);if(r.air>0)sfx('jump');}else move(r,viewRef.current?-dir:dir);}};
 const toggleView=()=>{viewRef.current=!viewRef.current;warningRef.current='';setWarnings('');setFront(viewRef.current);};
 /** The control a gesture has already asked for while the finger is still down, or null. A swipe is
  *  the moment the drag passes the threshold (it no longer waits for the finger to lift), so the move
  *  happens under the finger. */
 const swipeControl=(dx:number,dy:number)=>{
  if(Math.abs(dx)>=Math.max(19,Math.abs(dy)*.88))return dx<0?-1:1;
  if(dy<-19)return 0;
  if(dy>19)return 2;
  return null;
 };
 const onSwipeMove=(e:React.PointerEvent<HTMLCanvasElement>)=>{
  const pt=pointer.current;if(!pt||pt.id!==e.pointerId||pt.acted)return;
  const cmd=swipeControl(e.clientX-pt.x,e.clientY-pt.y);
  if(cmd===null)return;
  pt.acted=true;control(cmd);        // one command per gesture, the first time it crosses the line
 };
 const onSwipeEnd=(e:React.PointerEvent<HTMLCanvasElement>)=>{
  const pt=pointer.current;if(!pt||pt.id!==e.pointerId)return;
  pointer.current=null;
  if(pt.acted)return;                // this gesture was already answered while the finger was down
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y,cmd=swipeControl(dx,dy);
  if(cmd!==null)control(cmd);
  else if(Math.hypot(dx,dy)<13)control(0);   // a tap: jump, on release
 };
 const celebrate=(girl:Girl)=>{setBought(girl);sfx('buy');window.setTimeout(()=>setBought(b=>b&&b.id===girl.id?null:b),2250);};
 // D38: סבתא ציונה plays with her own look for everything the run shows: bottles instead of coins
 // (the golden one is a beer bottle), a collecting pole instead of the magnet and a sufganiyah instead
 // of the chilli pepper. The rules, the values and the difficulty are exactly the same for her.
 const tz=(skinOf(g.id)==='bottles');
 const powLabel=(k:'magnet'|'chili')=>tz?(k==='magnet'?'מוט איסוף':'סופגנייה'):(k==='magnet'?'מגנט':'פלפל');
 const powIcon=(k:'magnet'|'chili')=>tz?(k==='magnet'?'🎣':'🍩'):(k==='magnet'?'🧲':'🌶️');
 const coinWord=tz?'בקבוקים':'מטבעות';
 const choose=(girl:Girl)=>{
  if(profile.owned.includes(girl.id)){write(p=>unlock(p,girl));setConfirm(null);setMessage(`${girl.name} נבחרה לריצה הבאה!`);}
  else if(profile.coins>=girl.price){setMessage('');setConfirm(girl);}
  else {setConfirm(null);setMessage(`צריך עוד ${fmt(girl.price-profile.coins)} מטבעות כדי לפתוח את ${girl.name}.`);}
 };
 // Admin mode swaps the policewoman's close-up photos for the owner's real portrait: the inlined one
 // when the build has it, and otherwise the sibling file the build copies next to the page (checked
 // with a fetch first, so a build without it keeps the drawn close-up instead of a broken image).
 const [adminPortrait,setAdminPortrait]=useState(ADMIN_PHOTO||'');
 useEffect(()=>{
  if(!admin){setAdminPortrait(ADMIN_PHOTO||'');return;}
  if(ADMIN_PHOTO){setAdminPortrait(ADMIN_PHOTO);return;}
  if(!PHOTO_URL){setAdminPortrait('');return;}
  let live=true;fetch(PHOTO_URL).then(r=>{if(!r.ok)throw 0;if(live)setAdminPortrait(PHOTO_URL);}).catch(()=>{if(live)setAdminPortrait('');});
  return()=>{live=false;};
 },[admin]);
 const copPhoto=admin?(adminPortrait||undefined):undefined;
 const castPhoto=(id:string)=>id===cop.id&&copPhoto?copPhoto:castFor(id).photo;
 // Boards are derived on each render from the stored records: "today" compares the record's local
 // date with today's, so the daily table is empty again right after midnight with no timer.
 const todayKey=dateKey(),todayRows=boardToday(records,todayKey),allRows=boardAllTime(records);
 // Backgrounds (worlds) are bought once in the shop and then picked freely.
 const chooseWorld=(i:number)=>{
  if(!save.ready)return;
  if(ownsWorld(profile,i)){write(p=>unlockWorld(p,i));setConfirmWorld(null);setMessage('');return;}
  const price=(worldPrices as readonly number[])[i]||0;
  if(profile.coins>=price){setMessage('');setConfirmWorld(i);}
  else {setConfirmWorld(null);setMessage(`צריך עוד ${fmt(price-profile.coins)} מטבעות בשביל הרקע ${worlds[i].name}.`);}
 };
 const buyWorld=(i:number)=>{write(p=>unlockWorld(p,i));setConfirmWorld(null);setMessage(`הרקע ${worlds[i].name} נפתח ונבחר!`);};
 const nav=()=><nav className="ps-tabs" aria-label="תפריט משחק">
   {([['track','⚡','מסלול'],['girls','★','דמויות'],['wardrobe','', 'ארון'],['records','♛','שיאים']] as const).map(([id,icon,label])=><button type="button" key={id} onClick={()=>swapTab(id)} aria-pressed={id===tab}>{id==='wardrobe'?<svg className="ps-cabinet" aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none"><rect x="3.5" y="3" width="17" height="16" rx="2.5" fill="#f6c2e1" stroke="currentColor" strokeWidth="1.7"/><path d="M12 3v16m-6.5 0v2m13-2v2M9.5 10v3m5-3v3" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"/></svg>:<span aria-hidden="true">{icon}</span>}{label}</button>)}
  </nav>;
 return <FileCard lang="he" dir="rtl"><div className="ps-app">
  {splash&&<div className="ps-splash" aria-hidden="true"><div className="ps-splash-in"><span className="ps-splash-kicker">✦ מועדון הריצה ✦</span><strong>ספרינט<span> ורוד</span></strong><span className="ps-splash-bar"><i/></span></div></div>}
  <div className="ps-assets" aria-hidden="true">{[...girls.map(k=>[k.id,k.photo]),['poster',poster]].filter(([,src])=>!!src).map(([key,src])=><img key={key} ref={x=>{if(x)imageRefs.current[key]=x;}} src={src} alt="" loading="eager" onLoad={()=>{assetsRef.current++;setLoaded(n=>n+1);}}/>)}</div>
  <Intro replay={introReplay}/>
  <header className="ps-header">
   <div className="ps-brand"><div className="ps-mini"><i/> מועדון הריצה <i/></div><h1>ספרינט<span> ורוד</span><sup>✦</sup></h1></div>
   <div className="ps-wallet" onClick={adminTap} aria-label={`${profile.coins} מטבעות בבנק`}><span className="ps-coin" aria-hidden="true">✦</span><strong data-val="wallet">{fmt(profile.coins)}</strong><small>מטבעות בבנק</small></div>
  </header>
  {tab!=='track'&&nav()}
  {tab==='track'&&<>
   {mode==='home'&&<div className="ps-track ps-home" aria-label={`מסלול ${world.name}`}>
    <canvas ref={canvas} className="ps-home-art" width={424} height={628} aria-label="תצוגה מקדימה של המסלול"/>
    <canvas ref={setHomeGL} className="ps-scene3d ps-scene-home" width={424} height={628} aria-hidden="true"/>
    {nav()}
    <div className="ps-overlayhead"><span className="ps-zone" dir="ltr"><span>✦</span> {world.tag}</span><div className="ps-player" title={g.name}><Face src={g.photo} name={g.name} tint={g.tint}/>{g.name}</div></div>
    <div className="ps-home-menu">    <div className="ps-launch"><button ref={startRef} className="ps-primary" type="button" disabled={!save.ready} onClick={play}><span className="ps-launch-main">יאללה, לרוץ! <span aria-hidden="true">⚡</span></span><span className="ps-launch-world" aria-hidden="true"><i/>{world.name}</span></button></div>
    <button type="button" className="ps-secondary ps-records-link" data-nav="records-home" onClick={()=>swapTab('records')}>♛ טבלת שיאים</button>
    <section className="ps-section" aria-label="בחירת עולם"><div className="ps-section-title"><h2>לאן רצות?</h2><span>{worlds.length} עולמות</span></div>
    <div className="ps-worlds">{worlds.map((w,i)=>{const owned=ownsWorld(profile,i),sel=i===profile.world;return <button style={{'--world-bg':w.sky[2],'--world-edge':w.sky[1]} as React.CSSProperties} type="button" key={w.name} data-world={i} data-owned={owned?'1':'0'} aria-pressed={sel} disabled={!save.ready} onClick={()=>chooseWorld(i)}><span className={'ps-world-mark ps-world-icon-'+i} aria-hidden="true"><i/><em/></span><span><strong>{w.name}</strong><small>{w.sub}</small></span>{sel?<i aria-hidden="true">✓</i>:!owned?<em className="ps-world-lock" aria-hidden="true"><span className="ps-world-coin"/>{fmt(worldPrices[i])}</em>:null}</button>;})}</div>
    {confirmWorld!=null&&<div className="ps-purchase ps-world-purchase" role="region" aria-label="אישור פתיחת רקע"><p>לפתוח את הרקע {worlds[confirmWorld].name} ב־{fmt(worldPrices[confirmWorld])} מטבעות?</p><button type="button" className="ps-primary" onClick={()=>buyWorld(confirmWorld)}>לפתוח את {worlds[confirmWorld].name}</button><button type="button" className="ps-secondary" onClick={()=>setConfirmWorld(null)}>ביטול</button></div>}
    {message&&<p className="ps-message" role="status">{message}</p>}
    </section>
    </div>
   </div>}
   <dialog ref={gameDialog} className="ps-immersive" aria-label={`משחק ריצה ${world.name}`} onCancel={e=>{e.preventDefault();if(mode==='running')pause();else if(mode==='pause')resume();else if(mode==='end')leaveGame();}}>
    <div ref={gameStage} className={'ps-stage ps-stage-'+mode} data-mode={mode}>
    {mode!=='home'&&race&&<>
      <div className="ps-playfield">
      <canvas ref={setGameGL} className="ps-scene3d ps-scene-game" width={448} height={936} aria-hidden="true"/>
      <canvas ref={gameCanvas} width={448} height={936} className="ps-game-art" aria-label="מסלול ריצה עם שלושה נתיבים" onPointerDown={e=>{if(mode!=='running')return;pointer.current={x:e.clientX,y:e.clientY,id:e.pointerId,acted:false};e.currentTarget.setPointerCapture?.(e.pointerId);}} onPointerMove={onSwipeMove} onPointerUp={onSwipeEnd} onPointerCancel={()=>{pointer.current=null;}}/>
      {mode==='running'&&hud.chiliT>0&&<div className="ps-chili-flash" aria-hidden="true" style={{opacity:.35+.55*Math.abs(Math.sin(hud.chiliT*9))}}/>}
      {mode==='running'&&hud.magnetT>0&&<div className="ps-magnet-glow" aria-hidden="true" style={{opacity:.35+.45*Math.abs(Math.sin(hud.magnetT*5.5))}}/>}
      {mode==='running'&&hud.nearFlash>0&&<div className="ps-nearflash" role="status" data-near={hud.nearMiss} style={{opacity:Math.min(1,hud.nearFlash*2.2),transform:`scale(${(1+.12*Math.min(1,(NEAR_FLASH-hud.nearFlash)*6)).toFixed(3)})`}}><span aria-hidden="true">😮</span> אופס! כמעט נתפסת!</div>}
      {mode==='running'&&(hud.magnetT>0||hud.chiliT>0)&&<div className="ps-countdown" role="status" aria-label="זמן הכוחות שנשאר">
        {([['magnet',hud.magnetT],['chili',hud.chiliT]] as const).filter(row=>row[1]>0).map(([k,t])=>{const secs=Math.max(1,Math.ceil(t)),hot=secs<=3;return <div key={k} className={'ps-countdown-row'+(hot?' ps-countdown-hot':'')} data-power={k} data-secs={secs} data-time={t.toFixed(2)} data-hot={hot?'1':'0'}><span aria-hidden="true">{powIcon(k)}</span><b>{powLabel(k)}</b><i>{secs}</i></div>;})}
      </div>}
      {cut&&mode==='running'&&race.chaser!==toto.id&&<CopCut kind={cut} photo={copPhoto}/>}
      {speedFlash>0&&mode==='running'&&<div className="ps-speedflash" role="status" aria-label="עברת שלב" data-tier={speedFlash}><span className="ps-slab ps-slab-stage"><span className="ps-slab-cap" aria-hidden="true"/><strong className="ps-slab-title">עברת שלב!</strong><span className="ps-slab-sub"><span aria-hidden="true">⚡</span> מהירות <b>×{speedFactor(speedFlash).toFixed(1)}</b></span><span className="ps-slab-cap ps-slab-cap-end" aria-hidden="true"/></span></div>}
      {mode==='running'&&warnings.includes('1')&&<div className="ps-warnings" dir="ltr" aria-label="מכשול מתקרב">{(front?warnings:warnings.split('').reverse().join('')).split('').map((v,i)=><span key={i} data-danger={v}>{v==='1'?'!':''}</span>)}</div>}
      {mode==='running'&&callout&&<div className="ps-callout" role="status" data-call={callout}><span aria-hidden="true">⚠</span> {callout}</div>}
      {mode==='running'&&tip&&<div className="ps-coach" role="status" data-tip={tip}><span aria-hidden="true">{tip==='move'?'◀ ▶':tip==='jump'?'⬆':'⬇'}</span> {tip==='move'?'החליקי לצדדים או לחצי על החצים — ככה מחליפים מסלול':tip==='jump'?'לחצי על החץ למעלה או החליקי למעלה — ככה קופצים מעל מכשול':'לחצי על החץ למטה או החליקי למטה — ככה מתכופפים מתחת לקורה'}</div>}
      <div className="ps-hud" dir="rtl">
       <div className="ps-run-stats" dir="rtl" data-power={powerName(hud.magnetT,hud.chiliT)}>
       <div className="ps-stat ps-dist"><span className="ps-stat-ico ps-ico-flag" aria-hidden="true"/><small>מרחק</small><b data-val="score" dir="ltr">{metres(hud.score)}</b></div>
       <div className="ps-stat ps-gold"><span className="ps-stat-ico ps-ico-coin" aria-hidden="true"/><small>{coinWord}</small><b data-val="coins">{fmt(hud.coins)}</b></div>
       <div className={'ps-stat ps-speed'+(hud.chiliT>0?' ps-hot':'')} data-tier={hud.tier} data-speed={(speedFactor(hud.tier)*(hud.chiliT>0?2:1)).toFixed(2)} title="מהירות הריצה"><span className="ps-stat-ico ps-ico-bolt" aria-hidden="true"/><small>מהירות</small><b>×{(speedFactor(hud.tier)*(hud.chiliT>0?2:1)).toFixed(1)}</b></div>
       </div>
       {mode==='running'&&(hud.magnetT>0||hud.chiliT>0)&&<div className="ps-hud-powers">
       {mode==='running'&&hud.magnetT>0&&<div className="ps-power" data-power="magnet" data-skin={tz?'pole':'magnet'} data-time={hud.magnetT.toFixed(2)} role="status"><span aria-hidden="true">{powIcon('magnet')}</span><b>{powLabel('magnet')}</b><i>{Math.max(1,Math.ceil(hud.magnetT))}</i></div>}
       {mode==='running'&&hud.chiliT>0&&<div className="ps-power" data-power="chili" data-skin={tz?'sufganiyah':'chili'} data-time={hud.chiliT.toFixed(2)} role="status"><span aria-hidden="true">{powIcon('chili')}</span><b>{powLabel('chili')}</b><i>{Math.max(1,Math.ceil(hud.chiliT))}</i></div>}
       </div>}
      </div>
      </div>
      <div className="ps-runfoot">
      <div className="ps-run-tools" dir="rtl">
      <div className="ps-race-cast" dir="rtl" aria-label="הדמויות בריצה"><div className="ps-cast-runner" data-active-runner={race.runner}><Face src={getGirl(race.runner).photo} name={getGirl(race.runner).name} tint={getGirl(race.runner).tint}/><span><b>{getGirl(race.runner).name}</b><small>את רצה</small></span></div>
      <div className="ps-chase" data-chaser={race.chaser} data-runner={race.runner}><Face src={castPhoto(race.chaser)} name={castFor(race.chaser).name} tint={castFor(race.chaser).tint}/><span><b>{castFor(race.chaser).name}</b><small>{race.stare>0?(castFor(race.chaser).male?'מסתכל עלייך':'מסתכלת עלייך'):(castFor(race.chaser).male?'רודף!':'רודפת!')}</small></span></div></div>
       <button className="ps-view-toggle" type="button" aria-label={front?'מצלמה מאחור':'מצלמה מקדימה'} aria-pressed={front} onClick={toggleView} disabled={mode!=='running'}><span aria-hidden="true">◉</span> {front?'מאחור':'מקדימה'}</button>
       <button className="ps-pause" type="button" ref={focusRef} onClick={pause} disabled={mode!=='running'} aria-label="השהיה">Ⅱ</button>
      </div>
      <div className="ps-controls" dir="ltr" aria-label="לחצני ריצה"><button type="button" aria-label="שמאלה" disabled={mode!=='running'} onClick={()=>control(-1)}>←</button><button type="button" aria-label="קפיצה" disabled={mode!=='running'} onClick={()=>control(0)}>↑</button><button type="button" aria-label="ימינה" disabled={mode!=='running'} onClick={()=>control(1)}>→</button><button type="button" className="ps-duck" aria-label="התכופפות" disabled={mode!=='running'} onClick={()=>control(2)}>↓</button></div>
      </div>
      {banner&&<div key={banner.id} className="ps-banner" role="status" data-banner={banner.kind}><span className={'ps-slab ps-slab-'+banner.kind}>
        <span className="ps-slab-cap" aria-hidden="true"/><strong className="ps-slab-title">{banner.title}</strong>
        {banner.sub&&<span className="ps-slab-sub">{banner.sub}</span>}
        <span className="ps-slab-cap ps-slab-cap-end" aria-hidden="true"/>
        {Array.from({length:10},(_,i)=><span key={i} className="ps-slab-spark" style={{'--i':i} as React.CSSProperties} aria-hidden="true">✦</span>)}
      </span></div>}
      {mode==='pause'&&<div className="ps-shade"><section className="ps-result"><span aria-hidden="true">Ⅱ</span><h2>רגע לנשום</h2><button type="button" className="ps-primary" onClick={resume}>להמשיך לרוץ</button><button type="button" className="ps-secondary" onClick={()=>finish(race)}>לסיים את הריצה</button></section></div>}
      {mode==='end'&&<div className="ps-shade"><section className="ps-result">{race.reason==='crash'?(race.chaser!==toto.id?<CopCut kind="smile" className="ps-copcut-mini" photo={copPhoto}/>:<span aria-hidden="true">🐶</span>):<span aria-hidden="true">⚑</span>}<h2>{race.reason==='crash'?'נתפסת!':'הריצה הסתיימה'}</h2><p className="ps-captured">{race.reason==='crash'?`${castFor(race.chaser).name} ${castFor(race.chaser).male?'השיג':'השיגה'} אותך`:`${getGirl(race.runner).name} רצה עד הסוף`}</p><div className="ps-resultscores"><div><b>{metres(hud.score)}</b><small>מרחק</small></div><div><b>{fmt(hud.coins)}</b><small>מטבעות לבנק</small></div></div>
{race.reason==='crash'&&!continued&&(profile.coins>=CONTINUE_COST
 ?<button type="button" className="ps-continue" data-val="continue" onClick={doContinue}>המשך מאותה נקודה (5000)</button>
 :<button type="button" className="ps-continue" data-val="continue" disabled aria-disabled="true">המשך מאותה נקודה (5000)</button>)}
{race.reason==='crash'&&!continued&&profile.coins<CONTINUE_COST&&<p className="ps-continue-note" role="status">המשך עולה 5000 מטבעות — חסרים {fmt(CONTINUE_COST-profile.coins)} מטבעות</p>}
{saved!=='saved'&&(admin
 ?<p className="ps-save-admin" role="status" data-val="admin-no-save">♛ במצב מנהל לא נשמרים שיאים חדשים. שיאים קיימים אפשר לתקן בפאנל הניהול.</p>
 :(saveOpen
 ?<div className="ps-save-form" role="group" aria-label="שמירת שיא">
    <label htmlFor="ps-save-name">השם שלך</label>
    <input id="ps-save-name" className="ps-save-name" data-val="save-name" type="text" value={saveName} onChange={e=>setSaveName(e.target.value)} maxLength={NAME_MAX} placeholder="איך קוראים לך?" disabled={saved==='saving'} autoComplete="off" enterKeyHint="done" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void saveRecord();}}}/>
    <div className="ps-save-actions"><button type="button" className="ps-primary" data-val="save-confirm" onClick={()=>void saveRecord()} disabled={saved==='saving'||!saveName.trim()}>{saved==='saving'?'שומרת…':'שמור שיא'}</button><button type="button" className="ps-secondary" onClick={()=>{setSaveOpen(false);setSaveNote('');}} disabled={saved==='saving'}>ביטול</button></div>
   </div>
 :<button type="button" className="ps-secondary ps-save-open" data-val="save-record" onClick={openSave}>♛ שמור שיא</button>))}
{saved==='saved'?<p className="ps-save-done" role="status" data-val="save-note">{saveNote||'✓ השיא נשמר'}</p>:(saveNote&&<p className="ps-save-note" role="status" data-val="save-note">{saveNote}</p>)}<button type="button" className="ps-primary" onClick={play}>עוד ריצה ⚡</button><button type="button" className="ps-secondary" onClick={leaveGame}>בחזרה למסלול</button></section></div>}
    </>}
    </div>
   </dialog>
   {mode==='home'&&<div className="ps-home-help"><p className="ps-tip">החליקי לצדדים כדי לזוז, למעלה כדי לקפוץ ולמטה כדי להתכופף, או השתמשי בחצים שעל המסך. כשרכבת מתקרבת, עִברי לנתיב אחר.</p><button type="button" className="ps-secondary ps-replay" onClick={()=>setIntroReplay(n=>n+1)}>▶ איך משחקים</button></div>}
  </>}
  {tab==='records'&&<section className="ps-section ps-pages ps-records" aria-label="טבלת שיאים" data-shared={shared==='ok'?'1':shared==='local'?'0':''} data-refreshed={refreshed}>
    <div className="ps-section-title"><h2>שיאים</h2><span>{shared==='ok'?'טבלה משותפת':'שיאים במכשיר הזה'}</span><button type="button" className="ps-secondary ps-records-refresh" data-val="records-refresh" aria-label="רענון טבלת השיאים" aria-busy={refreshing} disabled={refreshing} onClick={()=>syncShared(true)}><span aria-hidden="true">↻</span> {refreshing?'מרענן…':'רענן'}</button></div>
    {shared==='local'&&<small className="ps-records-offline" role="status">הטבלה המשותפת לא זמינה כרגע — ננסה שוב ברענון הבא</small>}
    <p className="ps-desc">שיאי היום מתאפסים כל חצות (לפי התאריך במכשיר). {shared==='ok'?'השיאים משותפים לכל מי שפותח את המשחק.':'אין חיבור לטבלה המשותפת — השיאים נשמרים במכשיר הזה ומתמזגים כשהיא זמינה.'}</p>
    <div className="ps-board" data-board="today">
     <div className="ps-board-head"><h3>שיאי היום</h3><span className="ps-board-date" data-date={todayKey}>{dateLabel(todayKey)}</span></div>
     {todayRows.length
      ?<ol className="ps-board-rows">{todayRows.map((r,i)=><li key={r.name+'|'+r.date} className="ps-record-row" data-rank={i+1} data-name={r.name} data-distance={r.distance} data-date={r.date}><b className="ps-rank">{i+1}</b><span className="ps-record-name">{r.name}</span><b className="ps-record-dist">{fmt(r.distance)} מ׳</b></li>)}</ol>
      :<p className="ps-board-empty">אין עדיין שיאים היום — צאו לרוץ וקבעו שיא!</p>}
    </div>
    <div className="ps-board" data-board="all">
     <div className="ps-board-head"><h3>שיאי כל הזמנים</h3><span className="ps-board-date">{allRows.length?'המובילים':'ריק'}</span></div>
     {allRows.length
      ?<ol className="ps-board-rows">{allRows.map((r,i)=><li key={r.name+'|'+r.date} className="ps-record-row" data-rank={i+1} data-name={r.name} data-distance={r.distance} data-date={r.date}><b className="ps-rank">{i+1}</b><span className="ps-record-name">{r.name}</span><b className="ps-record-dist">{fmt(r.distance)} מ׳</b><time className="ps-record-date" dateTime={r.date}>{dateLabel(r.date)}</time></li>)}</ol>
      :<p className="ps-board-empty">עוד אין שיאים — הראשונה שתשמור שיא תופיע כאן!</p>}
    </div>
    <p className="ps-records-note" role="status">{shared==='ok'?'השיאים משותפים בין כל השחקנים. אפשר להמשיך לשחק גם בלי חיבור — השיאים יישמרו במכשיר ויתמזגו בהמשך.':'השיאים נשמרים במכשיר הזה בלבד כשהטבלה המשותפת לא זמינה.'}</p>
  </section>}
  {tab==='girls'&&<section className="ps-section ps-pages" aria-label="בחירת דמות"><div className="ps-section-title"><h2>החבורה</h2><span>{profile.owned.length} מתוך {girls.length} פתוחות</span></div><p className="ps-desc">אספי מטבעות במסלול כדי לפתוח עוד חברות.</p><p className="ps-shop-bank" data-val="shop-bank" role="status"><span className="ps-inlinecoin" aria-hidden="true">✦</span> בבנק שלך: <b>{fmt(profile.coins)}</b> מטבעות</p>
    <div className="ps-girls">{girls.map(k=>{const owned=profile.owned.includes(k.id),active=k.id===g.id,afford=profile.coins>=k.price;
     return <article className={'ps-girl'+(active?' ps-picked':'')+(k.id==='shaked'?' ps-legend':'')} key={k.id} style={{'--girl':k.tint} as React.CSSProperties} data-girl={k.id} data-buyable={owned?'0':'1'} data-afford={owned||afford?'1':'0'}
      onClick={e=>{if(!save.ready||active)return;if((e.target as HTMLElement).closest('button'))return;choose(k);}}>
      <div className="ps-portrait"><Face src={k.photo} name={k.name} tint={k.tint}/>{k.id==='shaked'&&<span className="ps-badge">✦ אגדית</span>}{active&&<span className="ps-badge">✓ נבחרה</span>}</div>
      <div className="ps-girl-info"><h3>{k.name}</h3><small data-val="best">שיא מרחק: <b>{fmt(profile.scores[k.id])}</b></small>
      {/* D29: every girl's price is on her card, including the one you start with (so the four new
          prices are all visible in the shop, not only the ones still locked). */}
      <small data-val="price">שווי {fmt(k.price)}</small>
      <button type="button" disabled={!save.ready||active} onClick={e=>{e.stopPropagation();choose(k);}} aria-label={owned?`לבחור את ${k.name}`:`פתיחת ${k.name} ב-${k.price} מטבעות`}>{active?'רוצי עכשיו':owned?'לבחור':<><span className="ps-inlinecoin">{nums}</span> לפתוח ב־{fmt(k.price)}</>}</button>
      {!owned&&<small className="ps-girl-left" data-val="left">{afford?`נשאר לך ${fmt(profile.coins-k.price)} מטבעות`:`חסרים ${fmt(k.price-profile.coins)} מטבעות`}</small>}</div>
     </article>;
    })}</div>
    {confirm&&<div className="ps-purchase" role="region" aria-label="אישור פתיחת דמות"><p>לפתוח את {confirm.name} ב־{fmt(confirm.price)} מטבעות?</p><button type="button" className="ps-primary" onClick={()=>{const girl=confirm;write(p=>unlock(p,girl));setConfirm(null);setMessage(`${girl.name} פתוחה ונבחרה לריצה!`);celebrate(girl);}}>לפתוח את {confirm.name}</button><button type="button" className="ps-secondary" onClick={()=>setConfirm(null)}>ביטול</button></div>}
    {message&&<p className="ps-message" role="status">{message}</p>}
  </section>}
  {tab==='wardrobe'&&<section className="ps-section ps-pages" aria-label="ארון הבגדים"><div className="ps-section-title"><h2>הארון</h2><span>הלוק של {wardrobeGirl.name}</span></div>
   {profile.owned.length>1&&<div className="ps-look-swatches" aria-label="לבחור את מי להלביש">{girls.filter(k=>profile.owned.includes(k.id)).map(k=><button key={k.id} type="button" aria-pressed={k.id===wardrobeGirl.id} onClick={()=>{setLooksId(k.id);setPendingFit(null);setMessage('');}}>{k.name}</button>)}</div>}
   {/* D32: five hair cuts, the same five for every girl, and each girl keeps her own pick. */}
   <div className="ps-hair" role="group" aria-label={`שיער של ${wardrobeGirl.name}`}><span className="ps-hair-title" aria-hidden="true">שיער</span>{hairStyles.map((h,i)=><button type="button" key={h.id} className="ps-hair-option" data-hair={h.id} data-hair-index={i} aria-pressed={hairIdx===i} onClick={()=>{setMessage('');write(p=>setHair(p,wardrobeGirl.id,i));}}>{h.label}</button>)}</div>
   {/* D39: the pet that runs behind her — the same five choices for every girl, each keeping her own. */}
   <div className="ps-pets" role="group" aria-label={`חיית מחמד של ${wardrobeGirl.name}`}><span className="ps-pets-title" aria-hidden="true">חייה</span>{pets.map(pet=><button type="button" key={pet.id} className="ps-pet-option" data-pet={pet.id} data-pet-index={pets.indexOf(pet)} aria-pressed={petIdx===pet.id} onClick={()=>{setMessage('');write(p=>setPet(p,wardrobeGirl.id,pet.id));}}>{pet.label}</button>)}</div>
   <div className="ps-wardrobe"><div className="ps-mirror" aria-label={`סיבוב התלת-ממד של ${wardrobeGirl.name}`}
    onPointerDown={e=>{dragRef.current={x:e.clientX,a:spinRef.current};grabSpin();e.currentTarget.setPointerCapture?.(e.pointerId);}}
    onPointerMove={e=>{const d=dragRef.current;if(!d)return;spinRef.current=d.a+(e.clientX-d.x)*.013;}}
    onPointerUp={letGoSpin} onPointerCancel={letGoSpin}><canvas className="ps-mirror-fallback" aria-label={`תלבושת של ${wardrobeGirl.name}`} ref={mirror} width={600} height={420}/><canvas ref={setMirrorGL} className="ps-mirror-3d" width={640} height={620} aria-hidden="true"/><div className="ps-fitting-id"><Face src={wardrobeGirl.photo} name={wardrobeGirl.name} tint={wardrobeGirl.tint}/><span><strong>{wardrobeGirl.name}</strong><small data-val="hair">{hairLook.label}</small><small data-val="pet">{petLabel||'בלי חיית מחמד'}</small></span></div><span className="ps-spin-hint" data-val="spin-hint">{spinAuto?'גררי לסובב ↻':'הסתובבות עצרה — ↻ ממשיכה'}</span><button type="button" className="ps-spin-resume" data-val="spin-resume" aria-label="חידוש הסיבוב האוטומטי" aria-pressed={spinAuto} disabled={spinAuto} onClick={resumeSpin}><span aria-hidden="true">↻</span></button></div>
   <div className="ps-looks"><div className="ps-look-cats" aria-label="סוג פריט">{selections.map(row=><button key={row.key} type="button" aria-pressed={lookCategory===row.key} onClick={()=>{setLookCategory(row.key);setPendingFit(null);setMessage('');}}>{row.key==='pants'?'מכנס':row.label}</button>)}</div>{selections.filter(row=>row.key===lookCategory).map(row=><fieldset key={row.key}><legend>{row.label}</legend><div>{row.items.map((item,i)=>{const owns=fitOwns(profile,row.key,i),price=garmentPrices[row.key][i],wearing=look[row.key]===i;return <button type="button" key={item} className="ps-garment-option" aria-pressed={wearing} data-state={wearing?'worn':owns?'owned':'buy'} data-afford={owns||profile.coins>=price?'1':'0'} disabled={!save.ready} onClick={()=>{setPendingFit(null);setMessage('');if(owns)write(p=>fit(p,wardrobeGirl.id,row.key,i));else if(profile.coins>=price)setPendingFit({kind:row.key,index:i});else setMessage(`צריך עוד ${fmt(price-profile.coins)} מטבעות בשביל ${item}.`);}}><Garment kind={row.key} index={i}/><span>{item}</span><small>{wearing?'✓ נלבש':owns?(price?'לבש':'חינם'):`✦ ${fmt(price)}`}</small></button>;})}</div></fieldset>)}</div></div>

   {pendingFit&&<div className="ps-purchase ps-fit-purchase" role="region" aria-label="אישור קנייה בארון"><p>לקנות ולהלביש {selections.find(x=>x.key===pendingFit.kind)?.items[pendingFit.index]} ב־{fmt(garmentPrices[pendingFit.kind][pendingFit.index])} מטבעות?</p><button type="button" className="ps-primary" onClick={()=>{write(p=>fit(p,wardrobeGirl.id,pendingFit.kind,pendingFit.index,true));setPendingFit(null);setMessage('הפריט בארון כבר לבוש!');}}>לקנות ולהלביש</button><button type="button" className="ps-secondary" onClick={()=>setPendingFit(null)}>ביטול</button></div>}
   <section className="ps-worldshop" aria-label="רקעים לחנות"><div className="ps-section-title"><h3>רקעים לחנות</h3><span>{(profile.worlds||[0]).length} מתוך {worlds.length} פתוחים</span></div>
    <div className="ps-worlds ps-world-shop">{worlds.map((w,i)=>{const owned=ownsWorld(profile,i),sel=i===profile.world;return <button style={{'--world-bg':w.sky[2],'--world-edge':w.sky[1]} as React.CSSProperties} type="button" key={w.name} data-world={i} data-owned={owned?'1':'0'} aria-pressed={sel} disabled={!save.ready} onClick={()=>chooseWorld(i)}><span className={'ps-world-mark ps-world-icon-'+i} aria-hidden="true"><i/><em/></span><span><strong>{w.name}</strong><small>{owned?(sel?'נבחר':'פתוח'):`✦ ${fmt(worldPrices[i])} מטבעות`}</small></span>{sel&&<i aria-hidden="true">✓</i>}</button>;})}</div>
    {confirmWorld!=null&&<div className="ps-purchase ps-world-purchase" role="region" aria-label="אישור פתיחת רקע"><p>לפתוח את הרקע {worlds[confirmWorld].name} ב־{fmt(worldPrices[confirmWorld])} מטבעות?</p><button type="button" className="ps-primary" onClick={()=>buyWorld(confirmWorld)}>לקנות את {worlds[confirmWorld].name}</button><button type="button" className="ps-secondary" onClick={()=>setConfirmWorld(null)}>ביטול</button></div>}
   </section>
   {message&&<p className="ps-message" role="status">{message}</p>}
  </section>}
  {adminStage==='code'&&<AdminCode onOk={()=>{setAdminMode(adminOn());setAdminStage('open');}} onCancel={()=>setAdminStage('')}/>}
  {adminStage==='open'&&<Admin profile={profile} write={write} records={records} onRecords={applyRecords} onAdminChange={setAdminMode} onClose={()=>setAdminStage('')}/>}
  {bought&&<div className="ps-bought" role="status" aria-live="polite" aria-label={`${bought.name} נרכשה`} data-bought={bought.id}>
   <div className="ps-bought-card">
    <span className="ps-bought-glow" aria-hidden="true"/>
    <i className="ps-bought-table" aria-hidden="true"/>
    <Face src={bought.photo} name={bought.name} tint={bought.tint}/>
    {Array.from({length:11},(_,i)=><span key={i} className="ps-bought-spark" style={{'--i':i} as React.CSSProperties} aria-hidden="true">✦</span>)}
    <strong className="ps-bought-stamp">נרכש!</strong>
   </div>
  </div>}
  {mode!=='running'&&<footer className="ps-footer" role="status">✦ <span>{save.status==='saved'?'מטבעות, שיאים ולוקים נשמרים במכשיר הזה.':!save.ready?'טוענת את המשחק…':save.status==='saving'?'שומרת את ההתקדמות…':'ההתקדמות לא נשמרת כשתסגרי את הדף.'}</span></footer>}
 </div></FileCard>;
}
