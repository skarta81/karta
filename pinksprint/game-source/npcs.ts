// D30: the decorative walkers.
//
// Two worlds get people on the side of the track: "החיפושית המופלאה" (the Paris rooftops) and
// "הישרדות" (the island). They stroll, walk away or sway on the spot next to the lanes, with a real
// walk cycle in both renderers (the 3D scene and the 2D fallback). They are decoration only: the
// engine knows nothing about them, so they can never block a lane, be hit, or end a run.
import type {GirlId,Outfit} from './data';

export type Walker={
 /** Which of the four girls walks there (her hair, face and skin come from the same rig as the runner). */
 girl:GirlId;
 /** The outfit she wears — a fixed look, not the player's wardrobe. */
 look:Outfit;
 /** -1 = the left side of the track, 1 = the right one. */
 side:-1|1;
 /** true = closer to the lanes, false = a step further out. */
 near:boolean;
 /** How fast she crosses the stretch (metres per second) — 0 for the one who only sways. */
 speed:number;
 /** Where she starts in the loop (so the walkers are never in step with each other). */
 phase:number;
 /** 'walk' = towards the camera, 'away' = towards the horizon, 'sway' = turns on the spot and waves. */
 mode:'walk'|'away'|'sway';
};

const fit=(top:number,coat:number,pants:number,socks:number,shoes:number):Outfit=>({top,coat,pants,socks,shoes});

export const worldWalkers:Record<number,Walker[]> = {
 4: [
  { girl:'adi',    look:fit(0,0,3,0,1), side:-1, near:true,  speed:1.95, phase:3,  mode:'walk' },
  { girl:'noy',    look:fit(1,1,0,1,4), side: 1, near:true,  speed:1.70, phase:21, mode:'walk' },
  { girl:'mia',    look:fit(2,2,2,1,0), side: 1, near:false, speed:1.25, phase:37, mode:'away' },
  { girl:'shaked', look:fit(4,0,5,0,5), side:-1, near:false, speed:0,    phase:9,  mode:'sway' },
 ],
 6: [
  { girl:'noy',    look:fit(0,0,0,0,0), side:-1, near:true,  speed:1.85, phase:6,  mode:'walk' },
  { girl:'adi',    look:fit(3,0,2,1,1), side: 1, near:true,  speed:1.60, phase:28, mode:'walk' },
  { girl:'shaked', look:fit(1,0,4,0,0), side:-1, near:false, speed:1.15, phase:44, mode:'away' },
  { girl:'mia',    look:fit(2,1,3,1,2), side: 1, near:false, speed:0,    phase:13, mode:'sway' },
 ],
};

/** How many walkers a world has (0 for the five worlds that have none). */
export const npcCount=(w:number)=>worldWalkers[w]?.length||0;
