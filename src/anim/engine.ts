/**
 * A small 3D skeletal animation engine.
 *
 * World axes: +x is the way the figure faces, +y is up (the floor is y = 0) and +z is the
 * figure's own right-hand side. One unit is a little over 1 cm; the figure is about 153 tall.
 *
 * Limbs are written once, for the right side, with z meaning "outward from the midline".
 * The left side mirrors the right one unless a pose gives it a limb of its own (`aL`, `lL`).
 *
 * Every keyframe is solved in 3D. The cards project that same skeleton to 2D, so the flat
 * picture and the rotatable viewer can never disagree.
 */

export type V3 = [number, number, number];

/** Hand or foot target. `f: 'c'` reads it in the chest frame: [up the spine, forward, outward] from the base of the neck. */
export type IK = { k: 'ik'; p: V3; pole: V3; f?: 'c' };
/** Unit directions of the upper and lower segment (z = outward). */
export type FK = { k: 'fk'; u: V3; l: V3 };
type Mix = { k: 'mix'; a: Limb; b: Limb; t: number };
export type Limb = IK | FK | Mix;

export interface Pose {
  /** hip centre: x, y and optionally z */
  hip: [number, number] | V3;
  /** pelvis and lower back: degrees leaned forward from upright (negative = back) */
  t: number;
  /** extra forward bend of the upper back, spread along the spine */
  curl?: number;
  /** turn of the shoulders around the spine, + = toward the figure's right */
  tw?: number;
  /** sideways lean, + = toward the figure's right */
  side?: number;
  /** extra pitch of the head, + = chin down */
  look?: number;
  /** shoulders raised (shrug) and moved forward */
  sh?: number;
  sx?: number;
  aR: Limb;
  aL?: Limb;
  lR: Limb;
  lL?: Limb;
  /** foot pitch: 90 = flat, 0 = toes straight up, 180 = toes straight down */
  f?: number;
  fL?: number;
  /** toes turned out, degrees */
  to?: number;
  /** free values for equipment */
  p?: Record<string, number>;
}

export interface Frame {
  pose: Pose;
  /** seconds to travel to the next frame */
  d: number;
  /** seconds to hold this frame */
  h?: number;
  /** move at constant speed (running, pedalling, skipping) */
  lin?: boolean;
}

export type Muscle =
  | 'chest' | 'upperBack' | 'lats' | 'lowerBack' | 'core' | 'traps' | 'delts' | 'biceps' | 'triceps' | 'forearms'
  | 'glutes' | 'quads' | 'hamstrings' | 'adductors' | 'abductors' | 'calves';

/** Body frame: up the spine, the way it faces, and its right */
export interface Basis {
  U: V3;
  D: V3;
  R: V3;
}

export interface LimbPts {
  /** shoulder or hip */
  a: V3;
  /** elbow or knee */
  b: V3;
  /** hand or ankle */
  c: V3;
  /** unit direction the elbow or knee points */
  bend: V3;
}

export interface Skel {
  hip: V3;
  /** points along the spine: hip, two bends, base of the neck */
  spine: [V3, V3, V3, V3];
  sc: V3;
  head: V3;
  headU: V3;
  headD: V3;
  pelvis: Basis;
  waist: Basis;
  chest: Basis;
  armR: LimbPts;
  armL: LimbPts;
  legR: LimbPts;
  legL: LimbPts;
  heelR: V3;
  heelL: V3;
  toeR: V3;
  toeL: V3;
  p: Record<string, number>;
}

/* --------------------------------- equipment shapes --------------------------------- */

export type Tint = 'eq' | 'eq2' | 'cable' | 'band';
/** `bias` nudges the 2D paint order toward (+) or away from (-) the viewer. */
export type Shape = (
  | { k: 'rod'; a: V3; b: V3; r: number }
  | { k: 'disc'; p: V3; n: V3; r: number; h: number }
  | { k: 'box'; p: V3; x: V3; y: V3; s: V3 }
  | { k: 'ball'; p: V3; r: number }
  | { k: 'ring'; p: V3; n: V3; R: number; r: number }
  | { k: 'path'; pts: V3[]; r: number }
) & { c: Tint; bias?: number };
export type Shapes = Shape | Shapes[];

export interface Anim {
  /** card camera: yaw (0 = from the figure's right side, 90 = from the front) and pitch, in degrees */
  cam?: [number, number];
  frames: Frame[];
  hi: Muscle[];
  eq?: (s: Skel) => Shapes;
  /** corrects the pose between keys, for example to keep a knee on the floor */
  fix?: (p: Pose) => Pose;
}

export function flatShapes(list: Shapes, out: Shape[] = []): Shape[] {
  if (Array.isArray(list)) list.forEach((x) => flatShapes(x, out));
  else out.push(list);
  return out;
}

/* --------------------------------- body measurements --------------------------------- */

export const B = { T: 48, NECK: 7, HR: 9, UA: 29, FA: 28, TH: 38, SH: 37, FOOT: 11, SW: 16.5, HW: 8, ANKLE: 5 };

/* --------------------------------- vector helpers --------------------------------- */

const D2R = Math.PI / 180;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};
export const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** a + k·u for several terms */
export const at = (p: V3, ...terms: [V3, number][]): V3 => terms.reduce((q, [u, k]) => add(q, mul(u, k)), p);
/** Direction in the side plane: 0 = up, 90 = forward, 180 = down, -90 = back; `out` tips it away from the midline */
export const dir = (deg: number, out = 0): V3 => [
  Math.sin(deg * D2R) * Math.cos(out * D2R),
  Math.cos(deg * D2R) * Math.cos(out * D2R),
  Math.sin(out * D2R),
];
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpV = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export function slerp(a: V3, b: V3, u: number): V3 {
  const c = Math.max(-1, Math.min(1, dot(a, b)));
  const th = Math.acos(c);
  if (th < 1e-3) return unit(lerpV(a, b, u));
  const s = Math.sin(th);
  if (s < 1e-3) return u < 0.5 ? a : b;
  return at([0, 0, 0], [a, Math.sin((1 - u) * th) / s], [b, Math.sin(u * th) / s]);
}

/* --------------------------------- interpolation --------------------------------- */

function lerpLimb(a: Limb, b: Limb, t: number): Limb {
  if (a === b || t <= 0) return a;
  if (t >= 1) return b;
  if (a.k === 'ik' && b.k === 'ik' && a.f === b.f) return { k: 'ik', f: a.f, p: lerpV(a.p, b.p, t), pole: lerpV(unit(a.pole), unit(b.pole), t) };
  if (a.k === 'fk' && b.k === 'fk') return { k: 'fk', u: slerp(a.u, b.u, t), l: slerp(a.l, b.l, t) };
  return { k: 'mix', a, b, t };
}

export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const p: Record<string, number> = {};
  new Set([...Object.keys(a.p ?? {}), ...Object.keys(b.p ?? {})]).forEach((k) => (p[k] = lerp(a.p?.[k] ?? 0, b.p?.[k] ?? 0, u)));
  const num = (k: 'curl' | 'tw' | 'side' | 'look' | 'sh' | 'sx' | 'to') => lerp(a[k] ?? 0, b[k] ?? 0, u);
  return {
    hip: [lerp(a.hip[0], b.hip[0], u), lerp(a.hip[1], b.hip[1], u), lerp(a.hip[2] ?? 0, b.hip[2] ?? 0, u)],
    t: lerp(a.t, b.t, u),
    curl: num('curl'),
    tw: num('tw'),
    side: num('side'),
    look: num('look'),
    sh: num('sh'),
    sx: num('sx'),
    to: num('to'),
    aR: lerpLimb(a.aR, b.aR, u),
    aL: lerpLimb(a.aL ?? a.aR, b.aL ?? b.aR, u),
    lR: lerpLimb(a.lR, b.lR, u),
    lL: lerpLimb(a.lL ?? a.lR, b.lL ?? b.lR, u),
    f: lerp(a.f ?? 90, b.f ?? 90, u),
    fL: lerp(a.fL ?? a.f ?? 90, b.fL ?? b.f ?? 90, u),
    p,
  };
}

const ease = (u: number) => 0.5 - Math.cos(Math.PI * u) / 2;

export function totalDuration(anim: Anim) {
  return anim.frames.reduce((s, f) => s + f.d + (f.h ?? 0), 0);
}

/** Pose at time `time` (seconds), looping. */
export function sample(anim: Anim, time: number): Pose {
  const p = tween(anim, time);
  return anim.fix ? anim.fix(p) : p;
}

function tween(anim: Anim, time: number): Pose {
  const { frames } = anim;
  const total = totalDuration(anim);
  let t = ((time % total) + total) % total;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const h = f.h ?? 0;
    if (t < h) return f.pose;
    t -= h;
    if (t < f.d) return lerpPose(f.pose, frames[(i + 1) % frames.length].pose, f.lin ? t / f.d : ease(t / f.d));
    t -= f.d;
  }
  return frames[0].pose;
}

/* --------------------------------- solver --------------------------------- */

function basis(t: number, side: number, tw: number): Basis {
  const s = Math.sin(t * D2R);
  const c = Math.cos(t * D2R);
  let U: V3 = [s, c, 0];
  let D: V3 = [c, -s, 0];
  let R: V3 = [0, 0, 1];
  if (side) {
    const a = side * D2R;
    const u = U;
    U = at([0, 0, 0], [u, Math.cos(a)], [R, Math.sin(a)]);
    R = at([0, 0, 0], [R, Math.cos(a)], [u, -Math.sin(a)]);
  }
  if (tw) {
    const a = tw * D2R;
    const d = D;
    D = at([0, 0, 0], [d, Math.cos(a)], [R, Math.sin(a)]);
    R = at([0, 0, 0], [R, Math.cos(a)], [d, -Math.sin(a)]);
  }
  return { U, D, R };
}

const ARM_POLE: V3 = [-1, -0.4, 0.35];
const LEG_POLE: V3 = [1, 0, 0.12];
const perpTo = (v: V3, axis: V3): V3 => at(v, [axis, -dot(v, axis)]);

function solveLimb(root: V3, limb: Limb, sd: 1 | -1, L1: number, L2: number, chest: Basis, sc: V3, def: V3): LimbPts {
  const w = (v: V3): V3 => [v[0], v[1], v[2] * sd];
  if (limb.k === 'mix') {
    const p = solveLimb(root, limb.a, sd, L1, L2, chest, sc, def);
    const q = solveLimb(root, limb.b, sd, L1, L2, chest, sc, def);
    const b = add(root, mul(slerp(unit(sub(p.b, p.a)), unit(sub(q.b, q.a)), limb.t), L1));
    const c = add(b, mul(slerp(unit(sub(p.c, p.b)), unit(sub(q.c, q.b)), limb.t), L2));
    return { a: root, b, c, bend: unit(lerpV(p.bend, q.bend, limb.t)) };
  }
  if (limb.k === 'fk') {
    const b = add(root, mul(w(limb.u), L1));
    const c = add(b, mul(w(limb.l), L2));
    const ax = unit(sub(c, root));
    const off = perpTo(sub(b, root), ax);
    const o = len(off);
    const base = unit(perpTo(w(def), ax));
    // Blend to a default direction when the limb is almost straight, so muscles never flicker.
    const k = Math.min(1, o / 3);
    return { a: root, b, c, bend: o > 1e-6 ? unit(at([0, 0, 0], [unit(off), k], [base, 1 - k])) : base };
  }
  const inChest = (v: V3) => at([0, 0, 0], [chest.U, v[0]], [chest.D, v[1]], [chest.R, v[2] * sd]);
  const target = limb.f === 'c' ? add(sc, inChest(limb.p)) : w(limb.p);
  const pole = limb.f === 'c' ? inChest(limb.pole) : w(limb.pole);
  const v = sub(target, root);
  const d = len(v);
  const dc = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.5), L1 + L2 - 0.02);
  const ax = d > 1e-6 ? unit(v) : ([0, -1, 0] as V3);
  const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let bend = perpTo(pole, ax);
  if (len(bend) < 1e-4) bend = perpTo(w(def), ax);
  bend = unit(bend);
  return { a: root, b: at(root, [ax, a], [bend, h]), c: at(root, [ax, dc]), bend };
}

export function solve(pose: Pose): Skel {
  const hip: V3 = [pose.hip[0], pose.hip[1], pose.hip[2] ?? 0];
  const { t, curl = 0, tw = 0, side = 0, sh = 0, sx = 0, look = 0 } = pose;
  const pelvis = basis(t, side, 0);
  const waist = basis(t + curl / 2, side, tw / 2);
  const chest = basis(t + curl, side, tw);
  const s1 = at(hip, [pelvis.U, B.T * 0.34]);
  const s2 = at(s1, [waist.U, B.T * 0.3]);
  const sc = at(s2, [chest.U, B.T * 0.36]);
  const headB = basis(t + curl + look, side, tw);
  const head = at(sc, [chest.U, B.NECK * 0.5], [headB.U, B.NECK * 0.5 + B.HR]);
  const arm = (l: Limb, sd: 1 | -1) =>
    solveLimb(at(sc, [chest.U, sh], [chest.D, sx], [chest.R, B.SW * sd]), l, sd, B.UA, B.FA, chest, sc, ARM_POLE);
  const leg = (l: Limb, sd: 1 | -1) => solveLimb(at(hip, [pelvis.R, B.HW * sd]), l, sd, B.TH, B.SH, chest, sc, LEG_POLE);
  const armR = arm(pose.aR, 1);
  const armL = arm(pose.aL ?? pose.aR, -1);
  const legR = leg(pose.lR, 1);
  const legL = leg(pose.lL ?? pose.lR, -1);
  const foot = (an: V3, f: number, sd: 1 | -1): [V3, V3] => {
    const to = (pose.to ?? 0) * D2R;
    const turn = (v: V3): V3 => [v[0] * Math.cos(to), v[1], v[0] * Math.sin(to) * sd];
    const d = turn(dir(f));
    const sole = turn(dir(f + 90));
    return [at(an, [sole, 2.5], [d, -2.5]), at(an, [sole, 2.5], [d, B.FOOT])];
  };
  const [heelR, toeR] = foot(legR.c, pose.f ?? 90, 1);
  const [heelL, toeL] = foot(legL.c, pose.fL ?? pose.f ?? 90, -1);
  return {
    hip, spine: [hip, s1, s2, sc], sc, head, headU: headB.U, headD: headB.D, pelvis, waist, chest,
    armR, armL, legR, legL, heelR, heelL, toeR, toeL, p: pose.p ?? {},
  };
}

/* --------------------------------- body as simple solids --------------------------------- */

export type BodyRole = 'fig' | 'hi' | 'face';
/** Which group a part is painted with in 2D */
export type BodyGroup = 'trunk' | 'head' | 'armR' | 'armL' | 'legR' | 'legL';
export type BodyPart = { g: BodyGroup; c: BodyRole } & (
  | { k: 'cap'; a: V3; b: V3; r: number }
  | { k: 'ball'; p: V3; r: number }
  /** rounded block: full sizes across (R), along (U) and deep (D) */
  | { k: 'slab'; id: 'chest' | 'waist' | 'pelvis'; p: V3; b: Basis; s: V3; r: number }
  /** muscle patch lying on the trunk, visible only from the side it faces */
  | { k: 'patch'; p: V3; b: Basis; n: V3; w: number; h: number }
);

export const SLABS = { chest: [25, 25, 15], waist: [20, 21, 13], pelvis: [23, 17, 14.5] } as const;

/** The figure as a list of solids, shared by the 2D cards and the 3D viewer. */
export function bodyParts(s: Skel, hi: ReadonlySet<Muscle>): BodyPart[] {
  const out: BodyPart[] = [];
  const has = (m: Muscle) => hi.has(m);
  const slab = (id: keyof typeof SLABS, p: V3, b: Basis) => out.push({ g: 'trunk', c: 'fig', k: 'slab', id, p, b, s: [...SLABS[id]] as V3, r: 5.5 });
  const chestC = at(s.sc, [s.chest.U, -10.5]);
  const waistC = at(mid(s.spine[1], s.spine[2]), [s.waist.U, -1]);
  const pelvisC = at(s.hip, [s.pelvis.U, 3]);
  // a round core fills the gaps between the blocks when the trunk bends
  s.spine.slice(1).forEach((q, i) => out.push({ g: 'trunk', c: 'fig', k: 'cap', a: s.spine[i], b: i === 2 ? at(q, [s.chest.U, -6]) : q, r: 6.2 }));
  slab('pelvis', pelvisC, s.pelvis);
  slab('waist', waistC, s.waist);
  slab('chest', chestC, s.chest);
  const patch = (p: V3, b: Basis, front: 1 | -1, up: number, outw: number, depth: number, w: number, h: number) =>
    out.push({ g: 'trunk', c: 'hi', k: 'patch', p: at(p, [b.U, up], [b.D, depth * front], [b.R, outw]), b, n: mul(b.D, front), w, h });
  if (has('chest')) [6, -6].forEach((o) => patch(chestC, s.chest, 1, 3, o, 7.1, 9.5, 11));
  if (has('upperBack')) patch(chestC, s.chest, -1, 4, 0, 7.1, 17, 13);
  if (has('lats')) [7, -7].forEach((o) => patch(chestC, s.chest, -1, -4, o, 7.1, 8, 14));
  if (has('lowerBack')) patch(waistC, s.waist, -1, -2, 0, 6.1, 11, 16);
  if (has('core')) patch(waistC, s.waist, 1, 0, 0, 6.1, 12, 17);
  for (const sd of [1, -1] as const) {
    const arm = sd > 0 ? s.armR : s.armL;
    const leg = sd > 0 ? s.legR : s.legL;
    const ga = sd > 0 ? 'armR' : 'armL';
    const gl = sd > 0 ? 'legR' : 'legL';
    const cap = (g: BodyGroup, a: V3, b: V3, r: number, c: BodyRole = 'fig') => out.push({ g, c, k: 'cap', a, b, r });
    const ball = (g: BodyGroup, p: V3, r: number, c: BodyRole = 'fig') => out.push({ g, c, k: 'ball', p, r });
    /** a muscle belly along part of a segment, pushed toward `side` */
    const belly = (g: BodyGroup, a: V3, b: V3, from: number, to: number, side: V3, off: number, r: number) => {
      const d = sub(b, a);
      cap(g, at(a, [d, from], [side, off]), at(a, [d, to], [side, off]), r, 'hi');
    };
    // collarbone keeps the shoulder joined to the trunk when it lifts
    cap('trunk', at(s.sc, [s.chest.U, -3]), arm.a, 4, 'fig');
    cap(gl, leg.a, leg.b, 5.4);
    cap(gl, leg.b, leg.c, 4);
    cap(gl, sd > 0 ? s.heelR : s.heelL, sd > 0 ? s.toeR : s.toeL, 2.5);
    cap(ga, arm.a, arm.b, 3.7);
    cap(ga, arm.b, arm.c, 3);
    ball(ga, arm.a, 5, has('delts') ? 'hi' : 'fig');
    ball(ga, arm.c, 3.5, 'fig');
    const thighFront = unit(perpTo(leg.bend, unit(sub(leg.b, leg.a))));
    const shinFront = unit(perpTo(leg.bend, unit(sub(leg.c, leg.b))));
    const armBack = unit(perpTo(arm.bend, unit(sub(arm.b, arm.a))));
    const outw = mul(s.pelvis.R, sd);
    if (has('quads')) belly(gl, leg.a, leg.b, 0.14, 0.88, thighFront, 2.1, 4.1);
    if (has('hamstrings')) belly(gl, leg.a, leg.b, 0.14, 0.9, thighFront, -2.1, 4.1);
    if (has('adductors')) belly(gl, leg.a, leg.b, 0.1, 0.7, outw, -2.4, 4);
    if (has('abductors')) belly(gl, leg.a, leg.b, -0.12, 0.3, outw, 3.2, 4);
    if (has('calves')) belly(gl, leg.b, leg.c, 0.1, 0.62, shinFront, -1.9, 3.4);
    if (has('biceps')) belly(ga, arm.a, arm.b, 0.18, 0.88, armBack, -1.5, 3);
    if (has('triceps')) belly(ga, arm.a, arm.b, 0.18, 0.88, armBack, 1.5, 3);
    if (has('forearms')) cap(ga, at(arm.b, [sub(arm.c, arm.b), 0.08]), at(arm.b, [sub(arm.c, arm.b), 0.62]), 3.5, 'hi');
    if (has('traps')) cap('trunk', at(s.sc, [s.chest.U, 5], [s.chest.D, -1.5]), at(arm.a, [s.chest.R, -4 * sd], [s.chest.U, 1.5]), 3.4, 'hi');
    ball('trunk', at(s.hip, [s.pelvis.R, 6 * sd], [s.pelvis.D, -4], [s.pelvis.U, -1]), 6.2, has('glutes') ? 'hi' : 'fig');
  }
  out.push({ g: 'trunk', c: 'fig', k: 'cap', a: s.sc, b: at(s.sc, [s.chest.U, B.NECK + 2]), r: 3.6 });
  out.push({ g: 'head', c: 'fig', k: 'ball', p: s.head, r: B.HR });
  out.push({ g: 'head', c: 'face', k: 'ball', p: at(s.head, [s.headD, B.HR - 0.6], [s.headU, -1]), r: 2.3 });
  return out;
}
