import {
  B, at, cross, dir, mid, solve, sub, unit,
  type Anim, type FK, type Frame, type IK, type Muscle, type Pose, type Shapes, type Skel, type V3,
} from './engine';
import {
  X, Y, Z, across, backPad, barbell, bench, block, both, boxStep, cable, cableBar, chinBar, disc, dumbbell, dumbbells, ezBar,
  hammer, hands, hangingDb, hexBar, kettlebell, lever, neutral, pad, plate, pulley, rack, rod, roller, rope, seat, skipRope, stack,
  stirrup, tower, vHandle,
} from './kit';

/*
 * Every pose is written in the world frame of engine.ts: x forward, y up, z outward, floor at 0.
 * Useful heights: ankle 5 with a flat foot, seated hips 8 above the seat, lying hips 7.5 above the bench.
 */

/** Hand or foot target, with the direction the elbow or knee points */
export const ik = (x: number, y: number, z: number, pole: V3 = [-1, -0.4, 0.35]): IK => ({ k: 'ik', p: [x, y, z], pole });
export const foot = (x: number, y: number, z: number, pole: V3 = [1, 0, 0.12]): IK => ({ k: 'ik', p: [x, y, z], pole });
/** Hand target measured from the base of the neck: up the spine, forward, outward */
export const ck = (up: number, fwd: number, out: number, pole: V3): IK => ({ k: 'ik', f: 'c', p: [up, fwd, out], pole });
export const fk = (u: V3, l: V3 = u): FK => ({ k: 'fk', u: unit(u), l: unit(l) });
/** Horizontal direction: 0 = straight ahead, 90 = out to the side; `up` lifts it */
export const flat = (az: number, up = 0): V3 => {
  const a = (az * Math.PI) / 180;
  const e = (up * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
};
export const F = (pose: Pose, d: number, h = 0): Frame => ({ pose, d, h });
export const L = (pose: Pose, d: number): Frame => ({ pose, d, lin: true });
export const there = (a: Pose, b: Pose, up = 0.9, hold = 0.35, down = 1, rest = 0.2): Frame[] => [F(a, up, rest), F(b, down, hold)];

/** Turn hand targets into directions, so the hands travel in an arc around the shoulders. */
export function arc(p: Pose): Pose {
  const s = solve(p);
  const one = (a: Skel['armR'], sd: 1 | -1): FK => {
    const w = (v: V3): V3 => [v[0], v[1], v[2] * sd];
    return fk(w(sub(a.b, a.a)), w(sub(a.c, a.b)));
  };
  return { ...p, aR: one(s.armR, 1), aL: p.aL ? one(s.armL, -1) : undefined };
}
/** Straight arms pointing at a target */
export function aim(p: Omit<Pose, 'aR'>, to: V3): Pose {
  const s = solve({ ...p, aR: fk([0, -1, 0]) });
  return { ...p, aR: fk(sub(to, s.armR.a)) };
}
/** Target pushed out along the arm until the elbow is bent by only `flex` degrees */
export function reach(p: Omit<Pose, 'aR'>, to: V3, pole: V3, flex = 9): IK {
  const root = solve({ ...p, aR: fk([0, -1, 0]) }).armR.a;
  const d = Math.sqrt(B.UA ** 2 + B.FA ** 2 + 2 * B.UA * B.FA * Math.cos((flex * Math.PI) / 180));
  return ik(...at(root, [unit(sub(to, root)), d]), pole);
}
export const HANG = fk(dir(180, 3));

/* ------------------------------- stances ------------------------------- */

export const STAND = { hip: [1, 79.9] as [number, number], t: 0, lR: foot(0, 5, 9) };
/** One foot ahead of the other for cable work */
export const STAGGER = { hip: [1, 78.4] as [number, number], t: 6, lR: foot(14, 5, 10), lL: foot(-17, 9.5, 10), f: 90, fL: 116 };
export const SIT = { hip: [0, 44] as [number, number], t: 0, lR: foot(37, 5, 12) };
export const SEAT = 36;
/** Lying on a bench, face up, head toward -x */
export const LIE = { hip: [0, 43.5] as [number, number], t: -90, lR: foot(31, 5, 17, [0.7, 1, 0.15]) };
export const FLAT_BENCH = bench(-70, 10, 36);
/** Straight body from the ankles, `deg` above the floor, face down */
export const line = (ax: number, ay: number, deg: number): Pick<Pose, 'hip' | 't'> => {
  const [x, y] = dir(90 - deg);
  return { hip: [ax + 74.6 * x, ay + 74.6 * y], t: 90 - deg };
};
export const TOES = 165;
/** Kneeling: the hips swing around a knee that stays at height `y` */
export const onKnees = (y: number) => (p: Pose): Pose => ({ ...p, hip: [p.hip[0], y + Math.sqrt(B.TH ** 2 - p.hip[0] ** 2), 0] });

/* ============================== BACK ============================== */

export const BAR = 197;
export const PULL_CAM: [number, number] = [-48, 8];
/** The body hangs just behind the bar so the chin clears it without touching. */
export const pull = (z: number, hang: [number, number], top: [number, number], legs: FK, pole: V3, extra: Partial<Pose> = {}): Frame[] => {
  const lo: Pose = { hip: [hang[0], hang[1] - 48], t: 0, sh: 3, lR: legs, aR: ik(0, BAR, z, pole), f: 150, ...extra };
  const hi: Pose = { ...lo, hip: [top[0] + 11.6, top[1] - 46.6], t: -14, sh: 0, look: -8 };
  return [F(lo, 1.1, 0.3), F(hi, 1.3, 0.35)];
};
export const LEGS_DOWN = fk(dir(173), dir(190));
export const pullAnim = (frames: Frame[], hi: Muscle[], eq?: (s: Skel) => Shapes, cam = PULL_CAM): Anim => ({
  cam, hi, frames, eq: (s) => [chinBar(BAR), eq?.(s) ?? []],
});
export const pullUp = pullAnim(pull(24, [-3, 138], [-16, 188], LEGS_DOWN, [-0.2, -1, 0.45]), ['lats', 'upperBack', 'biceps']);
export const chinUp = pullAnim(pull(14, [-3, 138], [-19, 188], LEGS_DOWN, [1, -0.8, 0.15]), ['lats', 'biceps'], undefined, [-35, 8]);
export const pullUpWide = pullAnim(pull(37, [-3, 141], [-15, 186], LEGS_DOWN, [-0.1, -1, 0.35]), ['lats', 'upperBack']);
export const pullUpAssisted = pullAnim(pull(24, [-3, 138], [-16, 188], fk(dir(178), dir(270)), [-0.2, -1, 0.45], { f: 270 }), ['lats', 'upperBack', 'biceps'], (s) => {
  const k = mid(s.legR.b, s.legL.b);
  const y = k[1] - 5;
  return [block([k[0] - 12, y - 3, 0], X, Y, [40, 6, 34], 'eq2', 0), rod([k[0] - 34, y - 3, 0], [k[0] - 34, 0, 0], 2.4), block([k[0] - 34, 1.5, 0], X, Y, [30, 3, 34], 'eq')];
});
export const pullUpBand = pullAnim(
  pull(24, [-9, 138.5], [-17, 188], fk(dir(168), dir(172)), [-0.2, -1, 0.45], { f: 100 }),
  ['lats', 'upperBack', 'biceps'],
  (s) => both((k) => rod([0, BAR, k * 4], at(mid(s.toeR, s.heelR), [Y, -3.4], [Z, k * 3 - 8]), 0.9, 'band')),
);

export const CABLE_ROW = { lR: foot(70, 24, 10, [0.2, 1, 0.1]), f: 25 };
export const rowRig = (s: Skel): Shapes => [
  bench(-16, 26, SEAT, 0, 26),
  block([79, 22, 0], [0.42, 0.9, 0], [-0.9, 0.42, 0], [30, 3, 44]),
  rod([80, 10, 0], [104, 4, 0], 2.2, 'eq', -60),
  stack(112, s.p.w),
  pulley([100, 60, 0]),
  rod([104, 60, 0], [112, 60, 0], 2, 'eq', -60),
];
export const seatedRow: Anim = {
  cam: [-30, 12],
  hi: ['upperBack', 'lats', 'biceps'],
  frames: there(
    { hip: [0, 44], t: 12, sx: 3, ...CABLE_ROW, aR: ik(60, 71, 5), p: { w: 0 } },
    { hip: [0, 44], t: -5, ...CABLE_ROW, aR: ik(12, 65, 6, [-1, -0.15, 0.6]), p: { w: 1 } },
  ),
  eq: (s) => [rowRig(s), vHandle(s, [100, 60, 0])],
};
export const seatedRowWide: Anim = {
  ...seatedRow,
  hi: ['upperBack', 'delts', 'lats'],
  frames: there(
    { hip: [0, 44], t: 12, sx: 3, ...CABLE_ROW, aR: ik(59, 74, 27), p: { w: 0 } },
    { hip: [0, 44], t: -5, ...CABLE_ROW, aR: ik(11, 72, 28, [-1, 0.1, 1]), p: { w: 1 } },
  ),
  eq: (s) => [rowRig(s), cableBar(s, [100, 60, 0], 7)],
};

export const ERG = { lR: foot(52, 22, 9, [0.3, 1, 0.1]), f: 48 };
export const ergCatch: Pose = aim({ hip: [19, 37], t: 27, ...ERG, f: 62 }, [100, 62, 12]);
export const ergLegs: Pose = aim({ hip: [-19, 37], t: 22, ...ERG }, [60, 64, 12]);
export const ergSwing: Pose = aim({ hip: [-21, 37], t: -16, ...ERG }, [30, 62, 12]);
export const ergFinish: Pose = arc({ hip: [-21, 37], t: -20, ...ERG, aR: ik(-15, 63, 12, [-1, -0.2, 0.45]) });
export const rowErg: Anim = {
  cam: [25, 12],
  hi: ['quads', 'glutes', 'lats', 'upperBack', 'biceps'],
  frames: [F(ergCatch, 0.55, 0.05), F(ergLegs, 0.28), F(ergSwing, 0.3), F(ergFinish, 0.4, 0.12), F(ergSwing, 0.35), F(ergLegs, 0.85)],
  eq: (s) => [
    rod([-50, 24, 0], [96, 24, 0], 2.6, 'eq', -60),
    rod([-46, 0, 0], [-46, 24, 0], 2, 'eq', -60),
    block([s.hip[0], 27.5, 0], X, Y, [22, 5, 24]),
    disc([116, 34, 0], Z, 26, 9, 'eq2'),
    disc([116, 34, 0], Z, 5, 10),
    both((k) => block([59.5, 18, k * 9], [0.7, 0.71, 0], [-0.71, 0.7, 0], [24, 2.5, 9])),
    cableBar(s, [104, 58, 0], 5),
  ],
};

export const PULLEYS = (x: number, y: number, z = 76): Shapes => both((k) => [tower(x, k * z), pulley([x, y, k * (z - 3)])]);
export const crossPulldown: Anim = {
  cam: [48, 10],
  hi: ['lats', 'upperBack', 'biceps'],
  frames: there({ ...SIT, t: -4, aR: reach({ ...SIT, t: -4 }, [8, 142, 32], [0.2, -0.5, 1], 12) }, { ...SIT, t: -8, aR: ik(13, 98, 30, [-0.3, -1, 0.1]) }),
  eq: (s) => [seat(0, SEAT), PULLEYS(16, 188), stirrup(s.armR.c, [16, 188, -73], across(s.armR, X)), stirrup(s.armL.c, [16, 188, 73], across(s.armL, X))],
};

export const PD = { ...SIT };
export const pdRig: Shapes = [
  seat(0, SEAT),
  rod([44, 0, 0], [44, 196, 0], 2.6, 'eq', -60),
  rod([44, 196, 0], [6, 196, 0], 2.6),
  pulley([8, 192, 0]),
  roller([27, 55, 0], 19, 4.5),
  rod([27, 55, 0], [44, 55, 0], 1.8),
];
export const PD_TOP: V3 = [8, 190, 0];
export const PD_CAM: [number, number] = [-52, 10];
export const latPulldown: Anim = {
  cam: PD_CAM,
  hi: ['lats', 'biceps'],
  frames: there({ ...PD, t: -8, sh: 3, aR: ik(8, 145.5, 34) }, { ...PD, t: -18, aR: ik(-1, 86, 34, [-0.35, -1, 0.3]) }),
  eq: (s) => [pdRig, cable(PD_TOP, hands(s)), rod(at(s.armR.c, [Z, 5]), at(s.armL.c, [Z, -5]), 1.5), both((k) => rod([s.armR.c[0], s.armR.c[1], k * (Math.abs(s.armR.c[2]) + 5)], [s.armR.c[0], s.armR.c[1] - 5, k * (Math.abs(s.armR.c[2]) + 14)], 1.5))],
};
export const latPulldownClose: Anim = {
  ...latPulldown,
  frames: there({ ...PD, t: -8, sh: 3, aR: ik(8, 147.5, 5, [0.6, -0.4, 0.6]) }, { ...PD, t: -18, aR: ik(3, 85, 6, [-0.1, -1, 0.5]) }),
  eq: (s) => [pdRig, vHandle(s, PD_TOP)],
};
export const latPulldownReverse: Anim = {
  ...latPulldown,
  frames: there({ ...PD, t: -8, sh: 3, aR: ik(8, 148.5, 15, [0.8, -0.4, 0.4]) }, { ...PD, t: -18, aR: ik(3.5, 83, 15, [-0.1, -1, 0.28]) }),
  eq: (s) => [pdRig, cableBar(s, PD_TOP, 12)],
};
export const latPulldownSingle: Anim = {
  ...latPulldown,
  frames: there(
    { ...PD, t: -6, sh: 2, aR: ik(8, 147.5, 13, [0.4, -0.4, 0.8]), aL: ik(27, 52, 13) },
    { ...PD, t: -14, aR: ik(6, 90, 18, [-0.2, -1, 0.25]), aL: ik(24, 52, 13) },
  ),
  eq: (s) => [pdRig, stirrup(s.armR.c, PD_TOP, across(s.armR, X))],
};

/* deadlift family: the hands hang straight below the shoulders and the weight stays over the feet */
export const LOW = { hip: [-26, 56] as [number, number], t: 50, lR: foot(0, 5, 9, [1, 0, 0.1]) };
export const rickshaw: Anim = {
  cam: [35, 10],
  hi: ['traps', 'glutes', 'hamstrings', 'lowerBack', 'forearms'],
  frames: [
    F(aim(LOW, [8, 28, 22]), 1.1, 0.25),
    F(aim({ ...STAND }, [2, 70, 21]), 0.4, 0.1),
    F(aim({ ...STAND, sh: 5.5 }, [2, 75.5, 21]), 0.4, 0.4),
    F(aim({ ...STAND }, [2, 70, 21]), 1.1, 0.1),
  ],
  eq: (s) => dumbbells(s, X),
};
export const shrug = (to: V3): Frame[] => there(aim({ ...STAND }, to), aim({ ...STAND, sh: 6 }, [to[0], to[1] + 6, to[2]]), 0.7, 0.6, 0.9);
export const shrugs: Anim = { cam: [-55, 10], hi: ['traps'], frames: shrug([2, 71, 20.5]), eq: (s) => dumbbells(s, X) };
export const shrugsBarbell: Anim = { ...shrugs, cam: [55, 10], frames: shrug([13.5, 71, 19]), eq: (s) => barbell(hands(s), 13) };
export const shrugsTrapBar: Anim = { ...shrugs, cam: [55, 14], frames: shrug([3, 71, 23]), eq: (s) => hexBar(s) };
export const shrugsMachine: Anim = {
  ...shrugs,
  frames: shrug([3, 71, 22]),
  eq: (s) => both((k) => {
    const h = k > 0 ? s.armR.c : s.armL.c;
    return [lever([-52, 60, k * 26], h, X), rod([-52, 0, k * 26], [-52, 60, k * 26], 2.4, 'eq', -60), rod([-52, 1.5, k * 26], [24, 1.5, k * 26], 2, 'eq', -60), disc(at([-52, 60, k * 26], [unit(sub(h, [-52, 60, k * 26])), 24], [Z, k * 5]), Z, 13, 5, 'eq2')];
  }),
};

/** Fly machine: an arm swings around an axis above each shoulder and drops down to the grip */
export const flyArms = (s: Skel, top: number): Shapes => both((k) => {
  const h = k > 0 ? s.armR.c : s.armL.c;
  const p: V3 = [s.sc[0], top, k * 14];
  const over: V3 = [h[0], top, h[2]];
  return [rod(p, over, 2), rod(over, at(h, [Y, -6]), 1.8)];
});
export const reversePecFly: Anim = {
  cam: [-48, 16],
  hi: ['delts', 'upperBack'],
  frames: there({ ...SIT, t: 5, aR: fk(flat(3, -4), flat(-14, -4)) }, { ...SIT, t: 5, aR: fk(flat(88, -4), flat(70, -4)) }),
  eq: (s) => [
    seat(-2, SEAT),
    pad(at(s.sc, [s.chest.U, -15], [s.chest.D, 7.6]), s.chest.U, [-s.chest.D[0], -s.chest.D[1], 0], 26, 17, 6, 0),
    rod([30, 0, 0], [30, 128, 0], 2.8, 'eq', -60),
    rod([17, 78, 0], [30, 78, 0], 2),
    rod([30, 128, 0], [s.sc[0], 128, 0], 2.4),
    rod([s.sc[0], 128, -14], [s.sc[0], 128, 14], 2.4),
    flyArms(s, 128),
  ],
};
export const HINGE = { hip: [-22, 73.5] as [number, number], t: 65, look: -8, lR: foot(0, 5, 10) };
export const reverseFlyDumbbell: Anim = {
  cam: [-125, 14],
  hi: ['delts', 'upperBack'],
  frames: there({ ...HINGE, t: 70, aR: fk([0.05, -1, 0.08], [0.05, -1, -0.12]) }, { ...HINGE, t: 70, aR: fk([0.12, -0.06, 1], [0.3, -0.18, 0.93]) }),
  eq: (s) => dumbbells(s, X),
};
export const reverseFlyCable: Anim = {
  cam: [-48, 14],
  hi: ['delts', 'upperBack'],
  frames: there({ ...STAND, aR: fk(flat(0, 0), flat(-14, 0)) }, { ...STAND, aR: fk(flat(88, 0), flat(68, 0)) }),
  eq: (s) => [PULLEYS(44, 132), stirrup(s.armR.c, [44, 132, -73], Y), stirrup(s.armL.c, [44, 132, 73], Y)],
};

export const SWING_FEET = foot(0, 5, 16, [1, 0, 0.35]);
export const swingLow = { hip: [-25, 69] as [number, number], t: 62, look: -12, lR: SWING_FEET, to: 12 };
export const swingTop = { hip: [1, 79.4] as [number, number], t: -3, lR: SWING_FEET, to: 12 };
export const swing = (low: Pose, top: Pose, eq: (s: Skel) => Shapes): Anim => ({
  cam: [32, 10], hi: ['glutes', 'hamstrings', 'lowerBack', 'core'], frames: [F(low, 0.6, 0.04), F(top, 0.65, 0.12)], eq,
});
export const twoHands = (): [Pose, Pose] => [aim(swingLow, [-15, 53, 4.5]), aim(swingTop, [57, 119, 5.5])];
/** direction from the shoulders to the hands: the bell hangs in line with straight arms */
export const armLine = (s: Skel) => unit(sub(hands(s), mid(s.armR.a, s.armL.a)));
export const kbSwing = swing(...twoHands(), (s) => kettlebell(hands(s), armLine(s)));
export const dbSwing = swing(...twoHands(), (s) => dumbbell(at(hands(s), [armLine(s), 7]), armLine(s), 6.5, 8));
export const kbSwingSingle = swing(
  { ...aim(swingLow, [-15, 53, 4]), aL: fk(dir(205, 28)) },
  { ...aim(swingTop, [57, 119, 11]), aL: fk(dir(168, 22)) },
  (s) => kettlebell(s.armR.c, unit(sub(s.armR.c, s.armR.a))),
);

export const dlTop = aim({ ...STAND }, [12.5, 72, 18]);
export const deadlift: Anim = {
  cam: [35, 10],
  hi: ['glutes', 'hamstrings', 'lowerBack', 'quads'],
  frames: [
    F(aim({ hip: [-31, 52.5], t: 61, lR: foot(0, 5, 9), look: -8 }, [8.5, 19, 18]), 0.75, 0.3),
    F(aim({ hip: [-20, 71], t: 56, lR: foot(0, 5, 9), look: -8 }, [11, 47, 18]), 0.7),
    F(dlTop, 0.8, 0.4),
    F(aim({ hip: [-20, 71], t: 56, lR: foot(0, 5, 9), look: -8 }, [11, 47, 18]), 0.75),
  ],
  eq: (s) => barbell(hands(s), 18.5),
};
export const deadliftTrapBar: Anim = {
  ...deadlift,
  cam: [35, 16],
  frames: there(aim({ hip: [-25, 48], t: 45, lR: foot(0, 5, 10), look: -5 }, [5, 22, 23]), aim({ ...STAND, lR: foot(0, 5, 10) }, [3, 71, 23]), 1.1, 0.4, 1.2, 0.3),
  eq: (s) => hexBar(s, 18.5),
};

export const RDL = { hip: [-25, 73] as [number, number], t: 74, look: -8, lR: foot(0, 5, 9) };
export const rdlBarbell: Anim = {
  cam: [32, 10],
  hi: ['hamstrings', 'glutes', 'lowerBack'],
  frames: [F(dlTop, 0.7, 0.25), F(aim({ hip: [-13, 77.2], t: 38, look: -5, lR: foot(0, 5, 9) }, [12, 60, 18]), 0.7), F(aim(RDL, [9, 32, 18]), 0.65, 0.3), F(aim({ hip: [-13, 77.2], t: 38, look: -5, lR: foot(0, 5, 9) }, [12, 60, 18]), 0.65)],
  eq: (s) => barbell(hands(s), 13),
};
export const rdlDumbbell: Anim = { ...rdlBarbell, frames: rdlBarbell.frames.map((f) => ({ ...f, pose: aim(f.pose, at(solve(f.pose).armR.c, [Z, -2.5], [X, 2.5])) })), eq: (s) => dumbbells(s, Z) };

export const ROW = { hip: [-22, 72] as [number, number], t: 57, look: -6, lR: foot(0, 5, 10) };
export const bentOverRowBarbell: Anim = {
  cam: [-35, 12],
  hi: ['upperBack', 'lats', 'biceps'],
  frames: there(aim(ROW, [16, 42, 21]), { ...ROW, aR: ik(5, 76, 21, [-0.7, 1, 0.45]) }),
  eq: (s) => barbell(hands(s), 13),
};
export const bentOverRowDumbbell: Anim = {
  ...bentOverRowBarbell,
  frames: there(aim(ROW, [16, 42, 19]), { ...ROW, aR: ik(2, 80, 20, [-0.6, 1, 0.12]) }),
  eq: (s) => dumbbells(s, X),
};
export const T_ANCHOR: V3 = [-78, 3, 0];
export const T_ROW = { hip: [-20, 70] as [number, number], t: 50, look: -6, lR: foot(0, 5, 17, [1, 0, 0.3]) };
export const tBarRow: Anim = {
  ...bentOverRowBarbell,
  cam: [28, 14],
  frames: there(aim(T_ROW, [20, 46, 5]), { ...T_ROW, aR: ik(16, 70, 6, [-0.8, 0.6, 0.45]) }),
  eq: (s) => {
    const h = hands(s);
    const d = unit(sub(at(h, [Y, -3]), T_ANCHOR));
    const u = unit(cross(Z, d));
    const g = at(h, [u, -3]);
    return [
      rod(T_ANCHOR, at(g, [d, 27]), 1.4),
      block([-80, 3, 0], X, Y, [12, 6, 16], 'eq'),
      disc(at(g, [d, 17]), d, 9.5, 4, 'eq2'),
      disc(at(g, [d, 21.5]), d, 9.5, 4, 'eq2'),
      both((k) => rod(at(k > 0 ? s.armR.c : s.armL.c, [d, -5]), at(k > 0 ? s.armR.c : s.armL.c, [d, 5]), 1.3)),
      both((k) => rod(at(k > 0 ? s.armR.c : s.armL.c, [d, 5]), at(g, [d, 9]), 1.1)),
    ];
  },
};
export const ONE_ROW = { hip: [-10, 78] as [number, number], t: 70.5, look: -8, lR: foot(-8, 5, 16), lL: fk(dir(180), dir(270)), f: 90, fL: 270, aL: ik(37, 39.5, 14, [-1, 0, 0.3]) };
export const singleArmRow: Anim = {
  cam: [28, 14],
  hi: ['lats', 'upperBack', 'biceps'],
  frames: there({ ...ONE_ROW, aR: ik(36, 37.5, 17) }, { ...ONE_ROW, aR: ik(15, 81, 20, [-0.6, 1, 0.12]) }),
  eq: (s) => [bench(-52, 48, SEAT, -13, 24), dumbbell(s.armR.c, across(s.armR, X))],
};
export const CHEST_ROW = { hip: [-6, 60] as [number, number], t: 50, look: -6, lR: foot(-42, 12.5, 17), f: 150 };
/** Incline bench the figure lies on, chest down */
export const chestBench = (s: Skel): Shapes => [
  pad(at(s.hip, [s.pelvis.U, 24], [s.pelvis.D, 7.7]), s.pelvis.U, [-s.pelvis.D[0], -s.pelvis.D[1], 0], 50, 23, 6, 0),
  rod(at(s.hip, [s.pelvis.U, 24], [s.pelvis.D, 14]), [34, 0, 0], 2.4, 'eq', -60),
  rod(at(s.hip, [s.pelvis.U, 0], [s.pelvis.D, 14]), [-2, 0, 0], 2.4, 'eq', -60),
  rod([-12, 1.5, 0], [48, 1.5, 0], 2.4, 'eq', -60),
];
export const chestSupportedRow: Anim = {
  cam: [-38, 14],
  hi: ['upperBack', 'lats', 'biceps'],
  frames: there(aim(CHEST_ROW, [31, 34, 21]), { ...CHEST_ROW, aR: ik(6, 72, 22, [-0.6, 1, 0.35]) }),
  eq: (s) => [chestBench(s), dumbbells(s, X)],
};
export const invertedRow: Anim = (() => {
  const body = (deg: number): Pick<Pose, 'hip' | 't'> => {
    const [x, y] = dir(-90 + deg);
    return { hip: [74.6 * x, 6 + 74.6 * y], t: -90 + deg };
  };
  const legs = { lR: foot(0, 6, 8, [0.2, 1, 0]), f: 5 };
  return {
    cam: [30, 12],
    hi: ['upperBack', 'lats', 'biceps'],
    frames: there({ ...body(8), ...legs, aR: ik(-102, 75, 24) }, { ...body(26), ...legs, look: 8, aR: ik(-102, 75, 24, [0.5, -1, 0.55]) }),
    eq: () => [rod([-102, 75, -58], [-102, 75, 58], 1.7), both((k) => [rod([-102, 0, k * 50], [-102, 110, k * 50], 2.4, 'eq', -60), rod([-122, 1.5, k * 50], [-82, 1.5, k * 50], 2.2, 'eq', -60)])],
  };
})();
export const BACK_EXT = { hip: [0, 65] as [number, number], lR: fk(dir(225)), f: 135 };
export const CROSS_R = ck(-7, 11, -8, [-1, 0.6, 0.2]);
export const CROSS_L = ck(-13, 16.5, -6, [-1, 0.6, 0.2]);
export const backExtension: Anim = {
  cam: [-28, 12],
  hi: ['lowerBack', 'glutes', 'hamstrings'],
  frames: there({ ...BACK_EXT, t: 118, aR: CROSS_R, aL: CROSS_L }, { ...BACK_EXT, t: 45, aR: CROSS_R, aL: CROSS_L }, 1.2, 0.4, 1.3),
  eq: (s) => [
    pad(at(s.hip, [dir(225), 14], [dir(135), 7.8]), dir(225), dir(-45), 24, 30, 6, 0),
    rod([2, 46, 0], [2, 2, 0], 2.6, 'eq', -60),
    rod([-66, 2, 0], [22, 2, 0], 2.6, 'eq', -60),
    roller(at(mid(s.legR.c, s.legL.c), [dir(225), -8], [dir(-45), 8.5]), 18, 4),
    block(at(mid(s.heelR, s.toeL), [dir(225), 4]), dir(135), dir(45), [24, 3, 34]),
    rod([-62, 2, 0], [-44, 24, 0], 2.2, 'eq', -60),
  ],
};

/* ============================== BICEPS ============================== */

/** Upper arm stays at the side; only the elbow bends */
export const curl = (upper: V3, low: V3, high: V3, eq: (s: Skel) => Shapes, extra: Partial<Pose> = {}): Anim => ({
  cam: [48, 10],
  hi: ['biceps', 'forearms'],
  frames: there({ ...STAND, aR: fk(upper, low), ...extra }, { ...STAND, aR: fk(upper, high), ...extra }),
  eq,
});
export const curlDumbbell = curl(dir(177, 4), dir(158, 0), dir(44, 2), (s) => dumbbells(s, Z));
export const curlBarbell = curl(dir(177, 4), dir(157, 1), dir(44, 1), (s) => barbell(hands(s), 13));
export const LOW_PULLEY: V3 = [50, 7, 0];
export const curlCable = curl(dir(177, 4), dir(155, -3), dir(44, -3), (s) => [tower(56, 0, 150), pulley(LOW_PULLEY), cableBar(s, LOW_PULLEY, 9)]);
export const hammerCurl = curl(dir(177, 5), dir(168, 3), dir(44, 1), neutral);
export const hammerCurlRope = curl(dir(177, 3), dir(153, -14), dir(46, -14), (s) => [tower(56, 0, 150), pulley(LOW_PULLEY), rope(s, LOW_PULLEY, 14)]);

export const PREACH = { ...SIT, t: 9 };
export const preacher = (eq: (s: Skel) => Shapes): Anim => ({
  cam: [38, 14],
  hi: ['biceps', 'forearms'],
  frames: there({ ...PREACH, aR: fk(dir(132), dir(117)) }, { ...PREACH, aR: fk(dir(132), dir(2)) }, 0.9, 0.35, 1.2),
  eq: (s) => {
    const m = mid(mid(s.armR.a, s.armR.b), mid(s.armL.a, s.armL.b));
    return [seat(-2, SEAT), pad(at(m, [dir(132), 3], [dir(222), 3.8]), dir(132), dir(42), 32, 46, 6, 0), rod(at(m, [dir(132), 13], [dir(222), 9]), [24, 2, 0], 2.6, 'eq', -60), rod([-4, 1.5, 0], [34, 1.5, 0], 2.4, 'eq', -60), eq(s)];
  },
});
export const preacherBarbell = preacher((s) => ezBar(hands(s)));
export const preacherDumbbell = preacher((s) => dumbbells(s, Z));
export const curlMachine: Anim = {
  ...preacher((s) => {
    const p: V3 = [s.armR.b[0], s.armR.b[1], 0];
    return [both((k) => { const o = at(p, [Z, k * 27]); return [disc(o, Z, 5, 4), rod(o, [s.armR.c[0], s.armR.c[1], k * 27], 1.8), rod([23, 30, k * 27], o, 1.8, 'eq', -60)]; }), rod([23, 30, -27], [23, 30, 27], 1.8, 'eq', -60), rod([s.armR.c[0], s.armR.c[1], -27], [s.armR.c[0], s.armR.c[1], 27], 1.7)];
  }),
  hi: ['biceps'],
};
export const CONC = { hip: [0, 44] as [number, number], t: 36, lR: foot(33, 5, 28, [1, 0, 0.75]), to: 30, aL: ik(30, 53, 24, [0, 0.4, 1]) };
export const concentrationCurl: Anim = {
  cam: [58, 10],
  hi: ['biceps'],
  frames: there({ ...CONC, aR: fk([0.02, -0.99, -0.06], [0.12, -0.98, -0.12]) }, { ...CONC, aR: fk([0.02, -0.99, -0.06], [0.7, 0.66, -0.28]) }),
  eq: (s) => [bench(-24, 12, SEAT, 0, 44), dumbbell(s.armR.c, across(s.armR, Z))],
};

/* ============================== SHOULDERS ============================== */

export const press = (base: Omit<Pose, 'aR'>, low: IK, high: IK, eq: (s: Skel) => Shapes): Anim => ({
  cam: [58, 8], hi: ['delts', 'triceps'], frames: there({ ...base, aR: low }, { ...base, aR: high }), eq,
});
export const pressDumbbell = press(STAND, ik(13, 136, 35, [0.35, -1, 0.55]), reach(STAND, [4, 183, 21], [0.35, -1, 0.55]), (s) => dumbbells(s, Z));
export const pressBarbell = press(STAND, ik(19.5, 131, 25, [0.35, -1, 0.3]), reach(STAND, [4, 183, 25], [0.5, -1, 0.5]), (s) => barbell(hands(s), 13));
export const pressCable = press(STAND, ik(13, 136, 33, [0.35, -1, 0.5]), reach(STAND, [4, 183, 21], [0.35, -1, 0.55]), (s) => [PULLEYS(-14, 8, 62), stirrup(s.armR.c, [-14, 8, 59]), stirrup(s.armL.c, [-14, 8, -59])]);
export const pressMachine: Anim = {
  ...press({ ...SIT, t: -6 }, ik(12, 97, 32, [0.2, -1, 0.5]), reach({ ...SIT, t: -6 }, [1, 147, 26], [0.35, -1, 0.55]), (s) => [
    seat(0, SEAT), backPad(s, 50), rod([-22, 0, 0], [-22, 110, 0], 2.8, 'eq', -60), rod([-22, 100, -40], [-22, 100, 40], 2.4, 'eq', -60),
    both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return lever([-22, 100, k * 40], h, Z, [h[0], h[1], k * 40]); }),
  ]),
};
export const arnold = (rot: number, aR: IK): Pose => ({ ...STAND, aR, p: { rot } });
export const arnoldPress: Anim = {
  cam: [62, 8],
  hi: ['delts', 'triceps'],
  frames: [
    F(arnold(0, ik(21, 133, 11, [0.9, -1, 0.15])), 0.6, 0.25),
    F(arnold(110, ik(14, 139, 35, [0.4, -1, 0.6])), 0.65),
    F(arnold(180, reach(STAND, [4, 183, 21], [0.35, -1, 0.55])), 0.7, 0.3),
    F(arnold(110, ik(14, 139, 35, [0.4, -1, 0.6])), 0.6),
  ],
  eq: (s) => { const r = ((s.p.rot ?? 0) * Math.PI) / 180; return dumbbells(s, [Math.sin(r), 0, Math.cos(r)]); },
};

// Raised in the scapular plane (a little forward), elbows soft and leading the hands.
export const RAISE_LOW = fk([0.03, -1, 0.1], [0.18, -1, 0.02]);
export const lateralDumbbell: Anim = {
  cam: [62, 10],
  hi: ['delts'],
  frames: there({ ...STAND, aR: RAISE_LOW }, { ...STAND, aR: fk(flat(68, -3), flat(50, -8)) }),
  eq: (s) => dumbbells(s, [1, 0, -0.45]),
};
export const lateralMachine: Anim = {
  cam: [55, 12],
  hi: ['delts'],
  frames: there({ ...SIT, t: -3, aR: fk([0.05, -1, 0.14], [1, 0.05, 0]) }, { ...SIT, t: -3, aR: fk([0.12, -0.04, 1], [1, 0.05, 0]) }),
  eq: (s) => [
    seat(0, SEAT), backPad(s, 46), rod([-20, 0, 0], [-20, 104, 0], 2.8, 'eq', -60), rod([-20, 92, -27], [-20, 92, 27], 2.4, 'eq', -60),
    both((k) => {
      const a = k > 0 ? s.armR : s.armL;
      const d = unit(sub(a.b, a.a));
      const n = unit(cross(X, d)).map((v) => v * k) as V3;
      const c = at(mid(a.a, a.b), [d, 5], [n, 3.8]);
      return [block(at(c, [n, 2.5]), d, n, [19, 5, 11], 'eq2', 0), rod([-20, 92, k * 27], at(c, [n, 5], [X, -7]), 1.8), lever(at(c, [n, 5], [X, 4]), a.c, d)];
    }),
  ],
};
export const RAISE_STAND = { ...STAND, hip: [1, 79.6] as [number, number], lR: foot(0, 5, 13) };
export const frontRaise = (z: number, eq: (s: Skel) => Shapes, cam: [number, number] = [42, 10]): Anim => ({
  cam, hi: ['delts'], frames: there(aim(RAISE_STAND, [15, 74, z]), aim(RAISE_STAND, [58, 138, z])), eq,
});
export const frontRaisePlate = frontRaise(12.5, (s) => plate(hands(s), unit([1, 0.12, 0]), 12));
export const frontRaiseDumbbell = frontRaise(16, (s) => dumbbells(s, Z));
export const frontRaiseCable = frontRaise(12, (s) => [tower(-56, 0, 150), pulley([-50, 7, 0]), cableBar(s, [-50, 7, 0], 8)]);

export const roll = (sh: number, sx: number, aR: FK) => L({ ...STAND, sh, sx, aR }, 0.5);
export const loose = fk(dir(178, 4), dir(172, 3));
export const shoulderRolls: Anim = { cam: [45, 10], hi: ['traps', 'delts'], frames: [roll(-1.5, 0.5, loose), roll(1.5, 4, loose), roll(5.5, 0.5, loose), roll(1.5, -4, loose)] };
export const circle = (deg: number) => fk([0.28 * Math.cos((deg * Math.PI) / 180), 0.28 * Math.sin((deg * Math.PI) / 180), 1]);
export const armCircles: Anim = { cam: [55, 12], hi: ['delts'], frames: [0, 60, 120, 180, 240, 300].map((d) => L({ ...STAND, aR: circle(d) }, 0.22)) };

export const FACE: V3 = [80, 152, 0];
export const facePull: Anim = {
  cam: [-52, 12],
  hi: ['delts', 'upperBack', 'traps'],
  frames: there({ ...STAGGER, t: -3, sx: 2, aR: ik(54, 137, 6, [0, -0.2, 1]) }, { ...STAGGER, t: -4, aR: ik(13, 146, 27, [-0.75, 0.05, 1]) }),
  eq: (s) => [tower(86, 0), pulley(FACE), rope(s, FACE, 31)],
};
export const uprightRow: Anim = {
  cam: [55, 8],
  hi: ['delts', 'traps'],
  frames: there(aim({ ...STAND }, [13.5, 72, 24]), { ...STAND, sh: 1, aR: ik(14, 105, 25, [0.05, 0.75, 1]) }),
  eq: (s) => barbell(hands(s), 11),
};
export const EXT = { hip: [1, 79.7] as [number, number], t: 0, lR: foot(0, 5, 11) };
export const externalRotation: Anim = {
  cam: [62, 14],
  hi: ['delts'],
  frames: there({ ...EXT, aR: fk([0.05, -1, 0.05], [0.72, 0, -0.7]), aL: ik(4, 82, 15, [-0.3, 0, 1]) }, { ...EXT, aR: fk([0.05, -1, 0.05], [0.68, 0, 0.73]), aL: ik(4, 82, 15, [-0.3, 0, 1]) }),
  eq: (s) => [tower(24, -76, 150), pulley([24, 98, -73]), stirrup(s.armR.c, [24, 98, -73], Y), rod(at(mid(s.armR.a, s.armR.b), [Z, -3.5], [Y, -14]), at(mid(s.armR.a, s.armR.b), [Z, -3.5], [Y, 0]), 2.2, 'eq2')],
};

/* ============================== CHEST ============================== */

/** Hands under the lower chest, elbows about 45° from the ribs */
export const PU_POLE: V3 = [-1, 0.35, 0.95];
export const pushup = (z: number, pole: V3, hi: Muscle[]): Anim => ({
  cam: [38, 14],
  hi,
  frames: [
    F({ ...line(0, 13.8, 21.6), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: TOES, look: -6, aR: ik(113, 3.5, z, pole) }, 1, 0.2),
    F({ ...line(0, 13.8, 1.8), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: TOES, look: -8, aR: ik(113, 3.5, z, pole) }, 0.9, 0.2),
  ],
});
export const pushUp = pushup(24, PU_POLE, ['chest', 'triceps', 'delts']);
export const pushUpDiamond = pushup(5, [-1, 0.35, 0.55], ['triceps', 'chest']);
export const knee = (deg: number): Pick<Pose, 'hip' | 't' | 'lR' | 'f'> => {
  const [x, y] = dir(90 - deg);
  return { hip: [38 * x, 6 + 38 * y], t: 90 - deg, lR: foot(-37, 6, 8, [0.3, -1, 0]), f: 270 };
};
export const pushUpKnee: Anim = {
  ...pushUp,
  frames: [F({ ...knee(37.5), look: -6, aR: ik(77, 3.5, 24, PU_POLE) }, 1, 0.2), F({ ...knee(7.5), look: -8, aR: ik(77, 3.5, 24, PU_POLE) }, 0.9, 0.2)],
  fix: onKnees(6),
};
export const pushUpIncline: Anim = {
  ...pushUp,
  frames: [
    F({ ...line(0, 13.8, 40), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: 142, look: -6, aR: ik(109, 39.5, 24, PU_POLE) }, 1, 0.2),
    F({ ...line(0, 13.8, 20), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: 160, look: -8, aR: ik(109, 39.5, 24, PU_POLE) }, 0.9, 0.2),
  ],
  eq: () => [block([113, SEAT - 3, 0], X, Y, [22, 6, 84]), both((k) => rod([113, 0, k * 32], [113, 30, k * 32], 2, 'eq', -65))],
};
export const pushUpDecline: Anim = {
  ...pushUp,
  frames: [
    F({ ...line(0, 49, 4.5), lR: foot(0, 49, 8, [0.2, -1, 0]), f: TOES, look: -6, aR: ik(115, 3.5, 24, PU_POLE) }, 1, 0.2),
    F({ ...line(0, 49, -14), lR: foot(0, 49, 8, [0.2, -1, 0]), f: TOES, look: -10, aR: ik(115, 3.5, 24, PU_POLE) }, 0.9, 0.2),
  ],
  eq: () => [block([2, SEAT - 3, 0], X, Y, [24, 6, 70]), both((k) => rod([2, 0, k * 28], [2, 30, k * 28], 2, 'eq', -65))],
};

export const chestPress: Anim = {
  cam: [40, 12],
  hi: ['chest', 'triceps', 'delts'],
  frames: there({ ...SIT, t: -8, aR: ik(10, 78, 30, [-1, -0.25, 0.9]), p: { w: 0 } }, { ...SIT, t: -8, aR: reach({ ...SIT, t: -8 }, [47, 82, 24], [-0.6, -0.4, 1], 14), p: { w: 1 } }),
  eq: (s) => [
    seat(0, SEAT), backPad(s, 52), stack(-46, s.p.w), rod([-24, 0, 0], [-24, 140, 0], 2.8, 'eq', -60), rod([-24, 140, 0], [6, 140, 0], 2.4, 'eq', -60), rod([6, 140, -40], [6, 140, 40], 2.4, 'eq', -60),
    both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return lever([6, 140, k * 40], h, Z, [h[0], h[1], k * 40]); }),
  ],
};

/** Bar meets the lower chest; forearms stay vertical under it */
export const benchPress = (low: IK, high: V3, pole: V3, hi: Muscle[], eq: (s: Skel) => Shapes): Anim => ({
  cam: [42, 20], hi, frames: [F({ ...LIE, aR: reach(LIE, high, pole) }, 1.1, 0.25), F({ ...LIE, aR: low }, 0.9, 0.2)], eq: (s) => [FLAT_BENCH, eq(s)],
});
export const PRESS_POLE: V3 = [0.35, -1, 0.75];
export const benchBarbell = benchPress(ik(-33, 55, 26, PRESS_POLE), [-47, 98.5, 26], PRESS_POLE, ['chest', 'triceps', 'delts'], (s) => [rack(-64, 100), barbell(hands(s), 14)]);
export const benchDumbbell = benchPress(ik(-35, 57, 30, PRESS_POLE), [-47, 98.8, 17], PRESS_POLE, ['chest', 'triceps', 'delts'], (s) => dumbbells(s, Z));
export const closeGripBench = benchPress(ik(-31, 55.5, 17, [0.5, -1, 0.42]), [-46, 99, 17], [0.5, -1, 0.42], ['triceps', 'chest', 'delts'], (s) => [rack(-64, 100), barbell(hands(s), 14)]);

export const INC = { hip: [0, 44] as [number, number], t: -55, lR: foot(37, 5, 17) };
export const incRig = (s: Skel): Shapes => [seat(2, SEAT, 26), pad(at(s.hip, [s.pelvis.U, 34], [s.pelvis.D, -7.7]), s.pelvis.U, s.pelvis.D, 62, 24, 6), rod(at(s.hip, [s.pelvis.U, 40], [s.pelvis.D, -15]), [-34, 0, 0], 2.4, 'eq', -60), rod([-44, 1.5, 0], [8, 1.5, 0], 2.4, 'eq', -60)];
export const incline = (low: IK, high: V3, eq: (s: Skel) => Shapes): Anim => ({ cam: [42, 14], hi: ['chest', 'delts', 'triceps'], frames: [F({ ...INC, aR: reach(INC, high, [0.3, -1, 0.7]) }, 1.1, 0.25), F({ ...INC, aR: low }, 0.9, 0.2)], eq: (s) => [incRig(s), eq(s)] });
export const inclinePress = incline(ik(-25, 81, 27, [0.3, -1, 0.7]), [-36, 126, 26], (s) => [rack(-60, 128), barbell(hands(s), 14)]);
export const inclineDumbbell = incline(ik(-26, 82, 31, [0.3, -1, 0.7]), [-36, 126.6, 17], (s) => dumbbells(s, Z));
export const inclineMachine = incline(ik(-23, 82, 29, [0.3, -1, 0.7]), [-22, 121, 24], (s) => [
  rod([26, 0, -42], [26, 60, -42], 2.4, 'eq', -60), rod([26, 0, 42], [26, 60, 42], 2.4, 'eq', -60),
  both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return lever([26, 60, k * 42], h, Z, [h[0], h[1], k * 42]); }),
]);
export const DEC = { hip: [0, 60] as [number, number], t: -105, look: 6, lR: fk(dir(75, 6), dir(176)), f: 72 };
export const decRig = (s: Skel): Shapes => {
  const u = dir(75);
  const n = dir(-15);
  const c = at(s.hip, [n, -7.8], [u, -17]);
  return [pad(c, u, n, 92, 24, 6), rod(at(c, [u, 38], [n, -6]), [28, 0, 0], 2.4, 'eq', -60), rod(at(c, [u, -34], [n, -6]), [-46, 0, 0], 2.4, 'eq', -60), roller(at(mid(s.legR.c, s.legL.c), [X, 8.5], [Y, 5]), 20, 4), rod(at(mid(s.legR.c, s.legL.c), [X, 8.5], [Y, 5]), at(c, [u, 45], [n, -3]), 1.8)];
};
export const decline = (low: IK, high: V3, eq: (s: Skel) => Shapes): Anim => ({ cam: [42, 18], hi: ['chest', 'triceps'], frames: [F({ ...DEC, aR: reach(DEC, high, [0.35, -1, 0.7]) }, 1.1, 0.25), F({ ...DEC, aR: low }, 0.9, 0.2)], eq: (s) => [decRig(s), eq(s)] });
export const declinePress = decline(ik(-28, 64, 26, [0.35, -1, 0.7]), [-42, 102.5, 26], (s) => [rack(-66, 104), barbell(hands(s), 14)]);
export const declineDumbbell = decline(ik(-29, 65, 30, [0.35, -1, 0.7]), [-42, 102.8, 17], (s) => dumbbells(s, Z));
export const declineMachine = decline(ik(-27, 65, 29, [0.35, -1, 0.7]), [-36, 101, 24], (s) => [
  rod([-78, 0, -42], [-78, 70, -42], 2.4, 'eq', -60), rod([-78, 0, 42], [-78, 70, 42], 2.4, 'eq', -60),
  both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return lever([-78, 70, k * 42], h, Z, [h[0], h[1], k * 42]); }),
]);

export const pecFly: Anim = {
  cam: [55, 14],
  hi: ['chest'],
  frames: there({ ...SIT, t: -5, aR: fk(flat(84, -5), flat(62, -5)) }, { ...SIT, t: -5, aR: fk(flat(2, -5), flat(-20, -5)) }),
  eq: (s) => [seat(0, SEAT), backPad(s, 50), rod([-22, 0, 0], [-22, 128, 0], 2.8, 'eq', -60), rod([-22, 128, 0], [s.sc[0], 128, 0], 2.4), rod([s.sc[0], 128, -14], [s.sc[0], 128, 14], 2.4), flyArms(s, 128)],
};
export const dumbbellFly: Anim = {
  cam: [48, 22],
  hi: ['chest'],
  frames: [F({ ...LIE, aR: fk([0.08, 1, 0.2], [0.04, 1, -0.24]) }, 1.2, 0.2), F({ ...LIE, aR: fk([0.22, -0.02, 1], [0.14, 0.4, 0.9]) }, 1.1, 0.2)],
  eq: (s) => [FLAT_BENCH, dumbbells(s, X)],
};
export const cableCrossover: Anim = {
  cam: [55, 10],
  hi: ['chest'],
  frames: there({ ...STAGGER, t: 14, aR: fk([0.3, -0.12, 1], [0.6, 0.05, 0.85]) }, { ...STAGGER, t: 14, aR: fk([0.62, -0.72, -0.08], [0.75, -0.52, -0.42]) }),
  eq: (s) => [PULLEYS(-14, 178), stirrup(s.armR.c, [-14, 178, 73], across(s.armR, Y)), stirrup(s.armL.c, [-14, 178, -73], across(s.armL, Y))],
};
export const pullover: Anim = {
  cam: [35, 16],
  hi: ['chest', 'lats'],
  frames: [F(arc({ ...LIE, aR: ik(-46, 96, 4, [0.3, 0, 1]) }), 1.2, 0.2), F(arc({ ...LIE, aR: ik(-99, 52, 4, [0, 0.3, 1]) }), 1.2, 0.3)],
  eq: (s) => { const d = armLine(s); return [FLAT_BENCH, dumbbell(at(hands(s), [d, 5]), d, 6.5, 8)]; },
};

/* ============================== TRICEPS ============================== */

export const tricepExtBoth: Anim = {
  cam: [32, 10],
  hi: ['triceps'],
  frames: there({ ...STAND, aR: fk([0.1, 0.98, -0.1], [-0.77, -0.56, -0.3]) }, { ...STAND, aR: fk([0.04, 0.99, -0.14], [-0.02, 0.96, -0.28]) }, 0.9, 0.35, 1.1),
  eq: hangingDb,
};
export const ON_HIP = ik(3, 83, 16, [-0.3, 0, 1]);
export const tricepExtSingle: Anim = {
  ...tricepExtBoth,
  cam: [48, 10],
  frames: there({ ...STAND, aL: ON_HIP, aR: fk([0.08, 0.99, 0.02], [-0.72, -0.6, -0.34]) }, { ...STAND, aL: ON_HIP, aR: fk([0.03, 0.99, -0.02], [-0.03, 0.99, -0.05]) }, 0.9, 0.35, 1.1),
  eq: (s) => dumbbell(s.armR.c, across(s.armR, [0.3, 0, 1])),
};
export const OVER = { ...STAGGER, t: 20, look: -8 };
export const tricepExtCable: Anim = {
  cam: [28, 10],
  hi: ['triceps'],
  frames: there({ ...OVER, aR: fk(dir(32, -3), dir(272, -16)) }, { ...OVER, aR: fk(dir(34, -3), dir(42, -8)) }),
  eq: (s) => [tower(-78, 0), pulley([-72, 150, 0]), rope(s, [-72, 150, 0], 16)],
};

export const DIP_Y = 103;
export const dip = (legs: FK, f: number): Frame[] => [
  F({ hip: [-4.7, 110.8], t: 9, lR: legs, f, aR: ik(3, DIP_Y, 22, [-1, 0.1, 0.25]) }, 1, 0.25),
  F({ hip: [-5, 91.5], t: 26, look: -8, lR: legs, f, aR: ik(3, DIP_Y, 22, [-1, 0.3, 0.25]) }, 0.95, 0.2),
];
export const dipBars: Shapes = both((k) => [rod([-34, DIP_Y - 4, k * 22], [36, DIP_Y - 4, k * 22], 1.8), rod([-30, 0, k * 22], [-30, DIP_Y - 4, k * 22], 2.2, 'eq', -60), rod([32, 0, k * 22], [32, DIP_Y - 4, k * 22], 2.2, 'eq', -60)]);
export const dips: Anim = { cam: [35, 10], hi: ['triceps', 'chest', 'delts'], frames: dip(fk(dir(186), dir(262)), 230), eq: () => dipBars };
export const dipsAssisted: Anim = {
  ...dips,
  frames: dip(fk(dir(182), dir(270)), 270),
  eq: (s) => { const m = mid(s.legR.b, s.legL.b); return [dipBars, block([m[0] - 14, m[1] - 8, 0], X, Y, [42, 6, 32], 'eq2', 0), rod([m[0] - 36, m[1] - 8, 0], [m[0] - 36, 0, 0], 2.4)]; },
};
export const benchDips: Anim = {
  cam: [35, 12],
  hi: ['triceps', 'delts'],
  frames: [
    F({ hip: [3, 47], t: -6, lR: foot(56, 6, 9, [0.2, 1, 0]), f: 55, aR: ik(-10, 39.5, 19, [-1, 0, 0.1]) }, 1, 0.25),
    F({ hip: [6, 30], t: -4, lR: foot(56, 6, 9, [0.2, 1, 0]), f: 55, aR: ik(-10, 39.5, 19, [-1, 0.1, 0.1]) }, 0.95, 0.2),
  ],
  eq: () => [block([-18, SEAT - 3, 0], X, Y, [22, 6, 84]), both((k) => rod([-18, 0, k * 32], [-18, 30, k * 32], 2, 'eq', -65))],
};

export const PD_ELBOW = dir(172, 2);
export const pushdown = (z: number, zEnd: number, eq: (s: Skel) => Shapes, aL?: IK): Anim => ({
  cam: [35, 10],
  hi: ['triceps'],
  frames: there({ ...STAND, t: 7, aL, aR: fk(PD_ELBOW, dir(72, z)) }, { ...STAND, t: 7, aL, aR: fk(PD_ELBOW, dir(166, zEnd)) }, 0.8, 0.35, 0.9),
  eq: (s) => [tower(58, 0), pulley([48, 186, 0]), rod([48, 190, 0], [58, 190, 0], 2), eq(s)],
});
export const HIGH: V3 = [48, 184, 0];
export const pushDown = pushdown(-10, -10, (s) => cableBar(s, HIGH, 6));
export const pushDownRope = pushdown(-20, -3, (s) => rope(s, HIGH, 20));
export const pushDownSingle = pushdown(-14, -8, (s) => stirrup(s.armR.c, HIGH), ON_HIP);

export const skullCrusher: Anim = {
  cam: [35, 16],
  hi: ['triceps'],
  frames: [F({ ...LIE, aR: fk(dir(-10, -1), dir(-7, -3)) }, 1.1, 0.25), F({ ...LIE, aR: fk(dir(-12, -1), dir(-134, -3)) }, 0.9, 0.2)],
  eq: (s) => [FLAT_BENCH, ezBar(hands(s))],
};
export const KICK = { ...HINGE, lL: foot(8, 5, 9), aL: ik(14, 50, 11, [-1, 0.2, 0.5]) };
export const kickback: Anim = {
  cam: [28, 12],
  hi: ['triceps'],
  frames: there({ ...KICK, aR: fk(dir(-108, 3), dir(172)) }, { ...KICK, aR: fk(dir(-108, 3), dir(-112)) }, 0.8, 0.45, 0.9),
  eq: (s) => dumbbell(s.armR.c, hammer(s.armR)),
};

/* ============================== LEGS ============================== */

/** Feet a little wider than the hips, knees over the toes */
export const SQ_FOOT = foot(0, 5, 14, [1, 0, 0.42]);
export const SQ = { lR: SQ_FOOT, to: 18 };
export const squat: Anim = {
  cam: [42, 10],
  hi: ['quads', 'glutes'],
  frames: [F({ hip: [2, 79.5], t: 2, ...SQ, aR: fk(dir(150, 4), dir(120, -12)) }, 1.1, 0.2), F({ hip: [-19, 35], t: 36, look: -14, ...SQ, aR: fk(dir(88, 2), dir(86, -14)) }, 1, 0.2)],
};
export const BACK_GRIP = ck(-2, -8.5, 34, [-1, -0.35, 0.1]);
export const backBar = (s: Skel): V3 => at(s.sc, [s.chest.D, -8.9], [s.chest.U, -0.5]);
export const squatBarbell: Anim = {
  ...squat,
  frames: [F({ hip: [3, 79.5], t: 11, ...SQ, aR: BACK_GRIP }, 1.2, 0.25), F({ hip: [-18, 36], t: 39, look: -14, ...SQ, aR: BACK_GRIP }, 1, 0.2)],
  eq: (s) => barbell(backBar(s), 15),
};
export const squatSmith: Anim = {
  ...squatBarbell,
  frames: [F({ hip: [3.4, 79.5], t: 11, ...SQ, aR: BACK_GRIP }, 1.2, 0.25), F({ hip: [-18, 36], t: 39, look: -14, ...SQ, aR: BACK_GRIP }, 1, 0.2)],
  eq: (s) => {
    const b = backBar(s);
    return [barbell([4, b[1], 0], 15, Z, 70), both((k) => [rod([4, 0, k * 42], [4, 190, k * 42], 1.6, 'eq', -60), rod([-22, 1.5, k * 42], [26, 1.5, k * 42], 2.2, 'eq', -60)]), rod([4, 190, -42], [4, 190, 42], 2, 'eq', -60)];
  },
};
export const GOB = ck(-10, 15.5, 5, [-1, 0.25, 0.25]);
export const goblet = (eq: (s: Skel) => Shapes): Anim => ({ ...squat, frames: [F({ hip: [0, 79.5], t: 2, ...SQ, aR: GOB }, 1.1, 0.2), F({ hip: [-15, 34.5], t: 22, look: -6, ...SQ, aR: GOB }, 1, 0.2)], eq });
export const squatGobletDb = goblet(hangingDb);
export const squatGobletKb = goblet((s) => kettlebell(at(hands(s), [X, 1]), [0.12, -1, 0]));
export const RACKED = ck(7, 11.5, 26.5, [-0.7, 1, 0.1]);
export const squatFront: Anim = {
  ...squat,
  frames: [F({ hip: [0, 79.5], t: 3, ...SQ, aR: RACKED }, 1.2, 0.25), F({ hip: [-15, 34.5], t: 24, look: -8, ...SQ, aR: RACKED }, 1, 0.2)],
  eq: (s) => barbell(at(s.sc, [s.chest.U, 4.5], [s.chest.D, 8.5]), 15),
};
export const squatBox: Anim = {
  ...squat,
  frames: [F({ hip: [2, 79.5], t: 2, ...SQ, aR: fk(dir(150, 4), dir(120, -12)) }, 1.2, 0.2), F({ hip: [-27, 46], t: 36, look: -12, ...SQ, aR: fk(dir(88, 2), dir(86, -14)) }, 1, 0.45)],
  eq: () => [block([-34, SEAT - 3.5, 0], X, Y, [34, 7, 40]), both((k) => [rod([-46, 0, k * 15], [-46, 30, k * 15], 1.8, 'eq', -65), rod([-22, 0, k * 15], [-22, 30, k * 15], 1.8, 'eq', -65)])],
};

/* lunges: both knees near 90°, front shin upright, trunk tall */
export const deep = (x: number): Pose => ({ hip: [x, 45.5], t: 4, aR: HANG, lR: foot(x + 34, 5, 9), lL: foot(x - 42, 14.5, 9, [0.3, -1, 0]), f: 90, fL: 158 });
export const swap = (p: Pose): Pose => ({ ...p, lR: p.lL!, lL: p.lR, f: p.fL, fL: p.f, aR: p.aL ?? p.aR, aL: p.aL ? p.aR : undefined });
export const lungeUp: Pose = { hip: [1, 79.9], t: 0, aR: HANG, lR: foot(0, 5, 9), lL: foot(0, 5, 9), f: 90, fL: 90 };
/** the back foot stays planted on its toes while the front foot steps out */
export const fwdMid: Pose = { hip: [18, 74], t: 3, aR: HANG, lR: foot(44, 15, 9), lL: foot(5, 9, 9), f: 80, fL: 118 };
export const fwdDeep = deep(50.6);
export const revMid: Pose = { hip: [-6, 75], t: 5, aR: HANG, lR: foot(0, 5, 9), lL: foot(-40, 18, 9), f: 90, fL: 140 };
export const revDeep = deep(-34);
export const lunge = (m: Pose, d: Pose, eq?: Anim['eq']): Anim => ({
  cam: [30, 10],
  hi: ['quads', 'glutes', 'hamstrings'],
  frames: [F(lungeUp, 0.45, 0.2), F(m, 0.5), F(d, 0.5, 0.25), F(m, 0.45), F(lungeUp, 0.45, 0.2), F(swap(m), 0.5), F(swap(d), 0.5, 0.25), F(swap(m), 0.45)],
  eq,
});
export const lungeForward = lunge(fwdMid, fwdDeep);
export const lungeDumbbell = lunge(fwdMid, fwdDeep, (s) => dumbbells(s, X));
export const lungeReverse = lunge(revMid, revDeep);
export const splitSquat: Anim = { ...lungeForward, frames: [F({ ...deep(0), hip: [-2, 71], t: 2 }, 1.1, 0.2), F(deep(0), 1, 0.25)] };
export const walkMid: Pose = { hip: [0, 78], t: 3, aR: HANG, lR: foot(-2, 5, 9), lL: foot(2, 26, 9), f: 90, fL: 110 };
export const lungeWalking: Anim = { ...lungeForward, frames: [F(deep(0), 0.6, 0.2), F(walkMid, 0.6, 0.05), F(swap(deep(0)), 0.6, 0.2), F(swap(walkMid), 0.6, 0.05)] };

export const PRESS_DIR: V3 = unit([1, 1, 0]);
export const PLATE_UP: V3 = unit([-1, 1, 0]);
export const LP = { hip: [0, 32] as [number, number], t: -42, f: -45, aR: ik(2, 30, 21, [-1, 0.2, 0.4]) };
export const legPress: Anim = {
  cam: [32, 14],
  hi: ['quads', 'glutes'],
  frames: [F({ ...LP, lR: foot(50.5, 85.5, 13, [-1, 1, 0.3]) }, 1.1, 0.25), F({ ...LP, lR: foot(33, 68, 13, [-1, 1, 0.3]) }, 1, 0.2)],
  eq: (s) => {
    const c = at(mid(s.legR.c, s.legL.c), [PRESS_DIR, 6.8], [PLATE_UP, 4]);
    return [
      pad(at(s.hip, [s.pelvis.U, 25], [s.pelvis.D, -7.8]), s.pelvis.U, s.pelvis.D, 58, 26, 6),
      pad([5, 24, 0], X, Y, 22, 26, 6),
      both((k) => [rod([4, 6, k * 31], [96, 98, k * 31], 2.4, 'eq', -60), rod([96, 0, k * 31], [96, 98, k * 31], 2.2, 'eq', -60), rod([-46, 1.5, k * 31], [96, 1.5, k * 31], 2.2, 'eq', -60), rod([2, 30, k * 21 - 4], [2, 30, k * 21 + 4], 1.8), rod([2, 30, k * 21], [2, 20, k * 21], 1.6), disc(at(c, [PRESS_DIR, 9], [Z, k * 38]), Z, 14, 5, 'eq2')]),
      rod([-34, 38, 0], [-34, 1.5, 0], 2.4, 'eq', -60),
      block(c, PLATE_UP, PRESS_DIR, [38, 3.5, 50]),
      rod(at(c, [PRESS_DIR, 9], [Z, -44]), at(c, [PRESS_DIR, 9], [Z, 44]), 1.8),
    ];
  },
};

/** Roller resting on the shin or behind the ankle: k = 1 behind, -1 in front */
export const shinRoller = (s: Skel, k: 1 | -1, one = false): Shapes => {
  const m = (a: V3, b: V3) => (one ? a : mid(a, b));
  const kn = m(s.legR.b, s.legL.b);
  const an = m(s.legR.c, s.legL.c);
  const d = unit(sub([an[0], an[1], 0], [kn[0], kn[1], 0]));
  const n: V3 = [d[1] * k, -d[0] * k, 0];
  const r = at([an[0], an[1], one ? an[2] : 0], [n, 8.4], [d, -2]);
  const zs = one ? [an[2] + 9] : [22, -22];
  return [roller(r, one ? 8 : 20, 4.4), zs.map((z) => [rod([kn[0], kn[1], z], [r[0], r[1], z], 1.8), disc([kn[0], kn[1], z], Z, 4.5, 3)])];
};
export const LEG_SEAT = 42;
export const legCurl: Anim = {
  cam: [32, 12],
  hi: ['hamstrings'],
  frames: there({ hip: [0, 50], t: -12, aR: ik(8, 48, 20, [-1, 0.2, 0.4]), lR: fk(dir(91), dir(97)), f: 10 }, { hip: [0, 50], t: -12, aR: ik(8, 48, 20, [-1, 0.2, 0.4]), lR: fk(dir(91), dir(198)), f: 105 }),
  eq: (s) => [seat(6, LEG_SEAT, 42, 30), backPad(s, 50), shinRoller(s, 1), roller([28, 60, 0], 20, 4.4), both((k) => [rod([28, 60, k * 20], [20, 38, k * 20], 1.8), rod([8, 48, k * 20 - 4], [8, 48, k * 20 + 4], 1.8), rod([8, 48, k * 20], [8, 38, k * 15], 1.5)])],
};
export const legExtension: Anim = {
  cam: [32, 12],
  hi: ['quads'],
  frames: there({ hip: [0, 50], t: -8, aR: ik(6, 47, 20, [-1, 0.2, 0.4]), lR: fk(dir(91), dir(190)), f: 95 }, { hip: [0, 50], t: -8, aR: ik(6, 47, 20, [-1, 0.2, 0.4]), lR: fk(dir(91), dir(94)), f: 8 }),
  eq: (s) => [seat(6, LEG_SEAT, 44, 30), backPad(s, 50), shinRoller(s, -1), both((k) => [rod([6, 47, k * 20 - 4], [6, 47, k * 20 + 4], 1.8), rod([6, 47, k * 20], [6, 38, k * 15], 1.5)])],
};
export const PRONE = { hip: [0, 47] as [number, number], t: 88, look: -20, aR: ik(56, 26, 17, [0.2, 0.3, 1]) };
export const legCurlLying: Anim = {
  cam: [-22, 16],
  hi: ['hamstrings'],
  frames: there({ ...PRONE, lR: fk(dir(269), dir(265)), f: 180 }, { ...PRONE, lR: fk(dir(269), dir(369)), f: 280 }),
  eq: (s) => [pad([18, 39, 0], X, Y, 100, 26, 6), rod([-16, 0, 0], [-16, 33, 0], 2.6, 'eq', -65), rod([52, 0, 0], [52, 33, 0], 2.6, 'eq', -65), rod([-34, 1.5, 0], [64, 1.5, 0], 2.4, 'eq', -65), both((k) => [rod([50, 26, k * 17], [62, 26, k * 17], 1.8), rod([52, 26, k * 17], [52, 33, k * 10], 1.6)]), shinRoller(s, 1)],
};
export const ONE_LEG = { hip: [0, 80.5] as [number, number], t: 14, lL: foot(0, 5.6, 9), fL: 90, aR: ik(42, 102, 15, [-0.3, -1, 0.4]) };
export const legCurlStanding: Anim = {
  cam: [25, 12],
  hi: ['hamstrings'],
  frames: there({ ...ONE_LEG, lR: fk(dir(180), dir(186)), f: 95 }, { ...ONE_LEG, lR: fk(dir(180), dir(285)), f: 195 }),
  eq: (s) => [rod([46, 0, 0], [46, 104, 0], 2.8, 'eq', -60), rod([42, 102, -20], [42, 102, 20], 1.8), rod([42, 102, 0], [46, 102, 0], 2), pad([6.5, 50, 0], Y, [-1, 0, 0], 20, 34, 6, 0), rod([12, 50, 0], [46, 50, 0], 2, 'eq', -60), pad([14.5, 106, 0], dir(14), dir(-76), 22, 26, 6, 0), rod([20, 102, 0], [46, 96, 0], 2, 'eq', -60), rod([0, 1.5, 0], [60, 1.5, 0], 2.4, 'eq', -60), shinRoller(s, 1, true)],
};

export const hipMachine = (outer: boolean): Anim => {
  const base = { hip: [0, 44] as [number, number], t: -8, aR: ik(-6, 49, 20, [-1, 0.2, 0.4]) };
  const narrow: Pose = { ...base, lR: fk(flat(6, 0), [0.05, -1, 0.02]) };
  const wide: Pose = { ...base, lR: fk(flat(42, 0), [0.05, -1, 0.02]) };
  return {
    cam: [58, 18],
    hi: outer ? ['abductors', 'glutes'] : ['adductors'],
    frames: outer ? there(narrow, wide) : there(wide, narrow),
    eq: (s) => [
      seat(0, SEAT, 26, 26), backPad(s, 52), rod([-20, 0, 0], [-20, 98, 0], 2.6, 'eq', -60),
      both((k) => {
        const g = k > 0 ? s.legR : s.legL;
        const d = unit(sub(g.b, g.a));
        const n = unit(cross(Y, d));
        const out: V3 = [n[0] * -k, 0, n[2] * -k];
        const side = outer ? 1 : -1;
        const flip: V3 = dotZ(out) * k > 0 ? out : [-out[0], 0, -out[2]];
        const c = at(g.b, [d, -7], [flip, side * 8]);
        return [block(c, d, Y, [16, 13, 5], 'eq2', 0), rod(at(c, [Y, -6]), [6, 20, k * 5], 1.8, 'eq', -20), block(at(mid(k > 0 ? s.heelR : s.heelL, k > 0 ? s.toeR : s.toeL), [Y, -3.2]), X, Y, [15, 1.6, 9]), rod([-11, 49, k * 20], [-1, 49, k * 20], 1.8), rod([-6, 49, k * 20], [-6, 32, k * 12], 1.5)];
      }),
    ],
  };
};
export const dotZ = (v: V3) => v[2];
export const hipAdductor = hipMachine(false);
export const hipAbductor = hipMachine(true);

/** Ankle position when the foot tips over a fixed ball of the foot */
export const tiptoe = (bx: number, floor: number, z: number, f: number, pole?: V3): IK => {
  const p = at([bx, floor + 2.5, 0], [dir(f + 90), -2.5], [dir(f), -10]);
  return foot(p[0], p[1], z, pole);
};
export const calf = (floor: number, low: number, high: number, extra: (rise: number) => Partial<Pose>): Frame[] => {
  const at0 = (f: number): Pose => {
    const a = tiptoe(10, floor, 8, f);
    const base = { hip: [a.p[0] + 1, a.p[1] + 74.6] as [number, number], t: 0, lR: a, f, aR: HANG };
    return { ...base, ...extra(a.p[1]) };
  };
  return there(at0(low), at0(high), 0.8, 0.6, 1);
};
export const calfRaise: Anim = { cam: [28, 8], hi: ['calves'], frames: calf(0, 90, 138, () => ({})) };
export const calfRaiseMachine: Anim = {
  ...calfRaise,
  cam: [35, 10],
  frames: calf(14, 72, 136, () => ({ aR: ck(-3, 19.5, 15.5, [-1, 0.3, 0.2]) })),
  eq: (s) => [boxStep(4, 34, 14, 50), both((k) => {
    const p = at(k > 0 ? s.armR.a : s.armL.a, [Y, 7.6], [Z, -2 * k]);
    return [block(p, X, Y, [19, 5, 9], 'eq2', 0), rod(at(p, [X, 9]), [46, p[1], k * 14.5], 1.8), rod([s.armR.c[0], s.armR.c[1], k * 15 - 4 * k], [s.armR.c[0], s.armR.c[1], k * 15 + 4 * k], 1.6), rod([s.armR.c[0], s.armR.c[1], k * 15], [s.armR.c[0], p[1], k * 14.5], 1.4), rod([46, 0, k * 14.5], [46, 170, k * 14.5], 2, 'eq', -60)];
  })],
};
export const calfRaiseSingle: Anim = {
  ...calfRaise,
  frames: calf(14, 72, 136, (y) => ({ aL: ik(33, 104 + (y - 14) * 0.2, 16, [-1, -0.4, 0.3]), lL: fk(dir(172), dir(236)), fL: 160 })),
  eq: (s) => [boxStep(4, 34, 14, 50), rod([33, 0, -34], [33, 106, -34], 2.2, 'eq', -60), rod([33, 106, -34], [33, 106, -8], 2, 'eq', -60), dumbbell(s.armR.c, across(s.armR, X))],
};
export const seatedCalf = (f: number): Pose => {
  const a = tiptoe(46, 14, 10, f);
  return { hip: [0, 52], t: 2, lR: a, f, aR: ik(13, 61.5, 13, [-1, -0.3, 0.6]) };
};
export const calfRaiseSeated: Anim = {
  cam: [32, 12],
  hi: ['calves'],
  frames: there(seatedCalf(74), seatedCalf(134), 0.8, 0.6, 1),
  eq: (s) => {
    const k = mid(s.legR.b, s.legL.b);
    const c: V3 = [k[0] - 9, k[1] + 8.6, 0];
    return [seat(-2, 44, 26, 26), boxStep(40, 64, 14, 46), block(c, X, Y, [16, 7, 42], 'eq2', 0), rod(at(c, [X, 4]), [76, 60, 0], 2.2), rod([76, 0, 0], [76, 60, 0], 2.6, 'eq', -60), rod([-10, 1.5, 0], [78, 1.5, 0], 2.4, 'eq', -65), both((q) => disc([64, 66, q * 8], Z, 11, 5, 'eq2'))];
  },
};

/* hips */
export const hipThrust: Anim = {
  cam: [35, 14],
  hi: ['glutes', 'hamstrings'],
  frames: there(
    { hip: [-4, 24], t: -60, look: 14, lR: foot(37, 5, 12, [0.6, 1, 0.1]), aR: ik(2, 34, 22, [-0.5, 0, 1]) },
    { hip: [0, 43.5], t: -90, look: 28, lR: foot(37, 5, 12, [0.6, 1, 0.1]), aR: ik(0, 54.5, 22, [-0.5, 0.2, 1]) },
    0.9, 0.5, 1,
  ),
  eq: (s) => { const b = at(s.hip, [s.pelvis.D, 11.6]); return [block([-51, 33, 0], X, Y, [24, 6, 96]), both((k) => rod([-51, 0, k * 38], [-51, 30, k * 38], 2, 'eq', -65)), barbell(b, 17), roller(b, 13, 3.6)]; },
};
export const gluteBridge: Anim = {
  cam: [32, 14],
  hi: ['glutes', 'hamstrings'],
  frames: there(
    { hip: [0, 9.3], t: -90, look: 2, lR: foot(33, 5, 10, [0.4, 1, 0]), aR: ik(6, 3.6, 24, [0, 0.2, 1]) },
    { hip: [-3.8, 28.3], t: -113, look: 25, lR: foot(33, 5, 10, [0.4, 1, 0]), aR: ik(6, 3.6, 24, [0, 0.2, 1]) },
    0.9, 0.5, 1,
  ),
};
export const BSS = { lR: foot(26, 5, 9), lL: foot(-37, 42, 9, [0.25, -1, 0]), f: 90, fL: 262, aR: HANG };
export const bulgarianSplitSquat: Anim = {
  cam: [32, 12],
  hi: ['quads', 'glutes'],
  frames: [F({ hip: [8, 76], t: 6, ...BSS }, 1.1, 0.25), F({ hip: [-6, 47], t: 14, ...BSS }, 1, 0.2)],
  eq: (s) => [block([-51, SEAT - 3, 0], X, Y, [24, 6, 72]), both((k) => rod([-51, 0, k * 28], [-51, 30, k * 28], 2, 'eq', -65)), dumbbells(s, X)],
};
export const STEP = 32;
export const su = (hip: [number, number], t: number, lL: IK, fL: number, sw: number): Pose => ({ hip, t, lR: foot(20, STEP + 5, 9), lL, f: 90, fL, aR: fk(dir(180 + sw, 3), dir(150 + sw, 0)), aL: fk(dir(180 - sw, 3), dir(150 - sw, 0)) });
export const stepFrames: Frame[] = [
  F(su([-9, 77.5], 8, foot(-14, 5, 9), 90, 0), 0.55, 0.2),
  F(su([5, 89], 20, foot(-17, 19, 9), 135, 14), 0.45),
  F(su([16, 104], 8, foot(-2, 49, 9), 118, 20), 0.45),
  F(su([21, 111.3], 0, foot(20, STEP + 5, 9), 90, 0), 0.5, 0.35),
  F(su([16, 104], 8, foot(-2, 49, 9), 118, 8), 0.45),
  F(su([5, 89], 18, foot(-17, 19, 9), 125, 4), 0.55),
];
export const stepUp: Anim = { cam: [30, 10], hi: ['quads', 'glutes'], frames: stepFrames, eq: () => boxStep(8, 50, STEP, 54) };
export const stepUpDumbbell: Anim = { ...stepUp, frames: stepFrames.map((f) => ({ ...f, pose: { ...f.pose, aR: HANG, aL: undefined } })), eq: (s) => [boxStep(8, 50, STEP, 54), dumbbells(s, X)] };

/* ============================== CORE ============================== */

export const plankAt = (deg: number): Pose => ({ ...line(0, 13.8, deg), lR: foot(0, 13.8, 7, [0.2, -1, 0]), f: TOES, look: -4, aR: fk([0, -1, 0], [1, 0, -0.18]) });
export const plank: Anim = { cam: [35, 12], hi: ['core', 'glutes'], frames: [F(plankAt(8.9), 1.3, 0.8), F({ ...plankAt(8.9), curl: 2 }, 1.3, 0.8)] };
export const SIDE = 72.8;
export const sideDown: V3 = [0, -Math.cos((SIDE * Math.PI) / 180), -Math.sin((SIDE * Math.PI) / 180)];
export const sidePose = (aL: Pose['aL']): Pose => ({
  hip: [0, 34.2, 0], t: 0, side: SIDE,
  lR: fk(sideDown), lL: fk([0, sideDown[1] - 0.1, -sideDown[2]]), f: 90,
  aR: fk([0, -1, 0], [1, 0, 0.05]), aL,
});
export const sidePlank: Anim = {
  cam: [78, 10],
  hi: ['core', 'abductors'],
  frames: [F(sidePose(fk([0.26, -0.36, 0.9], [0.26, -0.36, 0.9])), 1.1, 0.7), F(sidePose(fk([0, 1, 0.02])), 1.1, 0.8)],
};
export const LEG_BAR = 197;
export const hang = (p: Partial<Pose>): Pose => ({ hip: [0, 90], t: 0, sh: 3, lR: fk(dir(180)), f: 150, aR: ik(0, LEG_BAR, 20, [-0.3, 0, 1]), ...p });
export const hangingLegRaise: Anim = {
  cam: [35, 8],
  hi: ['core'],
  frames: there(hang({}), hang({ hip: [6, 91], t: -20, curl: 16, lR: fk(dir(88), dir(91)), f: 60 }), 1.1, 0.4, 1.2),
  eq: () => chinBar(LEG_BAR),
};
export const hangingKneeRaise: Anim = {
  ...hangingLegRaise,
  frames: there(hang({}), hang({ hip: [6, 91], t: -20, curl: 16, lR: fk(dir(75), dir(170)), f: 100 }), 1, 0.4, 1.1),
};
export const CRUNCH_HANDS = ck(20, 14, 12, [-0.4, 1, 0.25]);
export const CR_PULLEY: V3 = [74, 186, 0];
export const cableCrunch: Anim = {
  cam: [25, 10],
  hi: ['core'],
  frames: there(
    { hip: [-7, 42.8], t: 8, lR: foot(-37, 5.4, 8, [0.3, -1, 0]), f: 270, aR: CRUNCH_HANDS },
    { hip: [-9, 42.4], t: 26, curl: 50, look: 12, lR: foot(-37, 5.4, 8, [0.3, -1, 0]), f: 270, aR: CRUNCH_HANDS },
    1, 0.4, 1.1,
  ),
  eq: (s) => [tower(84, 0), rod([74, 190, 0], [84, 190, 0], 2), pulley(CR_PULLEY), rope(s, CR_PULLEY, 18)],
};
export const TWIST = { hip: [0, 9.3] as [number, number], t: -38, curl: 8, lR: foot(42, 5.5, 9, [0.3, 1, 0]), f: 84, aR: ck(-15, 17, 11, [-1, 0.2, 0.6]) };
export const russianTwist: Anim = {
  cam: [58, 16],
  hi: ['core'],
  frames: [F({ ...TWIST, tw: 40 }, 0.95, 0.2), F({ ...TWIST, tw: -40 }, 0.95, 0.2)],
  eq: (s) => plate(hands(s), s.chest.D, 10.5),
};
export const BUG = { hip: [0, 9.3] as [number, number], t: -90, look: 3 };
export const UP = fk([0, 1, 0]);
export const OVERHEAD = fk([-1, 0.12, 0.05]);
export const TABLE = fk([0, 1, 0], [1, 0, 0]);
export const LONG = fk([1, 0.16, 0], [1, 0.1, 0]);
export const bug: Pose = { ...BUG, aR: UP, aL: UP, lR: TABLE, lL: TABLE, f: 0, fL: 0 };
export const deadBug: Anim = {
  cam: [35, 16],
  hi: ['core'],
  frames: [F(bug, 0.9, 0.15), F({ ...bug, aL: OVERHEAD, lR: LONG }, 0.9, 0.35), F(bug, 0.9, 0.15), F({ ...bug, aR: OVERHEAD, lL: LONG }, 0.9, 0.35)],
};
export const crunch: Anim = {
  cam: [30, 14],
  hi: ['core'],
  frames: there(
    { hip: [0, 9.3], t: -90, look: 6, lR: foot(33, 5, 9, [0.4, 1, 0]), aR: CROSS_R, aL: CROSS_L },
    { hip: [0, 9.3], t: -87, curl: 38, look: 12, lR: foot(33, 5, 9, [0.4, 1, 0]), aR: CROSS_R, aL: CROSS_L },
    0.9, 0.4, 1,
  ),
};
export const FOURS: Pose = { hip: [0, 43.5], t: 70, look: -10, lR: fk([0, -1, 0], [-1, 0, 0]), lL: fk([0, -1, 0], [-1, 0, 0]), f: 270, fL: 270, aR: ik(45, 3.5, 16, [-1, 0, 0.2]), aL: ik(45, 3.5, 16, [-1, 0, 0.2]) };
export const REACH = fk([0.97, 0.22, 0.05]);
export const KICKED = fk([-0.99, 0.02, 0], [-1, 0.04, 0]);
export const birdDog: Anim = {
  cam: [35, 14],
  hi: ['core', 'glutes', 'lowerBack'],
  frames: [F(FOURS, 1, 0.2), F({ ...FOURS, aR: REACH, lL: KICKED, fL: 195 }, 1, 0.6), F(FOURS, 1, 0.2), F({ ...FOURS, aL: REACH, lR: KICKED, f: 195 }, 1, 0.6)],
};
export const wheelPose = (hx: number, hy: number, t: number, hand: V3): Pose => {
  return { hip: [hx, hy], t, curl: 6, look: -4, lR: foot(-37, 5.4, 8, [0.3, -1, 0]), f: 270, aR: ik(...hand, [-0.5, 0, 1]) };
};
export const abWheel: Anim = {
  cam: [30, 12],
  hi: ['core', 'lats'],
  frames: there(wheelPose(5, 43, 62, [54, 9, 11]), wheelPose(25.5, 33.5, 82, [122, 9, 11]), 1.3, 0.3, 1.3),
  fix: onKnees(5.3),
  eq: (s) => { const h = hands(s); return [disc([h[0], 9, 0], Z, 9, 7), disc([h[0], 9, 0], Z, 4, 8, 'eq2'), rod([h[0], h[1], -16], [h[0], h[1], 16], 1.6)]; },
};
export const PALLOF = { hip: [0, 77] as [number, number], t: 5, lR: foot(0, 5, 14, [1, 0, 0.2]) };
export const pallofPress: Anim = {
  cam: [60, 14],
  hi: ['core'],
  frames: there({ ...PALLOF, aR: ik(19, 112, 4, [-0.4, -1, 0.8]) }, { ...PALLOF, aR: reach(PALLOF, [58, 114, 4], [-0.2, -1, 0.6], 12) }, 0.9, 0.7, 1),
  eq: (s) => [tower(16, -80, 150), pulley([16, 113, -77]), stirrup(hands(s), [16, 113, -77], Y)],
};

/* ============================== CARDIO ============================== */

/** One leg through a running stride; the other leg runs half a cycle later */
export const RUN: [number, number, number][] = [[17, 6, 84], [2, 5, 90], [-24, 12, 128], [-37, 36, 165], [-13, 41, 135], [17, 27, 92]];
export const HIPS = [78.5, 76.5, 79.5, 78.5, 76.5, 79.5];
export const DECK = 12;
export const arms = (ph: number): FK => { const a = 34 * Math.cos((ph * Math.PI) / 3); return fk(dir(180 + a, 6), dir(90 + a, -8)); };
export const stride = (i: number, lift: number): Pose => {
  const r = RUN[i % 6];
  const l = RUN[(i + 3) % 6];
  return { hip: [0, HIPS[i] + lift], t: 7, tw: 7 * Math.cos((i * Math.PI) / 3), lR: foot(r[0], r[1] + lift, 7), lL: foot(l[0], l[1] + lift, 7), f: r[2], fL: l[2], aR: arms(i), aL: arms(i + 3) };
};
export const treadmill: Anim = {
  cam: [28, 10],
  hi: ['quads', 'hamstrings', 'calves', 'glutes'],
  frames: [0, 1, 2, 3, 4, 5].map((i) => L(stride(i, DECK), 0.12)),
  eq: () => [
    block([0, DECK - 5, 0], X, Y, [132, 10, 36], 'eq2'),
    both((k) => [block([0, DECK - 4, k * 23], X, Y, [136, 12, 9], 'eq', -58), rod([64, DECK, k * 25], [62, 112, k * 25], 2.2, 'eq', k > 0 ? 0 : -60), rod([62, 104, k * 25], [30, 100, k * 25], 1.9, 'eq', k > 0 ? 0 : -60)]),
    block([64, 116, 0], Z, Y, [54, 16, 5], 'eq'),
  ],
};
/** Walking: one foot is always on the floor */
export const WALK: [number, number, number][] = [[21, 6.5, 74], [8, 5, 90], [-6, 5, 90], [-24, 11, 124], [-16, 14, 128], [8, 8, 92]];
export const walk = (i: number): Pose => {
  const r = WALK[i % 6];
  const l = WALK[(i + 3) % 6];
  return { hip: [0, [77, 78.8, 78.8, 77, 78.8, 78.8][i]], t: 2, lR: foot(r[0], r[1], 8), lL: foot(l[0], l[1], 8), f: r[2], fL: l[2], aR: HANG };
};
export const farmersCarry: Anim = {
  cam: [35, 10],
  hi: ['forearms', 'traps', 'core'],
  frames: [0, 1, 2, 3, 4, 5].map((i) => L(walk(i), 0.2)),
  eq: (s) => dumbbells(s, X),
};

export const CRANK: V3 = [12, 34, 0];
export const pedalFoot = (deg: number): IK => { const a = (deg * Math.PI) / 180; return foot(CRANK[0] + 13 * Math.sin(a) - 5, CRANK[1] + 13 * Math.cos(a) + 5.5, 9, [1, 0.3, 0.05]); };
export const ride = (deg: number): Pose => ({ hip: [-11, 98], t: 30, look: -14, lR: pedalFoot(deg), lL: pedalFoot(deg + 180), f: 92, fL: 92, aR: ik(52, 114, 17, [-0.4, -1, 0.3]) });
export const bike: Anim = {
  cam: [30, 8],
  hi: ['quads', 'glutes', 'calves'],
  frames: [0, 45, 90, 135, 180, 225, 270, 315].map((d) => L(ride(d), 0.1)),
  eq: (s) => [
    rod([-40, 2, -16], [-40, 2, 16], 2.4, 'eq', -60), rod([66, 2, -16], [66, 2, 16], 2.4, 'eq', -60), rod([-40, 2, 0], [66, 2, 0], 2.4, 'eq', -60),
    rod([-14, 86, 0], CRANK, 2.6, 'eq', -20), rod(CRANK, [10, 2, 0], 2.6, 'eq', -20), rod(CRANK, [48, 100, 0], 2.6, 'eq', -20), rod([48, 100, 0], [52, 112, 0], 2, 'eq', -20),
    disc([50, 26, 0], Z, 20, 5, 'eq2'), disc(CRANK, Z, 7, 4),
    block([-13, 88.5, 0], X, Y, [26, 5, 16], 'eq2', -20),
    rod([52, 112, -20], [52, 112, 20], 1.8), both((k) => rod([52, 112, k * 17], [60, 116, k * 19], 1.8)),
    both((k) => { const a = k > 0 ? s.legR.c : s.legL.c; const p: V3 = [a[0] + 5, a[1] - 5.5, k * 9]; return [rod([CRANK[0], CRANK[1], k * 4], [p[0], p[1], k * 4], 1.5), block(p, X, Y, [11, 2, 9], 'eq', 0)]; }),
  ],
};

export const SKIP_LIFT = [6, 3.5, 0, 0, 0, 0, 0, 3.5, 6];
export const jumpRope: Anim = {
  cam: [55, 8],
  hi: ['calves', 'forearms'],
  frames: SKIP_LIFT.map((y, i): Frame => ({
    lin: true,
    d: i === 8 ? 0 : 0.075,
    pose: { hip: [1, 79 + y], t: 1, lR: foot(0, 5.5 + y * 1.1, 5), f: 92 + y * 4, aR: fk([-0.1, -1, 0.22], [0.75, -0.12, 0.62]), p: { a: i * 45 } },
  })),
  eq: (s) => skipRope(s, s.p.a ?? 0),
};

export const HAND_X = 30;
export const bpFeet = HAND_X - 113;
export const bStand: Pose = { ...STAND, aR: fk(dir(180, 4), dir(168, 2)) };
export const bSquat: Pose = { hip: [-20, 35], t: 66, look: -12, lR: foot(-2, 7.5, 9, [1, 0, 0.1]), f: 104, aR: ik(HAND_X, 3.5, 24, [-0.3, 0, 1]) };
/** both feet leave the floor between the squat and the plank */
export const bHop: Pose = { hip: [-30, 42], t: 74, look: -10, lR: foot(-52, 22, 9, [1, -0.6, 0.1]), f: 135, aR: ik(HAND_X, 3.5, 24, [-0.5, 0, 1]) };
export const bPlank: Pose = { ...line(bpFeet, 13.8, 21.6), lR: foot(bpFeet, 13.8, 8, [0.2, -1, 0]), f: TOES, look: -6, aR: ik(HAND_X, 3.5, 24, PU_POLE) };
export const bLow: Pose = { ...line(bpFeet, 13.8, 1.8), lR: foot(bpFeet, 13.8, 8, [0.2, -1, 0]), f: TOES, look: -8, aR: ik(HAND_X, 3.5, 24, PU_POLE) };
export const bJump: Pose = { hip: [2, 97], t: 0, lR: foot(0, 24, 9), f: 150, aR: fk([0.08, 1, 0.1]) };
export const bLoad: Pose = { hip: [-10, 62], t: 32, lR: foot(0, 5, 11), f: 90, aR: fk(dir(215, 4), dir(200, 0)) };
export const burpee: Anim = {
  cam: [32, 10],
  hi: ['quads', 'chest', 'core', 'glutes'],
  frames: [F(bStand, 0.55, 0.1), F(bSquat, 0.28, 0.08), F(bHop, 0.26), F(bPlank, 0.55, 0.1), F(bLow, 0.55, 0.1), F(bPlank, 0.28, 0.05), F(bHop, 0.28), F(bSquat, 0.4, 0.05), F(bLoad, 0.4), F(bJump, 0.42, 0.05), F(bLoad, 0.4)],
};
