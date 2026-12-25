import React,{useId} from 'react';
import type { Outfit } from './data';
export function Garment({kind,index}:{kind:keyof Outfit;index:number}){
 const id=useId().replace(/:/g,''); const fill=`url(#${id}-fabric)`,ink=kind==='top'&&index===0?'#bfaebb':kind==='coat'?'#a85d89':kind==='pants'&&index<3?'#4d5572':'#2b2031';
 const palettes:Record<keyof Outfit,string[][]>={top:[['#fff','#e1d9e3','#fafafa'],['#58505f','#201c29','#443548'],['#565167','#211b2c','#423348']],coat:[['#fff','#f6e3ef','#fff'],['#f3c3dc','#bf7ca4','#e3a3c3'],['#f4dec0','#bc9771','#dcc19d'],['#a87a60','#643929','#885539']],pants:[['#8fb3dc','#557bb5','#304b7a'],['#b8b7bf','#777b88','#6d697b'],['#d1ccd5','#a4a0ae','#777487'],['#4b394f','#221a2e','#473447']],socks:[['#fff','#f6e3ef','#fff'],['#fff','#e9deea','#faf6fb']],shoes:[['#ffb4d5','#c85099','#6b2e6c'],['#6b546a','#2e273b','#423149']]};
 const p=palettes[kind][index], seams=p[0]+'cc';
 const svg=(children:React.ReactNode)=><svg className="ps-garment-art" aria-hidden="true" viewBox="0 0 84 62" width="84" height="62"><defs>
 <linearGradient id={id+'-fabric'} x1="0%" y1="0%" x2="92%" y2="94%"><stop stopColor={p[0]}/><stop offset=".58" stopColor={p[1]}/><stop offset="1" stopColor={p[2]}/></linearGradient>
 <pattern id={id+'-weave'} width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0m-2 3l2-2" stroke={p[0]} strokeWidth=".35" opacity=".44"/></pattern>
 </defs><ellipse cx="42" cy="57" rx="26" ry="2.8" fill="#5e3159" opacity=".13"/>{children}</svg>;
 if((kind==='coat'||kind==='socks')&&!index)return svg(<><circle cx="42" cy="29" r="15.5" fill="#fbf4fa" stroke="#d7adc9" strokeWidth="1.4"/><path d="M33 38l18-18" stroke="#a57b9c" strokeWidth="2.2" strokeLinecap="round"/></>);
 if(kind==='top'){
  const shape=['M31 8l-12 4L6 23l7 13 13-7v24c8 3 24 3 32 0V29l13 7 7-13-13-11-12-4c-4 8-18 8-22 0Z','M28 9h8l2 10q4 4 8 0l2-10h8l1 15 5 9-6 7 2 15c-10 2-22 2-32 0l2-15-6-7 5-9 1-15Z','M32 8l-10 5-13 35 10 5 11-24-4 24q16 5 32 0l-4-24 11 24 10-5-13-35-10-5q-10 9-20 0Z'][index];
  return svg(<><path d={shape} fill={fill} stroke={ink} strokeWidth=".8" strokeLinejoin="round"/><path d={shape} fill={`url(#${id}-weave)`} opacity=".49"/><path d={index===1?'M28 11q5 17-3 21m31-21q-5 17 3 21M36 11q6 17 12 0M28 53q14 2 28 0':index===2?'M32 9q10 12 20 0M28 51q14 3 28 0M11 46l9 4m44 0 9-4M22 15l7 12m33-12-7 12':'M31 9q11 13 22 0M20 13l7 15m37-15-7 15M13 33l12-7m34 0 12 7M27 51q16 3 30 0'} fill="none" stroke={seams} strokeWidth=".9"/><path d="M33 38q8 1 19-5m-19 9q9 0 14-2" fill="none" stroke={ink} opacity=".2" strokeWidth=".7"/></>);
 }
 if(kind==='coat'&&index===2)return svg(<>
  <path d="M33 6h18l4 5 9 6 10 30-9 3-10-26 5 30-8 3H32l-8-3 5-30-10 26-9-3 10-30 9-6Z" fill={fill} stroke="#836149" strokeWidth="1.1" strokeLinejoin="round"/>
  <path d="M34 7l8 18 8-18m-17 2-4 9 7 2-3 4 9 4v29m9-48 4 9-7 2 3 4-9 4" fill="none" stroke="#85644b" strokeWidth="1.2"/>
  <path d="M27 33q15 3 30 0l1 4q-16 4-32 0Z" fill="#ac8664" stroke="#866046" strokeWidth=".75"/>
  <rect x="39" y="34" width="7" height="4.2" rx=".65" fill="none" stroke="#f9e0b5" strokeWidth="1.5"/>
  <path d="M28 45l8-3m20 3-8-3M13 43l8 2m42 0 8-2" fill="none" stroke="#866046" strokeWidth="1.1"/>
  {[28,44,49].flatMap(y=>[38,47].map(x=><circle key={`${x}-${y}`} cx={x} cy={y} r="1.22" fill="#6c4c3b"/>))}
 </>);
 if(kind==='coat'&&index===3)return svg(<>
  <path d="M33 10h18l6 5 9 5 9 27-10 3-10-21 4 19q-17 5-34 0l4-19-10 21-10-3 9-27 9-5Z" fill={fill} stroke="#43251f" strokeWidth="1.15" strokeLinejoin="round"/>
  <path d="M32 10l11 18 8-18 5 8-6 1 2 5-12 11-9-12 3-4-6-1Z" fill="#aa765b" stroke="#502f26" strokeWidth=".85"/>
  <path d="M46 24l-9 24M28 39l7-3m14 0 6 3M13 44l8 3m42 0 8-3" stroke="#d5b29d" strokeWidth="1.25" fill="none"/>
  <path d="M25 45q17 4 34 0l1 4q-18 5-36 0Z" fill="#5c3326" stroke="#784938" strokeWidth=".75"/>
  <path d="M25 23l-7 17m42-17 7 17" stroke="#e4b091" opacity=".6" fill="none"/>
 </>);
 if(kind==='coat')return svg(<>
  <path d="M30 10q-6-1-9 6L10 40l4 10 10-4 3-13-3 20q8 3 16 0l2-20 2 20q8 3 16 0l-3-20 3 13 10 4 4-10-11-24q-3-7-9-6c-2-7-22-7-24 0Z" fill={fill} stroke={ink} strokeWidth=".8"/>
  <path d="M32 9l10 20L52 9l-4-4H36Z" fill="#8f597e" opacity=".88"/><path d="M33 8l-5 11 10 16 5-8Zm18 0 5 11-10 16-5-8Z" fill="#f1c4d9" stroke="#bd7ca4" strokeWidth=".55"/>
  {Array.from({length:54},(_,j)=>{const row=Math.floor(j/9),col=j%9,y=15+row*6,x=16+col*6+(row%2)*.9; const valid=x>20+y*.09&&x<64-y*.09||y>28&&(x<25||x>59);return valid?<path key={j} d={`M${x} ${y}q3 -1 3 3q-2 1 -4 0`} stroke={j%3?'#f9d0e6':'#995c82'} opacity={.34+j%5*.09} strokeWidth=".76" fill="none" strokeLinecap="round"/>:null;})}
  <path d="M42 31v21M29 33l7 3m12 0 7-3" fill="none" stroke="#8e5075" strokeWidth="1.1" opacity=".63"/>
 </>);
 if(kind==='pants'){
  const d=index===3?'M28 5q14 2 28 0l3 19-4 33H45l-3-29-3 29H29l-4-33Z':index===2?'M25 5q17 3 34 0l6 18-7 33H45l-3-27-3 27H26l-7-33Z':'M26 5q16 1 32 0l5 18 2 33H44l-2-26-2 26H19l2-33Z';
  return svg(<><path d={d} fill={fill} stroke={ink} strokeWidth="1"/><path d={d} fill={`url(#${id}-weave)`} opacity={index<2?.95:.35}/><path d="M26 9q16 3 32 0m-34 4q18 3 36 0m-18 2v12m-15-12q2 6 8 7m22-7q-2 6-8 7" fill="none" stroke={index===0?'#e1ba86':seams} strokeWidth=".85" opacity=".77"/>
  {index<2?<><circle cx="42" cy="11" r="1.6" fill="#e5d4ac"/><path d="M25 14l-2 41m36-41 2 41m-39-2h17m6 0h17M33 13l-1 6m19-6 1 6" stroke={index===0?'#d5bad3':'#dbd5df'} fill="none" strokeWidth=".75" opacity=".8"/><path d="M24 32l12 2m-11 4 10-2m14-2 11-2m-11 4 11 2" stroke={p[0]} fill="none" strokeWidth=".7" opacity=".58"/></>:index===2?<path d="M39 13q-4 4-3 10m9-10q4 4 3 10M27 53h11m8 0h11m-32-13 7 5m27-5-7 5" fill="none" stroke="#ece5ed" strokeWidth="1"/>:<path d="M29 18l2 35m24-35-2 35m-21-7 5 2m10 0 5-2" fill="none" stroke="#8a718f" opacity=".85" strokeWidth=".7"/>}</>);
 }
 if(kind==='socks')return svg(<>{[19,41].map((x,i)=><g key={x} transform={`translate(${x} ${i*4})`}><path d="M3 9h20l-2 28q-1 6-6 9l-11 7q-8 3-10-3-2-4 3-8l8-8Z" fill={fill} stroke="#b2a0b4" strokeWidth=".8"/><path d="M4 14h18M4 17h17M-4 51q5 1 8-4m16-9q-4 2-5 7" stroke="#a8a0af" fill="none" opacity=".65"/><path d="M8 26q1 5 6 1l5-3q-8 2-11 2Z" fill="#251e2e"/></g>)}</>);
 if(index===0)return svg(<>{[24,54].map((x,i)=><g key={x} transform={`translate(${x} 28) rotate(${i?12:-12})`}><path d="M-9 13q-6-20-1-29 5-10 15-5 7 4 6 17l-2 17q-1 9-9 10-6 0-9-10Z" fill={fill} stroke="#a55188" strokeWidth=".9"/><path d="M-8 2q6-4 8-13 2 8 9 12" stroke="#5b3765" fill="none" strokeWidth="3.8" strokeLinecap="round"/><path d="M-7 1q5-3 7-11 2 7 8 10" stroke="#ed97c5" fill="none" strokeWidth="1.1"/></g>)}</>);
 return svg(<><path d="M17 24q7-1 11 7l5 8 22-2 11 5q8 0 9 8v2H9v-8l3-17Z" fill={fill} stroke="#332839" strokeWidth="1.1"/><path d="M9 49q23 3 65-1l2 5-4 3H13l-4-3Z" fill="#d6ad85" stroke="#805e56" strokeWidth=".9"/><path d="M50 40q10 0 14 3l5 5H48Z" fill="#9c8992" opacity=".75"/><path d="M24 35l8 7m-3-9 9 7m-3-8 9 7" stroke="#fff4f7" strokeWidth="1.4" fill="none"/><path d="M31 45l4-7m0 8 5-8m0 7 5-8" stroke="#faeef1" strokeWidth="2.2" fill="none"/><path d="M12 27q9 1 14-1l2 4-15 5Z" fill="#faf0f4" opacity=".85"/></>);
}
