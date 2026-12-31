import { at, dir, mid, sub, unit, type Anim, type Frame, type Pose, type Shapes, type Skel, type V3 } from './engine';
import {
  X, Y, Z, across, backPad, ball, bandFeet, bandHands, bandLine, barbell, beam, bench, bigBall, block, both, cableBar, chinBar,
  disc, dumbbell, dumbbells, ezBar, hammer, hands, hexBar, kbRacked, kettlebell, kettlebells, landmine, lever, mat, neutral, neutralBar,
  neutralFrame, pad, plate, pulley, rod, roller, rope, seat, smith, stirrup, straps, tower, vBar, wall,
} from './kit';
import * as A from './animations';
import {
  CHEST_ROW, CROSS_L, CROSS_R, F, FLAT_BENCH, HANG, HINGE, INC, KICK, LEGS_DOWN, LIE, LOW, LOW_PULLEY, ON_HIP, ONE_ROW, OVER, PD_ELBOW, PULLEYS, ROW, SIT,
  STAGGER, STAND, T_ROW, SEAT, aim, arc, chestBench, ck, curl, fk, flat, foot, ik, incRig, pull, reach, shrug, there,
} from './animations';

/*
 * Other ways to do the upper-body exercises: different equipment, grips, benches and body positions.
 * Poses follow the same rules as animations.ts; most start from the main version's pose.
 */

/** Kneeling tall, both knees on the floor */
export const KNEEL = { hip: [0, 43.4] as [number, number], t: 0, lR: foot(-37, 5.4, 9, [0.3, -1, 0]), f: 270 };
/** Hand resting on the thigh while seated */
const LAP = ik(22, 54.5, 12, [-1, 0, 0.7]);
/** Lying on the floor, face up, knees bent */
export const FLOOR = { hip: [0, 9.3] as [number, number], t: -90, look: 4, lR: foot(33, 5, 10, [0.4, 1, 0]) };
/** Straight body leaning back from the heels, facing the straps */
export const lean = (deg: number, extra: Partial<Pose> = {}): Omit<Pose, 'aR'> => {
  const [x, y] = dir(-deg);
  return { hip: [74.6 * x, 6 + 74.6 * y], t: -deg, lR: foot(0, 6, 9), f: 90 - deg, ...extra };
};
export const TRX: V3 = [20, 215, 0];
const trxRig = (s: Skel): Shapes => [beam(20, 215), straps(s, TRX)];
const one = (a: Anim, eq: (s: Skel) => Shapes, over: Partial<Anim> = {}): Anim => ({ ...a, ...over, eq });
/** Same movement with the other arm held still */
const oneArm = (a: Anim, rest: Pose['aL'], eq: (s: Skel) => Shapes, over: Partial<Anim> = {}): Anim => ({ ...a, frames: a.frames.map((f) => ({ ...f, pose: { ...f.pose, aL: rest } })), ...over, eq });
const repose = (a: Anim, p: Partial<Pose>): Frame[] => a.frames.map((f) => ({ ...f, pose: { ...f.pose, ...p } }));
/** Posts the ends of two bands are tied to */
const bandPosts = (s: Skel, x: number, y: number, z = 40): Shapes => both((k) => [rod([x, 0, k * z], [x, Math.max(y + 12, 60), k * z], 2.2, 'eq', -60), disc([x, 1.5, k * z], Y, 9, 3), ball([x, y, k * z], 2.6), bandLine([x, y, k * z], k > 0 ? s.armR.c : s.armL.c)]);
/** Band around the upper back, one end in each hand */
const bandBack = (s: Skel): Shapes => bandLine(s.armR.c, at(s.sc, [s.chest.U, -9], [s.chest.R, 14], [s.chest.D, -5]), at(s.sc, [s.chest.U, -9], [s.chest.R, 9], [s.chest.D, -8.5]), at(s.sc, [s.chest.U, -9], [s.chest.R, -9], [s.chest.D, -8.5]), at(s.sc, [s.chest.U, -9], [s.chest.R, -14], [s.chest.D, -5]), s.armL.c);

/* ============================== BACK ============================== */

export const pullUpNeutral = A.pullAnim(pull(15, [-3, 138], [-18, 188], LEGS_DOWN, [0.5, -1, 0.25]), ['lats', 'biceps', 'upperBack'], () => both((k) => [rod([-9, 197, k * 15], [9, 197, k * 15], 1.7)]));
export const pullUpRings: Anim = {
  ...A.pullUp,
  frames: pull(19, [-3, 138], [-17, 188], LEGS_DOWN, [0.1, -1, 0.4]),
  eq: (s) => [chinBar(240), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return [{ k: 'ring', p: at(h, [Y, 8]), n: X, R: 8, r: 1.3, c: 'eq' }, rod(at(h, [Y, 16]), [0, 240, k * 19], 0.8)]; })],
};

export const seatedRowUnderhand: Anim = {
  ...A.seatedRow,
  frames: there(
    { hip: [0, 44], t: 12, sx: 3, ...A.CABLE_ROW, aR: ik(60, 72, 15), p: { w: 0 } },
    { hip: [0, 44], t: -5, ...A.CABLE_ROW, aR: ik(12, 64, 15, [-1, -0.2, 0.2]), p: { w: 1 } },
  ),
  eq: (s) => [A.rowRig(s), cableBar(s, [100, 60, 0], 8)],
};
export const seatedRowSingle: Anim = {
  ...A.seatedRow,
  frames: there(
    { hip: [0, 44], t: 10, sx: 2, ...A.CABLE_ROW, aL: ik(26, 55, 12, [-1, 0, 0.6]), aR: ik(60, 71, 9), p: { w: 0 } },
    { hip: [0, 44], t: -4, ...A.CABLE_ROW, aL: ik(24, 55, 12, [-1, 0, 0.6]), aR: ik(10, 65, 17, [-1, -0.15, 0.25]), p: { w: 1 } },
  ),
  eq: (s) => [A.rowRig(s), stirrup(s.armR.c, [100, 60, 0], Y)],
};
/** Seat with a pad against the chest, and a lever to each hand */
const padRow = (s: Skel): Shapes => [
  seat(-2, SEAT),
  pad(at(s.sc, [s.chest.U, -16], [s.chest.D, 7.6]), s.chest.U, [-s.chest.D[0], -s.chest.D[1], 0], 28, 17, 6, 0),
  rod([16, 77, 0], [36, 77, 0], 2), rod([36, 0, 0], [36, 96, 0], 2.8, 'eq', -60), rod([-4, 1.5, 0], [70, 1.5, 0], 2.4, 'eq', -60), rod([70, 8, -30], [70, 8, 30], 2.4, 'eq', -60), rod([70, 0, 0], [70, 8, 0], 2.4, 'eq', -60),
  both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const p: V3 = [70, 8, k * 28]; return [lever(p, [h[0] + 2, h[1], k * 28], Y), rod([h[0] + 2, h[1], k * 28], h, 1.7), disc(at(p, [unit(sub(h, p)), 26], [Z, k * 5]), Z, 11, 5, 'eq2')]; }),
];
const PAD_SIT = { ...SIT, t: 4 };
export const rowMachine: Anim = {
  cam: [-35, 12],
  hi: ['upperBack', 'lats', 'biceps'],
  frames: there({ ...PAD_SIT, sx: 2, aR: reach(PAD_SIT, [60, 82, 21], [-0.6, -1, 0.6], 10) }, { ...PAD_SIT, aR: ik(14, 80, 23, [-1, -0.1, 0.45]) }),
  eq: padRow,
};
export const rowMachineSingle: Anim = {
  ...rowMachine,
  frames: there({ ...PAD_SIT, sx: 2, aL: ik(30, 82, 18, [-1, -0.6, 0.6]), aR: reach(PAD_SIT, [60, 82, 21], [-0.6, -1, 0.6], 10) }, { ...PAD_SIT, aL: ik(30, 82, 18, [-1, -0.6, 0.6]), aR: ik(14, 80, 23, [-1, -0.1, 0.45]) }),
};
const LONG_SIT = { hip: [0, 9.3] as [number, number], lR: foot(73, 6, 9, [0, 1, 0]), f: 8 };
export const rowBandFloor: Anim = {
  cam: [-32, 14],
  hi: ['upperBack', 'lats', 'biceps'],
  frames: there({ ...LONG_SIT, t: 10, aR: reach({ ...LONG_SIT, t: 10 }, [60, 36, 11], [-0.5, -1, 0.5]) }, { ...LONG_SIT, t: -3, aR: ik(10, 34, 16, [-1, -0.1, 0.4]) }),
  eq: (s) => [mat(-20, 84), bandLine(s.armR.c, [78, 11, 13], [79, 11, -13], s.armL.c)],
};

export const crossPulldownKneel: Anim = {
  ...A.crossPulldown,
  frames: there({ ...KNEEL, t: -2, aR: reach({ ...KNEEL, t: -2 }, [10, 142, 32], [0.2, -0.5, 1], 12) }, { ...KNEEL, t: -5, aR: ik(14, 98, 30, [-0.3, -1, 0.1]) }),
  eq: (s) => [mat(-50, 20), PULLEYS(16, 188), stirrup(s.armR.c, [16, 188, -73], across(s.armR, X)), stirrup(s.armL.c, [16, 188, 73], across(s.armL, X))],
};
export const crossPulldownSingle = oneArm(A.crossPulldown, LAP, (s) => [seat(0, SEAT), tower(16, -76), pulley([16, 188, -73]), stirrup(s.armR.c, [16, 188, -73], across(s.armR, X))]);

export const latPulldownNeutral: Anim = {
  ...A.latPulldown,
  frames: there({ ...SIT, t: -8, sh: 3, aR: ik(8, 145, 27, [0.3, -0.6, 0.7]) }, { ...SIT, t: -18, aR: ik(1, 84, 27, [-0.3, -1, 0.15]) }),
  eq: (s) => [A.pdRig, neutralBar(s, A.PD_TOP)],
};
export const latPulldownBand: Anim = {
  cam: A.PD_CAM,
  hi: ['lats', 'biceps'],
  frames: there({ ...KNEEL, t: 2, sh: 2, aR: ik(20, 143, 15, [0.2, -0.6, 0.8]) }, { ...KNEEL, t: -6, aR: ik(10, 88, 23, [-0.3, -1, 0.25]) }),
  eq: (s) => [mat(-50, 20), rod([52, 0, 0], [52, 200, 0], 2.6, 'eq', -60), rod([52, 200, 0], [22, 200, 0], 2.4), disc([52, 1.5, 0], Y, 12, 3), bandHands(s, [22, 198, 0])],
};
export const latPulldownMachine: Anim = {
  ...A.latPulldown,
  frames: there({ ...SIT, t: -6, sh: 2, aR: ik(10, 144, 31) }, { ...SIT, t: -12, aR: ik(4, 90, 33, [-0.3, -1, 0.3]) }),
  eq: (s) => [seat(0, SEAT), roller([27, 55, 0], 19, 4.5), rod([27, 55, 0], [56, 55, 0], 1.8), rod([56, 0, 0], [56, 138, 0], 2.8, 'eq', -60), rod([56, 138, -36], [56, 138, 36], 2.4, 'eq', -60),
    both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const p: V3 = [56, 138, k * 36]; const q: V3 = [h[0], h[1], k * 36]; const d = unit(sub(q, p)); return [rod(at(p, [d, -26]), q, 1.9), rod([q[0], q[1], k * 40], [q[0], q[1], k * 24], 1.7), disc(at(p, [d, -22], [Z, k * 4]), Z, 11, 5, 'eq2')]; })],
};
const SAP = { hip: [-7, 77.5] as [number, number], t: 22, look: -8, lR: foot(0, 5, 9) };
const straightArm = (eq: (s: Skel) => Shapes): Anim => ({ cam: [-40, 10], hi: ['lats'], frames: there({ ...SAP, aR: fk(dir(64, 1), dir(58, -2)) }, { ...SAP, aR: fk(dir(170, 1), dir(162, -2)) }, 0.9, 0.4, 1.1), eq });
export const straightArmPulldown = straightArm((s) => [tower(92, 0), pulley([84, 186, 0]), rod([84, 190, 0], [92, 190, 0], 2), cableBar(s, [84, 186, 0], 8)]);
export const straightArmBand = straightArm((s) => [tower(90, 0), bandHands(s, [86, 180, 0])]);

const HEX_LOW = aim({ hip: [-25, 48], t: 45, lR: foot(0, 5, 10), look: -5 }, [5, 22, 23]);
export const rickshawTrapBar: Anim = {
  ...A.rickshaw,
  cam: [35, 16],
  frames: [F(HEX_LOW, 1.1, 0.25), F(aim({ ...STAND, lR: foot(0, 5, 10) }, [3, 71, 23]), 0.4, 0.1), F(aim({ ...STAND, lR: foot(0, 5, 10), sh: 5.5 }, [3, 76.5, 23]), 0.4, 0.4), F(aim({ ...STAND, lR: foot(0, 5, 10) }, [3, 71, 23]), 1.1, 0.1)],
  eq: (s) => hexBar(s, 18.5),
};
export const rickshawKettlebell = one(A.rickshaw, kettlebells);

export const shrugsCable: Anim = { ...A.shrugs, cam: [48, 10], frames: shrug([13.5, 71, 16]), eq: (s) => [tower(56, 0, 150), pulley(LOW_PULLEY), cableBar(s, LOW_PULLEY, 8)] };
export const shrugsSmith: Anim = { ...A.shrugs, cam: [55, 10], frames: shrug([13.5, 71, 21]), eq: (s) => smith(13.5, hands(s)[1], 13) };
export const shrugsBand = one(A.shrugs, (s) => bandFeet(s), { cam: [55, 10] });
export const shrugsKettlebell = one(A.shrugs, kettlebells);

export const bandPullApart: Anim = {
  cam: [50, 14],
  hi: ['delts', 'upperBack'],
  frames: there({ ...STAND, aR: fk(flat(6, 1), flat(-6, 1)) }, { ...STAND, aR: fk(flat(86, 0), flat(76, 0)) }),
  eq: (s) => bandLine(s.armR.c, s.armL.c),
};
export const reverseFlyIncline: Anim = {
  cam: [-125, 14],
  hi: ['delts', 'upperBack'],
  frames: there({ ...CHEST_ROW, aR: fk([0.04, -1, 0.1], [0.05, -1, -0.1]) }, { ...CHEST_ROW, aR: fk([0.12, -0.02, 1], [0.32, -0.16, 0.93]) }),
  eq: (s) => [chestBench(s), dumbbells(s, X)],
};
const BENT_SIT = { hip: [0, 44] as [number, number], t: 64, look: -12, lR: foot(27, 5, 8), aR: HANG };
export const reverseFlySeated: Anim = {
  ...reverseFlyIncline,
  frames: there({ ...BENT_SIT, aR: fk([0.12, -0.98, 0.15], [0.02, -1, -0.1]) }, { ...BENT_SIT, aR: fk([0.12, -0.02, 1], [0.32, -0.16, 0.93]) }),
  eq: (s) => [bench(-26, 12, SEAT, 0, 30), dumbbells(s, X)],
};
export const reverseFlyCableSingle: Anim = {
  cam: [58, 14],
  hi: ['delts', 'upperBack'],
  frames: there({ ...STAND, aL: ON_HIP, aR: fk(flat(-8, 0), flat(-34, 0)) }, { ...STAND, aL: ON_HIP, aR: fk(flat(86, 0), flat(68, 0)) }),
  eq: (s) => [tower(30, -76), pulley([30, 129, -73]), stirrup(s.armR.c, [30, 129, -73], Y)],
};
const trxFlyLow = lean(45);
export const reverseFlyTrx: Anim = {
  cam: [-40, 10],
  hi: ['delts', 'upperBack'],
  frames: there({ ...trxFlyLow, aR: reach(trxFlyLow, [20, 215, 6], [0, -1, 0.3]) }, { ...lean(12), aR: fk([0.22, 0.12, 0.97], [0.42, 0.24, 0.87]) }, 1, 0.35, 1.2),
  eq: trxRig,
};

export const deadliftDumbbell: Anim = { ...A.deadlift, frames: there(aim(LOW, [8, 28, 22]), aim({ ...STAND }, [2, 70, 21]), 1.1, 0.4, 1.2, 0.25), eq: (s) => dumbbells(s, X) };
export const deadliftBand: Anim = { ...deadliftDumbbell, eq: (s) => bandFeet(s) };
const KB_FEET = { lR: foot(0, 5, 15, [1, 0, 0.35]), to: 14 };
export const deadliftKettlebell: Anim = {
  ...A.deadlift,
  frames: there(aim({ hip: [-26, 50], t: 48, look: -5, ...KB_FEET }, [6, 24, 4]), aim({ hip: [1, 79.3], t: 0, ...KB_FEET }, [13, 71, 4.5]), 1.1, 0.4, 1.2, 0.25),
  eq: (s) => kettlebell(hands(s)),
};
const SUMO = { lR: foot(0, 5, 32, [0.75, 0, 1]), to: 38 };
export const deadliftSumo: Anim = {
  ...A.deadlift,
  cam: [48, 10],
  hi: ['glutes', 'quads', 'adductors', 'hamstrings'],
  frames: there(aim({ hip: [-19, 45], t: 50, look: -6, ...SUMO }, [10, 19, 13]), aim({ hip: [0.5, 75.5], t: 0, ...SUMO }, [12, 67, 13]), 1.2, 0.4, 1.3, 0.3),
  eq: (s) => barbell(hands(s), 18.5),
};
export const deadliftRack: Anim = {
  ...A.deadlift,
  frames: there(aim({ hip: [-20, 71], t: 56, lR: foot(0, 5, 9), look: -8 }, [11, 47, 18]), A.dlTop, 1, 0.4, 1.1, 0.3),
  eq: (s) => [barbell(hands(s), 18.5), both((k) => [rod([-24, 44, k * 34], [42, 44, k * 34], 1.8), rod([-24, 0, k * 34], [-24, 110, k * 34], 2.2, 'eq', -60), rod([42, 0, k * 34], [42, 110, k * 34], 2.2, 'eq', -60)])],
};
export const deadliftSmith: Anim = {
  ...A.deadlift,
  frames: there(aim({ hip: [-29, 53], t: 61, lR: foot(0, 5, 9), look: -8 }, [15.5, 20, 18]), aim({ ...STAND }, [15.5, 72, 18]), 1.2, 0.4, 1.3, 0.3),
  eq: (s) => smith(15.5, hands(s)[1], 18.5),
};

export const bentOverRowUnderhand: Anim = { ...A.bentOverRowBarbell, hi: ['lats', 'upperBack', 'biceps'], frames: there(aim(ROW, [16, 42, 17]), { ...ROW, aR: ik(3, 74, 17, [-1, 0.9, 0.1]) }) };
const CROW = { hip: [-16, 72] as [number, number], t: 42, look: -4, lR: foot(0, 5, 10) };
export const bentOverRowCable: Anim = {
  ...A.bentOverRowBarbell,
  cam: [-30, 12],
  frames: there({ ...CROW, sx: 2, aR: reach(CROW, [52, 62, 16], [-0.5, -1, 0.5]) }, { ...CROW, aR: ik(12, 80, 17, [-1, 0.5, 0.3]) }),
  eq: (s) => [tower(94, 0, 150), pulley([88, 22, 0]), cableBar(s, [88, 22, 0], 8)],
};
export const bentOverRowBand: Anim = { ...A.bentOverRowDumbbell, eq: (s) => bandFeet(s) };
export const bentOverRowSmith: Anim = { ...A.bentOverRowBarbell, frames: there(aim(ROW, [13, 42, 21]), { ...ROW, aR: ik(13, 73, 21, [-0.8, 1, 0.45]) }), eq: (s) => smith(13, hands(s)[1], 13) };
export const bentOverRowKettlebell = one(A.bentOverRowDumbbell, kettlebells);

export const chestRowKettlebell = one(A.chestSupportedRow, (s) => [chestBench(s), kettlebells(s)]);
export const chestRowBarbell: Anim = { ...A.chestSupportedRow, frames: there(aim(CHEST_ROW, [31, 34, 21]), { ...CHEST_ROW, aR: ik(25, 53, 23, [-0.6, 0.9, 0.7]) }), eq: (s) => [chestBench(s), ezBar(hands(s))] };
export const chestRowMachine: Anim = {
  ...A.chestSupportedRow,
  frames: there(aim(CHEST_ROW, [38, 36, 24]), { ...CHEST_ROW, aR: ik(10, 71, 25, [-0.6, 1, 0.4]) }),
  eq: (s) => [chestBench(s), rod([-12, 1.5, 0], [84, 1.5, 0], 2.4, 'eq', -60), rod([78, 0, 0], [78, 30, 0], 2.4, 'eq', -60), rod([78, 30, -34], [78, 30, 34], 2.4, 'eq', -60),
    both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const p: V3 = [78, 30, k * 34]; const q: V3 = [h[0], h[1], k * 34]; return [rod(p, q, 1.9), rod(q, h, 1.7), disc(at(p, [unit(sub(q, p)), 22], [Z, k * 5]), Z, 10, 5, 'eq2')]; }), block([-46, 5, 0], X, Y, [22, 3, 46], 'eq')],
};

const bentKneeBody = (deg: number): Omit<Pose, 'aR'> => {
  const [x, y] = dir(-90 - deg);
  return { hip: [-20 + 38 * x, 42 + 38 * y], t: -90 - deg, lR: foot(-20, 5, 9, [0.3, 1, 0]) };
};
const rowBar = (y: number, x = -102): Shapes => [rod([x, y, -58], [x, y, 58], 1.7), both((k) => [rod([x, 0, k * 50], [x, y + 35, k * 50], 2.4, 'eq', -60), rod([x - 20, 1.5, k * 50], [x + 20, 1.5, k * 50], 2.2, 'eq', -60)])];
export const invertedRowKnees: Anim = {
  ...A.invertedRow,
  frames: there({ ...bentKneeBody(16), aR: ik(-100, 75, 24) }, { ...bentKneeBody(-12), look: 6, aR: ik(-100, 75, 24, [0.4, -1, 0.55]) }),
};
export const invertedRowUnderhand: Anim = { ...A.invertedRow, hi: ['lats', 'biceps', 'upperBack'], frames: A.invertedRow.frames.map((f, i) => ({ ...f, pose: { ...f.pose, aR: ik(-102, 75, 17, i ? [0.9, -1, 0.1] : [1, 0, 0.1]) } })) };
const highFeet = (deg: number): Omit<Pose, 'aR'> => {
  const [x, y] = dir(-90 + deg);
  return { hip: [74.6 * x, 42 + 74.6 * y], t: -90 + deg, lR: foot(0, 42, 8, [0.2, 1, 0]), f: 5 };
};
export const invertedRowFeetUp: Anim = {
  ...A.invertedRow,
  frames: there({ ...highFeet(0), aR: ik(-105, 95, 24) }, { ...highFeet(17), look: 8, aR: ik(-105, 95, 24, [0.5, -1, 0.55]) }),
  eq: () => [rowBar(95, -105), block([4, 36, 0], X, Y, [26, 6, 60]), both((k) => rod([4, 0, k * 24], [4, 33, k * 24], 2, 'eq', -65))],
};
export const invertedRowSmith: Anim = { ...A.invertedRow, eq: () => smith(-102, 75, 0) };
const trxHands = (p: Omit<Pose, 'aR'>, z: number, pole: V3) => reach(p, [TRX[0], TRX[1], z], pole);
export const invertedRowTrx: Anim = {
  ...A.invertedRow,
  cam: [-35, 10],
  frames: there({ ...lean(48), aR: trxHands(lean(48), 8, [0, -1, 0.3]) }, { ...lean(20), aR: ik(-26, 116, 17, [-0.8, -1, 0.35]) }, 1, 0.35, 1.1),
  eq: trxRig,
};

const CABLE_ONE = { ...STAGGER, t: 12 };
export const singleRowCable: Anim = {
  ...A.singleArmRow,
  cam: [28, 10],
  frames: there({ ...CABLE_ONE, sx: 2, aL: ON_HIP, aR: reach(CABLE_ONE, [68, 104, 12], [-0.5, -1, 0.4]) }, { ...CABLE_ONE, t: 6, aL: ON_HIP, aR: ik(9, 101, 19, [-1, -0.3, 0.2]) }),
  eq: (s) => [tower(100, 0), pulley([94, 98, 0]), stirrup(s.armR.c, [94, 98, 0], Y)],
};
export const singleRowKettlebell: Anim = { ...A.singleArmRow, frames: there({ ...ONE_ROW, aR: ik(36, 38.5, 17) }, { ...ONE_ROW, aR: ik(15, 81, 20, [-0.6, 1, 0.12]) }), eq: (s) => [bench(-52, 48, SEAT, -13, 24), kettlebell(s.armR.c, [0, -1, 0], X)] };
/** Long stance, free hand on the front thigh */
const SPLIT = { hip: [-10, 70] as [number, number], t: 55, look: -8, lL: foot(16, 5, 9), lR: foot(-38, 10, 11), fL: 90, f: 120, aL: ik(21, 51, 8, [-1, 0.2, 0.6]) };
const splitRow = (eq: (s: Skel) => Shapes): Anim => ({ ...A.singleArmRow, cam: [28, 12], frames: there({ ...SPLIT, aR: reach(SPLIT, [28, 40, 18], [-1, 0, 0.3]) }, { ...SPLIT, aR: ik(9, 80, 20, [-0.7, 1, 0.12]) }), eq });
export const singleRowSplit = splitRow((s) => dumbbell(s.armR.c, across(s.armR, X)));
export const singleRowBand = splitRow((s) => bandLine(s.armR.c, [18, 1.2, -4], [18, 1.2, -14]));
export const singleRowLandmine = splitRow((s) => landmine([-112, 3, 24], s.armR.c, 9, -11));

const T_GRIP = (s: Skel): Shapes => { const h = hands(s); return [rod(at(s.armL.c, [Z, -5]), at(s.armR.c, [Z, 5]), 1.6), rod([-74, 16, 0], h, 2.2), disc(at(h, [unit(sub(h, [-74, 16, 0])), 9]), unit(sub(h, [-74, 16, 0])), 12, 5, 'eq2')]; };
export const tBarMachine: Anim = {
  ...A.tBarRow,
  frames: there(aim(T_ROW, [20, 46, 19]), { ...T_ROW, aR: ik(15, 72, 20, [-0.8, 0.7, 0.4]) }),
  eq: (s) => [T_GRIP(s), rod([-74, 0, 0], [-74, 16, 0], 3, 'eq', -60), rod([-84, 1.5, 0], [40, 1.5, 0], 2.4, 'eq', -60), both((k) => block([2, 1, k * 18], X, Y, [34, 2, 16], 'eq'))],
};
export const tBarChest: Anim = {
  ...A.chestSupportedRow,
  frames: there(aim(CHEST_ROW, [35, 35, 18]), { ...CHEST_ROW, aR: ik(26, 53, 20, [-0.6, 0.9, 0.7]) }),
  eq: (s) => { const h = hands(s); const p: V3 = [92, 22, 0]; return [chestBench(s), rod([92, 0, 0], p, 2.6, 'eq', -60), rod([40, 1.5, 0], [100, 1.5, 0], 2.4, 'eq', -60), rod(p, h, 2.2), rod(at(s.armL.c, [Z, -5]), at(s.armR.c, [Z, 5]), 1.7), disc(at(p, [unit(sub(h, p)), 24], [Z, 6]), Z, 10, 4, 'eq2'), disc(at(p, [unit(sub(h, p)), 24], [Z, -6]), Z, 10, 4, 'eq2'), block([-46, 5, 0], X, Y, [22, 3, 46], 'eq')]; },
};

export const superman: Anim = {
  cam: [-28, 16],
  hi: ['lowerBack', 'glutes'],
  frames: there({ hip: [0, 8.6], t: 90, look: -9, lR: fk(dir(269.5)), f: 270, aR: fk(dir(91, 8)) }, { hip: [0, 9.2], t: 83, curl: -22, look: 4, lR: fk(dir(281)), f: 275, aR: fk(dir(66, 8)) }, 0.9, 0.7, 1),
  eq: () => mat(-90, 110),
};
const EXT_SEAT = { hip: [0, 44] as [number, number], lR: foot(36, 11, 11), aR: CROSS_R, aL: CROSS_L };
export const backExtensionMachine: Anim = {
  ...A.backExtension,
  cam: [-35, 12],
  hi: ['lowerBack'],
  frames: there({ ...EXT_SEAT, t: 32, look: -6 }, { ...EXT_SEAT, t: -12 }, 1.2, 0.4, 1.3),
  eq: (s) => { const r = at(s.sc, [s.chest.U, -9], [s.chest.D, -13]); return [seat(0, SEAT), roller(r, 15, 5), pad([-9.5, 50, 0], Y, X, 14, 24, 5), both((k) => [rod(r, [r[0], r[1], k * 21], 1.8), rod([r[0], r[1], k * 21], [2, 46, k * 21], 2), disc([2, 46, k * 21], Z, 5, 3), rod([2, 46, k * 21], [2, 0, k * 21], 2, 'eq', -60)]), block([40, 5, 0], [0.98, 0.17, 0], [-0.17, 0.98, 0], [24, 3, 40], 'eq'), rod([-10, 1.5, 0], [48, 1.5, 0], 2.4, 'eq', -60)]; },
};
const ROMAN = { hip: [0, 76] as [number, number], lR: fk(dir(270)), f: 180, aR: CROSS_R, aL: CROSS_L };
export const backExtensionFlat: Anim = {
  ...A.backExtension,
  frames: there({ ...ROMAN, t: 158 }, { ...ROMAN, t: 90, look: -6 }, 1.3, 0.4, 1.4),
  eq: () => [pad([-17, 68.2, 0], X, Y, 26, 30, 6, 0), rod([-17, 62, 0], [-17, 2, 0], 2.8, 'eq', -60), rod([-84, 2, 0], [14, 2, 0], 2.6, 'eq', -60), roller([-68, 84.6, 0], 18, 4.2), both((k) => rod([-68, 84.6, k * 20], [-76, 2, k * 20], 2, 'eq', -60)), block([-80.5, 76, 0], Y, X, [26, 3, 36])],
};
const BALL_FEET = { lR: foot(-60, 13.8, 11, [0.2, -1, 0]), f: 165, aR: CROSS_R, aL: CROSS_L };
export const backExtensionBall: Anim = {
  ...A.backExtension,
  frames: there({ hip: [1, 55], t: 104, curl: 24, ...BALL_FEET }, { hip: [1, 55], t: 74, curl: -4, look: -4, ...BALL_FEET }, 1.2, 0.4, 1.3),
  eq: () => bigBall([8, 22, 0], 22),
};
export const backExtensionPlate = one(A.backExtension, (s) => [A.backExtension.eq!(s), plate(at(s.sc, [s.chest.U, -12], [s.chest.D, 12.5]), s.chest.D, 11)]);

/* ============================== BICEPS ============================== */

const CURL_UP: V3 = dir(177, 4);
export const curlEz = curl(CURL_UP, dir(157, -2), dir(44, -2), (s) => ezBar(hands(s)));
export const curlBand = curl(CURL_UP, dir(150, 2), dir(44, 2), (s) => bandFeet(s));
export const curlReverse = curl(CURL_UP, dir(157, 1), dir(52, 1), (s) => barbell(hands(s), 11), {});
curlReverse.hi = ['forearms', 'biceps'];
export const curlKettlebell = curl(CURL_UP, dir(158, 3), dir(58, 3), (s) => [kettlebell(s.armR.c, [0.25, -1, 0], Z), kettlebell(s.armL.c, [0.25, -1, 0], Z)]);
export const curlCableSingle = curl(CURL_UP, dir(155, -2), dir(44, -2), (s) => [tower(56, 12, 150), pulley([50, 7, 12]), stirrup(s.armR.c, [50, 7, 12], Z)], { aL: ON_HIP });
const SEAT_CURL = { ...SIT, t: -2 };
export const curlSeated: Anim = { ...A.curlDumbbell, frames: there({ ...SEAT_CURL, aR: fk(dir(178, 9), dir(160, 6)) }, { ...SEAT_CURL, aR: fk(dir(176, 9), dir(42, 3)) }), eq: (s) => [bench(-18, 18, SEAT, 0, 24), dumbbells(s, Z)] };
const INC_CURL = { ...INC, t: -38, lR: foot(37, 5, 13) };
export const curlIncline: Anim = { ...A.curlDumbbell, frames: there({ ...INC_CURL, aR: fk(dir(181, 5), dir(176, 3)) }, { ...INC_CURL, aR: fk(dir(178, 5), dir(48, 2)) }), eq: (s) => [incRig(s), dumbbells(s, Z)] };
export const curlTrx: Anim = {
  ...A.curlDumbbell,
  cam: [-30, 10],
  frames: there({ ...lean(42), aR: trxHands(lean(42), 9, [0, -1, 0.1]) }, { ...lean(25), aR: fk([0.86, 0.5, 0.04], [-0.55, 0.83, -0.05]) }, 1, 0.35, 1.2),
  eq: trxRig,
};
export const curlMachineSingle: Anim = {
  ...A.curlMachine,
  frames: A.curlMachine.frames.map((f) => ({ ...f, pose: { ...f.pose, aL: A.curlMachine.frames[0].pose.aR } })),
  eq: (s) => {
    const p: V3 = [s.armR.b[0], s.armR.b[1], 0];
    const m = mid(mid(s.armR.a, s.armR.b), mid(s.armL.a, s.armL.b));
    return [seat(-2, SEAT), pad(at(m, [dir(132), 3], [dir(222), 3.8]), dir(132), dir(42), 32, 46, 6, 0), rod(at(m, [dir(132), 13], [dir(222), 9]), [24, 2, 0], 2.6, 'eq', -60), rod([-4, 1.5, 0], [34, 1.5, 0], 2.4, 'eq', -60),
      both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const o = at(p, [Z, k * 27]); const e: V3 = [h[0], h[1], k * 27]; return [disc(o, Z, 5, 4), rod(o, e, 1.8), rod(e, [h[0], h[1], h[2] - k * 6], 1.7), rod([23, 30, k * 27], o, 1.8, 'eq', -60)]; }), rod([23, 30, -27], [23, 30, 27], 1.8, 'eq', -60)];
  },
};

const HAM_LOW = fk(dir(177, 5), dir(168, 3));
const HAM_CROSS = fk(dir(172, 0), [0.62, 0.46, -0.63]);
export const hammerCross: Anim = {
  ...A.hammerCurl,
  cam: [60, 10],
  frames: [F({ ...STAND, aR: HAM_LOW, aL: HAM_LOW }, 0.8, 0.15), F({ ...STAND, aR: HAM_CROSS, aL: HAM_LOW }, 0.9, 0.3), F({ ...STAND, aR: HAM_LOW, aL: HAM_LOW }, 0.8, 0.15), F({ ...STAND, aR: HAM_LOW, aL: HAM_CROSS }, 0.9, 0.3)],
};
export const hammerSeated: Anim = { ...A.hammerCurl, frames: there({ ...SEAT_CURL, aR: fk(dir(178, 9), dir(168, 6)) }, { ...SEAT_CURL, aR: fk(dir(176, 9), dir(42, 2)) }), eq: (s) => [bench(-18, 18, SEAT, 0, 24), neutral(s)] };
export const hammerBand = one(A.hammerCurl, (s) => bandFeet(s), { frames: curl(dir(177, 5), dir(152, 3), dir(44, 1), neutral).frames });
export const hammerKettlebell = one(A.hammerCurl, (s) => [s.armR, s.armL].map((a) => kettlebell(a.c, at([0, 0, 0], [unit(sub(a.c, a.b)), 0.75], [Y, -0.6]), hammer(a))));
export const hammerBar = curl(dir(177, 1), dir(160, -10), dir(46, -10), neutralFrame);

export const preacherCable = A.preacher((s) => [tower(82, 0, 150), pulley([76, 8, 0]), cableBar(s, [76, 8, 0], 8)]);
export const preacherStraight = A.preacher((s) => barbell(hands(s), 11));
const OVER_PAD = { hip: [-4, 77] as [number, number], t: 16, lR: foot(-14, 6, 10), lL: foot(8, 5, 10), f: 100, fL: 90, aL: ik(24, 101, 14, [-1, -0.5, 0.6]) };
export const preacherIncline: Anim = {
  ...A.preacherDumbbell,
  cam: [35, 12],
  frames: there({ ...OVER_PAD, aR: fk(dir(138, -2), dir(126, 0)) }, { ...OVER_PAD, aR: fk(dir(138, -2), dir(4, 0)) }, 0.9, 0.35, 1.2),
  eq: (s) => {
    const c = at(mid(s.armR.a, s.armR.b), [dir(138), 14], [dir(228), 3.8], [Z, -14]);
    return [pad(c, dir(138), dir(48), 54, 24, 6, 0), rod(at(c, [dir(138), -8], [dir(228), 7]), [40, 2, 2], 2.4, 'eq', -60), block([66, 41, 2], X, Y, [26, 6, 24]), rod([66, 38, 2], [66, 2, 2], 2.4, 'eq', -60), rod([34, 1.5, 2], [76, 1.5, 2], 2.4, 'eq', -60), dumbbell(s.armR.c, Z)];
  },
};
export const concentrationCable = one(A.concentrationCurl, (s) => [bench(-24, 12, SEAT, 0, 44), tower(72, 10, 130), pulley([66, 7, 12]), stirrup(s.armR.c, [66, 7, 12], across(s.armR, Z))]);
export const concentrationBand: Anim = {
  ...A.concentrationCurl,
  frames: A.concentrationCurl.frames.map((f, i) => (i ? f : { ...f, pose: { ...f.pose, aR: fk([0.02, -0.99, -0.06], [0.5, -0.84, -0.16]) } })),
  eq: (s) => [bench(-24, 12, SEAT, 0, 44), bandLine(s.armR.c, [34, 1.2, 24], [38, 1.2, 34])],
};

/* ============================== SHOULDERS ============================== */

const SEAT_PRESS = { ...SIT, t: -6 };
const benchBack = (s: Skel): Shapes => [seat(0, SEAT), backPad(s, 50), rod([-15, 40, 0], [-20, 2, 0], 2.4, 'eq', -60)];
export const pressSeatedDumbbell = A.press(SEAT_PRESS, ik(12, 99, 34, [0.35, -1, 0.55]), reach(SEAT_PRESS, [0, 147, 21], [0.35, -1, 0.55]), (s) => [benchBack(s), dumbbells(s, Z)]);
export const pressSmith = A.press(SEAT_PRESS, ik(11, 95, 27, [0.2, -1, 0.35]), reach(SEAT_PRESS, [11, 146, 27], [0.4, -1, 0.5]), (s) => [benchBack(s), smith(11, hands(s)[1], 13, 175)]);
export const pressBand = A.press(STAND, ik(13, 133, 28, [0.35, -1, 0.5]), reach(STAND, [5, 183, 21], [0.35, -1, 0.55]), (s) => bandFeet(s, 4, 9));
export const pressKettlebell: Anim = {
  ...A.pressDumbbell,
  frames: there({ ...STAND, aL: fk(dir(180, 28)), aR: ik(17, 126, 18, [0.1, -1, 0.35]) }, { ...STAND, aL: fk(dir(180, 28)), aR: reach(STAND, [3, 184, 19], [0.35, -1, 0.6]) }),
  eq: (s) => kbRacked(s.armR, 1),
};
const LM: V3 = [128, 3, 8];
const LM_STAND = { ...STAGGER, t: 8 };
export const pressLandmine: Anim = {
  ...A.pressDumbbell,
  cam: [30, 10],
  hi: ['delts', 'triceps', 'chest'],
  frames: there({ ...LM_STAND, aL: ON_HIP, aR: ik(26, 120, 15, [-0.2, -1, 0.3]) }, { ...LM_STAND, t: 13, aL: ON_HIP, aR: reach({ ...LM_STAND, t: 13 }, [60, 154, 12], [0, -1, 0.5]) }),
  eq: (s) => landmine(LM, s.armR.c, 11, 13),
};

const RAISED = fk(flat(68, -3), flat(50, -8));
export const lateralCable: Anim = {
  ...A.lateralDumbbell,
  frames: there({ ...STAND, aL: ON_HIP, aR: fk([0.22, -0.97, 0.02], [0.25, -0.9, -0.36]) }, { ...STAND, aL: ON_HIP, aR: RAISED }),
  eq: (s) => [tower(16, -66, 150), pulley([16, 7, -63]), stirrup(s.armR.c, [16, 7, -63], X)],
};
export const lateralBand = one(A.lateralDumbbell, (s) => bandFeet(s));
export const lateralSeated: Anim = { ...A.lateralDumbbell, frames: there({ ...SIT, aR: fk([0.02, -1, 0.2], [0.1, -1, 0.1]) }, { ...SIT, aR: RAISED }), eq: (s) => [bench(-16, 16, SEAT, 0, 24), dumbbells(s, [1, 0, -0.45])] };
const TILT = { hip: [1, 77, 22] as V3, t: 0, side: 17, lR: foot(0, 5, 7), lL: foot(0, 5, 5), aL: ik(4, 119, 34, [0, -1, 0]) };
export const lateralLeaning: Anim = {
  ...A.lateralDumbbell,
  frames: there({ ...TILT, aR: fk([0.05, -1, 0.02], [0.15, -1, 0]) }, { ...TILT, aR: fk([0.34, 0.12, 0.93], [0.6, 0.04, 0.8]) }),
  eq: (s) => [rod([4, 0, -34], [4, 165, -34], 2.4, 'eq', -60), disc([4, 1.5, -34], Y, 12, 3), dumbbell(s.armR.c, across(s.armR, X))],
};
const ON_SIDE = { hip: [0, 46, 10] as V3, t: 0, side: -48, lR: foot(12, 5, 34, [1, 0.2, 0.1]), lL: foot(-6, 5, -26, [1, 0.2, 0]), aL: fk([0.9, -0.3, 0.3], [0.5, 0.6, -0.6]) };
export const lateralIncline: Anim = {
  ...A.lateralDumbbell,
  cam: [75, 12],
  frames: there({ ...ON_SIDE, aR: fk([0.45, -0.35, 0.82], [0.5, -0.45, 0.74]) }, { ...ON_SIDE, aR: fk([0.25, 0.75, 0.6], [0.4, 0.7, 0.59]) }),
  eq: (s) => {
    const n: V3 = s.pelvis.R;
    const c = at(s.hip, [s.pelvis.U, 26], [n, -17.5]);
    return [pad(c, s.pelvis.U, n, 66, 26, 6), rod(at(c, [n, -6], [s.pelvis.U, 12]), [0, 0, -38], 2.4, 'eq', -60), rod([0, 1.5, -44], [0, 1.5, 14], 2.4, 'eq', -60), block([-4, 30, 12], Z, Y, [24, 6, 20]), rod([-4, 28, 12], [0, 0, 12], 2.4, 'eq', -60), dumbbell(s.armR.c, across(s.armR, X))];
  },
};

export const frontRaiseBarbell = A.frontRaise(17, (s) => barbell(hands(s), 10));
export const frontRaiseBand = A.frontRaise(14, (s) => bandFeet(s, 4, 11));
export const frontRaiseIncline: Anim = { cam: [35, 12], hi: ['delts'], frames: there({ ...CHEST_ROW, aR: fk(dir(178, 1), dir(176, 1)) }, { ...CHEST_ROW, aR: fk(dir(62, 3), dir(64, 3)) }), eq: (s) => [chestBench(s), neutral(s)] };

const sweep = (deg: number, out: number) => ({ ...STAND, aR: fk(dir(deg, out)) });
export const passThrough: Anim = {
  cam: [55, 12],
  hi: ['delts', 'chest'],
  frames: [F(sweep(158, 32), 0.6, 0.2), F(sweep(80, 32), 0.6), F(sweep(0, 34), 0.6), F(sweep(-75, 38), 0.6), F(sweep(-135, 38), 0.6, 0.3), F(sweep(-75, 38), 0.6), F(sweep(0, 34), 0.6), F(sweep(80, 32), 0.6)],
  eq: (s) => { const n = unit(sub(s.armR.c, s.armL.c)); return rod(at(s.armL.c, [n, -8]), at(s.armR.c, [n, 8]), 1.3); },
};
export const wallSlide: Anim = {
  cam: [60, 10],
  hi: ['upperBack', 'delts'],
  frames: there({ ...STAND, lR: foot(4, 5, 9), aR: fk([-0.06, -0.12, 1], [-0.06, 1, 0.05]) }, { ...STAND, lR: foot(4, 5, 9), aR: fk([-0.06, 0.8, 0.6], [-0.06, 1, 0.12]) }, 1.1, 0.4, 1.1),
  eq: () => wall(-9, -1, 185),
};

export const facePullBand = one(A.facePull, (s) => [tower(86, 0), bandHands(s, [82, 152, 0])]);
export const facePullKneel: Anim = {
  ...A.facePull,
  frames: there({ ...KNEEL, t: -1, sx: 2, aR: ik(54, 101, 6, [0, -0.2, 1]) }, { ...KNEEL, t: -3, aR: ik(13, 110, 27, [-0.75, 0.05, 1]) }),
  eq: (s) => [mat(-50, 20), tower(86, 0), pulley([80, 118, 0]), rope(s, [80, 118, 0], 31)],
};
export const facePullTrx: Anim = { ...A.facePull, cam: [-40, 10], frames: there({ ...lean(42), aR: trxHands(lean(42), 7, [0, -0.3, 1]) }, { ...lean(20), aR: ik(-36, 134, 26, [-0.7, 0.05, 1]) }, 1, 0.35, 1.2), eq: trxRig };

export const externalRotationBand = one(A.externalRotation, (s) => [tower(24, -76, 130), ball([24, 98, -73], 2.6), bandLine([24, 98, -73], s.armR.c), rod(at(mid(s.armR.a, s.armR.b), [Z, -3.5], [Y, -14]), at(mid(s.armR.a, s.armR.b), [Z, -3.5]), 2.2, 'eq2')]);
export const externalRotationBoth: Anim = {
  ...A.externalRotation,
  frames: there({ ...A.EXT, aR: fk([0.05, -1, 0.05], [0.98, 0, -0.18]) }, { ...A.EXT, aR: fk([0.05, -1, 0.05], [0.68, 0, 0.73]) }),
  eq: (s) => bandLine(s.armR.c, s.armL.c),
};
/** Lying on the left side, knees bent, facing +x with the head toward -z */
export const SIDE_LIE = { hip: [0, 15.5, 0] as V3, t: 0, side: -83, look: 0, lR: fk([0.62, -0.02, 0.78], [-0.75, -0.05, 0.66]), lL: fk([0.62, -0.07, -0.78], [-0.75, 0, -0.66]), f: 90, aL: fk([0.78, 0, 0.62], [-0.72, 0.04, 0.69]) };
export const externalRotationLying: Anim = {
  cam: [70, 22],
  hi: ['delts'],
  frames: there({ ...SIDE_LIE, aR: fk([0.05, -0.12, 0.99], [0.78, -0.62, 0]) }, { ...SIDE_LIE, aR: fk([0.05, -0.12, 0.99], [0.5, 0.86, 0.1]) }, 0.9, 0.35, 1.2),
  eq: (s) => [block([0, 0.4, -5], X, Y, [70, 0.8, 190], 'eq2', -120), dumbbell(s.armR.c, Z, 4.2, 6)],
};

const upright = (z: number, eq: (s: Skel) => Shapes, top = z + 1): Anim => ({ ...A.uprightRow, frames: there(aim({ ...STAND }, [13.5, 72, z]), { ...STAND, sh: 1, aR: ik(14, 105, top, [0.05, 0.75, 1]) }), eq });
export const uprightRowDumbbell = upright(18, (s) => dumbbells(s, Z), 23);
export const uprightRowCable = upright(22, (s) => [tower(56, 0, 150), pulley(LOW_PULLEY), cableBar(s, LOW_PULLEY, 6)]);
export const uprightRowEz = upright(20, (s) => ezBar(hands(s)));
export const uprightRowBand = upright(18, (s) => bandFeet(s, 4, 9), 22);
export const uprightRowSmith: Anim = { ...upright(24, (s) => smith(15.5, hands(s)[1], 11)), frames: there(aim({ ...STAND }, [14, 72, 24]), { ...STAND, sh: 1, aR: ik(14, 105, 25, [0.05, 0.75, 1]) }) };

/* ============================== CHEST ============================== */

const wallBody = (deg: number, y: number, f: number): Omit<Pose, 'aR'> => ({ ...A.line(0, y, deg), lR: foot(0, y, 8, [0.3, -1, 0]), f, look: -4 });
export const pushUpWall: Anim = {
  ...A.pushUp,
  cam: [-28, 10],
  frames: [F({ ...wallBody(72, 9.7, 120), aR: ik(88, 116, 24, [-0.4, -1, 0.7]) }, 1, 0.2), F({ ...wallBody(57, 11.3, 135), aR: ik(88, 116, 24, [-0.8, -0.8, 0.9]) }, 0.9, 0.2)],
  eq: () => wall(91.5, 1),
};
export const pushUpWide = A.pushup(34, [-0.6, 0.35, 1], ['chest', 'delts', 'triceps']);
const handleUp = (deg: number, look: number): Pose => ({ ...A.line(0, 13.8, deg), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: A.TOES, look, aR: ik(113, 12, 24, A.PU_POLE) });
export const pushUpHandles: Anim = {
  ...A.pushUp,
  frames: [F(handleUp(25.8, -6), 1, 0.2), F(handleUp(4.5, -8), 0.9, 0.2)],
  eq: (s) => [s.armR.c, s.armL.c].map((h) => [rod(at(h, [X, -8], [Y, -2]), at(h, [X, 8], [Y, -2]), 1.7), [-8, 8].map((d) => [rod(at(h, [X, d], [Y, -2]), [h[0] + d, 1, h[2]], 1.4), rod([h[0] + d, 1.2, h[2] - 5], [h[0] + d, 1.2, h[2] + 5], 1.4)])]),
};
export const pushUpTrx = one(A.pushUpIncline, (s) => [beam(116, 215), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return [rod(h, [116, 215, k * 14], 0.8), rod(at(h, [Z, -6]), at(h, [Z, 6]), 1.7)]; })]);
export const pushUpBand = one(A.pushUp, bandBack);

const floorPress = (low: V3, axis: 'x' | 'z' | 'kb'): Anim => ({
  ...A.benchDumbbell,
  cam: [42, 24],
  hi: ['chest', 'triceps', 'delts'],
  frames: [F({ ...FLOOR, aR: fk([0.06, 1, 0.02], [0.03, 1, -0.04]) }, 1.1, 0.25), F({ ...FLOOR, aR: fk(low, [0, 1, 0]) }, 0.9, 0.3)],
  eq: (s) => [mat(-90, 46), axis === 'kb' ? [kbRacked(s.armR, 1), kbRacked(s.armL, -1)] : dumbbells(s, axis === 'x' ? X : Z)],
});
export const floorPressDumbbell = floorPress([0.7, -0.17, 0.69], 'z');
export const floorPressKettlebell = floorPress([0.7, -0.17, 0.69], 'kb');
export const benchSmith: Anim = { ...A.benchBarbell, frames: [F({ ...LIE, aR: reach(LIE, [-37, 98.5, 26], A.PRESS_POLE) }, 1.1, 0.25), F({ ...LIE, aR: ik(-36, 55, 26, A.PRESS_POLE) }, 0.9, 0.2)], eq: (s) => [FLAT_BENCH, smith(-36.5, hands(s)[1], 14, 170)] };
export const benchNeutral = A.benchPress(ik(-31, 57, 21, [0.6, -1, 0.3]), [-47, 98.8, 18], [0.6, -1, 0.3], ['chest', 'triceps', 'delts'], (s) => dumbbells(s, X));
const BELLY = ck(-24, 10.5, 2, [-0.2, -0.9, 1]);
export const benchSingle = oneArm(A.benchDumbbell, BELLY, (s) => [FLAT_BENCH, dumbbell(s.armR.c, across(s.armR, Z))]);
const PRESS_STAND = { ...STAGGER, t: 10 };
const standPress = (low: V3, high: V3, hi: Anim['hi'], eq: (s: Skel) => Shapes, pole: V3 = [-1, -0.3, 0.9]): Anim => ({
  cam: [48, 10], hi, frames: there({ ...PRESS_STAND, aR: ik(...low, pole) }, { ...PRESS_STAND, aR: reach(PRESS_STAND, high, [-0.6, -0.6, 1], 10) }), eq,
});
const twoCables = (x: number, y: number) => (s: Skel): Shapes => [PULLEYS(x, y, 50), stirrup(s.armR.c, [x, y, 47], Y), stirrup(s.armL.c, [x, y, -47], Y)];
export const chestPressCable = standPress([17, 112, 32], [64, 118, 14], ['chest', 'triceps', 'delts'], twoCables(-46, 122));
export const chestPressBand = standPress([17, 112, 30], [64, 118, 15], ['chest', 'triceps', 'delts'], bandBack);

export const inclineSmith: Anim = { ...A.inclinePress, frames: [F({ ...INC, aR: reach(INC, [-28, 126, 26], [0.3, -1, 0.7]) }, 1.1, 0.25), F({ ...INC, aR: ik(-27, 81, 27, [0.3, -1, 0.7]) }, 0.9, 0.2)], eq: (s) => [incRig(s), smith(-27.5, hands(s)[1], 14, 178)] };
export const inclineNeutral = A.incline(ik(-23, 82, 22, [0.6, -1, 0.3]), [-36, 126.6, 18], (s) => dumbbells(s, X));
export const inclineCable = A.incline(ik(-24, 82, 30, [0.3, -1, 0.7]), [-34, 126.6, 17], (s) => [PULLEYS(-46, 10, 62), stirrup(s.armR.c, [-46, 10, 59]), stirrup(s.armL.c, [-46, 10, -59])]);
export const inclineBand = standPress([17, 114, 30], [54, 148, 14], ['chest', 'delts', 'triceps'], bandBack, [-1, -0.8, 0.7]);
export const inclineLandmine: Anim = {
  ...A.inclineDumbbell,
  cam: [34, 10],
  frames: there({ ...LM_STAND, aR: ik(27, 114, 4, [-0.5, -1, 0.8]) }, { ...LM_STAND, t: 13, aR: reach({ ...LM_STAND, t: 13 }, [60, 154, 4], [0, -1, 0.8]) }),
  eq: (s) => landmine([128, 3, 0], hands(s), 11, 13),
};
export const declineSmith: Anim = { ...A.declinePress, frames: [F({ ...A.DEC, aR: reach(A.DEC, [-34, 102, 26], [0.35, -1, 0.7]) }, 1.1, 0.25), F({ ...A.DEC, aR: ik(-32, 64, 26, [0.35, -1, 0.7]) }, 0.9, 0.2)], eq: (s) => [A.decRig(s), smith(-32.5, hands(s)[1], 14, 170)] };
export const declineCable = standPress([17, 112, 32], [54, 82, 13], ['chest', 'triceps'], twoCables(-40, 182), [-1, 0.2, 0.9]);
export const declineBand = standPress([17, 112, 30], [54, 82, 13], ['chest', 'triceps'], (s) => bandPosts(s, -46, 178, 34), [-1, 0.2, 0.9]);

const INC_FLY = { ...INC, t: -52 };
export const flyInclineDumbbell: Anim = { ...A.dumbbellFly, frames: [F({ ...INC_FLY, aR: fk([0.34, 0.93, 0.18], [0.28, 0.93, -0.24]) }, 1.2, 0.2), F({ ...INC_FLY, aR: fk([0.3, 0.08, 0.95], [0.26, 0.42, 0.87]) }, 1.1, 0.2)], eq: (s) => [incRig(s), dumbbells(s, X)] };
export const flyFloor: Anim = { ...A.dumbbellFly, frames: [F({ ...FLOOR, aR: fk([0.08, 1, 0.2], [0.04, 1, -0.24]) }, 1.2, 0.2), F({ ...FLOOR, aR: fk([0.25, -0.16, 0.95], [0.15, 0.42, 0.89]) }, 1.1, 0.3)], eq: (s) => [mat(-90, 46, 60), dumbbells(s, X)] };
const FLY_STAND = { ...STAGGER, t: 8 };
const standFly = (open: V3[], closed: V3[], eq: (s: Skel) => Shapes): Anim => ({ cam: [55, 10], hi: ['chest'], frames: there({ ...FLY_STAND, aR: fk(open[0], open[1]) }, { ...FLY_STAND, aR: fk(closed[0], closed[1]) }), eq });
const flyCables = (x: number, y: number) => (s: Skel): Shapes => [PULLEYS(x, y), stirrup(s.armR.c, [x, y, 73], across(s.armR, Y)), stirrup(s.armL.c, [x, y, -73], across(s.armL, Y))];
const MID_OPEN: V3[] = [flat(80, -4), flat(58, -2)];
const MID_SHUT: V3[] = [flat(4, -4), flat(-20, -4)];
export const flyCableMid = standFly(MID_OPEN, MID_SHUT, flyCables(-20, 124));
export const flyBand = standFly(MID_OPEN, MID_SHUT, (s) => bandPosts(s, -34, 122, 60));
export const flyCableLow = standFly([[0.2, -0.72, 0.66], [0.45, -0.62, 0.64]], [[0.86, 0.1, 0.1], [0.84, 0.38, -0.38]], flyCables(-20, 10));
export const flyCableSingle: Anim = { ...oneArm(flyCableMid, ON_HIP, (s) => [tower(-20, 76), pulley([-20, 124, 73]), stirrup(s.armR.c, [-20, 124, 73], across(s.armR, Y))]) };
export const flyCableLying: Anim = { ...A.dumbbellFly, eq: (s) => [FLAT_BENCH, PULLEYS(-46, 12, 92), stirrup(s.armR.c, [-46, 12, 89], X), stirrup(s.armL.c, [-46, 12, -89], X)] };

const overBench = (z: number, eq: (s: Skel) => Shapes): Anim => ({ ...A.pullover, frames: [F(arc({ ...LIE, aR: ik(-46, 96, z, [0.3, 0, 1]) }), 1.2, 0.2), F(arc({ ...LIE, aR: ik(-99, 52, z, [0, 0.3, 1]) }), 1.2, 0.3)], eq: (s) => [FLAT_BENCH, eq(s)] });
export const pulloverBarbell = overBench(13, (s) => ezBar(hands(s)));
export const pulloverKettlebell = overBench(4.5, (s) => kettlebell(hands(s), A.armLine(s)));
export const pulloverCable = overBench(12, (s) => [tower(-140, 0, 130), pulley([-134, 40, 0]), cableBar(s, [-134, 40, 0], 8)]);
const PO_SIT = { ...SIT, t: -8 };
export const pulloverMachine: Anim = {
  cam: [35, 12],
  hi: ['lats', 'chest'],
  frames: there({ ...PO_SIT, aR: fk(dir(-6, 2), dir(12, -6)) }, { ...PO_SIT, aR: fk(dir(142, 2), dir(112, -10)) }, 1.1, 0.4, 1.3),
  eq: (s) => [seat(0, SEAT), backPad(s, 50), rod([-22, 0, 0], [-22, 110, 0], 2.8, 'eq', -60), both((k) => { const o: V3 = [s.armR.a[0], s.armR.a[1], k * 30]; const h = k > 0 ? s.armR.c : s.armL.c; return [disc(o, Z, 5, 4), rod(o, [h[0], h[1], k * 30], 1.9), rod([-22, 92, k * 30], o, 2, 'eq', -60)]; }), rod([-22, 92, -30], [-22, 92, 30], 2, 'eq', -60), rod([s.armR.c[0], s.armR.c[1], -30], [s.armR.c[0], s.armR.c[1], 30], 1.7)],
};

/* ============================== TRICEPS ============================== */

export const tricepExtEz: Anim = { ...A.tricepExtBoth, frames: there({ ...STAND, aR: fk([0.1, 0.99, 0.02], [-0.74, -0.62, -0.12]) }, { ...STAND, aR: fk([0.04, 0.99, 0], [-0.02, 0.99, -0.08]) }, 0.9, 0.35, 1.1), eq: (s) => ezBar(hands(s)) };
export const tricepExtBand = one(A.tricepExtBoth, (s) => [bandLine([-19, 1.2, 0], hands(s))], { frames: repose(A.tricepExtBoth, { ...STAGGER, t: 3 }) });
export const tricepExtKettlebell = one(A.tricepExtBoth, (s) => kettlebell(hands(s)));
export const tricepExtPlate = one(A.tricepExtBoth, (s) => plate(at(hands(s), [Y, -9]), X, 11));
export const tricepExtMachine: Anim = {
  ...A.tricepExtBoth,
  cam: [38, 14],
  frames: there({ ...A.PREACH, t: 6, aR: fk(dir(112), dir(12)) }, { ...A.PREACH, t: 6, aR: fk(dir(112), dir(118)) }, 0.9, 0.35, 1.2),
  eq: (s) => {
    const m = mid(mid(s.armR.a, s.armR.b), mid(s.armL.a, s.armL.b));
    const p: V3 = [s.armR.b[0], s.armR.b[1], 0];
    return [seat(-2, SEAT), pad(at(m, [dir(112), 6], [dir(202), 3.8]), dir(112), dir(22), 26, 46, 6, 0), rod(at(m, [dir(112), 10], [dir(202), 9]), [26, 2, 0], 2.6, 'eq', -60), rod([-4, 1.5, 0], [40, 1.5, 0], 2.4, 'eq', -60), both((k) => { const o = at(p, [Z, k * 27]); return [disc(o, Z, 5, 4), rod(o, [s.armR.c[0], s.armR.c[1], k * 27], 1.8), rod([26, 30, k * 27], o, 1.8, 'eq', -60)]; }), rod([26, 30, -27], [26, 30, 27], 1.8, 'eq', -60), rod([s.armR.c[0], s.armR.c[1], -27], [s.armR.c[0], s.armR.c[1], 27], 1.7)];
  },
};
export const tricepSingleCable = one(A.tricepExtSingle, (s) => [tower(-62, 14, 150), pulley([-56, 60, 14]), stirrup(s.armR.c, [-56, 60, 14], Z)], { frames: repose(A.tricepExtSingle, { ...OVER, t: 6, look: 0 }), cam: [35, 10] });
export const tricepSingleBand = one(A.tricepExtSingle, (s) => bandLine([-19, 1.2, 10], s.armR.c), { frames: repose(A.tricepExtSingle, { ...STAGGER, t: 3, lR: STAGGER.lL, lL: STAGGER.lR, f: 116, fL: 90 }), cam: [40, 10] });
export const tricepSingleKettlebell = one(A.tricepExtSingle, (s) => kettlebell(s.armR.c, [-0.25, -1, 0.1]));
const SKULL_UP = fk(dir(-10, -1), dir(-7, -3));
const SKULL_LOW = fk(dir(-12, -1), dir(-134, -3));
const HOLD_BELLY = ck(-24, 10.5, 2, [-0.2, -0.9, 1]);
const skull = (base: Omit<Pose, 'aR'>, eq: (s: Skel) => Shapes, low = SKULL_LOW, up = SKULL_UP): Anim => ({ ...A.skullCrusher, frames: [F({ ...base, aR: up }, 1.1, 0.25), F({ ...base, aR: low }, 0.9, 0.2)], eq });
export const skullDumbbell = skull(LIE, (s) => [FLAT_BENCH, neutral(s)]);
export const skullSingle = skull({ ...LIE, aL: HOLD_BELLY }, (s) => [FLAT_BENCH, dumbbell(s.armR.c, hammer(s.armR))]);
export const skullBarbell = skull(LIE, (s) => [FLAT_BENCH, barbell(hands(s), 11)]);
/** Low pulley behind the head; the pull keeps tension on the arms at the top */
const HEAD_PULLEY: V3 = [-128, 26, 0];
const headTower: Shapes = [tower(-134, 0, 130), pulley(HEAD_PULLEY)];
export const skullCable = skull(LIE, (s) => [FLAT_BENCH, headTower, cableBar(s, HEAD_PULLEY, 8)]);
const SKULL_ROPE_LOW = fk(dir(-12, 1), dir(-134, -14));
export const skullRope = skull(LIE, (s) => [FLAT_BENCH, headTower, rope(s, HEAD_PULLEY, 14)], SKULL_ROPE_LOW, fk(dir(-10, 1), dir(-7, -9)));
export const skullBand = skull(LIE, (s) => [FLAT_BENCH, tower(-130, 0, 60), bandHands(s, [-126, 24, 0])]);
export const skullFloor = skull(FLOOR, (s) => [mat(-90, 46), ezBar(hands(s))]);
export const skullIncline = skull({ ...INC, t: -50 }, (s) => [incRig(s), ezBar(hands(s))], fk(dir(-4, -1), dir(-124, -3)), fk(dir(2, -1), dir(4, -3)));
export const tricepSingleLying = skullSingle;

export const dipsBand: Anim = { ...A.dipsAssisted, eq: (s) => { const m = mid(s.legR.b, s.legL.b); return [A.dipBars, bandLine([4, 101, 22], [m[0] - 5, m[1] - 5, 11], [m[0] - 5, m[1] - 5, -11], [4, 101, -22])]; } };
const DIP_LEGS = fk(dir(178), dir(262));
export const dipsUpright: Anim = {
  ...A.dips,
  hi: ['triceps', 'delts'],
  frames: [F({ hip: [1, 110.8], t: 1, lR: DIP_LEGS, f: 230, aR: ik(3, A.DIP_Y, 20, [-1, 0.1, 0.1]) }, 1, 0.25), F({ hip: [6, 89.5], t: 5, lR: DIP_LEGS, f: 230, aR: ik(3, A.DIP_Y, 20, [-1, 0.3, 0.1]) }, 0.95, 0.2)],
  eq: () => both((k) => [rod([-34, 99, k * 20], [36, 99, k * 20], 1.8), rod([-30, 0, k * 20], [-30, 99, k * 20], 2.2, 'eq', -60), rod([32, 0, k * 20], [32, 99, k * 20], 2.2, 'eq', -60)]),
};
const DIP_SIT = { ...SIT, t: 5 };
export const dipsMachine: Anim = {
  ...A.dips,
  frames: there({ ...DIP_SIT, aR: ik(6, 66, 24, [-1, 0.2, 0.15]) }, { ...DIP_SIT, aR: ik(8, 40, 24, [-1, 0.2, 0.15]) }, 0.9, 0.35, 1.1),
  eq: (s) => [seat(0, SEAT, 28, 24), pad([-9, 66, 0], Y, X, 42, 24, 6), rod([-18, 0, 0], [-18, 82, 0], 2.8, 'eq', -60), roller([20, 55.5, 0], 17, 4), rod([-46, 1.5, 0], [10, 1.5, 0], 2.4, 'eq', -60), rod([-46, 0, 0], [-46, 58, 0], 2.4, 'eq', -60), rod([-46, 58, -28], [-46, 58, 28], 2.2, 'eq', -60), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return [lever([-46, 58, k * 28], [h[0], h[1] - 1, k * 28], X), rod([h[0], h[1] - 1, k * 28], h, 1.5)]; })],
};
export const benchDipsBent: Anim = {
  ...A.benchDips,
  frames: [F({ hip: [3, 47], t: -4, lR: foot(36, 5, 9, [0.4, 1, 0]), aR: ik(-10, 39.5, 19, [-1, 0, 0.1]) }, 1, 0.25), F({ hip: [6, 30], t: -4, lR: foot(36, 5, 9, [0.4, 1, 0]), aR: ik(-10, 39.5, 19, [-1, 0.1, 0.1]) }, 0.95, 0.2)],
};

export const pushDownV = A.pushdown(-16, -9, (s) => vBar(s, A.HIGH));
export const pushDownReverse = A.pushdown(-6, -6, (s) => cableBar(s, A.HIGH, 6));
export const pushDownBand: Anim = { ...A.pushdown(-8, -2, () => []), eq: (s) => [tower(58, 0), bandHands(s, [54, 182, 0])] };
const PD_SIT = { ...SIT, t: 2 };
export const pushDownMachine: Anim = {
  ...A.pushDown,
  frames: there({ ...PD_SIT, aR: fk(PD_ELBOW, dir(62, 2)) }, { ...PD_SIT, aR: fk(PD_ELBOW, dir(150, 2)) }, 0.8, 0.35, 0.9),
  eq: (s) => [seat(0, SEAT, 28, 24), pad([-10, 70, 0], Y, X, 44, 24, 6), rod([-18, 0, 0], [-18, 90, 0], 2.8, 'eq', -60), both((k) => { const o: V3 = [s.armR.b[0], s.armR.b[1], k * 27]; const h = k > 0 ? s.armR.c : s.armL.c; return [disc(o, Z, 5, 4), rod(o, [h[0], h[1], k * 27], 1.8), rod([h[0], h[1], k * 27], h, 1.6), rod([-18, o[1], k * 27], o, 2, 'eq', -60)]; }), rod([-18, s.armR.b[1], -27], [-18, s.armR.b[1], 27], 2, 'eq', -60)],
};

export const closeGripSmith: Anim = { ...A.closeGripBench, frames: [F({ ...LIE, aR: reach(LIE, [-35, 98, 17], [0.5, -1, 0.42]) }, 1.1, 0.25), F({ ...LIE, aR: ik(-34, 55.5, 17, [0.5, -1, 0.42]) }, 0.9, 0.2)], eq: (s) => [FLAT_BENCH, smith(-34.5, hands(s)[1], 14, 170)] };
export const closeGripDumbbell = A.benchPress(ik(-32, 57.5, 8, [0.6, -1, 0.6]), [-46, 99, 8], [0.6, -1, 0.5], ['triceps', 'chest', 'delts'], (s) => dumbbells(s, X));
export const closeGripEz = A.benchPress(ik(-31, 55.5, 13, [0.5, -1, 0.5]), [-46, 99, 13], [0.5, -1, 0.5], ['triceps', 'chest', 'delts'], (s) => ezBar(hands(s)));
export const closeGripFloor: Anim = { ...floorPress([0.93, -0.17, 0.2], 'z'), hi: ['triceps', 'chest', 'delts'], eq: (s) => [mat(-90, 46), barbell(hands(s), 14)] };

const KICK_BENT = fk(dir(-108, 3), dir(172));
export const kickbackCable = one(A.kickback, (s) => [tower(76, 14, 150), pulley([70, 60, 14]), stirrup(s.armR.c, [70, 60, 14], hammer(s.armR))]);
export const kickbackBoth: Anim = { ...A.kickback, frames: there({ ...HINGE, aR: KICK_BENT }, { ...HINGE, aR: fk(dir(-108, 3), dir(-112)) }, 0.8, 0.45, 0.9), eq: neutral };
export const kickbackBand = one(A.kickback, (s) => bandLine([10, 1.2, 10], [6, 1.2, 14], s.armR.c), { frames: there({ ...KICK, aR: fk(dir(-108, 3), dir(160)) }, { ...KICK, aR: fk(dir(-108, 3), dir(-112)) }, 0.8, 0.45, 0.9) });
