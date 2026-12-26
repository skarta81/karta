import React,{useId} from 'react';
import type { Outfit } from './data';
export function Garment({kind,index}:{kind:keyof Outfit;index:number}){
 const id=useId().replace(/:/g,''); const fill=`url(#${id}-fabric)`,ink=kind==='top'&&index===0?'#bfaebb':kind==='coat'?'#a85d89':kind==='pants'&&index<3?'#4d5572':'#2b2031';
 const palettes:Record<keyof Outfit,string[][]>={top:[['#fff','#e1d9e3','#fafafa'],['#58505f','#201c29','#443548'],['#565167','#211b2c','#423348'],['#e6bac2','#5b3838','#43282a'],['#f2ebd0','#1a2438','#12192a']],coat:[['#fff','#f6e3ef','#fff'],['#f3c3dc','#bf7ca4','#e3a3c3'],['#f4dec0','#bc9771','#dcc19d'],['#a87a60','#643929','#885539'],['#7c5544','#36201a','#1c100c'],['#515257','#18181b','#111113']],pants:[['#8fb3dc','#557bb5','#304b7a'],['#b8b7bf','#777b88','#6d697b'],['#d1ccd5','#a4a0ae','#777487'],['#4b394f','#221a2e','#473447'],['#1f424e','#122b34','#091a21'],['#e2e4e8','#c9ccd1','#969aa0'],['#2b3c4e','#182533','#0e1722'],['#c2dbec','#88b6d9','#588eb9']],socks:[['#fff','#f6e3ef','#fff'],['#fff','#e9deea','#faf6fb']],shoes:[['#ffb4d5','#c85099','#6b2e6c'],['#6b546a','#2e273b','#423149'],['#f7f8fa','#f2f4f6','#9b948d'],['#f3f3f1','#8e8f91','#6c6d70'],['#d6aa7e','#c89667','#b37f53'],['#f2f4f8','#1c1e22','#111215']]};
 const list=palettes[kind]||[];
 // A hand-edited save (or a garment added to the list before its art) can ask for an index that is not
 // in this kind's palette list: fall back to the neutral cream fabric instead of crashing the wardrobe.
 const pick=Number.isInteger(index)&&index>=0&&index<list.length?list[index]:null;
 const p=pick||['#fff','#e9dfe5','#fafafa'], seams=p[0]+'cc';
 const svg=(children:React.ReactNode)=><svg className="ps-garment-art" aria-hidden="true" viewBox="0 0 84 62" width="84" height="62"><defs>
 <linearGradient id={id+'-fabric'} x1="0%" y1="0%" x2="92%" y2="94%"><stop stopColor={p[0]}/><stop offset=".58" stopColor={p[1]}/><stop offset="1" stopColor={p[2]}/></linearGradient>
 <pattern id={id+'-weave'} width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0m-2 3l2-2" stroke={p[0]} strokeWidth=".35" opacity=".44"/></pattern>
 </defs><ellipse cx="42" cy="57" rx="26" ry="2.8" fill="#5e3159" opacity=".13"/>{children}</svg>;
 if((kind==='coat'||kind==='socks')&&!index)return svg(<><circle cx="42" cy="29" r="15.5" fill="#fbf4fa" stroke="#d7adc9" strokeWidth="1.4"/><path d="M33 38l18-18" stroke="#a57b9c" strokeWidth="2.2" strokeLinecap="round"/></>);
 if(kind==='top'&&index>=3){
  // Long-sleeve crewneck with thin horizontal stripes: brown + dusty pink (3), navy + cream with a chest badge (4).
  const cream=index===4, shape='M32 8l-10 5-13 35 10 5 11-24-4 24q16 5 32 0l-4-24 11 24 10-5-13-35-10-5q-10 9-20 0Z';
  return svg(<>
   <clipPath id={id+'-sh'}><path d={shape}/></clipPath>
   <path d={shape} fill={fill} stroke={ink} strokeWidth=".8" strokeLinejoin="round"/>
   <g clipPath={`url(#${id}-sh)`}>{Array.from({length:12},(_,j)=><path key={j} d={`M0 ${12+j*3.8}h84`} stroke={cream?'#1a2438':'#d8a3ae'} strokeWidth={cream?2:1.35} opacity=".92"/>)}</g>
   <path d="M33 9q9 8 18 0" fill="none" stroke={cream?'#14192b':'#3f2627'} strokeWidth="3"/>
   <path d={shape} fill="none" stroke={ink} strokeWidth=".8" strokeLinejoin="round"/>
   {cream&&<><rect x="46.5" y="20" width="17" height="9.5" rx="1.2" fill="#f4eedb" stroke="#d8cba6" strokeWidth=".5"/><path d="M49 23.2h12M50 26.8h9" stroke="#ce6580" strokeWidth="1.8" strokeLinecap="round"/></>}
  </>);
 }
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
 if(kind==='coat'&&index===4)return svg(<>
  {/* cropped dark-brown faux-fur jacket: long wide sleeves, cropped body, wide fold-over collar */}
  <path d="M31 9Q24 9 20 14L8 43Q7 48 11 49l6 1q4 0 5-4l6-15v10q16 4 28 0V31l6 15q1 4 5 4l6-1q4-1 3-6L64 14Q60 9 53 9q-11 7-22 0Z" fill={fill} stroke="#1a0f0b" strokeWidth="1.1" strokeLinejoin="round"/>
  {[[14,26],[19,22],[62,21],[69,28],[13,40],[70,41],[27,20],[29,38],[34,35],[40,37],[48,36],[55,37],[56,21]].map(([x,y],j)=><path key={j} d={`M${x} ${y}q2-2 3 1q-2 2-4 1`} stroke={j%2?'#8a5f49':'#22130e'} strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".8"/>)}
  <path d="M31 9Q24 10 21 16l7 13q14 9 28 0l7-13q-3-6-10-7-11 8-22 0Z" fill={p[0]} stroke="#22130e" strokeWidth="1" strokeLinejoin="round"/>
  <path d="M35 12l7 11 7-11" fill="none" stroke="#1c100c" strokeWidth="1.4"/>
  <rect x="38.5" y="10.2" width="7" height="3.4" rx=".6" fill="#111"/>
  <path d="M25 22q3-3 6-2m28 2q-3-3-6-2M22 44l5-1m31 1l-5-1" fill="none" stroke="#7c5544" strokeWidth="1.1" strokeLinecap="round"/>
 </>);
 if(kind==='coat'&&index===5)return svg(<>
  {/* black leather biker jacket: notched lapels, silver snaps, asymmetrical zip */}
  <path d="M31 10h22l6 5 9 4 10 27-10 4-10-19 3 14q-17 5-34 0l3-14-10 19-10-4 10-27 9-4Z" fill={fill} stroke="#0d0d10" strokeWidth="1.1" strokeLinejoin="round"/>
  <path d="M32 10l10 16 8-16 5 7-6 1 3 5-11 10-9-10 3-4-6-2Z" fill="#2a2a2e" stroke="#515257" strokeWidth=".8"/>
  <path d="M45 24l-9 25" stroke="#d4d7db" strokeWidth="1.7" strokeDasharray="1.5 .9" fill="none"/>
  <path d="M26 42l6-2m26 0l6 2" stroke="#c9ccd0" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
  {[[35,24],[48,29],[32,31],[51,34]].map(([x,y],j)=><circle key={j} cx={x} cy={y} r="1.5" fill="#d4d7db" stroke="#6c7075" strokeWidth=".5"/>)}
  <path d="M23 21l-4 14m42-14l4 14M36 13l6 6" stroke="#707177" strokeWidth="1.4" fill="none" opacity=".55"/>
  <path d="M26 45q16 4 32 0l1 4q-17 5-34 0Z" fill="#18181b" stroke="#3a3b40" strokeWidth=".7"/>
 </>);
 if(kind==='coat')return svg(<>
  <path d="M30 10q-6-1-9 6L10 40l4 10 10-4 3-13-3 20q8 3 16 0l2-20 2 20q8 3 16 0l-3-20 3 13 10 4 4-10-11-24q-3-7-9-6c-2-7-22-7-24 0Z" fill={fill} stroke={ink} strokeWidth=".8"/>
  <path d="M32 9l10 20L52 9l-4-4H36Z" fill="#8f597e" opacity=".88"/><path d="M33 8l-5 11 10 16 5-8Zm18 0 5 11-10 16-5-8Z" fill="#f1c4d9" stroke="#bd7ca4" strokeWidth=".55"/>
  {Array.from({length:54},(_,j)=>{const row=Math.floor(j/9),col=j%9,y=15+row*6,x=16+col*6+(row%2)*.9; const valid=x>20+y*.09&&x<64-y*.09||y>28&&(x<25||x>59);return valid?<path key={j} d={`M${x} ${y}q3 -1 3 3q-2 1 -4 0`} stroke={j%3?'#f9d0e6':'#995c82'} opacity={.34+j%5*.09} strokeWidth=".76" fill="none" strokeLinecap="round"/>:null;})}
  <path d="M42 31v21M29 33l7 3m12 0 7-3" fill="none" stroke="#8e5075" strokeWidth="1.1" opacity=".63"/>
 </>);
 if(kind==='pants'){
  // 0/1 jeans wide, 2 gray sweatpants, 3 leggings, 4 teal sweatpants, 5 light heather sweatpants,
  // 6 dark indigo straight jeans (contrast stitching), 7 light-blue baggy jeans
  const wide=index===2||index===4||index===5||index===7;
  const d=index===3?'M28 5q14 2 28 0l3 19-4 33H45l-3-29-3 29H29l-4-33Z':wide?'M25 5q17 3 34 0l6 18-7 33H45l-3-27-3 27H26l-7-33Z':'M26 5q16 1 32 0l5 18 2 33H44l-2-26-2 26H19l2-33Z';
  const sweat=index===2||index===4||index===5, jeans=!sweat&&index!==3;
  const thread=index===6?'#ecebe4':index===7?'#c4ad80':index===0?'#e1ba86':'#c9b58f';
  const cord=index===4?'#16333d':'#8d9299';
  return svg(<><path d={d} fill={fill} stroke={ink} strokeWidth="1"/><path d={d} fill={`url(#${id}-weave)`} opacity={jeans?.95:sweat?.5:.35}/>
   {jeans&&<>
    <path d="M25 14l-2 41m36-41 2 41M26 9q16 3 32 0m-34 4q18 3 36 0m-18 2v12" fill="none" stroke={thread} strokeWidth=".8" opacity=".85"/>
    <circle cx="42" cy="11" r="1.5" fill="#c4c9ce" stroke="#8b9096" strokeWidth=".4"/>
    <path d="M25 22q5 7 12 6m22 0q-5 7-12 6" fill="none" stroke={thread} strokeWidth=".8" opacity=".8"/>
    <circle cx="27.5" cy="27" r=".9" fill="#b8734b"/><circle cx="56.5" cy="27" r=".9" fill="#b8734b"/>
    <path d="M25 54h17m6 0h17M33 13l-1 6m19-6 1 6" stroke={thread} strokeWidth=".75" fill="none" opacity=".8"/>
    {index!==6&&<path d="M24 32l12 2m-11 4 10-2m14-2 11-2m-11 4 11 2" stroke={p[0]} fill="none" strokeWidth=".7" opacity=".6"/>}
   </>}
   {index===7&&<path d="M34 20q4 12 2 30m16-30q-4 12-2 30" stroke="#d6e8f5" strokeWidth="4.4" opacity=".42" fill="none" strokeLinecap="round"/>}
   {sweat&&<>
    <path d="M25 9q17 3 34 0M26 13q16 3 32 0" fill="none" stroke={index===4?'#1f424e':'#d9dde2'} strokeWidth="1.2" opacity=".9"/>
    <path d="M40 10q-3 5-4 10m8-10q3 5 4 10" stroke={cord} strokeWidth="1.1" fill="none" strokeLinecap="round"/>
    <path d="M27 14l-2 14m34-14 2 14" fill="none" stroke={index===4?'#1f424e':'#dbdfe4'} strokeWidth=".8" opacity=".8"/>
   </>}
  </>);
 }
 if(kind==='socks')return svg(<>{[19,41].map((x,i)=><g key={x} transform={`translate(${x} ${i*4})`}><path d="M3 9h20l-2 28q-1 6-6 9l-11 7q-8 3-10-3-2-4 3-8l8-8Z" fill={fill} stroke="#b2a0b4" strokeWidth=".8"/><path d="M4 14h18M4 17h17M-4 51q5 1 8-4m16-9q-4 2-5 7" stroke="#a8a0af" fill="none" opacity=".65"/><path d="M8 26q1 5 6 1l5-3q-8 2-11 2Z" fill="#251e2e"/></g>)}</>);
 if(index===2)return svg(<>
  {/* Adidas Samba OG: white leather, grey suede T-toe, 3 black stripes, gum sole */}
  <path d="M7 49q1-6 7-7h58q6 1 8 5l1 4q-38 5-76 0Z" fill="#6a5546" stroke="#4d3c31" strokeWidth=".9"/>
  <path d="M14 51v3m12-4v3m12-3v3m12-2v3m12-2v3" stroke="#4d3c31" strokeWidth="1.1"/>
  <path d="M8 48q0-6 5-9l9-4q2-8 9-12l16-4q8-1 12 5l7 11 11 3q6 2 6 9Z" fill="#f2f4f6" stroke="#b7bec6" strokeWidth="1"/>
  <path d="M55 27q9 1 13 6l9 3q5 2 5 8l1 5H56q-4-8-3-13 1-6 2-9Z" fill="#9b948d" stroke="#7d7771" strokeWidth=".8"/>
  <path d="M13 33l11-4 3 9-11 4Z" fill="#1c1e21"/>
  {[0,1,2].map(k=><path key={k} d={`M${38+k*6} ${31-k*1.5}l-5 17`} stroke="#1c1e21" strokeWidth="3.2" strokeLinecap="square"/>)}
  <path d="M30 25l9-2m-7 5l9-2m-7 5l9-2" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
  <path d="M28 21l10-3 2 7-10 3Z" fill="#fff" stroke="#c9cfd6" strokeWidth=".6"/>
  <rect x="29.5" y="17.6" width="8" height="4" rx="1" fill="#0d5c91"/>
  <path d="M54 31h7" stroke="#d2af4b" strokeWidth="1.6" strokeLinecap="round"/>
 </>);
 if(index===3)return svg(<>
  {/* Adidas Campus 00s: grey suede, white stripes, thick cream midsole, gum outsole */}
  <path d="M6 52q0-4 5-5h62q5 1 6 5l-1 3q-38 4-73 0Z" fill="#bf8359" stroke="#9c6640" strokeWidth=".8"/>
  <path d="M6 45q1-5 6-5h60q7 1 8 6l1 4q-38 5-76 0Z" fill="#e7e4d6" stroke="#c9c3ac" strokeWidth=".8"/>
  <path d="M9 41q1-15 13-17l8-8q6-6 14-4l10 3q7 2 9 8l3 9q9 1 13 4 2 2 2 6Z" fill="#8e8f91" stroke="#6c6d70" strokeWidth="1"/>
  <path d="M11 33q3-6 9-7l7-2 2 9-9 6Z" fill="#a8a9ab" opacity=".6"/>
  <path d="M11 39q9 3 16 1" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"/>
  {[0,1,2].map(k=><path key={k} d={`M${38+k*6} ${27-k*1.5}l-4 18`} stroke="#f3f3f1" strokeWidth="3.6" strokeLinecap="square"/>)}
  <path d="M26 25l9-3m-6 6l9-3m-6 4l8-2" stroke="#fff" strokeWidth="1.9" strokeLinecap="round"/>
  <path d="M25 22l10-4 3 7-10 4Z" fill="#f3f3f1" stroke="#dcdcd8" strokeWidth=".5"/>
  <path d="M56 31h8" stroke="#ecece9" strokeWidth="1.5" strokeLinecap="round"/>
 </>);
 if(index===4)return svg(<>
  {/* UGG Tazz platform mule: tan suede, braided cream/grey trim, chunky tan platform, UGG logo */}
  <path d="M8 45h66q3 0 3 4l-2 5H9l-2-5q-1-4 2-4Z" fill="#d5a476" stroke="#b48154" strokeWidth=".9"/>
  <path d="M11 44q1-3 6-3h50q5 0 8 2" fill="none" stroke="#c38e5e" strokeWidth="2"/>
  <path d="M13 54v2m10-2v2m10-2v2m10-2v2m10-2v2m10-2v2" stroke="#5b4837" strokeWidth="1.5"/>
  <path d="M12 43q-2-12 3-17l6-3q3 0 4 3l2 5q4 4 10 1 2-8 8-13 6-5 13-4 4 0 8 1 9 2 13 8 6 4 8 10 2 4 2 8Z" fill="#c89667" stroke="#a87549" strokeWidth="1"/>
  <path d="M25 24q-6-5-8 0-2 4 3 5" fill="none" stroke="#bc8b5e" strokeWidth="2.6" strokeLinecap="round"/>
  <path d="M12 27q2-4 6-4l6 1 2 5q4 4 10 1 2-8 8-13 6-5 13-4" fill="none" stroke="#f7f5f0" strokeWidth="4" strokeLinecap="round"/>
  <path d="M12 27q2-4 6-4l6 1 2 5q4 4 10 1 2-8 8-13 6-5 13-4" fill="none" stroke="#b9b0a5" strokeWidth="1.6" strokeDasharray="2.4 3.2"/>
  <path d="M52 32v4q0 2 2 2t2-2v-4m3 0v6m2-6v6m3-6v4q0 2 2 2t2-2v-4" stroke="#6e5440" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
 </>);
 if(index===5)return svg(<>
  {/* Adidas running shoe: black mesh upper, 3 white stripes, white heel counter, thick white midsole */}
  <path d="M8 50q0-3 4-4h64q4 1 5 4l-1 3q-36 4-71 0Z" fill="#18191d" stroke="#0b0c0e" strokeWidth=".6"/>
  <path d="M7 45q1-6 6-6h60q6 1 8 5l1 4q-37 5-75 0Z" fill="#f8f9fb" stroke="#d9dde5" strokeWidth=".8"/>
  <path d="M10 40q2-13 12-16l8-8q5-4 12-3l12 2q8 2 11 7l6 10q9 1 12 5l2 5Z" fill="#1c1e22" stroke="#111215" strokeWidth=".9"/>
  <path d="M14 33q3-6 9-8l6-2 1 8-8 7Z" fill="#e1e5ee" stroke="#c8cdd7" strokeWidth=".7"/>
  {[0,1,2].map(k=><path key={k} d={`M${39+k*6} ${28-k*.3}l-4 15`} stroke="#f2f4f8" strokeWidth="3.2" strokeLinecap="square"/>)}
  <path d="M31 24l8-2m-6 4l8-2" stroke="#111215" strokeWidth="2.2" strokeLinecap="round"/>
  <path d="M29 21l9-3 2 6-9 3Z" fill="#17191c" stroke="#2c3036" strokeWidth=".5"/>
  <path d="M14 42h62" stroke="#d5dae3" strokeWidth=".9" opacity=".8"/>
 </>);
 if(index===0)return svg(<>{[24,54].map((x,i)=><g key={x} transform={`translate(${x} 28) rotate(${i?12:-12})`}><path d="M-9 13q-6-20-1-29 5-10 15-5 7 4 6 17l-2 17q-1 9-9 10-6 0-9-10Z" fill={fill} stroke="#a55188" strokeWidth=".9"/><path d="M-8 2q6-4 8-13 2 8 9 12" stroke="#5b3765" fill="none" strokeWidth="3.8" strokeLinecap="round"/><path d="M-7 1q5-3 7-11 2 7 8 10" stroke="#ed97c5" fill="none" strokeWidth="1.1"/></g>)}</>);
 return svg(<><path d="M17 24q7-1 11 7l5 8 22-2 11 5q8 0 9 8v2H9v-8l3-17Z" fill={fill} stroke="#332839" strokeWidth="1.1"/><path d="M9 49q23 3 65-1l2 5-4 3H13l-4-3Z" fill="#d6ad85" stroke="#805e56" strokeWidth=".9"/><path d="M50 40q10 0 14 3l5 5H48Z" fill="#9c8992" opacity=".75"/><path d="M24 35l8 7m-3-9 9 7m-3-8 9 7" stroke="#fff4f7" strokeWidth="1.4" fill="none"/><path d="M31 45l4-7m0 8 5-8m0 7 5-8" stroke="#faeef1" strokeWidth="2.2" fill="none"/><path d="M12 27q9 1 14-1l2 4-15 5Z" fill="#faf0f4" opacity=".85"/></>);
}
