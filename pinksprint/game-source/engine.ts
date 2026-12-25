import type { GirlId, ChaserId } from './data';
import { clamp } from './art';
export type Item={lane:number;z:number;type:'coin'|'block'|'train'|'bar';checked?:boolean;collected?:boolean;cleared?:boolean;special?:boolean};
export type Spark={x:number;y:number;vx:number;vy:number;life:number};
export type Pickup={lane:number;z:number;value:number;special:boolean};
export type Race={runner:GirlId;chaser:ChaserId;world:number;t:number;lane:number;visualLane:number;air:number;crouch:number;roof:number;ride:Item|null;coins:number;score:number;tier:number;tierFlash:number;speed:number;travel:number;wave:number;next:number;scroll:number;items:Item[];sparks:Spark[];pickups:Pickup[];status:'running'|'pause'|'end';reason:'crash'|'quit';coinFlash:number;stare:number;fall:number;catchT:number;};
/** Jump arc: JUMP_TIME seconds in the air, JUMP_HEIGHT pixels at the apex, CLEAR_HEIGHT clears a block. */
export const JUMP_TIME=.70,JUMP_HEIGHT=100,CLEAR_HEIGHT=30;
export const CROUCH_TIME=.62;
/** Before the chase starts the policewoman stands still and stares at the camera for STARE_TIME.
 *  Long enough for the close-up of her face to play out before the run starts. */
export const STARE_TIME=1.6;
/** A crash does not cut straight to the result screen: the runner stumbles and falls for FALL_TIME. */
export const FALL_TIME=.72;
/** After the fall the policewoman catches her up and holds her for CATCH_TIME before the result screen.
 *  Long enough for her to turn to the camera and grin at you. */
export const CATCH_TIME=1.3;
/** Every coin is worth COIN_VALUE points; the rare golden coin is worth SPECIAL_VALUE. */
export const COIN_VALUE=10,SPECIAL_VALUE=50;
/** Hitbox in track space: z=0 at the horizon, z=1 at the runner. */
export const RUNNER_Z=.985,RUNNER_DEPTH=.06;
export const BODY_HALF=.28,BLOCK_HALF=.18,TRAIN_HALF=.33,COIN_HALF=.18,BAR_HALF=.30;
export const BLOCK_DEPTH=.09,TRAIN_DEPTH=.20,BAR_DEPTH=.05;
/** How far you have to be ducked (0..1) to slip under a low bar gate. */
export const BAR_DUCK=.25;
/** The roof of a train/bus is a walkable floor: ROOF_HEIGHT px above the ground, starting ROOF_NOSE in
 *  front of the item's z and running ROOF_TAIL back from it (the car body behind the cab).
 *  ROOF_LAND is how high a jump has to be over the vehicle to count as landing on the roof: making it
 *  a little below ROOF_HEIGHT keeps the hop onto the roof winnable instead of frame-perfect. */
export const ROOF_HEIGHT=86,ROOF_NOSE=.06,ROOF_TAIL=.32,DROP_SPEED=560,ROOF_LAND=ROOF_HEIGHT*.72;
/** A paired vehicle spawns VEHICLE_GAP behind the one in front of it, so its roof picks up where the
 *  first roof ends: that is the gap a jump across the lanes has to clear. */
export const VEHICLE_GAP=.36;
/** Speed tiers: every TIER_POINTS of score the run gets TIER_STEP faster, up to MAX_TIER. */
export const BASE_SPEED=.26,TIER_POINTS=1000,TIER_STEP=1.22,MAX_TIER=4,TIER_FLASH=1.6;
export const tierOf=(score:number)=>clamp(Math.floor(score/TIER_POINTS),0,MAX_TIER);
export const speedFactor=(tier:number)=>Math.pow(TIER_STEP,clamp(tier,0,MAX_TIER));
export const tierSpeed=(tier:number)=>BASE_SPEED*speedFactor(tier);
export function makeRace(runner:GirlId,chaser:ChaserId,world:number):Race {
 return {runner,chaser,world,t:0,lane:0,visualLane:0,air:0,crouch:0,roof:0,ride:null,coins:0,score:0,tier:0,tierFlash:0,speed:BASE_SPEED,travel:0,wave:0,next:.15,scroll:0,items:[],sparks:[],pickups:[],status:'running',reason:'quit',coinFlash:0,stare:STARE_TIME,fall:0,catchT:0};
}
const live=(r:Race)=>r.status==='running'&&r.stare<=0&&r.reason!=='crash';
export function move(r:Race,delta:number){if(live(r))r.lane=clamp(r.lane+delta,-1,1);}
/** Jump from the ground or off a vehicle roof; not while the drop from an ended roof is still going. */
export function jump(r:Race){if(live(r)&&r.air<=0&&r.crouch<=0&&(r.roof<=0||r.ride))r.air=JUMP_TIME;}
/** Duck: lowers the runner (smaller hitbox) and blocks jumping for CROUCH_TIME. */
export function crouch(r:Race){if(live(r)&&r.air<=0&&r.crouch<=0)r.crouch=CROUCH_TIME;}
export const height=(r:Race)=>r.air>0?Math.sin((r.air/JUMP_TIME)*Math.PI)*JUMP_HEIGHT:0;
/** Total height above the track, in the same px units as height(): 0 on the ground, ROOF_HEIGHT on a roof. */
export const altitude=(r:Race)=>r.roof+height(r);
export const crouchAmount=(r:Race)=>r.crouch>0?clamp(Math.min((CROUCH_TIME-r.crouch)/.09,r.crouch/.14),0,1):0;
/** Solid overlap in z: an obstacle whose front reached `z` spans [z-depth,z] and touches the runner slab
 *  [RUNNER_Z,RUNNER_Z+RUNNER_DEPTH]. The widest frame step (~.075) is smaller than the narrowest overlap
 *  band (~.15), so testing every frame cannot tunnel through an obstacle. */
const touchesRunner=(z:number,depth:number)=>z>=RUNNER_Z&&z-depth<=RUNNER_Z+RUNNER_DEPTH;
/** Is a vehicle's walkable roof under the runner? */
const roofUnder=(z:number)=>z+ROOF_NOSE>=RUNNER_Z&&z-ROOF_TAIL<=RUNNER_Z+RUNNER_DEPTH;
const keepItem=(r:Race)=>(o:Item)=>!o.collected&&(o.type==='train'?(o.z<1.34||o===r.ride):o.z<1.24);
/** How often a wave puts a golden coin (worth five normal ones) in its coin line. */
export const GOLDEN_CHANCE=.28;
function wave(r:Race, rng:()=>number){
 const n=r.wave++, first=n===0, lane=first?0:Math.floor(rng()*3)-1;
 const add=(l:number,z:number,type:Item['type'],special=false)=>{const it:Item=special?{lane:l,z,type,special:true}:{lane:l,z,type};r.items.push(it);return it;};
 if(first){for(let k=0;k<7;k++)add(0,.03-k*.073,'coin',k===3);return;}
 const block=n===1?0:lane;
 const isTrain=n===1||n%3!==0;
 add(block,isTrain?-.19:.04,isTrain?'train':'block');
 const free=[-1,0,1].filter(x=>x!==block);
 const safe=n===1?(rng()<.5?-1:1):free[rng()<.5?0:1];
 const other=free.find(x=>x!==safe);
 // A second vehicle in the third lane, a little further back: its roof starts where the first one's
 // ends, so a jump off the first roof across the lanes lands on the second.
 const pair=isTrain&&n>=3&&other!==undefined&&rng()<.34;
 if(pair)add(other,-.19-VEHICLE_GAP,'train');
 // A low bar gate hangs over the coin line: the only way through is to duck, jumping lifts you into it.
 const bar=n>=2&&rng()<.42;
 if(bar)add(safe,.135,'bar');
 const coins:Item[]=[];
 for(let k=0;k<6;k++){if(bar&&k<2)continue;coins.push(add(safe,.12-k*.073,'coin'));}
 // One golden coin at the back of the line, now and then.
 if(coins.length&&rng()<GOLDEN_CHANCE)coins[coins.length-1].special=true;
 if(!pair&&n>=4&&n%3===0)add(other??0,.04,'block');
 if(!isTrain&&n%4===3)for(let k=0;k<3;k++)add(block,.01-k*.085,'coin');
}
export function tick(r:Race,dt:number,rng=Math.random){
 if(r.status!=='running')return;
 // The stare: she stands still and looks at you, the track holds its breath, nothing moves yet.
 if(r.stare>0){r.stare=Math.max(0,r.stare-dt);return;}
 // The fall and the catch: the track slides to a halt, no new waves and no more pickups, then the run ends.
 if(r.reason==='crash'){
  if(r.fall>0)r.fall=Math.max(0,r.fall-dt);else r.catchT=Math.min(CATCH_TIME,r.catchT+dt);
  r.speed*=Math.exp(-4.4*dt);
  r.visualLane+=(r.lane-r.visualLane)*Math.min(1,dt*15);r.air=0;r.crouch=Math.max(0,r.crouch-dt);r.coinFlash=Math.max(0,r.coinFlash-dt);
  r.tierFlash=Math.max(0,r.tierFlash-dt);
  r.ride=null;r.roof=Math.max(0,r.roof-DROP_SPEED*dt);
  r.travel+=r.speed*dt;r.scroll=(r.scroll+r.speed*dt)%1;
  for(const e of r.items)e.z+=r.speed*dt*(e.type==='train'?1.23:1);
  for(const p of r.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;}
  r.sparks=r.sparks.filter(p=>p.life>0);
  r.items=r.items.filter(keepItem(r));
  if(r.fall<=0&&r.catchT>=CATCH_TIME)r.status='end';
  return;
 }
 r.t+=dt;r.score=Math.floor(r.t*36);
 // Every TIER_POINTS the run steps up a speed tier; the change is flagged so the HUD can shout about it.
 const tier=tierOf(r.score);
 if(tier>r.tier){r.tier=tier;r.tierFlash=TIER_FLASH;}
 r.tierFlash=Math.max(0,r.tierFlash-dt);
 r.speed+=(tierSpeed(tier)-r.speed)*(1-Math.exp(-dt/.30));
 const v=r.speed;r.travel+=v*dt;
 r.visualLane+=(r.lane-r.visualLane)*Math.min(1,dt*15);r.air=Math.max(0,r.air-dt);r.crouch=Math.max(0,r.crouch-dt);r.scroll=(r.scroll+v*dt)%1;
 r.coinFlash=Math.max(0,r.coinFlash-dt);
 if(r.t>=r.next){wave(r,rng);r.next=r.t+Math.max(1.22,2.02-r.t*.009);}
 const duck=crouchAmount(r), half=BODY_HALF-.10*duck, alt=altitude(r), airborne=alt>=CLEAR_HEIGHT;
 const crash=()=>{r.reason='crash';r.fall=FALL_TIME;};
 for(const e of r.items){
  e.z+=v*dt*(e.type==='train'?1.23:1);
  const gap=Math.abs(e.lane-r.visualLane);
  if(e.type==='train'){
   const under=gap<=half+TRAIN_HALF, overRoof=under&&roofUnder(e.z);
   if(r.ride===e){if(!overRoof)r.ride=null;continue;}
   // A jump that gets her above the roof lets her land on it and run along it. This is also how she
   // hops from one roof to the next: mid-air over the neighbouring lane, its roof catches her.
   if(overRoof&&alt>=ROOF_LAND){r.ride=e;r.roof=ROOF_HEIGHT;r.air=0;r.crouch=0;continue;}
   // Below roof level the train is solid the whole way: no jumping over it, no passing through it.
   if(touchesRunner(e.z,TRAIN_DEPTH)&&under){crash();break;}
   continue;
  }
  if(e.type==='block'){
   // Blocks are solid: they have to be jumped over or avoided lane-wise, the whole time they overlap.
   if(!e.cleared&&touchesRunner(e.z,BLOCK_DEPTH)&&gap<=half+BLOCK_HALF){
    if(airborne)e.cleared=true;else{crash();break;}
   }
   continue;
  }
  if(e.type==='bar'){
   // A low bar gate: only a crouch gets you under it, a jump lifts you right into it.
   if(!e.cleared&&touchesRunner(e.z,BAR_DEPTH)&&gap<=half+BAR_HALF){
    if(duck>=BAR_DUCK)e.cleared=true;else{crash();break;}
   }
   continue;
  }
  if(e.collected||e.z<RUNNER_Z)continue;
  if(gap>half+COIN_HALF)continue;
  e.collected=true;const value=e.special?SPECIAL_VALUE:COIN_VALUE;r.coins+=value;r.coinFlash=.23;r.pickups.push({lane:e.lane,z:e.z,value,special:!!e.special});
 }
 // The roof ran out from under her: she drops back down onto the track. While she is still in the
 // air (a hop off the roof) her jump arc holds the height, so a neighbouring roof can catch her.
 if(r.roof>0&&!r.ride&&r.air<=0)r.roof=Math.max(0,r.roof-DROP_SPEED*dt);
 r.sparks=r.sparks.filter(p=>p.life>0);
 for(const p of r.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;}
 r.items=r.items.filter(keepItem(r));
 if(r.ride&&!r.items.includes(r.ride))r.ride=null;
}
