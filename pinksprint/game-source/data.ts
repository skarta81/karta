import {mia,adi,noy,shaked,tziona,poster,skyKupa,skyIsland} from './privatePhotos';
import {copAvatar} from './copArt';
export { poster, copAvatar };
/** D28: דורון הוסרה מהמשחק (לבקשת שקד). מי שמתחילה את המשחק היא מיה, והמחירים החדשים הם של
 *  ארבע הדמויות שנותרו. השמירות הישנות שמזכירות את דורון מומרות למיה ב-normalizeProfile. */
export const girls = [
 { id:'mia', name:'מיה', price:3000, photo:mia, tint:'#ffb486' },
 { id:'adi', name:'עדי', price:7000, photo:adi, tint:'#b8a6ff' },
 { id:'noy', name:'נוי', price:11000, photo:noy, tint:'#fc8ac3' },
 { id:'shaked', name:'שקד', price:20000, photo:shaked, tint:'#fbd473' },
 // D38: סבתא ציונה — the most expensive girl (40,000), the grandmother who runs with Toto.
 { id:'tziona', name:'סבתא ציונה', price:40000, photo:tziona, tint:'#c2aee6' },
] as const;
export type Girl = typeof girls[number];
/** Per-girl hair: the game is a runner, so the hair has to read from behind.
 *  len = how far the hair falls below the head centre, in model units (0.3 = shoulders, 0.6 = mid-back). */
/** Per-runner animation traits: shaked runs with a limp (uneven stride, body dips on the bad leg). */
export const runTraits:Record<GirlId,{limp:number}>={
 mia:{limp:0},adi:{limp:0},noy:{limp:0},shaked:{limp:1},
 // D38: the grandmother runs a short, careful stride (a small limp; the pace and the difficulty are
 // untouched — the trait is animation only, like the other four).
 tziona:{limp:.35},
};
/** D32: the five hair cuts every girl can pick in the wardrobe (the same five for all four of them).
 *  The order is the order of the buttons: ponytail, braid, bun, loose straight, loose curly. */
export const hairStyles=[
 {id:'ponytail',label:'קוקו'},
 {id:'braid',label:'צמה'},
 {id:'bun',label:'גולגול'},
 {id:'looseStraight',label:'שיער חלק פזור'},
 {id:'looseCurl',label:'שיער מתולתל פזור'},
] as const;
export type HairStyle = typeof hairStyles[number]['id'];
/** D32: how each girl's hair colour reads in the wardrobe badge (Noy/Adi/Shaked are brown, Mia ginger). */
export const hairColorNames:Record<GirlId,string>={mia:'ג׳ינג׳י',adi:'חום',noy:'חום',shaked:'חום',tziona:'לבן'};
/** A stored cut: an index of hairStyles, else the fallback (hand-edited saves never crash the wardrobe). */
export const cleanHairIndex=(raw:any,fallback=0)=>{const n=Number(raw??NaN);return Number.isInteger(n)&&n>=0&&n<hairStyles.length?n:fallback;};
export const hairTraits:Record<GirlId,{kind:'straight'|'wavy'|'curls';len:number;color:string;strand:string;label:string;style:number}>={
 mia:{kind:'wavy',len:.60,color:'#c05f1e',strand:'#f2a24e',label:'שיער חלק פזור · ג׳ינג׳י',style:3},
 adi:{kind:'straight',len:.62,color:'#4a2d1c',strand:'#7d5334',label:'שיער חלק פזור · חום',style:3},
 noy:{kind:'curls',len:.56,color:'#5a3620',strand:'#8a5a35',label:'שיער מתולתל פזור · חום',style:4},
 shaked:{kind:'curls',len:.30,color:'#3f2718',strand:'#6d4629',label:'שיער מתולתל פזור · חום',style:4},
 // D38: סבתא ציונה — white hair gathered in a long ponytail (the longest fall of the five, and a white
 // that reads against every world: a pale grey base with a near-white strand).
 tziona:{kind:'straight',len:.66,color:'#d8d8e2',strand:'#ffffff',label:'קוקו · לבן',style:0},
};
/** The badge text for a girl wearing cut `index`: the cut's name and her colour. */
export const hairLabel=(id:GirlId,index:number)=>{const t=hairTraits[id]||hairTraits.mia;return `${hairStyles[cleanHairIndex(index,t.style)].label} · ${hairColorNames[id]||hairColorNames.mia}`;};
/** The two worlds that come from the owner's own pictures ("קופה ראשית" — the film poster, "הישרדות" —
 *  the tropical island): the picture is cropped to its horizon band and used as the sky behind the
 *  track. Empty strings when a build has no pictures, and then the painted sky is used as before. */
export const skyPhotos:Record<number,string>={5:skyKupa,6:skyIsland};
export type GirlId = Girl['id'];
/** D39: the pet that runs behind each girl. Purely decorative: it is drawn by the two renderers from
 *  the profile, the engine has never heard of it — it is not an item, it cannot block a lane, and it
 *  never ends a run or changes the difficulty. Every girl can pick any of them (or none) for herself. */
export const pets=[
 {id:'cat',label:'חתול'},
 {id:'maltese',label:'כלב מלטז לבן · טוטו'},
 {id:'parrot',label:'תוכי'},
 {id:'dog',label:'כלב בינוני'},
 {id:'none',label:'בלי חיית מחמד'},
] as const;
export type PetId = typeof pets[number]['id'];
const petIds=pets.map(x=>x.id) as readonly string[];
/** The pet each girl starts with (the owner's mapping): מיה — חתול, נוי — טוטו המלטז, עדי — תוכי,
 *  שקד — כלב בינוני. סבתא ציונה already runs with טוטו chasing her, so she starts with none. */
export const petDefaults:Record<GirlId,PetId>={mia:'cat',noy:'maltese',adi:'parrot',shaked:'dog',tziona:'none'};
/** A stored pet id, repaired: anything that is not one of the five falls back to the girl's own. */
export const cleanPet=(raw:any,fallback:PetId):PetId=>typeof raw==='string'&&petIds.includes(raw)?raw as PetId:fallback;
/** Which pet a girl has right now (never throws on an old save). */
export const petIdOf=(p:Profile,id:GirlId):PetId=>cleanPet(p?.pets?.[id],petDefaults[id]||'none');
/** The pet as the renderers need it: null when she runs with none. */
export const petOf=(p:Profile,id:GirlId):{id:PetId;label:string}|null=>{const k=petIdOf(p,id);if(k==='none')return null;const e=pets.find(x=>x.id===k);return e?{id:e.id,label:e.label}:null;};
/** Pick a pet for one girl (her own, saved in the profile). A value that is not a real pet is ignored. */
export function setPet(p:Profile,id:GirlId,pet:string):Profile {
 if(!p.owned.includes(id)||!petIds.includes(pet))return p;
 if(petIdOf(p,id)===pet)return p;
 return {...p,pets:{...p.pets,[id]:pet as PetId}};
}
/** Price of each world in the background shop (world 0 is free). A world is bought once and then
 *  selected like a look; the purchase is stored in the profile (`worlds`). D29: all world prices ×2. */
export const worldPrices = [0, 800, 2400, 5200, 10000, 10000, 16000] as const;
export const worlds = [
 { name:'ממתקים', sub:'שדרת סוכריות ענק', mark:'🍭', tag:'CANDY CLUB', sky:['#ff77c7','#ffa5e1','#ffe6f3'], ground:'#d349a1', path:'#8b3f82', rail:'#fba6dc', light:'#fff0fa', accents:['#ff3b9b','#fbc050','#75f5d3','#a282ff'], items:['🍬','🍭','🍩','🧁'], danger:'קוביית סוכר' },
 { name:'שוקולד', sub:'מפעל קקאו ונחושת', mark:'🍫', tag:'CHOCO RUSH', sky:['#b37292','#e9a38f','#ffe0ba'], ground:'#a65b56', path:'#623641', rail:'#f8a37b', light:'#ffefd8', accents:['#592845','#8d4560','#ee8a8f','#ffd089'], items:['🍫','🍪','🍓','🍮'], danger:'קוביית שוקולד' },
 { name:'איפור', sub:'מסלול ניאון ומראות איפור', mark:'💄', tag:'GLOSS DISTRICT', sky:['#5e378e','#b65abc','#fbb4dc'], ground:'#ba4f93', path:'#55356d', rail:'#ff9fce', light:'#fbe9ff', accents:['#ee429c','#7a45b7','#fdd297','#ed87e6'], items:['💄','💅','✨','💎'], danger:'לק ענק' },
 { name:'כפולה', sub:'אולפן מרחף בין העננים', mark:'☁️', tag:'KEFULA SKY', sky:['#614dbf','#9ab8ff','#f9bef5'], ground:'#8075d7', path:'#4b4b92', rail:'#d7adff', light:'#f7f2ff', accents:['#7a63e7','#58c9f9','#f55bd9','#fdd779'], items:['🎤','🎬','🎵','⭐'], danger:'זרקור במה' },
 { name:'החיפושית המופלאה', sub:'גגות פריז ומגדל אייפל', mark:'🐞', tag:'PARIS ROOFTOPS', sky:['#54436e','#eb9ea2','#f9d2c4'], ground:'#918299', path:'#72637b', rail:'#f4c0b4', light:'#fff0d9', accents:['#c93f65','#4f4469','#eb987e','#e7cad8'], items:['🐞','✨','🥐','🌙'], danger:'ארובת גג' },
 { name:'קופה ראשית', sub:'סופר, מדפים ועגלות', mark:'🛒', tag:'KUPA RASHIT', sky:['#a8283a','#ef5b45','#ffe7c2'], ground:'#c8a98c', path:'#8e5c4c', rail:'#ffd3a8', light:'#fff4de', accents:['#e02f30','#ffc24a','#49a76d','#fff5e6'], items:['🛒','🥫','🍪','🧃'], danger:'עגלת קניות' },
 { name:'הישרדות', sub:'אי טרופי, חוף וג׳ונגל', mark:'🏝️', tag:'HISARDUT', sky:['#1b86bd','#69d4e2','#fdf3c8'], ground:'#e9d29c', path:'#c9a86a', rail:'#fff2c4', light:'#fff6d6', accents:['#1f9d6a','#ffb63d','#2fc4d8','#f3e7c2'], items:['🔥','🌴','🥥','🐚'], danger:'טוטם' },
] as const;
export const selections = [
 {key:'top', label:'חולצה', items:['טי־שירט לבנה','גופייה שחורה','חולצה שחורה ארוכה','חולצה חום מפוספסת ורוד','חולצה כחול-שמנת מפוספסת']},
 {key:'coat', label:'שכבה', items:['בלי מעיל','מעיל פרוותי',"טרנץ׳ בז׳",'מעיל עור חום',"ג׳קט פרווה חום כהה","ג׳קט עור שחור"]},
 {key:'pants', label:'מכנסיים', items:['ג׳ינס כחול רחב','ג׳ינס אפור רחב','טרנינג אפור רחב','טייץ','סווטשירט רחב ירוק-כחול','סווטשירט רחב אפור בהיר','ג׳ינס אינדיגו ישר','ג׳ינס כחול בהיר רחב']},
 {key:'socks', label:'גרביים', items:['בלי גרביים','גרבי נייק']},
 {key:'shoes', label:'נעליים', items:['כפכפים','נעליים בסגנון סמבה','אדידס סמבה','אדידס קמפוס','UGG נעל בית טאן','אדידס ריצה שחור-לבן']},
] as const;
export type Outfit = Record<typeof selections[number]['key'], number>;
export type Profile = { coins:number; owned:GirlId[]; runner:GirlId; world:number; worlds:number[]; looks:Record<GirlId,Outfit>; hairs:Record<GirlId,number>; scores:Record<GirlId,number>; garments?:string[]; name?:string; pets?:Record<GirlId,PetId> };
/** D32: every girl starts in her own default cut (mia/adi loose straight, noy/shaked loose curls). */
const hairDefaults=()=>({mia:hairTraits.mia.style,adi:hairTraits.adi.style,noy:hairTraits.noy.style,shaked:hairTraits.shaked.style,tziona:hairTraits.tziona.style});
export const starter:Profile = {coins:0,owned:['mia'],runner:'mia',world:0,worlds:[0],name:'',hairs:hairDefaults(),pets:petDefaults,
looks:{mia:{top:1,coat:0,pants:2,socks:0,shoes:0},adi:{top:2,coat:0,pants:1,socks:1,shoes:1},noy:{top:0,coat:1,pants:3,socks:1,shoes:1},shaked:{top:2,coat:1,pants:0,socks:0,shoes:1},tziona:{top:0,coat:2,pants:2,socks:1,shoes:0}},scores:{mia:0,adi:0,noy:0,shaked:0,tziona:0}};
/** D28: דורון הוסרה. שמירה מלפני ההסרה משמרת את הדמות בשמה הישן (owned/runner/looks/scores);
 *  היא מומרת למיה — הדמות הראשונה שנשארה — כך ששום התקדמות לא אובדת ואין קריסה. */
export const retiredIds:Record<string,string>={doron:'mia'};
/** The girl a retired id now belongs to (the id itself when it was never retired). */
const liveId=(id:any)=>typeof id==='string'?(retiredIds[id]??id):id;
export function getGirl(id:GirlId) { return girls.find(g=>g.id===id) || girls[0]; }
/** The policewoman who chases the runner: the same illustrated face every run (never a photo). */
export const cop = { id:'police', name:'השוטרת', photo:copAvatar, tint:'#8f74e6' } as const;
/** D38: טוטו — the white Maltese who chases סבתא ציונה instead of the policewoman. He has no photo
 *  (the chip shows his initial, D27) and he is a he, so the "caught you" lines say „השיג” / „רודף”. */
export const toto = { id:'toto', name:'טוטו', photo:'', tint:'#f0e6d8', male:true } as const;
export type ChaserId = GirlId | typeof cop.id | typeof toto.id;
/** Who chases a girl: the policewoman for everyone, and Toto for סבתא ציונה (D38). */
export const chaserOf=(id:GirlId|string):ChaserId=>id==='tziona'?toto.id:cop.id;
/** Resolve either a runner (one of the girls), the policewoman or Toto for UI chips. */
export function castFor(id:string):{name:string;photo:string;tint:string;male?:boolean} {
 return id===cop.id ? cop : id===toto.id ? toto : getGirl(id as GirlId);
}
/** D38: what a girl's collectibles look like. Everyone collects gold coins; סבתא ציונה collects
 *  bottles and cans, and her "golden" coin is a bottle of beer. The values never change — a coin is
 *  10 and the special one 50 for every runner (the engine has no idea who is running). */
export const skinOf=(id:GirlId|string):'coins'|'bottles'=>id==='tziona'?'bottles':'coins';
export function unlock(p:Profile,g:Girl):Profile {
 if(p.owned.includes(g.id)) return {...p,runner:g.id};
 if(p.coins<g.price) return p;
 const owned=[...p.owned,g.id];
 return {...p,garments:garmentsWith(p,owned),runner:g.id,coins:p.coins-g.price,owned};
}

/** D29: כל מחירי הבגדים מוכפלים ×2 (כולל 12 הבגדים החדשים, שכבר הוכפלו ב-D7 — ומכאן המכפיל השני). */
export const garmentPrices:Record<keyof Outfit,readonly number[]>={top:[0,180,260,600,680],coat:[0,560,720,900,1920,2080],pants:[0,230,200,280,640,680,760,840],socks:[0,70],shoes:[0,250,800,880,960,760]};
const piece=(kind:keyof Outfit,index:number)=>`${kind}:${index}`;
// A pre-shop save keeps the clothes that players already had equipped.
export function fittingOwned(p:Profile){return p.garments??[...new Set((p.owned||[]).flatMap(id=>selections.map(({key})=>piece(key,looksOf(p,id)[key]))))];}
/** The garments a profile owns once `owned` is its list of unlocked girls: what it already had, plus
 *  the default look of every girl on the list (the pieces she arrives wearing, even the paid ones
 *  such as socks and shoes). Unlocking a girl or the whole cast must go through this, or the new
 *  girls' own outfits would show up as unbought in the wardrobe. */
export function garmentsWith(p:Profile,owned:GirlId[]){return [...new Set([...fittingOwned(p),...owned.flatMap(id=>selections.map(({key})=>piece(key,looksOf(p,id)[key])))])];}
export function fitOwns(p:Profile,kind:keyof Outfit,index:number){return garmentPrices[kind]?.[index]===0||fittingOwned(p).includes(piece(kind,index));}
const defaultLook:Outfit={top:0,coat:0,pants:0,socks:1,shoes:1};
/** A stored look, repaired: only real indexes of the listed garments survive and anything else
 *  (a missing piece, a hand-edited string, an index past the end of a list) falls back to the
 *  default piece, so the wardrobe can always trust what it reads. */
export function cleanLook(raw:any):Outfit {
 const out:any={...defaultLook};
 if(raw&&typeof raw==='object')for(const {key,items} of selections){const v=raw[key];if(Number.isInteger(v)&&v>=0&&v<(items as readonly string[]).length)out[key]=v;}
 return out as Outfit;
}
/** A girl's look, or the default one if an older save never stored her (never throws). */
export const looksOf=(p:Profile,id:GirlId):Outfit=>({...(p.looks?.[id]||defaultLook)});
export function outfitFor(p:Profile,id:GirlId):Outfit {const l=looksOf(p,id);return Object.fromEntries(selections.map(({key})=>[key,fitOwns(p,key,l[key])?l[key]:0])) as Outfit;}
/** Repair a stored profile: older saves can miss looks/scores for girls that were added later, which used
 *  to crash the shop when buying them. */
export function normalizeProfile(raw:any):Profile {
 const r=(raw&&typeof raw==='object')?raw:{};
 const looks:any={},scores:any={},hairs:any={},pets:any={};
 // D17: every girl dresses on her own — one outfit she picked for herself. A save from before that
 // (a single outfit for the whole cast, kept as `looks:{top,coat,...}` or `look:{...}`) is handed to
 // every girl, so an old player keeps the clothes she chose and each girl can then be changed alone.
 const rawLooks=(r.looks&&typeof r.looks==='object')?r.looks:null;
 // D28: a save that only dresses a retired id (doron) — or one written for her alone — hands her
 // outfit to the girl who took her place instead of falling back to the default pieces.
 const retiredLook=rawLooks?Object.keys(retiredIds).map(k=>rawLooks[k]).find(v=>v&&typeof v==='object')||null:null;
 const flat=rawLooks&&!girls.some(g=>rawLooks[g.id])?(retiredLook||rawLooks):(r.look&&typeof r.look==='object'?r.look:null);
 const cleanScore=(v:any)=>{const n=Number(v);return Number.isFinite(n)&&n>0?Math.floor(n):0;};
 for(const g of girls){
  const alias=Object.keys(retiredIds).find(k=>retiredIds[k]===g.id);
  const own=(rawLooks&&rawLooks[g.id]&&typeof rawLooks[g.id]==='object')?rawLooks[g.id]:(flat||(alias&&rawLooks&&rawLooks[alias]&&typeof rawLooks[alias]==='object'?rawLooks[alias]:null));
  // A save from before per-girl looks keeps the outfit the player chose (flat); a girl the save never
  // mentions at all wears the outfit she starts the game in, not the shared default.
  looks[g.id]=cleanLook(own||starter.looks[g.id]);
  // D28: the higher of her own score and the retired girl's (a save that played as doron keeps it).
  scores[g.id]=Math.max(cleanScore(r.scores?.[g.id]),alias?cleanScore(r.scores?.[alias]):0);
  // D32: the cut she picked. A save written before the cuts existed has no `hairs` at all (or none for
  // this girl), so she wears her own default — the cut and colour she always had, nothing is lost.
  hairs[g.id]=cleanHairIndex(r.hairs?.[g.id],hairTraits[g.id].style);
  // D39: her pet. A save written before the pets has none stored for her, so she gets her own default;
  // a hand-edited value ('dragon', 7, null) falls back to it as well.
  pets[g.id]=cleanPet(r.pets?.[g.id],petDefaults[g.id]||'none');
 }
 // D28: the retired girl is gone from owned/runner too — whoever owned her now owns the girl she was
 // merged into (no profile is left with an empty cast, none can point at an id that no longer exists).
 const owned:string[]=[...new Set<string>(Array.isArray(r.owned)?r.owned.map(liveId).filter((id:string)=>girls.some(g=>g.id===id)):[])];
 if(!owned.length)owned.push(girls[0].id);
 const wantRunner=liveId(r.runner);
 const runner=owned.includes(wantRunner)?wantRunner:owned[0];
 // Owned backgrounds: a pre-shop save that already used another world keeps access to all of them.
 const ownedWorlds:number[]=Array.isArray(r.worlds)
  ?[...new Set<number>([0,...r.worlds.map((i:any)=>Number(i)).filter((i:number)=>Number.isInteger(i)&&i>=0&&i<worlds.length)])].sort((a,b)=>a-b)
  :(Number.isInteger(r.world)&&r.world>0?worlds.map((_,i)=>i):[0]);
 const world=ownedWorlds.includes(r.world)?r.world:0;
 // Garments: only strings, no duplicates, and anything else in a hand-edited save is dropped so the
 // wardrobe can trust the list (a non-array here used to reach fittingOwned and throw).
 const garments=Array.isArray(r.garments)
  ?[...new Set<string>(r.garments.filter((g:any)=>typeof g==='string'))].slice(0,200)
  :undefined;
 // D16: the player's name lives in the profile (prefilled on the next save; several players on one
 // device just edit it). Cleaned like every leaderboard name: trimmed, single spaces, up to 20 chars.
 const name=typeof r.name==='string'?r.name.replace(/\s+/g,' ').trim().slice(0,20):'';
 return {...r,coins:Math.max(0,Math.floor(Number(r.coins)||0)),owned:owned as GirlId[],runner:runner as GirlId,world,worlds:ownedWorlds,looks,scores,hairs:Object.fromEntries(girls.map(g=>[g.id,hairs[g.id]])) as Record<GirlId,number>,pets:Object.fromEntries(girls.map(g=>[g.id,pets[g.id]])) as Record<GirlId,PetId>,garments,name};
}
/** D32: the cut a girl wears right now (a safe index into hairStyles; never throws on an old save). */
export const hairIndex=(p:Profile,id:GirlId)=>cleanHairIndex(p?.hairs?.[id],hairTraits[id]?.style??0);
/** Everything the 3D and 2D renderers need for one girl's hair: the cut she picked, the shape it is
 *  drawn as, her colour pair, her own length down the back and the badge text. */
export type HairLook = {style:HairStyle;kind:'straight'|'wavy'|'curls';len:number;color:string;strand:string;index:number;label:string};
export function hairOf(p:Profile,id:GirlId):HairLook {
 const t=hairTraits[id]||hairTraits.mia,index=hairIndex(p,id),style=hairStyles[index].id;
 // The two loose cuts keep the girl's own fall (mia's waves, adi's straight sheet, the curls); the
 // tied cuts are shapes of their own and do not depend on it.
 const kind:HairLook['kind']=style==='looseCurl'?'curls':style==='looseStraight'?(t.kind==='curls'?'straight':t.kind):'straight';
 return {style,kind,len:t.len,color:t.color,strand:t.strand,index,label:hairLabel(id,index)};
}
/** Pick a cut for one girl (the choice is hers alone and lives in the profile). An index that is not
 *  a real cut leaves the profile untouched. */
export function setHair(p:Profile,id:GirlId,index:number):Profile {
 if(!p.owned.includes(id))return p;
 const i=cleanHairIndex(index,-1);if(i<0||i===hairIndex(p,id))return p;
 return {...p,hairs:{...p.hairs,[id]:i}};
}
/** Is this world (background) unlocked? The first one is always free. */
export const ownsWorld=(p:Profile,i:number)=>i===0||(Array.isArray(p.worlds)&&p.worlds.includes(i));
/** Pick a world, buying it first when it is not owned yet and the bank covers its price. */
export function unlockWorld(p:Profile,i:number):Profile {
 if(ownsWorld(p,i))return p.world===i?p:{...p,world:i};
 const price=(worldPrices as readonly number[])[i];if(price==null||p.coins<price)return p;
 return {...p,world:i,coins:p.coins-price,worlds:[...(p.worlds||[0]),i].sort((a,b)=>a-b)};
}
export function fit(p:Profile,id:GirlId,kind:keyof Outfit,index:number,buy=false):Profile {
 const price=garmentPrices[kind][index];if(price==null||!p.owned.includes(id))return p;
 const owned=fitOwns(p,kind,index),cost=owned?0:price;
 if(cost&&(!buy||p.coins<cost))return p;
 return {...p,coins:p.coins-cost,garments:owned?fittingOwned(p):[...fittingOwned(p),piece(kind,index)],looks:{...p.looks,[id]:{...outfitFor(p,id),[kind]:index}}};
}
