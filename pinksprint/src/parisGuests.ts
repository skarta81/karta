// Original miniature illustrations for the tower's observation deck.
export function parisGuest(c:CanvasRenderingContext2D,ladybug:boolean){
 const ink='#30223c', skin=ladybug?'#f6b3a9':'#ffd2a5', red='#ec3252';
 const path=(d:string,color:string,stroke=ink,width=2.8)=>{const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(width){c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}};
 const ellipse=(x:number,y:number,a:number,b:number,color:string)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();};
 if(ladybug){
  path('M34 35 Q25 25 21 41 L11 57 Q21 60 30 50 L38 42Z','#253456');
  path('M58 32 Q68 27 72 42 L83 55 Q72 61 63 51 L56 44Z','#253456');
  path('M36 82 L54 83 L66 132 L60 144 L50 139 L46 109 L37 125 L32 144 L21 143 L23 132Z',red);
  path('M30 54 L38 50 L54 51 L64 56 L72 68 L80 61 L86 66 L75 80 L67 79 L58 67 L54 86 Q44 92 33 86 L32 68 L24 80 L13 80 L13 73 L19 71Z',red);
  for(const [x,y,r] of [[38,62,3.6],[53,67,4],[43,78,4],[62,60,3],[23,73,2.9],[35,103,3.4],[53,103,3.2],[56,119,3.4],[29,128,3.2],[60,135,2.6]])ellipse(x,y,r,r,ink);
  path('M30 26 Q29 11 46 10 Q63 10 64 28 L60 43 Q54 54 45 54 Q31 50 30 36Z',skin);
  path('M28 33 Q25 14 40 9 Q58 3 65 20 L64 31 Q57 29 51 20 Q44 30 28 33Z','#253456');
  path('M29 33 Q36 28 46 34 Q55 29 62 33 L61 41 Q54 44 48 39 L45 39 Q35 45 30 40Z',red,ink,1.6);
  ellipse(38,36,3,1.8,'#fff9fc');ellipse(54,36,3,1.8,'#fff9fc');ellipse(46,46,3.5,1.3,'#ab425b');
 }else{
  path('M32 83 L57 84 L63 133 L58 143 L47 142 L45 109 L39 127 L38 143 L26 143 L26 130Z','#4c75a0');
  path('M26 137 L38 139 L40 145 L21 145 L20 141Z','#eee6dd');path('M48 138 L60 137 L68 142 L67 145 L48 145Z','#eee6dd');
  path('M30 55 L38 51 L55 51 L63 55 L70 67 L78 54 L85 58 L77 77 Q71 83 64 75 L59 68 L58 89 L31 89 L30 69 L24 81 L18 78 L24 62Z','#fff6e9');
  path('M38 53 L44 56 L53 53 L53 86 L37 86Z','#292a38',ink,1);
  path('M38 63 L52 63 L52 66 L38 66Z','#f4d159',ink,0);path('M38 67 L52 67 L52 70 L38 70Z','#54ca91',ink,0);path('M38 71 L52 71 L52 74 L38 74Z','#9959c5',ink,0);
  path('M75 56 L77 48 L81 43 L84 45 L83 50 L89 47 L91 51 L86 58 L81 60Z',skin,ink,2);
  path('M30 27 Q30 13 46 12 Q63 12 63 27 L61 41 Q55 53 46 54 Q36 52 31 43Z',skin);
  path('M28 33 L26 27 L29 13 L35 13 L36 7 L48 9 L55 5 L61 12 Q68 13 65 25 L62 33 L58 24 L46 30 L50 22 L37 27 L33 34Z','#f0c55c');
  ellipse(38,35,2.6,2.4,'#51704f');ellipse(54,35,2.6,2.4,'#51704f');ellipse(46,44,4,1.3,'#ad5e55');
 }
}
