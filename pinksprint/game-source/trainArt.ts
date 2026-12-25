export const trainThemes=[
 {body:'#db5293',roof:'#fdf1d9',trim:'#83e7d2',glass:'#50345a',tag:'CANDY EXPRESS',symbol:'candy'},
 {body:'#753d2a',roof:'#321d24',trim:'#da8d55',glass:'#5a3034',tag:'CACAO EXPRESS',symbol:'cocoa'},
 {body:'#733b8f',roof:'#351749',trim:'#ff77db',glass:'#30264e',tag:'GLOSS EXPRESS',symbol:'gloss'},
 {body:'#7369c6',roof:'#c5ebfb',trim:'#f3a5ed',glass:'#38345d',tag:'KEFULA LIVE',symbol:'studio'},
 {body:'#8b324e',roof:'#f5d6ad',trim:'#f7b777',glass:'#4a3351',tag:'PARIS EXPRESS',symbol:'paris'},
] as const;
const kefula=[
 {name:'נועה',skin:'#e4a17d',clothes:'#a93b92',hair:'#452b3c',badge:'mic'},
 {name:'גאיה',skin:'#d9906e',clothes:'#d05f4f',hair:'#462837',badge:'star'},
 {name:'בן',skin:'#e6ac90',clothes:'#3179a3',hair:'#624535',badge:'ball'},
];
const paris=[
 {name:'רנה רוז׳',skin:'#b77758',clothes:'#e67136',hair:'#8d4128',badge:'fox'},
 {name:'קאראפייס',skin:'#9f664e',clothes:'#44875d',hair:'#295941',badge:'shell'},
 {name:'מלכת הדבורים',skin:'#f7c397',clothes:'#efc447',hair:'#f7d075',badge:'bee'},
];
export function trainGuests(world:number){return world===3?kefula:world===4?paris:[];}
/** Towns the trains are named after, painted in Hebrew on the side of the cars. */
export const townLabels=['צור יצחק','סלעית','כוכב יאיר','בראשית'] as const;
/** Side-name plate: theme tag in Latin, or a Hebrew town name. One big, high-contrast plate — dark
 *  plate, bright trim and very large cream lettering — so the name reads from across the track.
 *  The canvas defaults to the wide side band (8:1); the front board uses a 4:1 canvas. */
export function paintTrainSign(c:CanvasRenderingContext2D,glass:string,trim:string,label:string,w=1024,h=128){
 c.clearRect(0,0,w,h);
 c.fillStyle='#1c0f31';c.fillRect(0,0,w,h);
 c.fillStyle=trim;c.fillRect(0,0,w,Math.max(5,h*.085));c.fillRect(0,h-Math.max(5,h*.085),w,Math.max(5,h*.085));
 c.strokeStyle='#ffefc9';c.lineWidth=Math.max(2,h*.045);c.strokeRect(h*.035,h*.11,w-h*.07,h*.78);
 c.fillStyle='#fff6e2';c.textAlign='center';c.textBaseline='middle';
 const hebrew=/[\u0590-\u05FF]/.test(label);
 c.font=hebrew?`900 ${Math.round(h*.66)}px Arial,sans-serif`:`900 ${Math.round(h*.56)}px Arial,sans-serif`;
 c.fillText(label,w/2,h*.53,w-h*.14);
}
export function paintTrainGuest(c:CanvasRenderingContext2D,world:number,i:number){
 const guest=trainGuests(world)[i];if(!guest)return;
 const {skin,clothes,hair,badge,name}=guest,ink='#2c2035';
 const path=(d:string,color:string,w=1.7)=>{const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(w){c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=w;c.stroke(p);}};
 const ellipse=(x:number,y:number,a:number,b:number,color:string)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();};
 if(badge==='fox')path('M17 38L11 9L39 26H58L84 9L78 44L69 74H24Z',hair);
 else if(badge==='bee')path('M17 43Q13 20 40 20Q70 14 78 41L87 82L65 76L55 63H20Z',hair);
 else if(badge==='shell')path('M18 42Q17 18 47 17Q79 18 77 53L66 69H23Z',hair);
 else if(badge!=='ball')path('M17 38Q15 18 38 16Q66 12 77 35L84 86L62 84L56 65H30L17 87L8 82Z',hair);
 else path('M18 40Q12 24 36 16L67 18L77 28L76 43Z',hair);
 path('M14 99L16 88Q22 75 36 71L55 71Q71 75 80 89L82 99Z',clothes);
 path('M35 63L57 63L57 76Q47 84 35 76Z',skin);
 path('M23 35Q24 28 46 27Q65 28 71 43L67 59Q59 72 47 74Q33 72 25 58Z',skin);
 if(badge==='fox'||badge==='bee'||badge==='shell'){
  const mask=badge==='fox'?'#ea713d':badge==='shell'?'#457961':'#332b33';
  path('M22 45Q35 37 46 45Q58 37 71 45L68 55Q58 58 50 51H42Q32 58 24 53Z',mask);
  ellipse(33,46,4.8,2,'#fff6f0');ellipse(60,46,4.8,2,'#fff6f0');
  if(badge==='fox')path('M38 82L47 97L58 81L64 92L62 98H30L31 88Z','#fff3df',0);
  if(badge==='bee')path('M20 86Q50 95 77 87L81 95Q51 101 18 95Z','#332b33',0);
  if(badge==='shell')path('M64 81L80 79L88 89L82 102L65 104L57 93Z','#79c680');
 }else{
  path(badge==='ball'?'M19 42Q16 20 45 17Q69 17 76 32L71 42Q65 34 57 29Q46 38 19 42Z':'M19 46Q16 19 46 18Q73 20 76 40L70 48Q64 35 53 26Q47 38 19 46Z',hair);
  ellipse(34,46,3.35,2.2,ink);ellipse(59,46,3.35,2.2,ink);
  if(badge==='mic'){path('M70 96L79 76L85 78L78 98Z','#eee3f5');ellipse(83,77,6,6,'#282433');}
  if(badge==='star')path('M49 80L51 86L57 86L52 90L54 96L49 92L44 96L46 90L41 86L47 86Z','#ffd889',0);
  if(badge==='ball'){ellipse(75,91,9,9,'#fff5e4');ellipse(75,91,4,4,ink);}
 }
 ellipse(47,61,4.6,1.4,'#904854');
 c.fillStyle='#271d35';c.beginPath();c.roundRect(0,100,96,19,4);c.fill();c.fillStyle='#fff4e9';c.font='bold 12.25px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(name,48,110.5,92);
}
