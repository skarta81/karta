// Shared leaderboard sync: reads scores.json from a dedicated GitHub repo through
// raw.githubusercontent.com (no auth) and appends through the Contents API (PUT with sha).
// The build can inject __PS_SCORES_REPO__ / __PS_SCORES_PATH__ / __PS_SCORES_TOKEN__ (the token comes
// from PS_SCORES_TOKEN or game-source/scoresToken.local, never from the repo); a test or a custom
// build may also set window.__psScoresCfg. Without a token everything still works locally — the
// shared board is read-only, and saves stay in localStorage.
import {normalizeRecords,mergeRecords,type ScoreRecord} from './records';

declare const __PS_SCORES_REPO__:string|undefined;
declare const __PS_SCORES_BRANCH__:string|undefined;
declare const __PS_SCORES_PATH__:string|undefined;
declare const __PS_SCORES_TOKEN__:string|undefined;

export type ScoresConfig={repo:string;branch:string;path:string;token:string};
export type ScoresResult={ok:boolean;records:ScoreRecord[];reason?:string};

const pick=(v:any,fallback:string)=>typeof v==='string'&&v.trim()?v.trim():fallback;
// Build-time defines (esbuild `define`); a test bundle without them reads ''.
const buildRepo=typeof __PS_SCORES_REPO__!=='undefined'?__PS_SCORES_REPO__:'';
const buildBranch=typeof __PS_SCORES_BRANCH__!=='undefined'?__PS_SCORES_BRANCH__:'main';
const buildPath=typeof __PS_SCORES_PATH__!=='undefined'?__PS_SCORES_PATH__:'scores.json';
const buildToken=typeof __PS_SCORES_TOKEN__!=='undefined'?__PS_SCORES_TOKEN__:'';

/** Where the shared board lives. window.__psScoresCfg overrides the build-time values. */
export function scoresConfig():ScoresConfig{
 const w=(typeof window!=='undefined'&&(window as any).__psScoresCfg)||{};
 return {
  repo:pick(w.repo,pick(buildRepo,'')),
  branch:pick(w.branch,pick(buildBranch,'main')),
  path:pick(w.path,pick(buildPath,'scores.json')),
  token:pick(w.token,pick(buildToken,'')),
 };
}
export const sharedConfigured=(c:ScoresConfig=scoresConfig())=>!!c.repo;

const rawUrl=(c:ScoresConfig)=>`https://raw.githubusercontent.com/${c.repo}/${encodeURIComponent(c.branch)}/${c.path.split('/').map(encodeURIComponent).join('/')}`;
const apiUrl=(c:ScoresConfig)=>`https://api.github.com/repos/${c.repo}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`;

function utf8ToB64(s:string){const b=new TextEncoder().encode(s);let bin='';for(let i=0;i<b.length;i+=0x8000)bin+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(bin);}
function b64ToUtf8(b64:string){const bin=atob(b64.replace(/\s+/g,''));const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b);}

/** The scores.json document: {v, updated, records:[{name, distance, date, ts}]}. */
export function packScores(records:ScoreRecord[],now=new Date()){return JSON.stringify({v:1,updated:now.toISOString(),records:normalizeRecords(records)});}
export function unpackScores(text:string):ScoreRecord[]{try{return normalizeRecords(JSON.parse(text));}catch{return[];}}

type FetchLike=(input:any,init?:any)=>Promise<any>;
const fetcher=(f?:FetchLike):FetchLike|null=>f||(typeof fetch!=='undefined'?fetch.bind(globalThis):null);

/** Read the shared board. ok=false means unreachable (network/HTTP error); ok=true with [] is empty. */
export async function fetchRemoteScores(c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult>{
 const doFetch=fetcher(f);
 if(!c.repo||!doFetch)return {ok:false,records:[],reason:'unconfigured'};
 try{
  const r=await doFetch(rawUrl(c)+`?_=${Date.now()}`,{cache:'no-store'});
  if(!r.ok)return {ok:false,records:[],reason:'http-'+r.status};
  return {ok:true,records:unpackScores(await r.text())};
 }catch{return {ok:false,records:[],reason:'network'};}
}

/** Admin write: change the shared board itself instead of merging a run into it. The mutation runs on
 *  the freshest copy of scores.json — the device's own records are folded in first so nothing saved
 *  offline is lost — and the result REPLACES the file through the same Contents API PUT (sha + the
 *  same 409/422 retry as a save). A player never reaches this path: only the admin panel calls it. */
export async function editRemoteScores(mutate:(list:ScoreRecord[])=>ScoreRecord[],local:ScoreRecord[]=[],c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult>{
 const doFetch=fetcher(f);
 if(!c.repo||!c.token||!doFetch)return {ok:false,records:[],reason:'unconfigured'};
 const headers={Authorization:`Bearer ${c.token}`,Accept:'application/vnd.github+json'};
 for(let attempt=0;attempt<3;attempt++){
  try{
   let sha:string|undefined,remote:ScoreRecord[]=[];
   const g=await doFetch(apiUrl(c)+`?ref=${encodeURIComponent(c.branch)}&_=${Date.now()}`,{headers,cache:'no-store'});
   if(g.ok){const j=await g.json();sha=j&&j.sha;if(j&&typeof j.content==='string')remote=unpackScores(b64ToUtf8(j.content));}
   else if(g.status!==404)return {ok:false,records:[],reason:'http-'+g.status};
   const base=mergeRecords(remote,local);
   const next=normalizeRecords(mutate(base));
   const body:any={message:`scores: admin edit, ${next.length} records`,content:utf8ToB64(packScores(next)),branch:c.branch};
   if(sha)body.sha=sha;
   const p=await doFetch(apiUrl(c),{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(p.ok)return {ok:true,records:next};
   if(p.status===409||p.status===422){await new Promise(r=>setTimeout(r,300*(attempt+1)));continue;}
   return {ok:false,records:[],reason:'http-'+p.status};
  }catch{return {ok:false,records:[],reason:'network'};}
 }
 return {ok:false,records:[],reason:'conflict'};
}

/** Merge local records into the shared file (read latest sha, union, PUT). Retries a 409/422 once or twice. */
export async function pushRemoteScores(local:ScoreRecord[],c:ScoresConfig=scoresConfig(),f?:FetchLike):Promise<ScoresResult & {merged?:ScoreRecord[]}>{
 const doFetch=fetcher(f);
 if(!c.repo||!c.token||!doFetch)return {ok:false,records:[],reason:'unconfigured'};
 const headers={Authorization:`Bearer ${c.token}`,Accept:'application/vnd.github+json'};
 for(let attempt=0;attempt<3;attempt++){
  try{
   let sha:string|undefined,remote:ScoreRecord[]=[];
   const g=await doFetch(apiUrl(c)+`?ref=${encodeURIComponent(c.branch)}&_=${Date.now()}`,{headers,cache:'no-store'});
   if(g.ok){const j=await g.json();sha=j&&j.sha;if(j&&typeof j.content==='string')remote=unpackScores(b64ToUtf8(j.content));}
   else if(g.status!==404)return {ok:false,records:[],reason:'http-'+g.status};
   const merged=mergeRecords(remote,local);
   const body:any={message:`scores: ${merged.length} records`,content:utf8ToB64(packScores(merged)),branch:c.branch};
   if(sha)body.sha=sha;
   const p=await doFetch(apiUrl(c),{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(p.ok)return {ok:true,records:merged,merged};
   if(p.status===409||p.status===422){await new Promise(r=>setTimeout(r,300*(attempt+1)));continue;}
   return {ok:false,records:[],reason:'http-'+p.status};
  }catch{return {ok:false,records:[],reason:'network'};}
 }
 return {ok:false,records:[],reason:'conflict'};
}
