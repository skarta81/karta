/** D38 — the running pets (and Toto, the Maltese who chases סבתא ציונה).
 *
 *  One small low-poly animal per kind, built from the same primitives the runner is built from
 *  (ellipsoids, cones, cylinders) so they read as part of the same toy world. They are decoration:
 *  the engine has never heard of them — nothing here collides with the runner, blocks a lane or ends
 *  a run, and no pet changes the difficulty.
 *
 *  Every pet model faces +z (the camera) at rotation 0, like the human rig in wardrobe3d.ts, so the
 *  caller turns it with root.rotation.y (π = running away from the camera, 0 = facing the camera).
 */
import * as T from './vendor/three.js';

export type PetKind = 'cat' | 'maltese' | 'parrot' | 'dog';
export const petKinds: PetKind[] = ['cat', 'maltese', 'parrot', 'dog'];

const ell = new T.SphereGeometry(1, 12, 9);
const cone = new T.ConeGeometry(1, 1, 8);
const cyl = new T.CylinderGeometry(1, 1, 1, 9);

type Mat = any;
const mat = (color: number, roughness = .86): Mat => new (T as any).MeshStandardMaterial({ color, roughness });

function part(p: any, g: any, m: Mat, x: number, y: number, z: number, a: number, b: number, c: number) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(a, b, c); p.add(o); return o;
}

/** A leg: a pivot at the hip with a stick and a paw under it, so rotation.x swings the whole leg. */
function leg(p: any, m: Mat, paw: Mat, x: number, y: number, z: number, len: number, thick: number) {
  const pivot = new T.Group(); pivot.position.set(x, y, z); p.add(pivot);
  // A shoulder ball at the hip: the leg swings from here, and the ball keeps the joint tucked into the
  // body instead of showing a gap between the stick and the round belly.
  part(pivot, ell, m, 0, 0, 0, thick * 1.7, thick * 1.7, thick * 1.7);
  part(pivot, cyl, m, 0, -len * .5, 0, thick, len, thick);
  part(pivot, ell, paw, 0, -len, thick * .35, thick * 1.25, thick * .8, thick * 1.6);
  return pivot;
}

export type Pet = {
  root: any; kind: PetKind; mats: Mat[];
  head: any; tail: any; legs: any[]; wings: any[];
};

/** Build one pet: `parent` is the scene (or any group), `scale` its overall size. */
export function makePet(kind: PetKind, parent: any, scale = 1): Pet {
  const root = new T.Group(); root.scale.setScalar(scale); parent.add(root);
  const mats: Mat[] = [];
  const mk = (c: number, r = .86) => { const m = mat(c, r); mats.push(m); return m; };
  const head = new T.Group(); root.add(head);
  const legs: any[] = [], wings: any[] = [];
  let tail: any = null;
  const eye = mk(0x201a1c, .4), nose = mk(0x2b2226, .5);

  if (kind === 'cat') {
    // מיה's cat: an orange tabby with a raised, swaying tail.
    const fur = mk(0xd98f4a), pale = mk(0xf4e0c4), stripe = mk(0xb06d33);
    part(root, ell, fur, 0, .30, 0, .150, .145, .260);
    part(root, ell, pale, 0, .235, .09, .120, .105, .170);
    for (let k = 0; k < 3; k++) part(root, ell, stripe, 0, .39 - k * .045, -.02 - k * .075, .128, .030, .045);
    head.position.set(0, .455, .215);
    part(head, ell, fur, 0, 0, 0, .118, .112, .118);
    part(head, ell, pale, 0, -.045, .075, .075, .052, .062);
    part(head, ell, nose, 0, -.038, .125, .020, .014, .018);
    for (const s of [-1, 1]) {
      const ear = part(head, cone, fur, s * .072, .105, .005, .045, .095, .030); ear.rotation.z = -s * .22;
      part(head, ell, eye, s * .050, .020, .098, .017, .020, .012);
      part(head, ell, stripe, s * .030, .086, .040, .022, .012, .038);
    }
    tail = new T.Group(); tail.position.set(0, .38, -.235); root.add(tail);
    for (let k = 0; k < 4; k++) part(tail, ell, fur, 0, .045 + k * .052, -.035 - k * .030, .030 - k * .004, .042, .030);
    part(tail, ell, pale, 0, .235, -.145, .026, .036, .026);
    for (const [x, z] of [[-.085, .155], [.085, .155], [-.085, -.150], [.085, -.150]]) legs.push(leg(root, fur, pale, x, .235, z, .225, .030));
  } else if (kind === 'maltese') {
    // טוטו: a small white Maltese — a fluffed white body, floppy ears and a pom-pom tail.
    const fur = mk(0xf7f4ee, .95), fluff = mk(0xfffdf8, .96), ear = mk(0xe9e1d4, .94);
    part(root, ell, fur, 0, .32, 0, .170, .160, .270);
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2;
      part(root, ell, fluff, Math.sin(a) * .120, .34 + Math.cos(a) * .05, -.08 + (k % 3) * .085, .105, .100, .105);
    }
    head.position.set(0, .485, .195);
    part(head, ell, fur, 0, 0, 0, .130, .125, .130);
    part(head, ell, fluff, 0, .045, -.010, .120, .105, .120);
    part(head, ell, fur, 0, -.045, .085, .082, .058, .070);
    part(head, ell, nose, 0, -.032, .146, .024, .018, .020);
    for (const s of [-1, 1]) {
      const e = part(head, ell, ear, s * .105, -.020, -.010, .052, .095, .060); e.rotation.z = -s * .30;
      part(head, ell, eye, s * .056, .022, .112, .019, .022, .014);
    }
    tail = new T.Group(); tail.position.set(0, .40, -.250); root.add(tail);
    part(tail, ell, fluff, 0, .075, -.045, .072, .078, .072);
    part(tail, ell, fur, 0, .020, -.030, .046, .050, .046);
    for (const [x, z] of [[-.090, .165], [.090, .165], [-.090, -.155], [.090, -.155]]) legs.push(leg(root, fur, fluff, x, .225, z, .215, .036));
  } else if (kind === 'dog') {
    // שקד's medium dog: a brown shepherd-ish dog with pointed ears and a long snout.
    const fur = mk(0xa97544), pale = mk(0xdab581), dark = mk(0x6d4726);
    part(root, ell, fur, 0, .42, 0, .185, .175, .320);
    part(root, ell, pale, 0, .330, .12, .135, .115, .190);
    part(root, ell, dark, 0, .535, -.10, .120, .060, .150);
    head.position.set(0, .620, .235);
    part(head, ell, fur, 0, 0, 0, .130, .125, .130);
    part(head, ell, pale, 0, -.040, .105, .070, .058, .085);
    part(head, ell, nose, 0, -.030, .180, .028, .020, .022);
    for (const s of [-1, 1]) {
      const e = part(head, cone, dark, s * .078, .118, -.018, .050, .115, .045); e.rotation.z = -s * .28;
      part(head, ell, eye, s * .054, .026, .112, .019, .022, .014);
    }
    tail = new T.Group(); tail.position.set(0, .50, -.290); root.add(tail);
    for (let k = 0; k < 3; k++) part(tail, ell, fur, 0, .020 + k * .055, -.030 - k * .045, .040 - k * .006, .055, .040);
    part(tail, ell, pale, 0, .175, -.135, .034, .045, .034);
    for (const [x, z] of [[-.115, .200], [.115, .200], [-.115, -.180], [.115, -.180]]) legs.push(leg(root, fur, pale, x, .300, z, .300, .042));
  } else {
    // עדי's parrot: a green-and-red bird that flies behind her, wings flapping.
    const body = mk(0x2fae4e, .8), belly = mk(0xffd24a, .8), wing = mk(0x1f8b3e, .8), beak = mk(0xf0a12a, .7), crest = mk(0xe23b3b, .8);
    part(root, ell, body, 0, .500, 0, .085, .120, .130);
    part(root, ell, belly, 0, .470, .060, .062, .085, .070);
    head.position.set(0, .610, .065);
    part(head, ell, body, 0, 0, 0, .072, .072, .072);
    const bk = part(head, cone, beak, 0, -.010, .085, .028, .062, .028); bk.rotation.x = Math.PI / 2;
    part(head, cone, crest, 0, .075, -.020, .020, .070, .020).rotation.x = -.35;
    for (const s of [-1, 1]) part(head, ell, eye, s * .040, .018, .048, .012, .012, .010);
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.set(s * .075, .510, 0); root.add(w);
      part(w, ell, wing, s * .105, .010, -.010, .135, .022, .085);
      part(w, ell, body, s * .190, -.020, -.030, .085, .016, .070);
      wings.push(w);
    }
    tail = new T.Group(); tail.position.set(0, .430, -.085); root.add(tail);
    for (let k = -1; k <= 1; k++) part(tail, ell, wing, k * .035, -.070, -.105, .022, .016, .120 + (k === 0 ? .055 : 0));
  }

  return { root, kind, mats, head, tail, legs, wings };
}

export function disposePet(p: Pet | null | undefined) {
  if (!p) return;
  for (const m of p.mats) { m.map?.dispose?.(); m.dispose(); }
  p.root.removeFromParent();
  p.root.traverse((n: any) => { if (n.isMesh && n.geometry !== ell && n.geometry !== cone && n.geometry !== cyl) n.geometry.dispose?.(); });
}

/** The run cycle (or the parrot's flight). `base` is the height above the track the caller already
 *  decided (a roof, a preview offset); the bounce is added on top. With `still` the animal stands and
 *  only breathes — that is the "she stares at you" beat and the catch. */
export function movePet(p: Pet, t: number, base = 0, still = 0) {
  if (p.kind === 'parrot') {
    const f = t * 9.2;
    p.root.position.y = base + .10 + .085 * Math.sin(f * .55) + .03 * Math.sin(f);
    for (let i = 0; i < p.wings.length; i++) p.wings[i].rotation.z = (i ? -1 : 1) * (.55 + .72 * Math.sin(f) * (1 - still * .8));
    p.head.rotation.y = .14 * Math.sin(t * 1.7) * (1 - still);
    if (p.tail) p.tail.rotation.x = .18 * Math.sin(f * .5);
    p.root.rotation.x = -.10;
    return;
  }
  const f = t * 10.4, v = Math.sin(f);
  p.root.position.y = base + Math.abs(v) * .045 * (1 - still);
  for (let i = 0; i < p.legs.length; i++) {
    const front = i < 2, n = i % 2 ? -1 : 1;
    p.legs[i].rotation.x = n * (front ? v : -v) * .85 * (1 - still);
  }
  p.head.rotation.x = .04 + .09 * v * (1 - still);
  p.head.rotation.y = .16 * Math.sin(t * 1.25);
  if (p.tail) { p.tail.rotation.z = Math.sin(t * 10.5) * .55; p.tail.rotation.x = -.22 - .10 * v; }
}
