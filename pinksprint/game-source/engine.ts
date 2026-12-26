import type { GirlId, ChaserId } from './data';
import { clamp } from './art';
export type Item={lane:number;z:number;type:'coin'|'block'|'train'|'bar'|'magnet'|'chili';cars?:number;checked?:boolean;collected?:boolean;cleared?:boolean;special?:boolean;near?:boolean;drawn?:boolean;roof?:boolean};
export type Power='magnet'|'chili';
export type Spark={x:number;y:number;vx:number;vy:number;life:number};
export type Pickup={lane:number;z:number;value:number;special:boolean;power?:Power};
export type Race={runner:GirlId;chaser:ChaserId;world:number;t:number;lane:number;visualLane:number;air:number;crouch:number;roof:number;ride:Item|null;coins:number;score:number;tier:number;tierFlash:number;speed:number;travel:number;wave:number;next:number;scroll:number;items:Item[];sparks:Spark[];pickups:Pickup[];status:'running'|'pause'|'end';reason:'crash'|'quit';coinFlash:number;stare:number;fall:number;catchT:number;magnetT:number;chiliT:number;chiliSpeed:number;dist:number;shield:number;grace:boolean;nearMiss:number;nearFlash:number;nearCool:number;nextPower:number;nextKind:Power;bump:number;bumps:number;powerWait:number;};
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
/** Widest frame step the engine integrates in one tick. The render loop caps its dt to this too, so a
 *  slow frame can never step an obstacle right past the runner hitbox. */
export const MAX_DT=.075;
/** The roof of a train/bus is a walkable floor: ROOF_HEIGHT px above the ground, starting ROOF_NOSE in
 *  front of the item's z and running ROOF_TAIL back from it (the car body behind the cab).
 *  ROOF_LAND is how high a jump has to be over the vehicle to count as landing on the roof: making it
 *  a little below ROOF_HEIGHT keeps the hop onto the roof winnable instead of frame-perfect. */
export const ROOF_HEIGHT=86,ROOF_NOSE=.06,ROOF_TAIL=.32,DROP_SPEED=560,ROOF_LAND=ROOF_HEIGHT*.72;
/** A bar gate can be passed low or high. Low: a crouch slips under it (BAR_DUCK). High: a jump from
 *  the ground tops out at JUMP_HEIGHT, so BAR_CLEAR sits at 70% of the arc — the top third of a
 *  grounded jump clears the gate with 30 px to spare (about a 0.35 s window at any speed, D37), and a
 *  hop off a vehicle roof clears it by ROOF_HEIGHT more. Anything lower and she still hits the gate. */
export const BAR_CLEAR=JUMP_HEIGHT*.7;
/** A coin can only be picked up while it is still level with the runner (z inside her slab). A coin
 *  that has already gone past her is behind her: swerving into its lane must not vacuum it up. */
export const COIN_REACH=RUNNER_Z+RUNNER_DEPTH;
/** How many unread pickups the engine keeps for the HUD before it drops the oldest ones, so a host
 *  that stops draining r.pickups cannot make the buffer grow without bound. */
export const PICKUP_MAX=24;
/** A paired vehicle spawns VEHICLE_GAP behind the one in front of it, so its roof picks up where the
 *  first roof ends: that is the gap a jump across the lanes has to clear. */
export const VEHICLE_GAP=.36;
/** Vehicles come in three sizes: a one-car bus, the regular three-car train, and a long five-car train.
 *  The walkable roof covers the train behind the cab, so the roof is longer on a longer train. */
export const CARS_BUS=1,CARS_TRAIN=3,CARS_LONG=5,ROOF_TAIL_BUS=.11,ROOF_TAIL_LONG=.56;
export const carsOf=(o:Item)=>o.cars??CARS_TRAIN;
export const roofTailOf=(o:Item)=>carsOf(o)===CARS_BUS?ROOF_TAIL_BUS:carsOf(o)===CARS_LONG?ROOF_TAIL_LONG:ROOF_TAIL;
/** Coins rung along a vehicle's walkable roof (`item.roof`): one row per vehicle, as many as fit on
 *  that roof (a bus has room for one or two, the long five-car train for the full ROOF_COIN_MAX).
 *  They are collectable from up there — the prize for jumping onto the roof and staying on it — and
 *  the magnet drags them in from the track as well (see the magnet pull in tick). */
export const ROOF_COIN_MAX=6;
/** Only a share of the vehicles a wave draws carries a roof row (D37) — the rest have a bare roof, so
 *  a row of roof coins is a nice find instead of something every single vehicle has. Rolled with
 *  Math.random (like ROOF_GOLDEN_SHARE), never the wave rng, so the seeded obstacle stream and the
 *  coin rows on the ground stay exactly what they were. */
export const ROOF_COIN_SHARE=.35;
/** When a wave has a golden coin at all, this is the share of them that ride a vehicle roof instead
 *  of the ground line. The chance that a wave carries a golden coin stays exactly GOLDEN_CHANCE:
 *  the roofs move the golden up, they do not add more of them. */
export const ROOF_GOLDEN_SHARE=.45;
/** The z speed of a vehicle and of anything riding on its roof (a train runs 1.23x a block). */
const paceOf=(e:Item)=>e.type==='train'||e.roof?1.23:1;
/** Speed tiers: every TIER_POINTS of score the run gets 10% faster (TIER_STEP), up to MAX_TIER. */
export const BASE_SPEED=.26,TIER_POINTS=500,TIER_STEP=1.10,MAX_TIER=8,TIER_FLASH=1.6;
export const tierOf=(score:number)=>clamp(Math.floor(score/TIER_POINTS),0,MAX_TIER);
export const speedFactor=(tier:number)=>Math.pow(TIER_STEP,clamp(tier,0,MAX_TIER));
export const tierSpeed=(tier:number)=>BASE_SPEED*speedFactor(tier);
/** The run's score is measured in metres: the HUD and the result screen call it "מרחק" (distance).
 *  Every power-up (magnet / chilli pepper) sits on the track POWER_GAP_BASE metres ahead, scaled by the
 *  tier's speed factor (see POWER_GAP_BASE below). */
/** Power-ups: 10 seconds of magnet or chilli each. The gap between them grows with the pace — ~500 m at
 *  the start, then 500 m × the current speed tier's factor, capped at POWER_GAP_MAX — so the two powers
 *  keep coming for the whole run without ever becoming a constant drip. POWER_GAP_MIN is the shortest
 *  gap the jitter can produce. */
/** Coin rows sit COIN_ROW of z apart; the magnet reaches MAGNET_AHEAD in front of the runner — about
 *  two rows, i.e. the coins she is just about to reach. Coins level with her or in those two rows are
 *  pulled in from all three lanes; anything further down the track stays where it is and is collected
 *  the ordinary way when she gets there. */
export const COIN_ROW=.073,MAGNET_AHEAD=2*COIN_ROW;
export const POWER_TIME=10,POWER_GAP_BASE=500,POWER_GAP_JITTER=.2,POWER_GAP_MAX=1400,MAGNET_PULL=1.6,CHILI_SPEED=2;
/** The distance from here to the next power-up: the base gap scaled by the tier's speed, ± the jitter. */
export const powerGapFor=(tier:number)=>Math.round(Math.min(POWER_GAP_MAX,POWER_GAP_BASE*speedFactor(tier)));
export const POWER_GAP_MIN=Math.round(POWER_GAP_BASE*(1-POWER_GAP_JITTER));
/** Near miss: she passes an obstacle without touching it. The warning zone is about 15 cm wide on
 *  either side of a real hit (a lane is ~1 m wide, so 15 cm = .15 of a lane; the jump arc peaks at
 *  1 m = 100 px, so 15 cm of clearance = 15 px). A near miss never kills: it only raises a warning,
 *  at most once every NEAR_COOLDOWN seconds so the "אופס!" banner cannot machine-gun. */
export const NEAR_SIDE=.15,NEAR_DUCK=.15,NEAR_CLEAR=15,NEAR_FLASH=1.1,NEAR_COOLDOWN=2;
/** Side brush: touching the SIDE of a vehicle or obstacle no longer ends the run — she is shoved one
 *  lane away from it (only into a lane that is really free), the "כמעט" warning shows, and SHOVE_GRACE
 *  seconds of protection keep the shove itself from chaining into a crash. A head-on hit in the same
 *  lane is still a crash, and so is a brush with no free lane to be thrown into. */
export const SHOVE_GRACE=.5;
/** How far of a lane the shove throws her body at once (she keeps sliding the rest of the way). */
export const SHOVE_PUSH=.25;
/** Fairness (D25): the track must always have a way through. Two obstacles less than one lane switch
 *  apart cannot be passed one after the other — she would have to change lane inside the band — so they
 *  count as one band, and a band may never cover all three lanes. The gap that counts as "one switch"
 *  is LANE_SWITCH_TIME seconds of running, so it grows with the speed in z (and stays the same in
 *  metres), and a generated wave that would close the track is trimmed before it is ever drawn. */
export const LANE_SWITCH_TIME=.42;
/** The z stretch an obstacle really takes up in its lane (a vehicle is long behind its nose). */
const spanOf=(e:Item):[number,number]=>e.type==='train'?[e.z-roofTailOf(e),e.z+ROOF_NOSE]:[e.z-BLOCK_DEPTH,e.z];
/** The blocking obstacles on the track chained into bands she has to take in one lane. */
export function obstacleBands(items:Item[],v:number){
 const gap=Math.max(.08,v*LANE_SWITCH_TIME);
 const list=items.filter(e=>!e.collected&&(e.type==='train'||e.type==='block')).map(e=>({e,s:spanOf(e)})).sort((a,b)=>a.s[0]-b.s[0]);
 const out:{lo:number;hi:number;lanes:number[]}[]=[];
 for(const {e,s} of list){
  const last=out[out.length-1];
  if(last&&s[0]-last.hi<gap){last.hi=Math.max(last.hi,s[1]);if(!last.lanes.includes(e.lane))last.lanes.push(e.lane);}
  else out.push({lo:s[0],hi:s[1],lanes:[e.lane]});
 }
 return out;
}
/** Is there a way through the whole stretch of track ahead: every band leaves at least one lane free? */
export const fairTrack=(items:Item[],v:number)=>obstacleBands(items,v).every(b=>b.lanes.length<3);
/** A paid continue puts her back at the same spot with a short shield so she cannot die on the spot. */
export const CONTINUE_COST=5000,RESCUE_SHIELD=2;
/** Obstacles are solid; coins and power-ups are not. */
export const isObstacle=(t:Item['type'])=>t==='block'||t==='train'||t==='bar';
export function makeRace(runner:GirlId,chaser:ChaserId,world:number):Race {
 return {runner,chaser,world,t:0,lane:0,visualLane:0,air:0,crouch:0,roof:0,ride:null,coins:0,score:0,tier:0,tierFlash:0,speed:BASE_SPEED,travel:0,wave:0,next:0,scroll:0,items:[],sparks:[],pickups:[],status:'running',reason:'quit',coinFlash:0,stare:STARE_TIME,fall:0,catchT:0,magnetT:0,chiliT:0,chiliSpeed:0,dist:0,shield:0,grace:false,nearMiss:0,nearFlash:0,nearCool:0,nextPower:0,nextKind:'magnet',bump:0,bumps:0,powerWait:0};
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
/** The z at which a vehicle's roof has gone behind the runner for good. roofUnder() and keepItem()
 *  share this edge, so a vehicle is never dropped while the roof under her is still solid. */
const roofEndZ=(tail=ROOF_TAIL)=>RUNNER_Z+RUNNER_DEPTH+tail;
/** Is a vehicle's walkable roof under the runner? Longer trains have a longer roof. */
const roofUnder=(z:number,tail=ROOF_TAIL)=>z+ROOF_NOSE>=RUNNER_Z&&z<=roofEndZ(tail);
const keepItem=(r:Race)=>(o:Item)=>!o.collected&&(o.type==='train'?(o.z<=roofEndZ(roofTailOf(o))||o===r.ride):o.z<1.24);
/** Drop the oldest pickups once the HUD has fallen too far behind, so the buffer stays bounded. */
const trimPickups=(r:Race)=>{if(r.pickups.length>PICKUP_MAX)r.pickups.splice(0,r.pickups.length-PICKUP_MAX);};
/** How often a wave puts a golden coin (worth five normal ones) in its coin line. */
export const GOLDEN_CHANCE=.25;
/** Each world's own obstacle mix (D26): the baseline at the start of a run. The chocolate factory and
 *  the supermarket send long freight trains, the makeup district hangs more low gates, the studio in
 *  the clouds pairs its trains, Paris and the island put more blocks in the way. */
export type WorldPlan={train:number;bar:number;pair:number;long:number;bus:number};
export const worldPlans:Record<number,WorldPlan>={
 0:{train:1,bar:.42,pair:.34,long:.34,bus:.26},
 1:{train:1,bar:.26,pair:.28,long:.56,bus:.12},
 2:{train:.72,bar:.66,pair:.18,long:.2,bus:.34},
 3:{train:.95,bar:.34,pair:.72,long:.3,bus:.2},
 4:{train:.66,bar:.44,pair:.24,long:.24,bus:.3},
 5:{train:1,bar:.3,pair:.26,long:.6,bus:.1},
 6:{train:.7,bar:.5,pair:.3,long:.26,bus:.3},
};
/** How hard the track is at a tier: 0 at the start of a run, 1 at the top tier. It is a function of the
 *  distance alone, so the curve never goes back down inside a run. */
export const difficultyOf=(tier:number)=>clamp(tier/MAX_TIER,0,1);
/** The plan a world really uses at a given difficulty: more vehicles instead of blocks, more gates, more
 *  paired trains, longer trains and fewer short buses as the tiers rise — every number only hardens. */
export const planAt=(world:number,tier:number):WorldPlan=>{
 const p=worldPlans[world]||worldPlans[0],d=difficultyOf(tier);
 return {train:Math.min(1,p.train+d*(1-p.train)),bar:Math.min(.9,p.bar*(1+1.1*d)),pair:Math.min(.8,p.pair*(1+d)),long:Math.min(.9,p.long+d*.35),bus:Math.max(.02,p.bus-d*.2)};
};
function wave(r:Race, rng:()=>number){
 const n=r.wave++, first=n===0, lane=first?0:Math.floor(rng()*3)-1, from=r.items.length;
 const add=(l:number,z:number,type:Item['type'],opts:{special?:boolean;cars?:number;roof?:boolean}={})=>{const it:Item={lane:l,z,type,drawn:true};if(opts.special)it.special=true;if(opts.cars)it.cars=opts.cars;if(opts.roof)it.roof=true;r.items.push(it);return it;};
 // The first coin line already starts close to the runner, so the run opens with coins in reach.
 if(first){for(let k=0;k<6;k++)add(0,.45-k*COIN_ROW,'coin',{special:k===3});return;}
 const block=n===1?0:lane;
 // The world's plan at this distance: a vehicle instead of a block more often, then denser gates/pairs.
 const plan=planAt(r.world,r.tier);
 const isTrain=n===1||(n%3!==0&&rng()<plan.train);
 // Mix the three vehicle sizes: a bus, the regular train, and now and then a long multi-car train.
 const cars=isTrain?(n===1?CARS_TRAIN:rng()<plan.bus?CARS_BUS:rng()<plan.long?CARS_LONG:CARS_TRAIN):0;
 add(block,isTrain?-.19:.04,isTrain?'train':'block',{cars});
 const free=[-1,0,1].filter(x=>x!==block);
 const safe=n===1?(rng()<.5?-1:1):free[rng()<.5?0:1];
 const other=free.find(x=>x!==safe);
 // A second vehicle in the third lane, a little further back: its roof starts where the first one's
 // ends, so a jump off the first roof across the lanes lands on the second.
 const pair=isTrain&&cars===CARS_TRAIN&&n>=3&&other!==undefined&&rng()<plan.pair;
 if(pair)add(other,-.19-VEHICLE_GAP,'train',{cars:CARS_TRAIN});
 // A low bar gate hangs over the coin line: duck under it, or jump over it (D37).
 const bar=n>=2&&rng()<plan.bar;
 if(bar)add(safe,.135,'bar');
 const coins:Item[]=[];
 for(let k=0;k<6;k++){if(bar&&k<2)continue;coins.push(add(safe,.12-k*COIN_ROW,'coin'));}
 // One golden coin at the back of the line, now and then. The same single roll decides whether this
 // wave has a golden at all (so the seeded stream is untouched); sometimes it will ride a roof.
 const gold=rng()<GOLDEN_CHANCE, goldOnRoof=gold&&isTrain&&Math.random()<ROOF_GOLDEN_SHARE;
 if(coins.length&&gold&&!goldOnRoof)coins[coins.length-1].special=true;
 if(!pair&&n>=4&&n%3===0)add(other??0,.04,'block');
 if(!isTrain&&n%4===3)for(let k=0;k<3;k++)add(block,.01-k*.085,'coin');
 fairWave(r,from);
 // A run of coins along the roof of each vehicle that survived the fairness repair — but only for a
 // share of them (ROOF_COIN_SHARE): the bus, the train and the long train each get as many as fit on
 // the walkable roof when they are drawn as one of the lucky ones. They are drawn AFTER the repair
 // so they sit on the roof that is really there, and they roll Math.random (like the power-ups) so
 // the seeded wave stream — and with it the obstacle mix — stays exactly what it was.
 let roofGold=false;
 for(let i=from;i<r.items.length;i++){
  const e=r.items[i];if(e.type!=='train')continue;
  if(Math.random()>=ROOF_COIN_SHARE)continue;
  const room=Math.max(0,roofTailOf(e)-.03),fare=Math.max(1,Math.min(ROOF_COIN_MAX,Math.ceil(room/COIN_ROW)));
  const step=fare>1?(room-.02)/(fare-1):0;
  for(let k=0;k<fare;k++)add(e.lane,e.z+ROOF_NOSE-.05-k*step,'coin',{roof:true});
  if(goldOnRoof&&!roofGold){r.items[r.items.length-1].special=true;roofGold=true;}
 }
 // A golden that was meant for a roof, with every vehicle gone after the repair: it falls back to
 // the ground line, so the wave still carries its golden coin.
 if(goldOnRoof&&!roofGold&&coins.length)coins[coins.length-1].special=true;
}
/** The obstacles a band is made of: vehicles and blocks. A gate is ducked, never a lane to switch to. */
const solidItem=(e:Item)=>e.type==='train'||e.type==='block';
/** Fairness repair for one wave (D25): a wave that would close the track — on its own, or together
 *  with what the earlier waves still have ahead of it — is repaired before it is ever drawn.
 *  1. its extras (the second block, then the second vehicle) are taken back one at a time; the main
 *     obstacle of the wave always stays, so there is still something coming down the track;
 *  2. if the main obstacle alone still falls inside a band that already takes the other two lanes, the
 *     whole wave is pushed back by one lane switch per try (LANE_SWITCH_TIME of running) so it arrives
 *     as its own band with the switch time to spare;
 *  3. if it still cannot be separated (the band ahead is a long train), the main obstacle is moved into
 *     a lane the band already takes, so the free lane stays free instead of the band growing to three. */
function fairWave(r:Race,from:number){
 const v=Math.max(BASE_SPEED,r.speed), gap=Math.max(.08,v*LANE_SWITCH_TIME);
 const main=r.items[from];
 for(let guard=0;guard<4&&!fairTrack(r.items,v);guard++){
  let cut=-1;
  for(let i=r.items.length-1;i>from;i--)if(solidItem(r.items[i])){cut=i;break;}
  if(cut<0)break;
  r.items.splice(cut,1);
 }
 for(let push=0;push<2&&!fairTrack(r.items,v);push++)for(let i=from;i<r.items.length;i++)r.items[i].z-=gap;
 if(!fairTrack(r.items,v)){
  const [lo,hi]=spanOf(main);
  const band=obstacleBands(r.items,v).find(b=>b.lo<=hi&&b.hi>=lo);
  const into=band?.lanes.find(l=>l!==main.lane);
  if(into!==undefined)main.lane=into;
 }
}
/** Fairness sweep, run after everything has moved (D25): the track has to stay passable at every
 *  moment, not only on the tick a wave is born. A long train runs 1.23x faster than a block and can
 *  catch up with the band in front of it a second or two after both were drawn, growing one band over
 *  all three lanes. When that happens the obstacle furthest back in that band is taken off the track
 *  (the one still furthest from her eyes) and the lane is open again. Only obstacles the generator
 *  drew are fair game: a hand-placed track is left exactly as it was put down. */
function fairGuard(r:Race){
 const v=Math.max(BASE_SPEED,r.speed);
 for(let sweep=0;sweep<3;sweep++){
  const bad=obstacleBands(r.items,v).find(b=>b.lanes.length>=3);
  if(!bad)return;
  let cut=-1;
  for(let i=0;i<r.items.length;i++){
   const e=r.items[i];
   if(!e.drawn||e.collected||e===r.ride||!solidItem(e))continue;
   const [lo,hi]=spanOf(e);
   if(hi<bad.lo||lo>bad.hi)continue;                 // not part of the band that closed
   if(cut<0||e.z<r.items[cut].z)cut=i;               // the one furthest back goes first
  }
  if(cut<0)return;
  const dead=r.items[cut];
  r.items.splice(cut,1);
  // A train taken off the track takes the coins that were riding its roof with it: their roof is
  // gone, so nobody could ever collect them and they would just hang in the air over an empty lane.
  if(dead.type==='train'&&r.items.some(o=>o.roof)){
   const [lo,hi]=spanOf(dead);
   for(let i=r.items.length-1;i>=0;i--){const o=r.items[i];if(o.roof&&!o.collected&&o.lane===dead.lane&&o.z>=lo-.08&&o.z<=hi+.08)r.items.splice(i,1);}
  }
 }
}
// Power-ups roll their own dice (Math.random) instead of the wave rng, so the obstacle/coin stream a
// seeded run draws stays exactly what it was before power-ups existed.
const powerGap=(r:Race)=>{const g=powerGapFor(r.tier);return Math.round(g*(1-POWER_GAP_JITTER+Math.random()*POWER_GAP_JITTER*2));};
/** Drop a power-up on the track in a lane where no obstacle is waiting, or say there is no room yet.
 *  The kind alternates (magnet, chilli, magnet, ...) so both show up over a single run. */
function spawnPower(r:Race){
 // A lane is usable when no obstacle is about to pass through the spot the pickup appears on.
 const busy=(l:number,from:number,to:number)=>r.items.some(e=>isObstacle(e.type)&&e.lane===l&&e.z>from&&e.z<to);
 const free=[-1,0,1].filter(l=>!busy(l,-.52,.16));
 // -1 is the left lane, so "no free lane" has to be tested on the list itself, never on the lane number.
 if(!free.length)return false;
 const lane=free[Math.floor(Math.random()*free.length)];
 const kind=r.nextKind;r.nextKind=kind==='magnet'?'chili':'magnet';
 r.items.push({lane,z:-.19,type:kind});
 return true;
}
/** A power-up that has been waiting too long (every lane blocked wave after wave) is dropped anyway, in
 *  the lane with the most room ahead, so the two powers keep coming for the whole run and never stop. */
function forcePower(r:Race){
 const room=(l:number)=>{let d=1e9;for(const e of r.items)if(isObstacle(e.type)&&e.lane===l)d=Math.min(d,Math.abs(e.z+.19));return d;};
 const lane=[-1,0,1].sort((a,b)=>room(b)-room(a))[0];
 const kind=r.nextKind;r.nextKind=kind==='magnet'?'chili':'magnet';
 r.items.push({lane,z:-.19,type:kind});
 return lane;
}
/** Is she inside a solid obstacle right now? Used to extend the chilli's invincibility when it runs
 *  out while she is still passing through one (a train body, a block, a bar gate). */
function insideSolid(r:Race,half:number,duck:number,alt:number){
 for(const e of r.items){
  if(e.collected)continue;
  const gap=Math.abs(e.lane-r.visualLane);
  if(e.type==='train'){if(r.ride!==e&&gap<=half+TRAIN_HALF&&touchesRunner(e.z,TRAIN_DEPTH))return true;}
  else if(e.type==='block'){if(!e.cleared&&gap<=half+BLOCK_HALF&&touchesRunner(e.z,BLOCK_DEPTH)&&alt<CLEAR_HEIGHT)return true;}
  else if(e.type==='bar'){if(!e.cleared&&gap<=half+BAR_HALF&&touchesRunner(e.z,BAR_DEPTH)&&duck<BAR_DUCK&&alt<BAR_CLEAR)return true;}
 }
 return false;
}
/** Is `lane` clear of solid obstacles at the depth the runner is at? A side brush may only throw her
 *  into a lane that is really free — never out of one obstacle and straight into another. */
function laneFree(r:Race,lane:number,duck:number,alt:number){
 for(const e of r.items){
  if(e.collected||e.lane!==lane)continue;
  if(e.type==='train'){if(touchesRunner(e.z,TRAIN_DEPTH)||roofUnder(e.z,roofTailOf(e)))return false;}
  else if(e.type==='block'&&!e.cleared){if(touchesRunner(e.z,BLOCK_DEPTH)&&alt<CLEAR_HEIGHT)return false;}
  else if(e.type==='bar'&&!e.cleared){if(touchesRunner(e.z,BAR_DEPTH)&&duck<BAR_DUCK&&alt<BAR_CLEAR)return false;}
 }
 return true;
}
/** A paid continue after a crash: she is back on the same spot with the same distance and coins,
 *  plus RESCUE_SHIELD seconds of protection so she cannot be killed the moment she resumes. */
export function rescue(r:Race){
 if(r.status!=='end'||r.reason!=='crash')return false;
 r.status='running';r.reason='quit';r.fall=0;r.catchT=0;r.shield=RESCUE_SHIELD;r.nearFlash=0;r.bump=0;
 r.speed=r.chiliT>0?r.chiliSpeed:tierSpeed(r.tier);
 return true;
}
export function tick(r:Race,dt:number,rng=Math.random){
 if(r.status!=='running')return;
 // One tick never integrates more than MAX_DT, whatever the host clock says.
 dt=Math.min(dt,MAX_DT);
 trimPickups(r);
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
  for(const e of r.items)e.z+=r.speed*dt*paceOf(e);
  for(const p of r.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;}
  r.sparks=r.sparks.filter(p=>p.life>0);
  r.items=r.items.filter(keepItem(r));
  if(r.fall<=0&&r.catchT>=CATCH_TIME)r.status='end';
  return;
 }
 r.t+=dt;
 // Distance in metres: 36 m/s on her own feet, twice that while the chilli pepper burns (D12).
 r.dist+=36*dt*(r.chiliT>0?2:1);r.score=Math.floor(r.dist);
 // Power-ups: one is dropped every 500 m scaled by the current tier's speed (up to POWER_GAP_MAX), never into a lane
 // an obstacle is already using. The magnet and the chilli keep their own timers and can run together.
 if(!r.nextPower){r.nextPower=r.score+powerGap(r);r.powerWait=r.score;}
 // A power-up lands every POWER_GAP_MIN..MAX metres for the whole run. When every lane happens to be
 // taken the drop is retried a few metres later; if it keeps being blocked for twice the longest gap
 // it is placed wherever there is the most room, so magnet and chilli never stop coming.
 if(r.score>=r.nextPower){
  if(spawnPower(r)){r.nextPower=r.score+powerGap(r);r.powerWait=r.score;}
  else if(r.score-r.powerWait>=POWER_GAP_MAX*2){forcePower(r);r.nextPower=r.score+powerGap(r);r.powerWait=r.score;}
  else r.nextPower=r.score+12;
 }
 const chiliWasOn=r.chiliT>0;
 if(r.chiliT>0)r.chiliT=Math.max(0,r.chiliT-dt);
 if(r.magnetT>0)r.magnetT=Math.max(0,r.magnetT-dt);
 if(r.shield>0)r.shield=Math.max(0,r.shield-dt);
 if(r.bump>0)r.bump=Math.max(0,r.bump-dt);
 if(r.nearCool>0)r.nearCool=Math.max(0,r.nearCool-dt);
 r.nearFlash=Math.max(0,r.nearFlash-dt);
 // Every TIER_POINTS the run steps up a speed tier; the change is flagged so the HUD can shout about it.
 const tier=tierOf(r.score);
 if(tier>r.tier){r.tier=tier;r.tierFlash=TIER_FLASH;}
 r.tierFlash=Math.max(0,r.tierFlash-dt);
 // The chilli pepper is a hard x2 of the speed she had when she grabbed it: tier-ups during its ten
 // seconds do not change it, and when it ends the speed blends back to the current tier's pace.
 const chili=r.chiliT>0, magnet=r.magnetT>0;
 // The pepper doubles the pace of the tier she is in — never whatever speed she happened to be
 // carrying (a second pepper right after the first one ends used to double the leftovers again).
 if(chili){if(r.chiliSpeed<=0)r.chiliSpeed=tierSpeed(r.tier)*CHILI_SPEED;r.speed=r.chiliSpeed;}
 else r.speed+=(tierSpeed(tier)-r.speed)*(1-Math.exp(-dt/.30));
 const v=r.speed;r.travel+=v*dt;
 r.visualLane+=(r.lane-r.visualLane)*Math.min(1,dt*15);r.air=Math.max(0,r.air-dt);r.crouch=Math.max(0,r.crouch-dt);r.scroll=(r.scroll+v*dt)%1;
 r.coinFlash=Math.max(0,r.coinFlash-dt);
 if(r.t>=r.next){wave(r,rng);r.next=r.t+Math.max(1.22,2.02-r.t*.009);}
 const duck=crouchAmount(r), half=BODY_HALF-.10*duck, alt=altitude(r), airborne=alt>=CLEAR_HEIGHT;
 // The chilli's invincibility lasts until she is clear of whatever she was passing through: if it
 // runs out mid-train (or mid-block/mid-gate) she stays untouchable until she is outside it.
 // When the pepper burns out its speed multiplier goes with it (the next pepper reads the pace she
 // is really running at then), and if she is still inside an obstacle the grace holds her safe.
 if(chiliWasOn&&!chili){r.chiliSpeed=0;if(insideSolid(r,half,duck,alt))r.grace=true;}
 if(r.grace&&!insideSolid(r,half,duck,alt))r.grace=false;
 // The chili pepper (the continue shield, and the grace above) let her run straight through obstacles.
 const invincible=chili||r.shield>0||r.grace||r.bump>0;
 const crash=()=>{r.reason='crash';r.fall=FALL_TIME;};
 // A near miss: she squeaks past an obstacle without touching it. A warning, never a crash — once per
 // obstacle, and at most one warning every NEAR_COOLDOWN seconds.
 const near=(e:Item,force=false)=>{if(e.near||invincible||(r.nearCool>0&&!force))return;e.near=true;r.nearMiss++;r.nearFlash=NEAR_FLASH;r.nearCool=NEAR_COOLDOWN;};
 // A side brush: she grazes the side of an obstacle instead of running into its front. She is thrown
 // one lane away from it, the warning shows and a short bump shield keeps the shove from chaining into
 // a crash. With no free lane on her side there is nowhere to be pushed: that is still a crash.
 const sideBrush=(e:Item):boolean=>{
  if(invincible)return true;
  const dir=Math.sign(r.lane-e.lane)||Math.sign(r.visualLane-e.lane)||1;
  const target=clamp(e.lane+dir,-1,1);
  if(target===e.lane||!laneFree(r,target,duck,alt))return false;
  r.lane=target;r.visualLane=clamp(target-dir*SHOVE_PUSH,-1,1);
  r.bump=SHOVE_GRACE;r.bumps++;near(e,true);
  return true;
 };
 for(const e of r.items){
  e.z+=v*dt*paceOf(e);
  // The magnet drags in the coins she is passing: the lane slides toward hers and the depth closes
  // fast until the coin is level with her, where the coin branch below picks it up. Coins still ahead
  // further down the track are left alone (they are collected normally when she gets there). A coin
  // lying on a vehicle roof is pulled off it too (D37): the magnet sweeps the roofs as well.
  if(magnet&&e.type==='coin'&&!e.collected&&e.z>=RUNNER_Z-MAGNET_AHEAD&&e.z<=COIN_REACH){
   e.lane+=(r.visualLane-e.lane)*Math.min(1,dt*7);
   if(e.z<RUNNER_Z)e.z=Math.min(COIN_REACH-.002,e.z+MAGNET_PULL*dt);
  }
  const gap=Math.abs(e.lane-r.visualLane);
  if(e.type==='train'){
   const under=gap<=half+TRAIN_HALF, overRoof=under&&roofUnder(e.z,roofTailOf(e));
   if(r.ride===e){if(!overRoof)r.ride=null;continue;}
   // A jump that gets her above the roof lets her land on it and run along it. This is also how she
   // hops from one roof to the next: mid-air over the neighbouring lane, its roof catches her.
   if(overRoof&&alt>=ROOF_LAND){r.ride=e;r.roof=ROOF_HEIGHT;r.air=0;r.crouch=0;continue;}
   // Below roof level the train is solid the whole way: no jumping over it, no passing through it.
   if(touchesRunner(e.z,TRAIN_DEPTH)){
    if(under){if(invincible)continue;crash();break;}
    if(gap<=half+TRAIN_HALF+NEAR_SIDE&&!sideBrush(e)){crash();break;}   // she grazed the side of the vehicle
   }
   continue;
  }
  if(e.type==='block'){
   // Blocks are solid: they have to be jumped over or avoided lane-wise, the whole time they overlap.
   if(!e.cleared&&touchesRunner(e.z,BLOCK_DEPTH)){
    if(gap<=half+BLOCK_HALF){
     if(invincible)e.cleared=true;
     else if(airborne){e.cleared=true;if(alt<CLEAR_HEIGHT+NEAR_CLEAR)near(e);}   // a hop that only just clears it
     else{crash();break;}
    }
    else if(gap<=half+BLOCK_HALF+NEAR_SIDE&&!sideBrush(e)){crash();break;}
   }
   continue;
  }
  if(e.type==='bar'){
   // A low bar gate: a crouch gets you under it, and a jump from the ground (or a hop off a vehicle
   // roof) clears it over the top (D37) — either way the gate is marked cleared and stays cleared.
   if(!e.cleared&&touchesRunner(e.z,BAR_DEPTH)){
    if(gap<=half+BAR_HALF){
     if(duck>=BAR_DUCK||alt>=BAR_CLEAR){
      e.cleared=true;
      if((duck>=BAR_DUCK&&duck<BAR_DUCK+NEAR_DUCK)||(alt>=BAR_CLEAR&&alt<BAR_CLEAR+NEAR_CLEAR))near(e);
     }
     else if(invincible)e.cleared=true;
     else{crash();break;}
    }
    else if(gap<=half+BAR_HALF+NEAR_SIDE&&!sideBrush(e)){crash();break;}
   }
   continue;
  }
  if(e.type==='magnet'||e.type==='chili'){
   if(e.collected||e.z<RUNNER_Z||e.z>COIN_REACH)continue;
   if(gap>half+COIN_HALF)continue;
   e.collected=true;
   if(e.type==='magnet')r.magnetT=POWER_TIME;
   else {r.chiliT=POWER_TIME;r.chiliSpeed=tierSpeed(r.tier)*CHILI_SPEED;}
   r.pickups.push({lane:e.lane,z:e.z,value:0,special:false,power:e.type});
   continue;
  }
  // A coin is only in reach while it is still level with the runner; once it has gone past her
  // (z beyond COIN_REACH) it is behind and must not be collected. A coin on a vehicle's roof
  // (`e.roof`) can only be taken while she is up on a roof herself: it is the reward for riding on
  // top — unless the magnet is running, which pulls the roof coins off as well (D37).
  if(e.collected||e.z<RUNNER_Z||e.z>COIN_REACH)continue;
  if(e.roof&&r.roof<=0&&!magnet)continue;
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
 fairGuard(r);
}
