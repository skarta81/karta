// Shared leaderboard sync through Pantry (getpantry.cloud) — a JSON "basket" store that needs no
// token and no account: the pantry id is a public key that ships in the bundle on purpose.
//   GET  <base>/pantry/<id>/basket/<name>  -> the basket document (Pantry adds its own _metadata)
//   POST <base>/pantry/<id>/basket/<name>  -> REPLACES the whole basket with the posted JSON
// CORS is open (`*`), so the static page talks to it straight from the browser. The build injects
// __PS_SCORES_PANTRY__ / __PS_SCORES_BASKET__ (PS_SCORES_PANTRY / PS_SCORES_BASKET); a test or a
// custom build may also set window.__psScoresCfg. With no pantry configured everything still works
// locally from localStorage.
//
// Rate limit: the free tier allows a short burst (about 3 requests) per ~10s and then answers 429
// with `retry-after: 10` — and the 429 response carries no CORS headers, so in a browser the fetch
// simply REJECTS and the status can never be read. A save is therefore waited out and retried
// rather than being reported as lost; in the meantime the device keeps its own copy (localStorage).
import {normalizeRecords,mergeRecords,type ScoreRecord} from './records';

declare const __PS_SCORES_PANTRY__:string|undefined;
declare const __PS_SCORES_BASKET__:string|undefined;

export type ScoresConfig={pantry:string;basket:string};
export type ScoresResult={ok:boolean;records:ScoreRecord[];reason?:string};
/** The basket document: the records plus whatever other top-level fields the basket already held.
 *  Pantry's own `_metadata` is not ours: it is dropped on read and never posted back. */
export type ScoresDoc={records:ScoreRecord[];extras:Record<string,any>};

const PANTRY_BASE='https://getpantry.cloud/apiv1/pantry';
const pick=(v:any,fallback:string)=>typeof v==='string'&&v.trim()?v.trim():fallback;
// Build-time defines (esbuild `define`); a test bundle without them reads ''.
const buildPantry=typeof __PS_SCORES_PANTRY__!=='undefined'?__PS_SCORES_PANTRY__:'';
const buildBasket=typeof __PS_SCORES_BASKET__!=='undefined'?__PS_SCORES_BASKET__:'scores';

/** Where the shared board lives. window.__psScoresCfg overrides the build-time values. */
export function scoresConfig():ScoresConfig{
 const w=(typeof window!=='undefined'&&(window as any).__psScoresCfg)||{};
 return {
  pantry:pick(w.pantry,buildPantry),
  basket:pick(w.basket,buildBasket),
 };
}
export const sharedConfigured=(c:ScoresConfig=scoresConfig())=>!!c.pantry;
export const basketUrl=(c:ScoresConfig)=>`${PANTRY_BASE}/${encodeURIComponent(c.pantry)}/basket/${encodeURIComponent(c.basket)}`;

/** The posted document: {v, updated, records:[...]} plus any other field the basket already had. */
export function packScores(records:ScoreRecord[],now=new Date(),extras:Record<string,any>={}){
 return JSON.stringify({...extras,v:1,updated:now.toISOString(),records:normalizeRecords(records)});
}
/** Split a basket response into the records and the other fields worth carrying over. Accepts a
 *  plain array too (a hand-written basket), and repairs junk records. */
export function parseBasket(raw:any):ScoresDoc{
 const src=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{records:Array.isArray(raw)?raw:[]};
 const extras:Record<string,any>={};
 for(const k of Object.keys(src))if(k!=='records'&&k!=='_metadata')extras[k]=src[k];
 return {records:normalizeRecords(src),extras};
}

type FetchLike=(input:any,init?:any)=>Promise<any>;
const fetcher=(f?:FetchLike):FetchLike|null=>f||(typeof fetch!=='undefined'?fetch.bind(globalThis):null);

const RETRYABLE=[409,422,429,500,502,503,504];
const isRetryable=(status:number)=>RETRYABLE.indexOf(status)>=0;
const statusOf=(reason?:string)=>reason&&reason.indexOf('http-')===0?Number(reason.slice(5)):NaN;
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
/** How long to wait before trying again. Pantry asks for ~10s after a 429; a request that failed
 *  outright (offline, or a rate-limited preflight) is worth a shorter wait first. */
const backoffMs=(status:number,attempt:number)=>Number.isFinite(status)&&status===429?4000*(attempt+1):1500*(attempt+1);

type Read={ok:boolean;doc?:ScoresDoc;reason?:string};
async function readBasket(c:ScoresConfig,doFetch:FetchLike):Promise<Read>{
 try{
  const r=await doFetch(basketUrl(c),{cache:'no-store'});
  if(!r||!r.ok)return {ok:false,reason:'http-'+(r&&r.status)};
  let j:any=null;
  try{j=await r.json();}catch{return {ok:false,reason:'bad-json'};}
  return {ok:true,doc:parseBasket(j)};
 }catch{return {ok:false,reason:'network'};}
}

/** Read the shared board. ok=false means unreachable (network/HTTP error); ok=true with [] is empty.
 *  A 429 (rate limit, seen as a rejected fetch in the browser) is waited out once. */
export async function fetchRemoteScores(c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult>{
 const doFetch=fetcher(f);
 if(!c.pantry||!doFetch)return {ok:false,records:[],reason:'unconfigured'};
 for(let attempt=0;attempt<2;attempt++){
  const r=await readBasket(c,doFetch);
  if(r.ok)return {ok:true,records:r.doc!.records};
  const status=statusOf(r.reason);
  const again=attempt<1&&(r.reason==='network'||isRetryable(status));
  if(!again)return {ok:false,records:[],reason:r.reason};
  await wait(r.reason==='network'?3000:backoffMs(status,attempt));
 }
 return {ok:false,records:[],reason:'network'};
}

/** Read the freshest basket, apply `mutate` on the merge of it with this device's records, and POST
 *  the result back (POST replaces the basket, so the mutation is not undone by a later merge). The
 *  device's own records are folded in first so nothing saved offline is lost. A rate-limited or
 *  failed write waits and re-sends the same document; a 4xx that is not a rate limit fails at once. */
async function writeBasket(
 mutate:(list:ScoreRecord[])=>ScoreRecord[],
 local:ScoreRecord[],
 c:ScoresConfig,
 f?:FetchLike
):Promise<ScoresResult>{
 const doFetch=fetcher(f);
 if(!c.pantry||!doFetch)return {ok:false,records:[],reason:'unconfigured'};
 // 1) the freshest board (up to 3 tries: a rate limit here is waited out too)
 let doc:ScoresDoc|null=null,lastReason='network';
 for(let attempt=0;attempt<3&&!doc;attempt++){
  const g=await readBasket(c,doFetch);
  if(g.ok){doc=g.doc!;break;}
  lastReason=g.reason||'network';
  const status=statusOf(lastReason);
  if(lastReason!=='network'&&!isRetryable(status))return {ok:false,records:[],reason:lastReason};
  if(attempt<2)await wait(lastReason==='network'?2000:backoffMs(status,attempt));
 }
 if(!doc)return {ok:false,records:[],reason:lastReason};
 // 2) merge, then POST the whole basket (the same body on every retry — POST is a replace, and a
 //    re-read after a rate limit would just eat another request)
 const next=normalizeRecords(mutate(mergeRecords(doc.records,local)));
 const body=packScores(next,new Date(),doc.extras);
 for(let attempt=0;attempt<3;attempt++){
  try{
   const p=await doFetch(basketUrl(c),{method:'POST',headers:{'Content-Type':'application/json'},body});
   if(p&&p.ok)return {ok:true,records:next};
   const status=p&&p.status;
   if(!isRetryable(status))return {ok:false,records:[],reason:'http-'+status};
   if(attempt<2)await wait(backoffMs(status,attempt));
  }catch{
   // rejected fetch: offline, or a 429 whose response has no CORS headers — wait and try again
   if(attempt<2)await wait(4000*(attempt+1));
  }
 }
 return {ok:false,records:[],reason:'conflict'};
}

/** Merge local records into the shared basket (read latest, union, POST). Waits out a rate limit. */
export async function pushRemoteScores(local:ScoreRecord[],c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult & {merged?:ScoreRecord[]}>{
 const res=await writeBasket(l=>l,local,c,f);
 return res.ok?{...res,merged:res.records}:res;
}

/** Admin write: change the shared board itself instead of merging a run into it. The mutation runs on
 *  the freshest basket — the device's own records are folded in first so nothing saved offline is
 *  lost — and the result REPLACES the basket through the same POST as a save. A player never reaches
 *  this path: only the admin panel calls it. */
export async function editRemoteScores(mutate:(list:ScoreRecord[])=>ScoreRecord[],local:ScoreRecord[]=[],c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult>{
 return writeBasket(mutate,local,c,f);
}
