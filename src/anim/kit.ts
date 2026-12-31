import { add, at, cross, dot, len, mid, sub, unit, type LimbPts, type Shape, type Shapes, type Skel, type V3 } from './engine';

/**
 * Equipment kit. Helpers return plain 3D shapes in world space. Both the 2D cards and the
 * 3D viewer draw them, so a bar that touches the hands in one view touches them in the other.
 */
export const X: V3 = [1, 0, 0];
export const Y: V3 = [0, 1, 0];
export const Z: V3 = [0, 0, 1];

/** Furniture is painted behind the body in the flat cards. */
const BACK = -60;

/** Posts are given down to the floor (y = 0); keep their rounded ends above it. */
const onFloor = (p: V3, r: number): V3 => (p[1] < r ? [p[0], r, p[2]] : p);
export const rod = (a: V3, b: V3, r = 1.6, c: Shape['c'] = 'eq', bias = 0): Shape => ({ k: 'rod', a: onFloor(a, r), b: onFloor(b, r), r, c, bias });
export const cable = (a: V3, b: V3): Shape => ({ k: 'rod', a, b, r: 0.6, c: 'cable' });
export const disc = (p: V3, n: V3, r: number, h: number, c: Shape['c'] = 'eq'): Shape => ({ k: 'disc', p, n: unit(n), r, h, c });
export const ball = (p: V3, r = 2.5, c: Shape['c'] = 'eq'): Shape => ({ k: 'ball', p, r, c });
export const path = (pts: V3[], r = 0.7, c: Shape['c'] = 'eq'): Shape => ({ k: 'path', pts, r, c });
/** Oriented block: centre, its long axis, its up axis, and sizes along long / up / the third axis */
export const block = (p: V3, x: V3, y: V3, s: V3, c: Shape['c'] = 'eq2', bias = BACK): Shape => ({ k: 'box', p, x: unit(x), y: unit(y), s, c, bias });

/* ----------------------------- free weights ----------------------------- */

export const hands = (s: Skel) => mid(s.armR.c, s.armL.c);

/** Barbell through both hands, or centred on a point. Plates sit well outside the grip. */
export function barbell(p: V3, plate = 13, axis: V3 = Z, half = 66): Shapes {
  const n = unit(axis);
  return [
    rod(at(p, [n, -half]), at(p, [n, half]), 1.4),
    [1, -1].map((k) => [
      disc(at(p, [n, k * (half - 21)]), n, 2.6, 3),
      disc(at(p, [n, k * (half - 16)]), n, plate, 5, 'eq2'),
      disc(at(p, [n, k * (half - 10.5)]), n, plate * 0.8, 4, 'eq2'),
    ]),
  ];
}
/** Shorter bar with small bends, drawn as a plain short barbell */
export const ezBar = (p: V3) => barbell(p, 10, Z, 46);

export function dumbbell(p: V3, axis: V3, size = 5.5, half = 7.5): Shapes {
  const n = unit(axis);
  return [rod(at(p, [n, -half]), at(p, [n, half]), 1.2), [1, -1].map((k) => disc(at(p, [n, k * half]), n, size, 5))];
}
/** A handle always lies across the forearm: drop the part of `v` that runs along it. */
export function across(a: LimbPts, v: V3): V3 {
  const f = unit(sub(a.c, a.b));
  const w = at(v, [f, -dot(v, f)]);
  return len(w) > 0.15 ? unit(w) : unit(cross(f, Z));
}
/** One dumbbell in each hand. `axis` is for the right hand; the left one mirrors it. */
export const dumbbells = (s: Skel, axis: V3 = X): Shapes => [
  dumbbell(s.armR.c, across(s.armR, axis)),
  dumbbell(s.armL.c, across(s.armL, [axis[0], axis[1], -axis[2]])),
];
/** Palms facing each other: the handle lies across the forearm, in the plane the elbow bends */
export const hammer = (a: LimbPts): V3 => across(a, cross(unit(sub(a.c, a.b)), Z));
export const neutral = (s: Skel): Shapes => [s.armR, s.armL].map((a) => dumbbell(a.c, hammer(a)));
/** One dumbbell held by its top end with both hands, hanging straight down */
export const hangingDb = (s: Skel): Shapes => dumbbell(add(hands(s), [0, -6, 0]), Y, 6.5, 8);

/** Kettlebell hanging from a point along `d` */
export function kettlebell(p: V3, d: V3 = [0, -1, 0], across: V3 = Z): Shapes {
  const n = unit(d);
  return [{ k: 'ring', p: at(p, [n, 3.5]), n: cross(n, unit(across)), R: 5, r: 1.2, c: 'eq' }, ball(at(p, [n, 13.5]), 8.2)];
}
export const plate = (p: V3, n: V3, r = 12): Shapes => [disc(p, n, r, 4.5), disc(p, n, 2.6, 5, 'eq2')];

/* ----------------------------- cables ----------------------------- */

/** Upright with a pulley wheel */
export const tower = (x: number, z: number, h = 196): Shapes => [rod([x, 0, z], [x, h, z], 2.4), disc([x, 1.5, z], Y, 9, 3)];
export const pulley = (p: V3): Shape => disc(p, Z, 4.2, 3, 'eq');
/** Straight cable attachment held in both hands */
export const cableBar = (s: Skel, from: V3, over = 6): Shapes => {
  const m = hands(s);
  const n = unit(sub(s.armR.c, s.armL.c));
  return [cable(from, m), rod(at(s.armL.c, [n, -over]), at(s.armR.c, [n, over]), 1.6)];
};
/** Rope attachment: each hand holds one end, joined at a knot on the cable */
export function rope(s: Skel, from: V3, reach = 24): Shapes {
  const m = hands(s);
  const half = len(sub(s.armR.c, m));
  const knot = at(m, [unit(sub(from, m)), Math.sqrt(Math.max(16, reach * reach - half * half))]);
  return [cable(from, knot), ball(knot, 1.8), [s.armR.c, s.armL.c].map((h) => [rod(knot, h, 1.1), ball(at(h, [unit(sub(h, knot)), 3.5]), 2.4)])];
}
/** Single stirrup handle */
export const stirrup = (hand: V3, from: V3, axis: V3 = Z): Shapes => [cable(from, hand), rod(at(hand, [unit(axis), -5]), at(hand, [unit(axis), 5]), 1.6)];

/* ----------------------------- benches, seats, frames ----------------------------- */

const legs = (pts: [number, number, number][]): Shapes => pts.map(([x, z, y]) => rod([x, 0, z], [x, y, z], 1.7, 'eq', BACK - 5));

/** Flat bench along x; `top` is the height of the padding */
export const bench = (x1: number, x2: number, top = 38, z = 0, w = 24): Shapes => [
  block([(x1 + x2) / 2, top - 3, z], X, Y, [x2 - x1, 6, w]),
  legs([[x1 + 7, z + 7, top - 6], [x1 + 7, z - 7, top - 6], [x2 - 7, z + 7, top - 6], [x2 - 7, z - 7, top - 6]]),
];
/** Seat with a single column */
export const seat = (x: number, top = 38, l = 28, w = 26): Shapes => [block([x, top - 3, 0], X, Y, [l, 6, w]), rod([x, 0, 0], [x, top - 6, 0], 2.6, 'eq', BACK - 5), block([x, 1.5, 0], X, Y, [l, 3, 20], 'eq', BACK - 6)];
/** Pad lying along a direction, touching the body at `p` on its surface; `n` points from the pad to the body */
export const pad = (p: V3, along: V3, n: V3, l: number, w = 24, thick = 6, bias = BACK): Shape => block(at(p, [unit(n), -thick / 2]), along, n, [l, thick, w], 'eq2', bias);
/** Back pad behind a seated or lying figure */
export const backPad = (s: Skel, l = 46, off = 7.6): Shape => pad(at(s.hip, [s.pelvis.U, 26], [s.pelvis.D, -off]), s.pelvis.U, s.pelvis.D, l, 24, 6);
/** Padded roller lying across the body */
export const roller = (p: V3, half = 16, r = 4.5, axis: V3 = Z): Shape => ({ k: 'disc', p, n: unit(axis), r, h: half * 2, c: 'eq2' });
export const boxStep = (x1: number, x2: number, h: number, w = 50): Shapes => [block([(x1 + x2) / 2, h / 2, 0], X, Y, [x2 - x1, h, w])];
/** Two mirrored copies of a drawing, one for each side */
export const both = (f: (sd: 1 | -1) => Shapes): Shapes => [f(1), f(-1)];

/** Weight stack standing side-on at x; `lift` 0..1 raises the top plates */
export function stack(x: number, lift = 0, z = 0): Shapes {
  const n = 8;
  return [
    [-13, 13].map((d) => rod([x, 0, z + d], [x, 118, z + d], 1.5, 'eq', BACK)),
    rod([x, 118, z - 13], [x, 118, z + 13], 1.5, 'eq', BACK),
    Array.from({ length: n }, (_, i) => block([x, 7 + i * 6 + (i >= n - 3 ? lift * 26 : 0), z], X, Y, [15, 5, 20], i >= n - 3 ? 'eq' : 'eq2')),
    rod([x, 50 + lift * 26, z], [x, 118, z], 0.6, 'cable', BACK),
  ];
}
/** Two uprights with hooks (bench or squat rack) */
export const rack = (x: number, h: number, hook = 5, z = 34): Shapes =>
  both((k) => [rod([x, 0, k * z], [x, h + 6, k * z], 2, 'eq', BACK), rod([x, h - 4, k * z], [x + hook, h - 3, k * z], 1.6, 'eq', BACK), rod([x - 14, 1.5, k * z], [x + 14, 1.5, k * z], 2, 'eq', BACK)]);
/** Pull-up bar at height y, on posts well clear of the body */
export const chinBar = (y: number, half = 52): Shapes => [rod([0, y, -half], [0, y, half], 1.7), both((k) => [rod([0, 0, k * half], [0, y, k * half], 2.4, 'eq', BACK), rod([-18, 1.5, k * half], [18, 1.5, k * half], 2.2, 'eq', BACK)])];
/** V-shaped handle: the hands hold two short grips that meet at the cable */
export const vHandle = (s: Skel, from: V3): Shapes => {
  const m = hands(s);
  const tip = at(m, [unit(sub(from, m)), 8]);
  return [cable(from, tip), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const n = unit(cross(unit(sub(from, m)), Z)); return [rod(at(h, [n, -5]), at(h, [n, 5]), 1.4), rod(at(h, [n, 5]), tip, 1.1), rod(at(h, [n, -5]), tip, 1.1)]; })];
};
/** Six-sided bar the lifter stands inside */
export const hexBar = (s: Skel, plate = 12): Shapes => {
  const c = hands(s);
  const z = Math.abs(s.armR.c[2] - c[2]);
  const q = (x: number, w: number): V3 => [c[0] + x, c[1], c[2] + w];
  const ring: V3[] = [q(0, z + 11), q(24, z + 1), q(24, -z - 1), q(0, -z - 11), q(-24, -z - 1), q(-24, z + 1)];
  return [
    ring.map((p, i) => rod(p, ring[(i + 1) % 6], 1.4)),
    both((k) => [rod(q(-9, k * z), q(9, k * z), 1.4), rod(q(9, k * z), q(12.7, k * (z + 5.7)), 1.2), rod(q(-9, k * z), q(-12.7, k * (z + 5.7)), 1.2), rod(q(0, k * (z + 11)), q(0, k * (z + 34)), 1.4), disc(q(0, k * (z + 24)), Z, plate, 5, 'eq2')]),
  ];
};
/** Machine lever: from a pivot to the hand, ending in a grip along `axis` */
export const lever = (pivot: V3, hand: V3, axis: V3, elbow?: V3): Shapes => [elbow ? [rod(pivot, elbow, 1.8), rod(elbow, hand, 1.6)] : rod(pivot, hand, 1.8), rod(at(hand, [unit(axis), -6]), at(hand, [unit(axis), 6]), 1.8)];
/** Skipping rope at angle `deg`: 0 = under the feet, 90 = behind, 180 = overhead, 270 = in front */
export function skipRope(s: Skel, deg: number): Shapes {
  const c = hands(s);
  const a = (deg * Math.PI) / 180;
  const half = s.armR.c[2] - c[2];
  const d: V3 = [-Math.sin(a), -Math.cos(a), 0];
  const R = c[1] - 2;
  const pts: V3[] = [];
  for (let i = 0; i <= 22; i++) {
    const u = (Math.PI * i) / 22;
    pts.push(at(c, [Z, half * Math.cos(u)], [d, R * Math.pow(Math.sin(u), 0.55)]));
  }
  return [path(pts), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return rod(at(h, [Z, -4 * k]), at(h, [Z, 4 * k]), 1.5); })];
}

/* ----------------------------- bands, straps, balls, Smith machine, landmine ----------------------------- */

export const bandLine = (...pts: V3[]): Shape => path(pts, 1, 'band');
/** Band from one anchor to both hands */
export const bandHands = (s: Skel, from: V3): Shapes => [ball(from, 2.6), bandLine(from, s.armR.c), bandLine(from, s.armL.c)];
/** Band under both feet, one end in each hand */
export const bandFeet = (s: Skel, x = 2, z = 9): Shapes => bandLine(s.armR.c, [x, 1.2, z], [x, 1.2, -z], s.armL.c);
/** Band looped around both legs at the given points */
export const loopBand = (r: V3, l: V3, off: number, along: V3): Shapes => {
  const o = unit(sub(r, l));
  const n = unit(cross(along, o));
  const c = (p: V3, a: number, b: number) => at(p, [o, a * off], [n, b * off]);
  const ring = [c(r, 0, 1), c(r, 0.75, 0.75), c(r, 1, 0), c(r, 0.75, -0.75), c(r, 0, -1), c(l, 0, -1), c(l, -0.75, -0.75), c(l, -1, 0), c(l, -0.75, 0.75), c(l, 0, 1), c(r, 0, 1)];
  return path(ring, 1.3, 'band');
};
/** Suspension trainer: two straps from a high point to a handle in each hand */
export const straps = (s: Skel, top: V3): Shapes => [
  ball(top, 2.6),
  both((k) => { const a = k > 0 ? s.armR : s.armL; const h = across(a, Y); return [rod(top, a.c, 0.8), rod(at(a.c, [h, -6]), at(a.c, [h, 6]), 1.7)]; }),
];
/** Beam the straps hang from, on posts beside the figure */
export const beam = (x: number, y: number, half = 60): Shapes => [rod([x, y, -half], [x, y, half], 2.2, 'eq', BACK), both((k) => rod([x, 0, k * half], [x, y, k * half], 2.4, 'eq', BACK))];
export const bigBall = (p: V3, r = 24): Shape => ({ k: 'ball', p, r, c: 'eq2', bias: BACK });
/** Smith machine: the bar slides on two upright rails */
export const smith = (x: number, y: number, plates = 14, h = 190): Shapes => [
  plates ? barbell([x, y, 0], plates, Z, 70) : rod([x, y, -58], [x, y, 58], 1.5),
  both((k) => [rod([x, 0, k * 42], [x, h, k * 42], 1.6, 'eq', BACK), rod([x - 26, 1.5, k * 42], [x + 26, 1.5, k * 42], 2.2, 'eq', BACK), disc([x, y, k * 42], Y, 3, 7)]),
  rod([x, h, -42], [x, h, 42], 2, 'eq', BACK),
];
/** Barbell with one end fixed to the floor; `end` is the free end in the hands */
export const landmine = (anchor: V3, end: V3, r = 11, back = 12): Shapes => {
  const d = unit(sub(end, anchor));
  return [rod(anchor, at(end, [d, 5]), 1.5), rod(at(end, [d, -back - 3]), at(end, [d, 5]), 2.4), block([anchor[0], 3, anchor[2]], X, Y, [14, 6, 16], 'eq'), disc(at(end, [d, -back]), d, r, 5, 'eq2')];
};
export const kettlebells = (s: Skel): Shapes => [s.armR, s.armL].map((a) => kettlebell(a.c, [0, -1, 0], X));
/** Kettlebell resting on the outside of the forearm */
export const kbRacked = (a: LimbPts, side: 1 | -1): Shapes => {
  const f = unit(sub(a.b, a.c));
  return kettlebell(a.c, at([0, 0, 0], [f, 0.62], [Z, 0.75 * side], [X, -0.1]), Y);
};
/** Two short grips angled down from the cable */
export const vBar = (s: Skel, from: V3): Shapes => {
  const m = hands(s);
  const tip = at(m, [unit(sub(from, m)), 7]);
  return [cable(from, tip), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return rod(tip, at(h, [unit(sub(h, tip)), 5]), 1.7); })];
};
/** Pulldown bar with grips that make the palms face each other */
export const neutralBar = (s: Skel, from: V3): Shapes => {
  const m = at(hands(s), [Y, 9]);
  const z = s.armR.c[2] - hands(s)[2];
  return [cable(from, m), rod(at(m, [Z, -z]), at(m, [Z, z]), 1.5), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return [-6, 6].map((d) => rod(at(h, [X, d]), [m[0], m[1], h[2]], 1.2)).concat(rod(at(h, [X, -6]), at(h, [X, 6]), 1.6)); })];
};
/** Bar with a frame in the middle holding two parallel grips */
export const neutralFrame = (s: Skel): Shapes => {
  const m = hands(s);
  const n = hammer(s.armR);
  const z = s.armR.c[2] - m[2] + 7;
  return [(barbell(m, 10, Z, 46) as Shapes[]).slice(1) as Shape[], both((k) => [rod(at(m, [Z, k * z]), at(m, [Z, k * 46]), 1.4), rod(at(k > 0 ? s.armR.c : s.armL.c, [n, -7]), at(k > 0 ? s.armR.c : s.armL.c, [n, 7]), 1.4), rod(at(m, [n, k * 7], [Z, -z]), at(m, [n, k * 7], [Z, z]), 1.4), rod(at(m, [n, -7], [Z, k * z]), at(m, [n, 7], [Z, k * z]), 1.4)])];
};
/** Wall with its surface at x, on the side `k` (+1 = in front of the figure) */
export const wall = (x: number, k: 1 | -1, h = 165): Shape => block([x + 3 * k, h / 2, 0], X, Y, [6, h, 120], 'eq2', BACK * 2);
export const mat = (x1: number, x2: number, w = 50): Shape => block([(x1 + x2) / 2, 0.4, 0], X, Y, [x2 - x1, 0.8, w], 'eq2', BACK * 2);
