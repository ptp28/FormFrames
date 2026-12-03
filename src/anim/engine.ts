import type { ReactNode } from 'react';

/**
 * A tiny 2D skeletal animation engine.
 *
 * Angles are in degrees: 0 = straight up, 90 = forward/right, 180 = down, -90 = back/left.
 * The hip is the root. Limbs are either forward kinematics (absolute angles of the
 * upper and lower segment) or inverse kinematics (a target point for the hand/ankle).
 *
 * Poses are authored in the view plane (side or front), but the solver works in 3D:
 * z is the depth axis pointing at the original 2D camera. In the side view z is the
 * figure's lateral axis (near side +z), in the front view it points forward. The 2D
 * renderer ignores z, so the flat drawings are unchanged; the 3D viewer uses it.
 *
 * Depth controls on a limb:
 *  - FK foreshortening `s`/`s2` < 1 sends the missing length out of the plane
 *    (outward in the side view, forward in the front view).
 *  - IK `z` moves the hand/foot target out of the plane by that much (same direction).
 *  - `sw` (swivel, degrees) rotates the elbow/knee around the shoulder→hand or hip→foot
 *    line; positive turns it away from the body's midline (e.g. elbow flare).
 */

export type P = { x: number; y: number; z?: number };

/** Forward kinematics: absolute angles; s/s2 scale the projected length (foreshortening, may be negative). */
export type FK = { a: number; b: number; s?: number; s2?: number; sw?: number };
/** Inverse kinematics: end effector target, bend chooses which side the elbow/knee goes. */
export type IK = { x: number; y: number; bend?: number; z?: number; sw?: number };
export type Limb = FK | IK;

export interface Pose {
  hip: [number, number];
  /** torso angle */
  t: number;
  /** shrug: raise shoulders along the torso */
  sh?: number;
  /** shoulder shift forward(+)/back(-) perpendicular to the torso */
  sx?: number;
  aN: Limb;
  aF?: Limb;
  lN: Limb;
  lF?: Limb;
  /** foot angle near / far (side view) */
  f?: number;
  fF?: number;
  /** free parameters for equipment (e.g. weight-stack lift 0..1) */
  p?: Record<string, number>;
}

export interface Frame {
  pose: Pose;
  /** seconds to travel to the next frame */
  d: number;
  /** seconds to hold this frame */
  h?: number;
}

export type View = 'side' | 'front';

export type Muscle =
  | 'chest'
  | 'upperBack'
  | 'lats'
  | 'lowerBack'
  | 'core'
  | 'traps'
  | 'delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'abductors'
  | 'calves';

export interface Skel {
  view: View;
  t: number;
  hip: P;
  hipN: P;
  hipF: P;
  sc: P;
  shN: P;
  shF: P;
  head: P;
  elN: P;
  elF: P;
  haN: P;
  haF: P;
  knN: P;
  knF: P;
  anN: P;
  anF: P;
  toN: P;
  toF: P;
  p: Record<string, number>;
}

export interface Anim {
  view: View;
  frames: Frame[];
  hi: Muscle[];
  back?: (s: Skel) => ReactNode;
  front?: (s: Skel) => ReactNode;
  ground?: boolean;
}

export const B = {
  T: 48,
  NECK: 5,
  HR: 9,
  UA: 28,
  FA: 26,
  TH: 38,
  SH: 37,
  FOOT: 10,
  SW: 13,
  HW: 7,
};

export const G = 188; // ground line

const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (deg: number): P => ({ x: Math.sin(rad(deg)), y: -Math.cos(rad(deg)) });
export const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y, z: (a.z ?? 0) + (b.z ?? 0) });
export const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y, z: (a.z ?? 0) - (b.z ?? 0) });
export const mul = (a: P, k: number): P => ({ x: a.x * k, y: a.y * k, z: (a.z ?? 0) * k });
export const pt = (x: number, y: number): P => ({ x, y });
/** Angle (engine convention) of the vector a -> b */
export const angleOf = (a: P, b: P) => (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI;
/** Point at distance `len` from a, along a -> b (can exceed b) */
export const along = (a: P, b: P, len: number): P => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const az = a.z ?? 0;
  return { x: a.x + ((b.x - a.x) / d) * len, y: a.y + ((b.y - a.y) / d) * len, z: az + (((b.z ?? 0) - az) / d) * len };
};

export const isIK = (l: Limb): l is IK => 'x' in l;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

function lerpLimb(a: Limb, b: Limb, u: number): Limb {
  if (isIK(a) && isIK(b))
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), bend: a.bend, z: lerp(a.z ?? 0, b.z ?? 0, u), sw: lerp(a.sw ?? 0, b.sw ?? 0, u) };
  if (!isIK(a) && !isIK(b))
    return {
      a: lerp(a.a, b.a, u),
      b: lerp(a.b, b.b, u),
      s: lerp(a.s ?? 1, b.s ?? 1, u),
      s2: lerp(a.s2 ?? 1, b.s2 ?? 1, u),
      sw: lerp(a.sw ?? 0, b.sw ?? 0, u),
    };
  return u < 0.5 ? a : b;
}

function lerpOpt(a: Limb | undefined, b: Limb | undefined, u: number) {
  if (!a || !b) return a ?? b;
  return lerpLimb(a, b, u);
}

export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const p: Record<string, number> = {};
  const keys = new Set([...Object.keys(a.p ?? {}), ...Object.keys(b.p ?? {})]);
  keys.forEach((k) => (p[k] = lerp(a.p?.[k] ?? 0, b.p?.[k] ?? 0, u)));
  return {
    hip: [lerp(a.hip[0], b.hip[0], u), lerp(a.hip[1], b.hip[1], u)],
    t: lerp(a.t, b.t, u),
    sh: lerp(a.sh ?? 0, b.sh ?? 0, u),
    sx: lerp(a.sx ?? 0, b.sx ?? 0, u),
    aN: lerpLimb(a.aN, b.aN, u),
    aF: lerpOpt(a.aF, b.aF, u),
    lN: lerpLimb(a.lN, b.lN, u),
    lF: lerpOpt(a.lF, b.lF, u),
    f: lerp(a.f ?? 100, b.f ?? 100, u),
    fF: a.fF !== undefined || b.fF !== undefined ? lerp(a.fF ?? a.f ?? 100, b.fF ?? b.f ?? 100, u) : undefined,
    p,
  };
}

const ease = (u: number) => 0.5 - Math.cos(Math.PI * u) / 2;

export function totalDuration(anim: Anim) {
  return anim.frames.reduce((s, f) => s + f.d + (f.h ?? 0), 0);
}

/** Pose at time `time` (seconds), looping. */
export function sample(anim: Anim, time: number): Pose {
  const { frames } = anim;
  const total = totalDuration(anim);
  let t = ((time % total) + total) % total;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const h = f.h ?? 0;
    if (t < h) return f.pose;
    t -= h;
    if (t < f.d) return lerpPose(f.pose, frames[(i + 1) % frames.length].pose, ease(t / f.d));
    t -= f.d;
  }
  return frames[0].pose;
}

type V3 = { x: number; y: number; z: number };
const v3 = (p: P): V3 => ({ x: p.x, y: p.y, z: p.z ?? 0 });
const len3 = (v: V3) => Math.hypot(v.x, v.y, v.z);
const norm3 = (v: V3): V3 => {
  const l = len3(v) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
};
const cross3 = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const dot3 = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;

/**
 * Solve one two-segment limb in 3D.
 * `out` is the sign of the out-of-plane direction (+1 forward / near side, -1 far side in the side view).
 * `center` is the torso point the limb hangs from, used to decide which way "outward" swivel goes.
 */
function solveLimb(root: P, limb: Limb, L1: number, L2: number, defBend: number, out: number, center: P): [P, P] {
  const r = v3(root);
  let mid: V3;
  let end: V3;
  if (!isIK(limb)) {
    const segment = (ang: number, k: number, L: number): V3 => {
      const d = dir(ang);
      const o = Math.sqrt(Math.max(0, 1 - k * k));
      return { x: d.x * k * L, y: d.y * k * L, z: out * o * L };
    };
    const s1 = segment(limb.a, limb.s ?? 1, L1);
    const s2 = segment(limb.b, limb.s2 ?? 1, L2);
    mid = { x: r.x + s1.x, y: r.y + s1.y, z: r.z + s1.z };
    end = { x: mid.x + s2.x, y: mid.y + s2.y, z: mid.z + s2.z };
  } else {
    const t: V3 = { x: limb.x, y: limb.y, z: r.z + out * (limb.z ?? 0) };
    const v: V3 = { x: t.x - r.x, y: t.y - r.y, z: t.z - r.z };
    const d = len3(v);
    const dc = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.01);
    const u = d > 1e-6 ? norm3(v) : { x: 0, y: 1, z: 0 };
    const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const bend = limb.bend ?? defBend;
    let pole: V3 = { x: -u.y, y: u.x, z: 0 };
    if (len3(pole) < 1e-6) pole = { x: 1, y: 0, z: 0 };
    pole = norm3(pole);
    mid = { x: r.x + u.x * a + pole.x * h * bend, y: r.y + u.y * a + pole.y * h * bend, z: r.z + u.z * a + pole.z * h * bend };
    end = { x: r.x + u.x * dc, y: r.y + u.y * dc, z: r.z + u.z * dc };
  }
  const sw = limb.sw ?? 0;
  if (sw) {
    const axis = norm3({ x: end.x - r.x, y: end.y - r.y, z: end.z - r.z });
    const v: V3 = { x: mid.x - r.x, y: mid.y - r.y, z: mid.z - r.z };
    const outward = norm3({ x: r.x - center.x, y: r.y - center.y, z: r.z - (center.z ?? 0) });
    const tangent = cross3(axis, v);
    const th = ((dot3(tangent, outward) < 0 ? -sw : sw) * Math.PI) / 180;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const k = dot3(axis, v) * (1 - c);
    mid = {
      x: r.x + v.x * c + tangent.x * sn + axis.x * k,
      y: r.y + v.y * c + tangent.y * sn + axis.y * k,
      z: r.z + v.z * c + tangent.z * sn + axis.z * k,
    };
  }
  return [mid, end];
}

function mirror(l: Limb, cx: number): Limb {
  if (isIK(l)) return { x: 2 * cx - l.x, y: l.y, bend: -(l.bend ?? 0) || undefined, z: l.z, sw: l.sw };
  return { a: -l.a, b: -l.b, s: l.s, s2: l.s2, sw: l.sw };
}

export function solve(pose: Pose, view: View): Skel {
  const hip = pt(pose.hip[0], pose.hip[1]);
  const d = dir(pose.t);
  const pr = dir(pose.t + 90);
  const sc = add(add(hip, mul(d, B.T + (pose.sh ?? 0))), mul(pr, pose.sx ?? 0));
  const head = add(hip, mul(d, B.T + B.NECK + B.HR));
  const front = view === 'front';
  const shN = front ? add(sc, mul(pr, B.SW)) : { ...sc, z: B.SW };
  const shF = front ? sub(sc, mul(pr, B.SW)) : { ...sc, z: -B.SW };
  const hipN = front ? add(hip, mul(pr, B.HW)) : { ...hip, z: B.HW };
  const hipF = front ? sub(hip, mul(pr, B.HW)) : { ...hip, z: -B.HW };

  const fixBend = (l: Limb, def: number): Limb => (isIK(l) && l.bend === undefined ? { ...l, bend: def } : l);
  const aN = fixBend(pose.aN, 1);
  const lN = fixBend(pose.lN, -1);
  const aF = pose.aF ? fixBend(pose.aF, front ? -1 : 1) : front ? mirror(aN, hip.x) : aN;
  const lF = pose.lF ? fixBend(pose.lF, front ? 1 : -1) : front ? mirror(lN, hip.x) : lN;

  // Out-of-plane direction: forward in the front view, outward (near +, far -) in the side view.
  const oN = 1;
  const oF = front ? 1 : -1;
  const [elN, haN] = solveLimb(shN, aN, B.UA, B.FA, 1, oN, sc);
  const [elF, haF] = solveLimb(shF, aF, B.UA, B.FA, 1, oF, sc);
  const [knN, anN] = solveLimb(hipN, lN, B.TH, B.SH, -1, oN, hip);
  const [knF, anF] = solveLimb(hipF, lF, B.TH, B.SH, -1, oF, hip);

  // Feet: in the side view the foot lies in the plane; in the front view it points at the camera.
  const toN = front ? { ...add(anN, mul(dir(100), 6)), z: (anN.z ?? 0) + B.FOOT } : add(anN, mul(dir(pose.f ?? 100), B.FOOT));
  const toF = front ? { ...add(anF, mul(dir(-100), 6)), z: (anF.z ?? 0) + B.FOOT } : add(anF, mul(dir(pose.fF ?? pose.f ?? 100), B.FOOT));

  return { view, t: pose.t, hip, hipN, hipF, sc, shN, shF, head, elN, elF, haN, haF, knN, knF, anN, anF, toN, toF, p: pose.p ?? {} };
}
