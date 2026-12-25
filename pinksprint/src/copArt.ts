import type {C} from './art';

/** The policewoman in the game is an illustration, never a photo: auburn hair, a dark navy peaked
 *  cap, a black top and a warm face with a friendly smile. (The owner's real portrait lives behind
 *  the admin code and is only fetched when that panel opens — see Admin.tsx.) */
// A few self-contained drawing helpers, so this module does not depend on the track painter.
const ellipse = (c: C, x: number, y: number, rx: number, ry: number, fill: string) => {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
};
const poly = (c: C, ps: number[][], fill: string) => {
  c.fillStyle = fill; c.beginPath(); ps.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
};
const box = (c: C, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill();
};
const stroke = (c: C, color: string, w: number, pts: number[][], curve = false) => {
  c.beginPath(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  if (curve && pts.length === 3) { c.moveTo(pts[0][0], pts[0][1]); c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); }
  else { pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); }
  c.stroke();
};
const arc = (c: C, color: string, w: number, x: number, y: number, r: number, a0: number, a1: number) => {
  c.beginPath(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.arc(x, y, r, a0, a1); c.stroke();
};
const SKIN = '#e8b192', SKIN_SH = '#cd9076', SKIN_HI = '#f7cbaf', INK = '#33202b';
const HAIR = '#7c4028', HAIR_D = '#5d2f1d', HAIR_HI = '#b46c3c';
const NAVY = '#1c2947', NAVY_D = '#0f1830', NAVY_L = '#2d3f6b', GOLD = '#ffd772', TOP = '#191b22', TOP_HI = '#262a35';

const starPath = (c: C, x: number, y: number, r: number, fill: string) => poly(c, [
  [x, y - r], [x + r * .26, y - r * .24], [x + r, y], [x + r * .26, y + r * .24],
  [x, y + r], [x - r * .26, y + r * .24], [x - r, y], [x - r * .26, y - r * .24]], fill);

/** Small round avatar of the policewoman for the HUD chips and the result card (no photo). */
export function copAvatarSvg() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' width='64' height='64'>
<rect width='64' height='64' rx='32' fill='#f7cbe8'/>
<circle cx='32' cy='32' r='25' fill='#ffd9f0'/>
<ellipse cx='32' cy='31' rx='15' ry='17' fill='${HAIR_D}'/>
<path d='M6 64c1-11 7-17 15-20l2 20zM58 64c-1-11-7-17-15-20l-2 20z' fill='${HAIR}'/>
<path d='M4 64c2-12 12-19 28-19s26 7 28 19z' fill='${TOP}'/>
<path d='M27 50l5 7 5-7z' fill='${TOP_HI}'/>
<ellipse cx='32' cy='33' rx='11' ry='12.5' fill='${SKIN}'/>
<ellipse cx='26.4' cy='32.6' rx='1.6' ry='2' fill='${INK}'/><ellipse cx='37.6' cy='32.6' rx='1.6' ry='2' fill='${INK}'/>
<ellipse cx='25.9' cy='31.9' rx='.5' ry='.6' fill='#fff'/><ellipse cx='37.1' cy='31.9' rx='.5' ry='.6' fill='#fff'/>
<path d='M26.6 38.6q5.4 4.2 10.8 0' stroke='${INK}' stroke-width='1.7' fill='none' stroke-linecap='round'/>
<path d='M16 26c0-8 7-13 16-13s16 5 16 13z' fill='${NAVY}'/>
<rect x='16' y='24' width='32' height='4.6' rx='2.2' fill='${NAVY_D}'/>
<ellipse cx='32' cy='28.8' rx='14' ry='3.2' fill='${NAVY_D}'/>
<circle cx='32' cy='17.5' r='2.6' fill='${GOLD}'/>
</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/\n/g, ''));
}
export const copAvatar = copAvatarSvg();

const fract = (x: number) => x - Math.floor(x);
const rnd = (x: number) => fract(Math.sin(x * 12.9898 + 4.1414) * 43758.5453);
const ease = (t: number) => 1 - Math.pow(1 - t, 2.4);

/** Draws one frame of the close-up cut-in of the policewoman's face, in a square canvas of `size` px.
 *  kind 'stare': she looks straight at you before the chase (level gaze, brows down, lips set).
 *  kind 'smile': the grin after she catches you (closed laughing eyes, open smile, hearts). */
export function drawCopCut(c: C, kind: 'stare' | 'smile', p: number, size: number) {
  const k = Math.max(0, Math.min(1, p));
  const smile = kind === 'smile';
  c.setTransform(size / 100, 0, 0, size / 100, 0, 0);
  c.clearRect(0, 0, 100, 100);

  // ---- backdrop: a soft spotlight behind her and a few sparkles kept to the corners ----
  const bg = c.createLinearGradient(0, 0, 0, 100);
  if (smile) { bg.addColorStop(0, '#5b1a63'); bg.addColorStop(.55, '#a3347f'); bg.addColorStop(1, '#371443'); }
  else { bg.addColorStop(0, '#341243'); bg.addColorStop(.55, '#6d1f63'); bg.addColorStop(1, '#210c2e'); }
  c.fillStyle = bg; c.fillRect(0, 0, 100, 100);
  const spot = c.createRadialGradient(50, 40, 3, 50, 44, 56);
  spot.addColorStop(0, smile ? '#ffd9f4cc' : '#c79cf066');
  spot.addColorStop(1, '#00000000');
  c.fillStyle = spot; c.fillRect(0, 0, 100, 100);
  for (let i = 0; i < 9; i++) {
    const left = i % 2 === 0, tw = .35 + .65 * Math.abs(Math.sin(p * 6 + i));
    starPath(c, left ? 5 + rnd(i + 1) * 15 : 80 + rnd(i + 1) * 15, 6 + rnd(i + 9) * 82, 1.1 + rnd(i + 3) * 1.4,
      smile ? `rgba(255,226,150,${.26 + .42 * tw})` : `rgba(214,190,255,${.14 + .24 * tw})`);
  }

  // ---- the figure, pushed in slowly towards her eyes ----
  const zoom = 1 + .1 * ease(k) + (smile ? .012 * Math.sin(p * 5.5) : 0);
  c.save(); c.translate(50, 46); c.scale(zoom, zoom); c.translate(-50, -46 + (smile ? -.7 * Math.sin((k - .5) * 3) : 0));

  // uniform: shoulders, collar with a small V, gold epaulettes
  poly(c, [[4, 104], [14, 88], [32, 80], [50, 77], [68, 80], [86, 88], [96, 104]], TOP);
  ellipse(c, 50, 104, 47, 30, TOP);
  poly(c, [[41, 79], [50, 90], [59, 79]], TOP_HI);
  poly(c, [[45, 86], [50, 96], [55, 86]], TOP);
  box(c, 22.6, 83.4, 13, 3.2, 1.6, GOLD); box(c, 64.4, 83.4, 13, 3.2, 1.6, GOLD);
  stroke(c, 'rgba(255,255,255,.10)', 1.2, [[38, 84], [50, 97], [62, 84]], true);
  ellipse(c, 50, 80, 16, 4, 'rgba(255,255,255,.05)');
  // hair falling behind the shoulders, with a taper
  poly(c, [[21, 60], [17, 74], [18.5, 86], [28, 83], [28.5, 58]], HAIR_D);
  poly(c, [[79, 60], [83, 74], [81.5, 86], [72, 83], [71.5, 58]], HAIR_D);
  // neck with a jaw shadow
  box(c, 44, 68, 12, 15, 6, SKIN_SH);
  ellipse(c, 50, 71, 7.4, 2.4, 'rgba(120,66,52,.22)');
  // hair mass behind the face
  ellipse(c, 50, 47, 27, 28, HAIR);
  // face: skull, jaw, chin
  ellipse(c, 50, 49, 18.4, 20.6, SKIN);
  ellipse(c, 50, 63, 14.2, 13.4, SKIN);
  ellipse(c, 50, 74.6, 5.4, 1.8, 'rgba(150,88,70,.22)');   // under the chin
  // ears
  ellipse(c, 32.4, 51, 2.2, 3.4, SKIN_SH); ellipse(c, 67.6, 51, 2.2, 3.4, SKIN_SH);

  // ---- hair framing the face: temple sweeps and two tapered side locks ----
  poly(c, [[31, 41], [33, 30], [42, 25], [45, 31], [37, 36], [34, 46]], HAIR);
  poly(c, [[69, 41], [67, 30], [58, 25], [55, 31], [63, 36], [66, 46]], HAIR);
  poly(c, [[28.5, 40], [22.5, 52], [20.5, 68], [26, 74], [31.5, 60], [33.5, 46]], HAIR);
  poly(c, [[71.5, 40], [77.5, 52], [79.5, 68], [74, 74], [68.5, 60], [66.5, 46]], HAIR);
  stroke(c, HAIR_HI, 1.2, [[26.4, 47], [24, 56], [23.6, 64]], true);
  stroke(c, HAIR_HI, 1.2, [[73.6, 47], [76, 56], [76.4, 64]], true);
  stroke(c, HAIR_HI, 1.3, [[35, 33], [39, 28], [43, 27]], true);
  stroke(c, HAIR_HI, 1.3, [[65, 33], [61, 28], [57, 27]], true);
  // wispy fringe under the cap
  poly(c, [[34, 32], [38, 26], [46, 29], [41, 33]], HAIR_D);
  poly(c, [[66, 32], [62, 26], [54, 29], [59, 33]], HAIR_D);

  // ---- eyes and brows ----
  if (smile) {
    for (const sx of [-1, 1]) {
      const ex = 50 + sx * 8.4;
      arc(c, INK, 2.1, ex, 47.6, 4.1, Math.PI * 1.12, Math.PI * 1.88);          // laughing, closed eye
      arc(c, '#5a2f1e', 1.8, ex, 41.4, 4.4, Math.PI * 1.14, Math.PI * 1.86);     // raised brow
    }
  } else {
    for (const sx of [-1, 1]) {
      const ex = 50 + sx * 8.4;
      ellipse(c, ex, 45.4, 3.6, 2.5, '#fffdf8');                                 // sclera
      ellipse(c, ex, 45.5, 2.25, 2.25, '#5d3d27');                               // iris, centred on the viewer
      ellipse(c, ex, 45.6, 1.15, 1.3, '#1b1014');                                // pupil
      ellipse(c, ex - 1, 44.3, .72, .68, '#ffffff');                             // catchlight
      stroke(c, '#2a1524', 1.5, [[ex - 3.9, 43.1], [ex, 42.5], [ex + 3.7, 43.3]], true);   // upper lid
      stroke(c, '#4a2718', 2, [[ex - sx * 5.6, 41.2], [ex, 40.3], [ex + sx * 4.4, 39.6]], true); // set brow
    }
  }

  // ---- nose ----
  stroke(c, 'rgba(150,88,70,.18)', 1, [[49.2, 47.4], [48.6, 52], [49, 54.6]], true);
  ellipse(c, 47.8, 56, 1.1, .8, 'rgba(120,66,52,.35)');
  ellipse(c, 52.2, 56, 1.1, .8, 'rgba(120,66,52,.35)');

  // ---- cheeks, freckles and mouth ----
  ellipse(c, 37.6, 55.4, 3.6, 2.2, 'rgba(226,112,128,.22)');
  ellipse(c, 62.4, 55.4, 3.6, 2.2, 'rgba(226,112,128,.22)');
  for (let i = 0; i < 3; i++) { ellipse(c, 38.6 + i * 2.3, 54.2 + (i % 2) * 1.1, .5, .5, 'rgba(150,88,64,.30)'); ellipse(c, 61.4 - i * 2.3, 54.2 + (i % 2) * 1.1, .5, .5, 'rgba(150,88,64,.30)'); }
  if (smile) {
    // open smile: upper lip, teeth, tongue, lower lip
    c.fillStyle = '#8d2c43'; c.beginPath();
    c.moveTo(43.4, 62); c.quadraticCurveTo(50, 64.6, 56.6, 62);
    c.quadraticCurveTo(55.4, 70.6, 50, 71.2); c.quadraticCurveTo(44.6, 70.6, 43.4, 62); c.fill();
    c.save(); c.beginPath();
    c.moveTo(43.4, 62); c.quadraticCurveTo(50, 64.6, 56.6, 62);
    c.quadraticCurveTo(55.4, 70.6, 50, 71.2); c.quadraticCurveTo(44.6, 70.6, 43.4, 62); c.clip();
    box(c, 44.4, 61.6, 11.2, 3.6, 1.4, '#fffaf6');
    stroke(c, 'rgba(190,150,140,.55)', .5, [[47, 62], [47, 65.2]]);
    stroke(c, 'rgba(190,150,140,.55)', .5, [[50, 62], [50, 65.2]]);
    stroke(c, 'rgba(190,150,140,.55)', .5, [[53, 62], [53, 65.2]]);
    ellipse(c, 50, 69.6, 5, 2.6, '#d95b76');
    c.restore();
    stroke(c, '#93404f', 1.2, [[42.4, 61.2], [43.4, 61.6], [44.6, 61.4]], true);
    stroke(c, '#93404f', 1.2, [[57.6, 61.2], [56.6, 61.6], [55.4, 61.4]], true);
  } else {
    // a firm, level mouth: upper lip, mouth line, lower lip
    poly(c, [[44.4, 63.4], [50, 62.4], [55.6, 63.4], [52.3, 64.9], [47.7, 64.9]], '#a4565f');
    ellipse(c, 50, 66, 4.3, 1.5, '#b96a6f');
    stroke(c, '#7b3340', 1.3, [[44.6, 63.9], [50, 64.3], [55.4, 63.9]], true);
    stroke(c, 'rgba(150,88,70,.35)', 1, [[44.6, 64.2], [43.6, 65.1]], false);
    stroke(c, 'rgba(150,88,70,.35)', 1, [[55.4, 64.2], [56.4, 65.1]], false);
  }

  // ---- the peaked police cap, sitting on the hairline and clear of the brows ----
  poly(c, [[22.6, 30.4], [24.6, 17.4], [36, 11], [64, 11], [75.4, 17.4], [77.4, 30.4]], NAVY);
  ellipse(c, 50, 13.6, 18.6, 3.4, NAVY_L);
  poly(c, [[22.6, 30.4], [24.6, 17.4], [36, 11], [50, 14.4], [50, 30.4]], 'rgba(255,255,255,.05)');
  box(c, 22.2, 25.4, 55.6, 7.4, 3.2, NAVY_D);
  stroke(c, 'rgba(226,180,90,.8)', 1.1, [[23.4, 28.2], [50, 29.6], [76.6, 28.2]], true);
  c.beginPath(); c.fillStyle = NAVY_D; c.ellipse(50, 31.6, 21, 5.6, 0, 0, Math.PI); c.fill();
  arc(c, 'rgba(255,255,255,.20)', 1.2, 50, 30.4, 8.6, Math.PI * .14, Math.PI * .86);   // gloss along the visor itself
  // cap badge: a small gold shield with a star
  poly(c, [[46.4, 16.4], [53.6, 16.4], [53.6, 22], [50, 25.4], [46.4, 22]], GOLD);
  starPath(c, 50, 20, 2.6, '#a9741a');
  c.restore();

  // ---- hearts for the smile (in the corners only), a camera flash for both ----
  if (smile) {
    for (let i = 0; i < 6; i++) {
      const life = fract(k * 1.3 + i * .19);
      const left = i % 2 === 0;
      const x = left ? 5 + rnd(i + 20) * 13 : 82 + rnd(i + 20) * 12;
      const y = 94 - life * 90, s = 2.2 + rnd(i + 30) * 2.2, al = Math.sin(Math.PI * life) * .8;
      c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(s / 4, s / 4);
      if (i % 2) {
        c.fillStyle = '#ff7dbb'; c.beginPath();
        c.moveTo(0, 4); c.bezierCurveTo(-6, -2, -3, -7, 0, -3.4); c.bezierCurveTo(3, -7, 6, -2, 0, 4); c.fill();
      } else starPath(c, 0, 0, 4.2, '#ffe27a');
      c.restore();
    }
  }
  const vg = c.createRadialGradient(50, 48, 28, 50, 52, 66);
  vg.addColorStop(0, '#00000000'); vg.addColorStop(1, '#12061ed0');
  c.fillStyle = vg; c.fillRect(0, 0, 100, 100);
  if (k < .16) { c.fillStyle = `rgba(255,255,255,${(.16 - k) / .16 * .7})`; c.fillRect(0, 0, 100, 100); }
}
