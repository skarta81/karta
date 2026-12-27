/** Hair sculpting for the wardrobe mirror and the runner (D32 cuts, redesigned).
 *
 *  The hair is built from real locks instead of ellipsoid blocks: a scalp shell that follows the
 *  skull with a hairline and volume, plus tapered tubes that follow curves — a swept-back pony tail,
 *  a three-strand plait, a coiled bun, a draped curtain with soft ends and a cascade of ringlets.
 *  Everything is generated in the head's own space (head centre at y = 0) and hangs off the head or
 *  the trunk so the cut reads from the front, the side and from behind. */
import * as T from './vendor/three.js';

type V3 = [number, number, number];
const HEAD_Y = 1.58;                                    // where the head group sits in the body
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 0 on the face side of the head, 1 at the very back. */
const back = (q: number) => (1 - Math.cos(q)) * .5;

/** A small mesh accumulator: one BufferGeometry per material, so a whole cut costs a few draws. */
class Geo {
  pos: number[] = []; uv: number[] = []; idx: number[] = [];
  get empty() { return !this.pos.length; }
  add(p: V3, u: number, v: number) { this.pos.push(p[0], p[1], p[2]); this.uv.push(u, v); return this.pos.length / 3 - 1; }
  grid(rows: number, cols: number, fn: (i: number, j: number) => [V3, number, number]) {
    const base = this.pos.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [p, u, v] = fn(i, j); this.add(p, u, v); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = base + i * (cols + 1) + j, b = a + cols + 1;
      this.idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  mesh(parent: any, m: any) {
    if (!this.pos.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx); g.computeVertexNormals();
    const o = new T.Mesh(g, m); parent.add(o); return o;
  }
}

/** A lock of hair: a tube whose radius follows `r(t)` along a smoothed 3D curve. `squash` flattens it. */
function tube(g: Geo, pts: number[][], r: (t: number) => number, o: { radial?: number; seg?: number; squash?: number; spin?: number } = {}) {
  const radial = o.radial ?? 6, seg = o.seg ?? 12, squash = o.squash ?? 1, spin = o.spin ?? 0;
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const fr = curve.computeFrenetFrames(seg, false);
  g.grid(seg, radial, (i, j) => {
    const t = i / seg, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], rr = Math.max(.0006, r(t));
    const a = (j / radial) * Math.PI * 2 + spin;
    const c1 = Math.cos(a) * rr, c2 = Math.sin(a) * rr * squash;
    return [[P.x + N.x * c1 + B.x * c2, P.y + N.y * c1 + B.y * c2, P.z + N.z * c1 + B.z * c2], j / radial, t];
  });
}

/** A lofted sheet: rings of [y, rx, rz, x, z] joined by an arc (a0..a1) — a curtain of hair. */
function loft(g: Geo, rings: number[][], o: { a0?: number; a1?: number; rows?: number; cols?: number; fold?: number; wave?: (t: number, q: number) => number } = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, cols = o.cols ?? 20, rows_o = o.rows ?? 12, fold = o.fold ?? 0;
  const rs = new T.CatmullRomCurve3(rings.map(a => new T.Vector3(a[0], a[1], a[2])), false, 'centripetal');
  const xz = new T.CatmullRomCurve3(rings.map(a => new T.Vector3(a[3] ?? 0, a[0], a[4] ?? 0)), false, 'centripetal');
  g.grid(rows_o, cols, (i, j) => {
    const t = i / rows_o, a = rs.getPointAt(t), c = xz.getPointAt(t), q = a0 + (a1 - a0) * (j / cols);
    const f = 1 + fold * (Math.sin(q * 5 + t * 3) * .55 + Math.sin(q * 9 - t * 2.5) * .45);
    const wx = o.wave ? o.wave(t, q) : 0;
    return [[c.x + wx + Math.sin(q) * Math.max(.0008, a.y) * f, a.x, c.z + Math.cos(q) * Math.max(.0008, a.z) * f], j / cols, t];
  });
}

/** Interpolate a lofted sheet's ring at height y: [rx, rz, cx, cz]. */
function ringAt(rings: number[][], y: number) {
  let i = 0;
  while (i < rings.length - 2 && y < rings[i + 1][0]) i++;
  const a = rings[i], b = rings[i + 1], t = clamp((y - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
  return { rx: lerp(a[1], b[1], t), rz: lerp(a[2], b[2], t), cx: lerp(a[3] ?? 0, b[3] ?? 0, t), cz: lerp(a[4] ?? 0, b[4] ?? 0, t) };
}
/** The back surface of that sheet at (x, y): where a lock has to lie to be seen. */
function backZ(rings: number[][], y: number, x: number) {
  const s = ringAt(rings, y), f = clamp((x - s.cx) / Math.max(.001, s.rx), -.97, .97);
  return s.cz - s.rz * Math.sqrt(1 - f * f);
}

// ---- the skull the hair sits on ---------------------------------------------------------------
const CY = -.007, CRX = .079, CRY = .102, CRZ = .074, CZ = .011;
const APEX = CY + CRY;                                   // top of the skull

/** Height of the hairline, as a function of the angle around the head (0 = face, π = nape). */
// The hairline rises over the ear (the ears and their rings stay clear) and dips to the nape.
const HAIRLINE: [number, number][] = [[0, .052], [.38, .051], [.62, .043], [.92, .026], [1.16, .012], [1.46, -.002], [1.74, -.026], [1.98, -.060], [2.45, -.082], [Math.PI, -.086]];
function hairlineY(q: number) {
  const a = Math.abs(((q + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
  for (let i = 1; i < HAIRLINE.length; i++) if (a <= HAIRLINE[i][0]) {
    const [q0, y0] = HAIRLINE[i - 1], [q1, y1] = HAIRLINE[i];
    return lerp(y0, y1, smooth((a - q0) / (q1 - q0)));
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}
/** Hair thickness over the skull: thin at the hairline, full over the crown and the back. */
function puff(q: number, u: number) {
  const peak = .022 + .21 * Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), .8);
  return 1 + peak * (.40 + .60 * back(q));
}
/** A point on the hair shell: q around the head, u from the crown (0) to the hairline (1). */
function shellPt(q: number, u: number, out = 0): V3 {
  const y = lerp(APEX, hairlineY(q), u);
  const yn = clamp((y - CY) / CRY, -.999, .999), s = Math.sqrt(Math.max(.0004, 1 - yn * yn));
  const p = puff(q, u) + out;
  return [CRX * p * s * Math.sin(q), y + .019 * (1 - u) * (1 - u), CZ + CRZ * p * s * Math.cos(q)];
}
/** A point on the hair shell at height y (to hang a tie, a bun or a plait off the head). */
function shellAt(q: number, y: number, out = 0): V3 {
  return shellPt(q, clamp((APEX - y) / (APEX - hairlineY(q)), 0, 1), out);
}

/** A band (hair tie) around a direction: a small ring that wraps the hair. */
function tie(head: any, m: any, pos: V3, dir: V3, rx: number, ry: number, thick = .006) {
  const g = new T.TorusGeometry(1, thick / Math.max(rx, ry), 7, 22);
  const o = new T.Mesh(g, m);
  o.position.set(pos[0], pos[1], pos[2]);
  o.scale.set(rx, ry, Math.max(rx, ry));
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(dir[0], dir[1], dir[2]).normalize());
  head.add(o);
  return o;
}

export function dressHair(head: any, trunk: any, mats: any, hair: { style: string; kind: string; len: number }, low = false) {
  const style = hair.style, kind = hair.kind, len = hair.len;
  const tied = style === 'ponytail' || style === 'braid' || style === 'bun';
  const q = (n: number) => low ? Math.max(3, Math.round(n * .45)) : n;
  const scalpH = new Geo(), scalpS = new Geo();          // on the head: the scalp and its locks
  const cutH = new Geo(), cutS = new Geo();              // on the head: the cut
  const bodyH = new Geo(), bodyS = new Geo();            // on the body: a fall that hangs past the neck

  // ---- 1. the scalp shell, with a hairline and volume ----------------------------------------
  const cols = q(40), rows = q(16);
  scalpH.grid(rows, cols, (i, j) => {
    const u = i / rows, ang = (j / cols) * Math.PI * 2;
    // a soft ripple on the shell so the surface itself is not a perfect dome
    const rip = 1 + .011 * Math.sin(ang * 7 + u * 2.4) * Math.sin(Math.PI * u);
    return [shellPt(ang, u, (rip - 1) * .8), (j / cols) * 3, u * 2.2];
  });

  // ---- 2. locks over the scalp: the flow of the hair, and the sheen ---------------------------
  // Tied cuts sweep every lock back from the hairline to the tie at the back of the head; loose
  // cuts open on a parting near the crown and fall to both sides.
  const locks = low ? 9 : 18, half = Math.max(1, locks / 2 - 1);
  for (let k = 0; k < locks; k++) {
    const side = k % 2 ? 1 : -1, f = Math.floor(k / 2) / half, jit = Math.sin(k * 2.7);
    let q0: number, u0: number, q1: number, u1: number;
    if (tied) { q0 = side * lerp(.30, 3.00, f) + .05 * jit; u0 = .84; q1 = side * (Math.PI - .10 + .04 * jit); u1 = .25 + .05 * jit; }
    else { q0 = side * lerp(.05, 1.02, f) + .03 * jit; u0 = .20 + .13 * f; q1 = q0 + side * (.52 + .12 * jit); u1 = .90 - .06 * f; }
    const seg = low ? 4 : 8, rad = low ? 4 : 6;
    const at = (t: number, out: number): V3 => {
      const e = smooth(t), w = .045 * Math.sin(t * 3.4 + k * 1.7) * (tied ? .35 : 1);
      return shellPt(lerp(q0, q1, e) + w, lerp(u0, u1, e), out + .04 * Math.sin(t * 3.1 + k));
    };
    const pts: number[][] = [];
    for (let i = 0; i <= seg; i++) pts.push(at(i / seg, .105));
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal');
    scalpS.grid(seg, rad, (i, j) => {
      const t = i / seg, P = curve.getPointAt(t);
      const e = smooth(t), ang = lerp(q0, q1, e) + .045 * Math.sin(t * 3.4 + k * 1.7) * (tied ? .35 : 1);
      const a0 = at(t, 0), a1 = at(t, .09);
      let ex = a1[0] - a0[0], ey = a1[1] - a0[1], ez = a1[2] - a0[2];
      const el = Math.hypot(ex, ey, ez) || 1; ex /= el; ey /= el; ez /= el;
      const tx = Math.cos(ang), tz = -Math.sin(ang);
      const w = (.0165 + .0040 * Math.sin(t * Math.PI)) * (1 - .42 * t) * (.30 + .70 * Math.min(1, (1 - t) * 3.4)), a = (j / rad) * Math.PI * 2;
      const c1 = Math.cos(a) * w, c2 = Math.sin(a) * w * .52;
      return [[P.x + tx * c1 + ex * c2, P.y + ey * c2, P.z + tz * c1 + ez * c2], j / rad, t];
    });
  }

  // ---- 2b. baby hairs along the hairline: short tapered wisps that soften the edge -----------
  if (!low) for (const si of [-1, 1]) for (const qq of [.34, .60, .86, 1.12]) {
    const pts: number[][] = [];
    for (let i = 0; i <= 3; i++) {
      const t = i / 3, u = 1 + .05 * t + .012 * Math.sin(i * 1.7 + qq * 5);
      pts.push(shellPt(si * (qq + .05 * t), u, .04 - .02 * t));
    }
    tube(cutH, pts, t => .0062 * (1 - .86 * t) + .0008, { radial: 4, seg: 5, squash: .62 });
  }

  // ---- 3. the cut itself ----------------------------------------------------------------------
  const pink = mats.pink;
  if (style === 'bun') {
    // A soft bun high on the back of the head: a round knot, the band that holds it and the
    // strands wound around it.
    const c = shellAt(Math.PI, .050, .05);
    const bx = c[0], by = c[1] + .028, bz = c[2] - .016, R = .053;
    cutH.grid(q(12), q(18), (i, j) => {
      const v = i / q(12), a = (j / q(18)) * Math.PI * 2, lat = v * Math.PI;
      const rr = Math.sin(lat) * (1 + .022 * Math.sin(a * 4 + v * 3));
      return [[bx + Math.sin(a) * R * rr * 1.08, by + Math.cos(lat) * R * .97, bz + Math.cos(a) * R * rr * .94], (j / 18) * 2, v];
    });
    // strands wound round the bun (the coil of a real bun, not a ribbed ball)
    for (let k = 0; k < (low ? 2 : 3); k++) {
      const pts: number[][] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, a = t * Math.PI * 2 * 1.05 + k * 2.1, lat = lerp(.46, Math.PI - .62, t);
        pts.push([bx + Math.sin(a) * Math.sin(lat) * R * 1.10, by + Math.cos(lat) * R * .99, bz + Math.cos(a) * Math.sin(lat) * R * .96]);
      }
      tube(cutS, pts, t => (.0105 - .0035 * t) * (1 + .18 * Math.sin(t * 5)), { radial: 4, seg: low ? 6 : 12, squash: .72 });
    }
    tie(head, pink, [bx, by - R * .52, bz - .010], [0, .78, -.62], R * .86, R * .62, .008);
    // wisps escaping at the nape
    for (const si of [-1, 1]) tube(cutH, [[si * .022, by - R * .82, bz - .004], [si * .038, by - R * 1.28, bz - .010], [si * .030, by - R * 1.75, bz - .004]], t => .0085 * (1 - .7 * t), { radial: 4, seg: 6, squash: .8 });
  } else if (style === 'ponytail') {
    // Swept back to a tie high on the back of the head, then a full tail: gathered and full where
    // the tie holds it, swinging out, thinning to a tousled end.
    const t0 = shellAt(Math.PI, .046, .06);
    tie(head, pink, [t0[0], t0[1], t0[2] - .004], [0, .46, -1], .033, .029, .008);
    const drop = len + .02;
    const y = t0[1], z = t0[2];
    // the gathered knot of hair that leaves the tie
    cutH.grid(q(8), q(10), (i, j) => {
      const v = i / q(8), a = (j / q(10)) * Math.PI * 2, lat = v * Math.PI;
      return [[Math.sin(a) * Math.sin(lat) * .030, y - .006 + Math.cos(lat) * .026, z - .018 + Math.cos(a) * Math.sin(lat) * .026], j / 10, v];
    });
    const pts: number[][] = [
      [0, y - .004, z - .018],
      [.004, y - .030, z - .052],
      [.012, y - drop * .26, z - .074],
      [.004, y - drop * .50, z - .062],
      [-.012, y - drop * .72, z - .074],
      [-.004, y - drop * .92, z - .088],
      [.014, y - drop * 1.03, z - .078],
    ];
    tube(cutH, pts, t => (.030 + .024 * Math.sin(Math.PI * Math.min(1, t * 1.12))) * (1 - .58 * Math.pow(t, 2.6)), { radial: q(9), seg: q(18), squash: 1 });
    tube(cutS, pts.map(p => [p[0] - .015, p[1], p[2] + .026]), t => (.010 + .006 * Math.sin(Math.PI * t)) * (1 - .6 * Math.pow(t, 2)), { radial: 4, seg: q(11), squash: .7 });
    // a thicker lock that splits away low down, and a loose wisp at the side
    tube(cutH, [[.013, y - .030, z - .046], [.028, y - drop * .34, z - .082], [.022, y - drop * .62, z - .076], [.034, y - drop * .84, z - .092], [.024, y - drop * .98, z - .084]], t => (.021 + .006 * Math.sin(Math.PI * t)) * (1 - .62 * t), { radial: q(6), seg: q(12), squash: .78 });
    tube(cutH, [[-.016, y - drop * .50, z - .060], [-.026, y - drop * .78, z - .058], [-.014, y - drop * .94, z - .078], [-.032, y - drop * 1.05, z - .064]], t => (.015 - .008 * t) * (1 - .4 * t), { radial: q(6), seg: q(9), squash: .8 });
  } else if (style === 'braid') {
    // A three-strand plait that leaves the nape, a tie, and a soft tuft below it.
    const y0 = shellAt(Math.PI, .026, .05);
    const L = len + .01, zc = y0[2] - .030;
    const turns = L / .105, tr = q(24);
    for (let k = 0; k < 3; k++) {
      const pts: number[][] = [];
      for (let i = 0; i <= tr; i++) {
        const t = i / tr, y = y0[1] - t * L, a = t * turns * Math.PI * 2 + k * (Math.PI * 2 / 3);
        const R = (.023 - .006 * t) * (1 + .06 * Math.sin(t * 6 + k));
        pts.push([Math.sin(a) * R + .004 * Math.sin(t * 4), y, zc - Math.cos(a) * R * .70 - .014 * t]);
      }
      tube(cutH, pts, t => (.0262 - .0130 * t), { radial: q(6), seg: tr, squash: .78, spin: k * .7 });
      tube(cutS, pts.map(p => [p[0] * .55, p[1] + .002, p[2] - .007]), t => (.0055 - .002 * t), { radial: 4, seg: tr, squash: .6 });
    }
    const endY = y0[1] - L;
    tie(head, pink, [0, endY + .010, zc - .020], [0, 1, -.10], .024, .022, .007);
    for (let k = -1; k <= 1; k++) tube(cutH, [[k * .008, endY, zc - .020], [k * .014, endY - .028, zc - .024], [k * .007, endY - .054, zc - .016]], t => .012 * (1 - .74 * t), { radial: 4, seg: 7, squash: .85 });
  } else if (style === 'looseCurl') {
    // A mass of curls: a soft shape down the back, with separate ringlets hanging in rows over it.
    const yTop = HEAD_Y - .020, yBot = HEAD_Y - len * .82;
    const CURL: number[][] = [
      [yTop + .012, .050, .040, 0, -.052], [lerp(yTop, yBot, .16), .076, .050, 0, -.086],
      [lerp(yTop, yBot, .48), .082, .048, 0, -.098], [lerp(yTop, yBot, .80), .076, .044, 0, -.098],
      [yBot, .050, .030, 0, -.090],
    ];
    loft(bodyH, CURL, { rows: q(10), cols: q(18), fold: .035 });
    // ringlets: each one a clean spiral, spaced so they read as separate curls, staggered row by row
    const rowsC = low ? 3 : (len < .34 ? 3 : 5), perRow = low ? 2 : 3;
    for (let r = 0; r < rowsC; r++) for (let k = 0; k < perRow; k++) {
      const idx = r * perRow + k, jit = Math.sin(idx * 2.37);
      const x0 = lerp(-.052, .052, (k + .5) / perRow) + .010 * jit + (r % 2 ? .018 : 0) * (k === perRow - 1 ? -1 : 1);
      const y0 = yTop - .040 - (r / Math.max(1, rowsC - 1)) * Math.max(.02, (yTop - .040) - yBot - .095) + .010 * jit;
      const z0 = backZ(CURL, y0, x0) - .008;
      const r0 = .020 + .006 * Math.abs(jit), h = .095 + .030 * Math.abs(Math.sin(idx * 1.4));
      const turns = 1.9 + .5 * Math.abs(Math.sin(idx * 1.1)), dir = (r + k) % 2 ? 1 : -1, seg = q(20);
      const pts: number[][] = [];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg, aa = dir * t * turns * Math.PI * 2 + idx * 1.9;
        const rr = r0 * (1 - .42 * t);
        pts.push([x0 + Math.sin(aa) * rr * .95, y0 - t * h, z0 + Math.cos(aa) * rr * .80]);
      }
      tube(bodyH, pts, t => (.0118 - .0056 * t), { radial: 5, seg, squash: .95 });
      if (idx % 2 === 0) tube(bodyS, pts.map(p => [p[0] + .004, p[1] + .002, p[2] - .006]), t => (.0044 - .002 * t), { radial: 4, seg, squash: .7 });
    }
    // a couple of loose curls at the sides, falling over the shoulders
    for (const si of [-1, 1]) for (let k = 0; k < (low ? 1 : 2); k++) {
      const seg = q(18), x0 = si * (.070 + .008 * k), y0 = yTop - .045 - .05 * k, sl = .07 + len * .26;
      const pts: number[][] = [];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg, aa = si * t * 2.1 * Math.PI * 2 + k;
        const rr = .019 * (1 - .35 * t);
        pts.push([x0 + .006 * si + Math.sin(aa) * rr, y0 - t * sl, backZ(CURL, y0 - t * sl, x0) - .010 + Math.cos(aa) * rr * .78]);
      }
      tube(bodyH, pts, t => (.0105 - .005 * t), { radial: 5, seg, squash: .95 });
    }
    // curls framing the face, on the head
    for (const si of [-1, 1]) for (let k = 0; k < (low ? 1 : 2); k++) {
      const base = shellAt(si * (1.20 + k * .17), lerp(.025, -.030, k / 2), .05);
      const seg = q(16), turns = 1.7 + .3 * k;
      const pts: number[][] = [];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg, aa = si * t * turns * Math.PI * 2 + k * 2;
        const rr = (.014 - .003 * k) * (1 - .32 * t);
        pts.push([base[0] + si * .002 + Math.sin(aa) * rr, base[1] - t * (.078 + .020 * k), base[2] + .006 + Math.cos(aa) * rr * .85]);
      }
      tube(cutH, pts, t => (.0108 - .0035 * t), { radial: 5, seg, squash: .9 });
      if (k === 0) tube(cutS, pts.map(p => [p[0] + si * .004, p[1] + .002, p[2] - .005]), t => (.0042 - .002 * t), { radial: 4, seg, squash: .7 });
    }
  } else {
    // Loose straight / wavy: a curtain of hair down the back with soft, layered ends, and two
    // front locks that fall over the shoulders and frame the face.
    const wavy = kind === 'wavy', wamp = wavy ? .019 : .004;
    const yTop = HEAD_Y - .026, yBot = HEAD_Y - len - .050;
    const rings: number[][] = [
      [yTop, .058, .046, .002, -.060],
      [lerp(yTop, yBot, .14), .080, .050, .002, -.086],
      [lerp(yTop, yBot, .40), .092, .044, .002, -.102],
      [lerp(yTop, yBot, .68), .090, .036, .002, -.108],
      [lerp(yTop, yBot, .90), .076, .028, .002, -.104],
      [yBot, .042, .020, .002, -.098],
    ];
    const wash = (t: number, k: number) => wavy ? wamp * Math.sin(t * Math.PI * 3.1 + k * 1.3) : 0;
    loft(bodyH, rings, { rows: q(14), cols: q(24), fold: wavy ? .06 : .012, wave: (t) => wash(t, 0) });
    // locks lying on the curtain: sheen, depth and a broken silhouette instead of one flat panel
    const nr = low ? 4 : 9;
    for (let k = 0; k < nr; k++) {
      const px = lerp(-.072, .072, (k + .5) / nr), pts: number[][] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, y = lerp(yTop - .006, yBot + .045, t);
        const x = px * (1 - .18 * t * t) + wash(t, k);
        pts.push([x, y, backZ(rings, y, x) - (.006 + .004 * Math.sin(t * 3.2 + k)) + (wavy ? .005 * Math.cos(t * 6 + k) : 0)]);
      }
      tube(bodyH, pts, t => (.0145 + .005 * Math.sin(Math.PI * t)) * (1 - .62 * Math.pow(t, 2.4)), { radial: 5, seg: 10, squash: .62 });
      if (k % 2 === 0) tube(bodyS, pts.map(q2 => [q2[0], q2[1], q2[2] - .006]), t => (.0055 - .002 * t), { radial: 4, seg: 9, squash: .5 });
    }
    // soft, layered ends: short locks that overlap the hem and finish in a rounded tip
    for (let k = 0; k < (low ? 3 : 8); k++) {
      const f = (k + .5) / (low ? 3 : 8), px = lerp(-.060, .060, f), f2 = Math.sin(k * 2.1);
      const dy = .020 * f2, dx = .010 * Math.cos(k * 1.7);
      const y1 = yBot + .085, y2 = yBot + .020, y3 = yBot - .006 + dy;
      const p1: number[] = [px * .95, y1, 0], p2: number[] = [px + dx * .5, y2, 0], p3: number[] = [px * 1.02 + dx, y3, 0];
      p1[2] = backZ(rings, y1, p1[0]) - .008; p2[2] = backZ(rings, y2, p2[0]) - .012; p3[2] = backZ(rings, y2, p3[0]) - .016;
      tube(bodyH, [p1, p2, p3], t => .020 * (1 - .76 * Math.pow(t, 1.7)), { radial: 5, seg: 8, squash: .66 });
    }
    // front locks framing the face — on the head, so they move with it
    for (const si of [-1, 1]) {
      const w = wavy ? .009 : .003;
      const pts: number[][] = [
        [si * .058, .038, .026], [si * .080, -.004, .032], [si * .082 + si * w, -.060, .036],
        [si * .074 + si * w * .5, -.140, .034], [si * .080 - si * w, -.230, .024], [si * .068, -.305, .010],
      ];
      tube(cutH, pts, t => (.028 - .016 * Math.pow(t, 1.3)) * (1 + .12 * Math.sin(t * 6)), { radial: q(8), seg: q(15), squash: .58 });
      tube(cutS, pts.map(p => [p[0] - si * .012, p[1], p[2] + .012]), t => (.009 - .004 * t), { radial: 4, seg: 10, squash: .55 });
    }
  }


  // ---- 4. hang the meshes on the rig ----------------------------------------------------------
  scalpH.mesh(head, mats.hair); scalpS.mesh(head, mats.strand);
  cutH.mesh(head, mats.hair); cutS.mesh(head, mats.strand);
  bodyH.mesh(trunk, mats.hair); bodyS.mesh(trunk, mats.strand);
}
