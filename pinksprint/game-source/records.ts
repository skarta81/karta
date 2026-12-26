// Leaderboard records for Pink Sprint. The game is a static page, so scores are always kept in
// localStorage on this device; when a shared board is configured (see scores.ts) the same list is
// merged with the shared board (a Pantry basket, see scores.ts). Every record is {name, distance, date} where date is a
// local calendar day (YYYY-MM-DD): the "today" board is simply the records whose date matches the
// device's current local date, so it empties by itself at midnight with no timer.
export type ScoreRecord={name:string;distance:number;date:string;ts:number};
export type BoardRow={name:string;distance:number;date:string};

export const RECORDS_KEY='pink-sprint.records.v1';
export const TODAY_SIZE=20;   // D9: 20 today scores
export const ALL_SIZE=50;     // D9: 50 all-time scores
export const NAME_MAX=20;     // D9: name required, up to 20 chars
export const MAX_RECORDS=400;

const pad=(n:number)=>String(n).padStart(2,'0');
/** Local calendar date (never UTC): the daily board resets at the player's own midnight. */
export const dateKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
/** Display form of a date key (D9): 2026-12-26 -> 26.12.26. */
export const dateLabel=(date:string)=>DATE_RE.test(date)?`${date.slice(8,10)}.${date.slice(5,7)}.${date.slice(2,4)}`:date;

/** A name as the boards show it: trimmed, single-spaced, bounded. Anything else becomes ''. */
export function cleanName(raw:any):string{
 return typeof raw==='string'?raw.replace(/\s+/g,' ').trim().slice(0,NAME_MAX):'';
}

/** One stored record, or null if it is not salvageable (hand-edited save, bad network payload). */
export function normalizeRecord(raw:any):ScoreRecord|null{
 if(!raw||typeof raw!=='object')return null;
 const name=cleanName(raw.name);if(!name)return null;
 const distance=Number(raw.distance);if(!Number.isFinite(distance)||distance<0)return null;
 const date=typeof raw.date==='string'&&DATE_RE.test(raw.date)?raw.date:'';
 if(!date)return null;
 const n=Number(raw.ts);
 const ts=Number.isFinite(n)&&n>0?Math.floor(n):(Date.parse(date+'T12:00:00Z')||0);
 return {name,distance:Math.floor(distance),date,ts};
}
/** A player has one entry per day: the key is the name (case-insensitive) plus the date. */
export const keyOf=(r:ScoreRecord)=>`${r.name.toLowerCase()}|${r.date}`;
const byDistance=(a:ScoreRecord,b:ScoreRecord)=>b.distance-a.distance||a.ts-b.ts||a.name.localeCompare(b.name,'he');

/** Accepts an array or a {records:[...]} file, repairs junk, and keeps the best run per name per day. */
export function normalizeRecords(raw:any):ScoreRecord[]{
 const list=Array.isArray(raw)?raw:(raw&&typeof raw==='object'&&Array.isArray(raw.records)?raw.records:[]);
 const by=new Map<string,ScoreRecord>();
 for(const item of list){
  const r=normalizeRecord(item);if(!r)continue;
  const k=keyOf(r),prev=by.get(k);
  if(!prev||r.distance>prev.distance||(r.distance===prev.distance&&r.ts<prev.ts))by.set(k,r);
 }
 return [...by.values()].sort(byDistance).slice(0,MAX_RECORDS);
}

/** Save a run under a name for a date (defaults to today): same name+day keeps the longer distance. */
export function addRecord(list:ScoreRecord[],name:string,distance:number,date=dateKey(),ts=Date.now()):ScoreRecord[]{
 const rec=normalizeRecord({name,distance,date,ts});
 if(!rec)return normalizeRecords(list);
 return normalizeRecords([...normalizeRecords(list),rec]);
}
/** Union of two boards (this device and the shared one): duplicates are folded, best kept. */
export function mergeRecords(a:any,b:any):ScoreRecord[]{return normalizeRecords([...normalizeRecords(a),...normalizeRecords(b)]);}

// ---- admin edits (the panel may repair the board by hand; a player run never touches these) ----
/** Which row an admin action targets: the player's name (case-insensitive) on a day — the same key
 *  the boards fold by, so deleting a name on a day means the one row that table shows. */
export const rowKey=(name:any,date:any)=>`${cleanName(name).toLowerCase()}|${typeof date==='string'?date:''}`;
const sameRow=(r:ScoreRecord,name:any,date:any)=>keyOf(r)===rowKey(name,date);

/** Delete one entry (name + day) from a board. Returns a repaired list. */
export function removeRecord(list:any,name:any,date:any):ScoreRecord[]{
 return normalizeRecords(list).filter(r=>!sameRow(r,name,date));
}
/** Edit one entry: a new name, a new distance, or both; the day and every other row stay as they were.
 *  An edited name that lands on a row that already exists folds into it (best run kept), like a save. */
export function editRecord(list:any,name:any,date:any,patch:{name?:any;distance?:any}):ScoreRecord[]{
 const rows=normalizeRecords(list);
 const next:ScoreRecord[]=[];
 for(const r of rows){
  if(!sameRow(r,name,date)){next.push(r);continue;}
  const rec=normalizeRecord({
   name:patch.name===undefined?r.name:patch.name,
   distance:patch.distance===undefined?r.distance:patch.distance,
   date:r.date,ts:r.ts,
  });
  // An edit that would leave no usable name or a negative distance is refused: the row stays as it was.
  next.push(rec||r);
 }
 return normalizeRecords(next);
}
/** Add a record by hand (or overwrite the same name+day): the admin states the exact distance, so a
 *  smaller number replaces a larger one instead of being folded away like a player's shorter run. */
export function setRecord(list:any,name:any,distance:any,date:any,ts=Date.now()):ScoreRecord[]{
 const rec=normalizeRecord({name,distance,date,ts});
 const rest=normalizeRecords(list).filter(r=>!rec||!sameRow(r,name,date));
 return rec?normalizeRecords([...rest,rec]):normalizeRecords(list);
}

/** Best run per name, filtered and sorted longest first. */
function bestByName(list:ScoreRecord[],keep:(r:ScoreRecord)=>boolean,limit:number):BoardRow[]{
 const by=new Map<string,ScoreRecord>();
 for(const r of normalizeRecords(list)){
  if(!keep(r))continue;
  const k=r.name.toLowerCase(),prev=by.get(k);
  if(!prev||r.distance>prev.distance||(r.distance===prev.distance&&r.ts<prev.ts))by.set(k,r);
 }
 return [...by.values()].sort(byDistance).slice(0,limit).map(r=>({name:r.name,distance:r.distance,date:r.date}));
}
/** Today's board: only runs dated today (local date), so it is empty again after midnight. */
export const boardToday=(list:ScoreRecord[],today=dateKey(),limit=TODAY_SIZE)=>bestByName(list,r=>r.date===today,limit);
/** All-time board: each player's best run ever, with the date it was set. */
export const boardAllTime=(list:ScoreRecord[],limit=ALL_SIZE)=>bestByName(list,()=>true,limit);
/** Do two lists hold the same records? Used to tell whether local saves still need a shared push. */
export function recordsEqual(a:any,b:any):boolean{
 const x=normalizeRecords(a),y=normalizeRecords(b);
 if(x.length!==y.length)return false;
 const seen=new Set(y.map(r=>`${keyOf(r)}|${r.distance}|${r.ts}`));
 return x.every(r=>seen.has(`${keyOf(r)}|${r.distance}|${r.ts}`));
}

// ---- device storage (localStorage is the offline copy; never throws) ----
function storage():Storage|null{try{return typeof localStorage!=='undefined'?localStorage:null;}catch{return null;}}
export function loadRecords():ScoreRecord[]{
 const s=storage();if(!s)return[];
 try{return normalizeRecords(JSON.parse(s.getItem(RECORDS_KEY)||'[]'));}catch{return[];}
}
export function persistRecords(list:ScoreRecord[]):ScoreRecord[]{
 const clean=normalizeRecords(list),s=storage();
 if(s){try{s.setItem(RECORDS_KEY,JSON.stringify(clean));}catch{}}
 return clean;
}
