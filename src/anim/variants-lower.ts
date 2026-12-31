import {
  at, dir, mid, sub, unit, type Anim, type Frame, type Pose, type Shapes, type Skel, type V3,
} from './engine';
import {
  X, Y, Z, across, ball, bandFeet, bandHands, bandLine, backPad, barbell, beam, bench, bigBall, block, both, boxStep, cable, chinBar, disc, dumbbell,
  dumbbells, hands, hangingDb, hexBar, kettlebell, kettlebells, landmine, loopBand, mat, pad, plate, pulley, rod, roller, rope, seat, smith, stack,
  stirrup, tower, wall,
} from './kit';
import * as A from './animations';
import {
  BACK_GRIP, BSS, F, GOB, HANG, L, LEG_SEAT, LP, ONE_LEG, ON_HIP, PALLOF, PRESS_DIR, PRONE, RDL, SEAT, SIT, SQ, STAND, aim, backBar, ck, deep, fk,
  foot, hang, ik, line, reach, seatedCalf, shinRoller, stepFrames, there,
} from './animations';
import {
  FLOOR, KNEEL, SIDE_LIE,
} from './variants-upper';

/* Other ways to do the leg, core and cardio exercises. */

const one = (a: Anim, eq: (s: Skel) => Shapes, over: Partial<Anim> = {}): Anim => ({ ...a, ...over, eq });
const holding = (a: Anim, p: Partial<Pose>, eq?: Anim['eq'], over: Partial<Anim> = {}): Anim => ({ ...a, ...over, frames: a.frames.map((f) => ({ ...f, pose: { ...f.pose, ...p } })), eq });
/** Ankle strap with a cable */
const cuff = (ankle: V3, from: V3): Shapes => [cable(from, ankle), roller(ankle, 2.2, 5, Y)];
const cuffBand = (ankle: V3, from: V3): Shapes => [ball(from, 2.6), bandLine(from, ankle), roller(ankle, 1.6, 4.8, Y)];
const chair = (x: number, top = SEAT): Shapes => [bench(x - 16, x + 16, top, 0, 34), block([x - 14, top + 20, 0], Y, X, [40, 4, 34])];
const chestKb = (s: Skel): Shapes => kettlebell(at(hands(s), [X, 1]), [0.12, -1, 0]);

/* ============================== SQUATS ============================== */

const TRUNK = -22;
const hackHip = (d: number): [number, number] => [-8 + d * 0.375, 78 - d * 0.927];
const HACK = { t: TRUNK, lR: foot(24, 11, 12, [1, 0.3, 0.3]), f: 80, to: 12, look: 12, aR: ck(1, 13, 20, [-0.2, -1, 0.5]) };
export const squatHack: Anim = {
  ...A.squat,
  frames: [F({ hip: hackHip(2), ...HACK }, 1.2, 0.25), F({ hip: hackHip(38), ...HACK }, 1, 0.2)],
  eq: (s) => {
    const u = s.pelvis.U;
    const n = s.pelvis.D;
    const b = at(s.hip, [n, -7.8]);
    return [
      pad(at(b, [u, 24]), u, n, 62, 26, 6),
      both((k) => [rod(at([-10, 0, k * 24], [Y, 4]), at([-74, 158, k * 24]), 2.2, 'eq', -60), rod([-74, 0, k * 24], [-74, 158, k * 24], 2.2, 'eq', -60), rod([-74, 1.5, k * 24], [48, 1.5, k * 24], 2.2, 'eq', -60), block(at(k > 0 ? s.armR.a : s.armL.a, [u, 7.5]), n, u, [22, 5, 9], 'eq2', 0), rod(at(k > 0 ? s.armR.c : s.armL.c, [u, 5]), at(k > 0 ? s.armR.c : s.armL.c, [u, -5]), 1.7), disc(at(b, [u, 34], [n, -8], [Z, k * 32]), Z, 13, 5, 'eq2')]),
      rod(at(b, [u, 34], [n, -8], [Z, -30]), at(b, [u, 34], [n, -8], [Z, 30]), 1.8, 'eq', -60),
      block([28, 6.5, 0], dir(80), dir(-10), [36, 4, 52], 'eq'),
    ];
  },
};
const WIDE = { lR: foot(0, 5, 31, [0.8, 0, 1]), to: 38 };
export const squatSumo: Anim = {
  ...A.squat,
  cam: [52, 10],
  hi: ['quads', 'glutes', 'adductors'],
  frames: [F(aim({ hip: [0.5, 75.8], t: 1, ...WIDE }, [10, 68, 4]), 1.2, 0.2), F(aim({ hip: [-15, 41], t: 24, look: -10, ...WIDE }, [8, 20, 4]), 1, 0.2)],
  eq: hangingDb,
};
const NARROW = { lR: foot(0, 5, 8, [1, 0, 0.02]), to: 4 };
export const squatDumbbell: Anim = {
  ...A.squat,
  frames: [F({ hip: [0, 79.5], t: 2, ...NARROW, aR: HANG }, 1.1, 0.2), F({ hip: [-21, 44], t: 34, look: -14, ...NARROW, aR: fk(dir(176, 9), dir(180, 2)) }, 1, 0.2)],
  eq: (s) => dumbbells(s, X),
};
const SQ_BAND = ck(-3, 13, 17, [-0.6, -1, 0.5]);
export const squatBand = holding(A.squat, { aR: SQ_BAND }, (s) => bandFeet(s, 2, 14));
const STRAP: V3 = [92, 205, 0];
const strapLines = (s: Skel): Shapes => [beam(92, 205), [s.armR, s.armL].map((a) => [rod(STRAP, a.c, 0.8), rod(at(a.c, [Z, -6]), at(a.c, [Z, 6]), 1.7)])];
export const squatTrx: Anim = {
  ...A.squat,
  cam: [36, 10],
  frames: [F({ hip: [0, 79.5], t: 2, ...SQ, aR: ik(38, 112, 10, [-0.6, -1, 0.3]) }, 1.1, 0.2), F({ hip: [-22, 36], t: 24, look: -8, ...SQ, aR: ik(48, 98, 10, [-0.2, -1, 0.2]) }, 1, 0.2)],
  eq: strapLines,
};
export const squatLandmine: Anim = {
  ...A.squat,
  cam: [32, 10],
  frames: [F({ hip: [-2, 79.4], t: 8, ...SQ, aR: ck(-7, 17, 4, [-0.6, -1, 0.7]) }, 1.1, 0.2), F({ hip: [-15, 35], t: 26, look: -10, ...SQ, aR: ck(-7, 17, 4, [-0.6, -1, 0.7]) }, 1, 0.2)],
  eq: (s) => landmine([134, 3, 0], hands(s), 11, 13),
};
const WALL_FEET = { lR: foot(17, 5, 11, [1, 0, 0.25]), to: 10 };
export const squatWallBall: Anim = {
  ...A.squat,
  frames: [F({ hip: [0, 77.4], t: 0, ...WALL_FEET, aR: HANG }, 1.2, 0.2), F({ hip: [-6, 43], t: 0, ...WALL_FEET, aR: fk(dir(110, 4), dir(98, -6)) }, 1, 0.3)],
  eq: (s) => [wall(-46, -1, 175), bigBall(at(s.hip, [Y, 12], [X, -26.5]), 19.5)],
};
export const wallSit: Anim = {
  ...A.squat,
  hi: ['quads'],
  frames: [F({ hip: [0, 64], t: 0, lR: foot(37, 5, 10), aR: fk(dir(168, 6), dir(158, 0)) }, 1.1, 0.1), F({ hip: [0, 43], t: 0, lR: foot(37, 5, 10), aR: fk(dir(168, 6), dir(132, 0)) }, 1.1, 2)],
  eq: () => wall(-8, -1, 165),
};
export const squatCableGoblet = one(A.squatGobletKb, (s) => [tower(62, 0, 130), pulley([56, 7, 0]), rope(s, [56, 7, 0], 10)]);

/* ============================== LUNGES ============================== */

const sideUp: Pose = { hip: [1, 79.9, 0], t: 0, aR: ck(-10, 14, 4, [-0.4, -1, 0.8]), lR: foot(0, 5, 9), lL: foot(0, 5, 9) };
const sideMid: Pose = { ...sideUp, hip: [-3, 72, 22], t: 12, lR: foot(0, 12, 48), lL: foot(0, 5, 9) };
const sideDeep: Pose = { ...sideUp, hip: [-17, 48, 46], t: 34, look: -8, lR: foot(0, 5, 62, [1, 0, 0.15]), lL: foot(0, 5, 9) };
const mirror = (p: Pose): Pose => ({ ...p, hip: [p.hip[0], p.hip[1], -(p.hip[2] ?? 0)], lR: p.lL ?? p.lR, lL: p.lR, aR: p.aL ?? p.aR, aL: p.aL ? p.aR : undefined, f: p.fL ?? p.f, fL: p.f });
const bothSides = (up: Pose, m: Pose, d: Pose): Frame[] => [F(up, 0.45, 0.2), F(m, 0.5), F(d, 0.5, 0.25), F(m, 0.45), F(mirror(up), 0.45, 0.2), F(mirror(m), 0.5), F(mirror(d), 0.5, 0.25), F(mirror(m), 0.45)];
export const lungeSide: Anim = { ...A.lungeForward, cam: [62, 10], hi: ['quads', 'glutes', 'adductors'], frames: bothSides(sideUp, sideMid, sideDeep), eq: undefined };
export const lungeGoblet = holding(A.lungeForward, { aR: GOB }, chestKb);
export const lungeBarbell = holding(A.lungeReverse, { aR: BACK_GRIP }, (s) => barbell(backBar(s), 14));
const smithSplit = (a: Anim): Anim => holding(a, { aR: BACK_GRIP }, (s) => { const b = backBar(s); return smith(b[0], b[1], 14); });
export const splitSquatSmith: Anim = { ...smithSplit(A.splitSquat), frames: [F({ ...deep(0), hip: [0, 71], t: 4, aR: BACK_GRIP }, 1.1, 0.2), F({ ...deep(0), aR: BACK_GRIP }, 1, 0.25)] };
export const lungeSupported: Anim = {
  ...A.splitSquat,
  frames: [F({ ...deep(0), hip: [-2, 71], t: 2, aL: ik(38, 106, 20, [-0.5, -1, 0.4]) }, 1.1, 0.2), F({ ...deep(0), aL: ik(38, 92, 20, [-0.5, -1, 0.4]) }, 1, 0.25)],
  eq: () => [rod([39, 0, -20], [39, 135, -20], 2.6, 'eq', -60), disc([39, 1.5, -20], Y, 11, 3)],
};
const curtsyDeep: Pose = { hip: [-10, 49, 3], t: 12, aR: ck(-10, 14, 4, [-0.4, -1, 0.8]), lR: foot(0, 5, 9, [1, 0, 0.1]), lL: foot(-42, 13.8, -20, [0.6, -1, 0.3]), f: 90, fL: 158 };
const curtsyMid: Pose = { ...curtsyDeep, hip: [-4, 72, 2], t: 6, lL: foot(-26, 18, -4), fL: 135 };
const curtsyUp: Pose = { ...sideUp, f: 90, fL: 90 };
export const lungeCurtsy: Anim = { ...A.lungeForward, cam: [42, 10], hi: ['glutes', 'quads', 'abductors'], frames: bothSides(curtsyUp, curtsyMid, curtsyDeep), eq: undefined };

/* ============================== LEG PRESS ============================== */

const HP = { hip: [0, 44] as [number, number], t: -14, f: 0, aR: ik(-2, 40, 20, [-1, 0.2, 0.4]) };
const seatedPress = (s: Skel): Shapes => {
  const x = s.legR.c[0] + 4.5;
  return [seat(0, SEAT, 28, 30), backPad(s, 54), rod([-20, 0, 0], [-16, 70, 0], 2.6, 'eq', -60), block([x + 1.5, 58, 0], Y, X, [44, 3, 50]), rod([x + 3, 48, 0], [x + 14, 14, 0], 2.4), rod([-20, 1.5, 0], [120, 1.5, 0], 2.6, 'eq', -60), rod([-20, 14, 0], [120, 14, 0], 2, 'eq', -60), stack(112, s.p.w), both((k) => [rod([-6, 39, k * 20], [4, 39, k * 20], 1.8), rod([-2, 39, k * 20], [-2, 30, k * 14], 1.6)])];
};
export const legPressSeated: Anim = {
  ...A.legPress,
  frames: [F({ ...HP, lR: foot(72, 55, 12, [0, 1, 0.1]), p: { w: 1 } }, 1.1, 0.25), F({ ...HP, lR: foot(44, 55, 12, [0, 1, 0.2]), p: { w: 0 } }, 1, 0.2)],
  eq: seatedPress,
};
export const legPressSingle = holding(A.legPress, { lL: foot(30, 5, 13), fL: 90 }, (s) => A.legPress.eq!({ ...s, legL: { ...s.legL, c: [s.legR.c[0], s.legR.c[1], -s.legR.c[2]] } }));
const lpHigh = (d: number): Pose => { const c = at([50.5, 85.5, 0], [PRESS_DIR, -d], [unit([-1, 1, 0]), 9]); return { ...LP, lR: foot(c[0], c[1], 21, [-1, 1, 0.75]), to: 0 }; };
export const legPressWide: Anim = {
  ...A.legPress,
  hi: ['glutes', 'hamstrings', 'adductors', 'quads'],
  frames: [F(lpHigh(4), 1.1, 0.25), F(lpHigh(27), 1, 0.2)],
  eq: (s) => A.legPress.eq!({ ...s, legR: { ...s.legR, c: at(s.legR.c, [unit([-1, 1, 0]), -9]) }, legL: { ...s.legL, c: at(s.legL.c, [unit([-1, 1, 0]), -9]) } }),
};
const BAND_LP = { ...FLOOR, lL: FLOOR.lR, fL: 90 };
export const legPressBand: Anim = {
  ...A.legPress,
  cam: [28, 14],
  frames: [F({ ...BAND_LP, f: 40, lR: fk(dir(48), dir(48)), aR: ik(-20, 24, 20, [-1, -0.3, 0.6]) }, 1.1, 0.25), F({ ...BAND_LP, f: 20, lR: fk(dir(-14), dir(82)), aR: ik(-20, 24, 20, [-1, -0.3, 0.6]) }, 1, 0.2)],
  eq: (s) => { const m = at(mid(s.heelR, s.toeR), [unit(sub(s.legR.c, s.legR.b)), 3]); return [mat(-84, 48), bandLine(s.armR.c, at(m, [Z, 4]), at(m, [Z, -4]), s.armL.c)]; },
};

/* ============================== LEG CURL / EXTENSION ============================== */

/** Lying on the back with the shoulders on the floor and the hips lifted to `y` */
const lifted = (y: number, x = 0): Omit<Pose, 'lR'> => ({ hip: [x, y], t: -(90 + Math.asin(Math.min(1, (y - 9.3) / 48)) * 57.3), look: 14 + y * 0.72, aR: ik(-8, 3.6, 25, [0, 0.2, 1]) });
export const legCurlBall: Anim = {
  ...A.legCurl,
  cam: [28, 12],
  hi: ['hamstrings', 'glutes'],
  frames: there({ ...lifted(25), lR: foot(72, 45, 8, [0, 1, 0]), f: 12, p: { x: 74 } }, { ...lifted(33, -2), lR: foot(30, 46, 8, [0, 1, 0]), f: 72, p: { x: 40 } }, 1.2, 0.35, 1.4),
  eq: (s) => [mat(-80, 14), bigBall([s.p.x, 20, 0], 20)],
};
export const legCurlSlider: Anim = {
  ...legCurlBall,
  frames: there({ ...lifted(13), lR: foot(74, 6.5, 8, [0, 1, 0]), f: 30 }, { ...lifted(29, -3), lR: foot(34, 6, 10, [0.4, 1, 0]), f: 82 }, 1.2, 0.35, 1.5),
  eq: (s) => [mat(-80, 14), [s.heelR, s.heelL].map((h) => disc([h[0], 1, h[2]], Y, 7, 2, 'eq2'))],
};
export const legCurlTrx: Anim = {
  ...legCurlBall,
  frames: there({ ...lifted(26), lR: foot(73, 40, 8, [0, 1, 0]), f: 10 }, { ...lifted(34, -2), lR: foot(32, 44, 8, [0, 1, 0]), f: 50 }, 1.2, 0.35, 1.4),
  eq: (s) => [mat(-80, 14), beam(58, 190), [s.legR.c, s.legL.c].map((c, i) => [rod([58, 190, i ? -5 : 5], at(c, [Y, 5]), 0.8), { k: 'ring' as const, p: at(c, [Y, 0]), n: X, R: 6, r: 1.1, c: 'eq' as const }])],
};
const PRONE_FLOOR = { hip: [0, 8.8] as [number, number], t: 88, look: -14, aR: ik(68, 4, 15, [0, 0, 1]) };
export const legCurlBand: Anim = {
  ...A.legCurlLying,
  frames: there({ ...PRONE_FLOOR, lR: fk(dir(270), dir(272)), f: 268 }, { ...PRONE_FLOOR, lR: fk(dir(270), dir(364)), f: 280 }),
  eq: (s) => [mat(-88, 84), rod([-140, 0, 0], [-140, 40, 0], 2.6, 'eq', -60), disc([-140, 1.5, 0], Y, 11, 3), ball([-138, 9, 0], 2.6), bandLine([-138, 9, 0], at(s.legR.c, [X, 0]), at(s.legL.c, [X, 0]), [-138, 9, 0])],
};
export const legCurlDumbbell: Anim = {
  ...A.legCurlLying,
  frames: there({ ...PRONE, lR: fk(dir(269, 0), dir(265, -5)), f: 180 }, { ...PRONE, lR: fk(dir(269, 0), dir(352, -5)), f: 262 }),
  eq: (s) => { const d = unit(sub(mid(s.legR.c, s.legL.c), mid(s.legR.b, s.legL.b))); return [pad([18, 39, 0], X, Y, 100, 26, 6), both((k) => [rod([-22, 0, k * 9], [-22, 33, k * 9], 1.8, 'eq', -65), rod([58, 0, k * 9], [58, 33, k * 9], 1.8, 'eq', -65)]), dumbbell(at(mid(s.legR.c, s.legL.c), [d, 4]), d, 6, 8)]; },
};
const STAND_CURL = { ...ONE_LEG, aR: ik(40, 104, 13, [-0.3, -1, 0.4]) };
export const legCurlCable: Anim = {
  ...A.legCurlStanding,
  frames: there({ ...STAND_CURL, lR: fk(dir(178), dir(184)), f: 95 }, { ...STAND_CURL, lR: fk(dir(180), dir(276)), f: 186 }),
  eq: (s) => [tower(52, 0, 150), rod([46, 104, -18], [46, 104, 18], 1.7), pulley([46, 8, 9]), cuff(s.legR.c, [46, 8, 9])],
};

export const legExtensionSingle = holding(A.legExtension, { lL: A.legExtension.frames[0].pose.lR, fL: 95 }, (s) => [seat(6, LEG_SEAT, 44, 30), backPad(s, 50), shinRoller(s, -1, true), both((k) => [rod([6, 47, k * 20 - 4], [6, 47, k * 20 + 4], 1.8), rod([6, 47, k * 20], [6, 38, k * 15], 1.5)])]);
const CHAIR_SIT = { hip: [0, 44] as [number, number], t: -2, aR: ik(2, 41, 19, [-1, 0.1, 0.4]), lL: foot(37, 5, 10), fL: 90 };
const kick = (eq: (s: Skel) => Shapes): Anim => ({ ...A.legExtension, frames: there({ ...CHAIR_SIT, lR: fk(dir(91), dir(178)), f: 90 }, { ...CHAIR_SIT, lR: fk(dir(90), dir(93)), f: 8 }), eq: (s) => [chair(0), eq(s)] });
export const legExtensionBand = kick((s) => cuffBand(s.legR.c, [-12, 8, 13]));
export const legExtensionCable = kick((s) => [tower(-54, 9, 130), pulley([-48, 8, 9]), cuff(s.legR.c, [-48, 8, 9])]);
export const legExtensionFree = kick(() => []);

/* ============================== HIPS: IN AND OUT ============================== */

const POST: Shapes = [rod([30, 0, -14], [30, 116, -14], 2.6, 'eq', -60), disc([30, 1.5, -14], Y, 11, 3)];
const SWEEP = { hip: [0, 81] as [number, number], t: 0, lL: foot(0, 6, 7), fL: 90, aL: ik(29, 100, 14, [-0.6, -1, 0.4]), aR: ON_HIP };
const legIn = fk([0.2, -0.97, -0.18]);
const legOut = fk([0.04, -0.87, 0.5]);
const sweepLeg = (out: boolean, eq: (s: Skel) => Shapes): Anim => ({
  cam: [62, 10],
  hi: out ? ['abductors', 'glutes'] : ['adductors'],
  frames: out ? there({ ...SWEEP, lR: fk([0.1, -0.99, 0.02]) }, { ...SWEEP, lR: fk([0, -0.83, 0.56]) }) : there({ ...SWEEP, lR: legOut }, { ...SWEEP, lR: legIn }),
  eq: (s) => [POST, block([2, 0.5, -9], X, Y, [24, 1, 16], 'eq2', -120), eq(s)],
});
export const adductorCable = sweepLeg(false, (s) => [tower(2, 92, 130), pulley([2, 8, 88]), cuff(s.legR.c, [2, 8, 88])]);
export const adductorBand = sweepLeg(false, (s) => [rod([2, 0, 84], [2, 60, 84], 2.4, 'eq', -60), disc([2, 1.5, 84], Y, 11, 3), cuffBand(s.legR.c, [2, 9, 82])]);
export const abductorCable = sweepLeg(true, (s) => [tower(10, -80, 130), pulley([10, 8, -76]), cuff(s.legR.c, [10, 8, -76])]);
const squeeze = (z: number): Pose => ({ ...SIT, t: 0, aR: ik(4, 41, 19, [-1, 0.1, 0.4]), lR: { k: 'fk', u: unit([1, -0.02, (z - 8) / 38]), l: unit([0, -1, 0]) }, p: { r: z - 5 } });
export const adductorBall: Anim = { cam: [62, 14], hi: ['adductors'], frames: there(squeeze(16.5), squeeze(14.6), 0.8, 1, 0.8), eq: (s) => [chair(0), bigBall([s.legR.b[0] - 5, s.legR.b[1] + 1, 0], s.p.r)] };

const sideMat: Shapes = block([0, 0.4, 8], X, Y, [70, 0.8, 200], 'eq2', -120);
const SIDE_LONG: Pose = { ...SIDE_LIE, look: 0, lR: fk([0.02, -0.01, 1]), lL: fk([0.04, -0.06, -1]), f: 90, fL: 90, aR: ik(24, 4.5, -28, [0, 1, 0]) };
export const abductorLying: Anim = {
  cam: [68, 14],
  hi: ['abductors', 'glutes'],
  frames: there(SIDE_LONG, { ...SIDE_LONG, lR: fk([-0.04, 0.62, 0.78]) }, 0.9, 0.5, 1.1),
  eq: () => sideMat,
};
export const adductorLying: Anim = {
  cam: [68, 14],
  hi: ['adductors'],
  frames: there({ ...SIDE_LONG, lR: ik(24, 6, 36, [0.3, 1, 0]), lL: fk([0.02, -0.06, -1]) }, { ...SIDE_LONG, lR: ik(24, 6, 36, [0.3, 1, 0]), lL: fk([0.02, 0.25, -0.97]) }, 0.9, 0.5, 1.1),
  eq: () => sideMat,
};
export const clamshell: Anim = {
  cam: [58, 20],
  hi: ['glutes', 'abductors'],
  frames: there({ ...SIDE_LIE, aR: ik(24, 4.5, -28, [0, 1, 0]) }, { ...SIDE_LIE, aR: ik(24, 4.5, -28, [0, 1, 0]), lR: ik(-4.5, 14, 55, [1, 1.5, 0]) }, 0.9, 0.5, 1.1),
  eq: (s) => [sideMat, loopBand(s.legR.b, s.legL.b, 6.5, unit(sub(s.legR.b, s.legR.a)))],
};
const crab = (z: number, r: number, l: number, ry = 5, ly = 5): Pose => ({ hip: [-9, 68, z], t: 20, look: -8, lR: foot(0, ry, r, [1, 0, 0.3]), lL: foot(0, ly, -l, [1, 0, 0.3]), aR: ck(-10, 14, 5, [-0.4, -1, 0.8]) });
const walkSide: Frame[] = [F(crab(-22, -10, -34), 0.45, 0.1), F(crab(-10, 6, -34, 11), 0.4), F(crab(0, 20, -34), 0.45, 0.15), F(crab(12, 20, -14, 5, 11), 0.4), F(crab(22, 34, 10), 0.45, 0.1), F(crab(10, 34, -6, 5, 11), 0.4), F(crab(0, 34, -20), 0.45, 0.15), F(crab(-12, 14, -34, 11), 0.4)];
export const bandWalk: Anim = {
  cam: [64, 12],
  hi: ['abductors', 'glutes'],
  frames: walkSide,
  eq: (s) => loopBand(at(s.legR.b, [sub(s.legR.c, s.legR.b), 0.15]), at(s.legL.b, [sub(s.legL.c, s.legL.b), 0.15]), 5.5, Y),
};
export const abductorSeatedBand: Anim = {
  cam: [58, 18],
  hi: ['abductors', 'glutes'],
  frames: there({ ...SIT, aR: ik(-7, 40, 20, [-1, 0.1, 0.4]), lR: ik(37, 5, 13, [1, 0, 0]) }, { ...SIT, aR: ik(-7, 40, 20, [-1, 0.1, 0.4]), lR: foot(29, 5, 19, [1, 0.1, 1.6]), to: 12 }),
  eq: (s) => [chair(0), loopBand(at(s.legR.b, [sub(s.legR.a, s.legR.b), 0.12]), at(s.legL.b, [sub(s.legL.a, s.legL.b), 0.12]), 6.8, X)],
};

/* ============================== CALVES ============================== */

export const calfDumbbell: Anim = { ...A.calfRaise, frames: A.calf(14, 72, 136, () => ({})), eq: (s) => [boxStep(4, 34, 14, 50), dumbbells(s, X)] };
export const calfBarbell: Anim = { ...A.calfRaise, cam: [35, 10], frames: A.calf(0, 90, 134, () => ({ t: 3, aR: BACK_GRIP })), eq: (s) => barbell(backBar(s), 14) };
export const calfSmith: Anim = { ...A.calfRaise, cam: [35, 10], frames: A.calf(14, 74, 134, () => ({ t: 3, aR: BACK_GRIP })), eq: (s) => { const b = backBar(s); return [boxStep(4, 34, 14, 50), smith(b[0], b[1], 14)]; } };
export const calfSingleFree: Anim = {
  ...A.calfRaise,
  frames: A.calf(14, 72, 136, (y) => ({ aL: ik(33, 104 + (y - 14) * 0.2, 16, [-1, -0.4, 0.3]), lL: fk(dir(172), dir(236)), fL: 160 })),
  eq: () => [boxStep(4, 34, 14, 50), rod([33, 0, -34], [33, 106, -34], 2.2, 'eq', -60), rod([33, 106, -34], [33, 106, -8], 2, 'eq', -60)],
};
export const calfSeatedDumbbell: Anim = {
  ...A.calfRaiseSeated,
  frames: [74, 134].map((f, i) => { const q = seatedCalf(f); return F({ ...q, hip: [0, 52], aR: ik(35, 66 + (i ? 11 : 0), 13, [-1, -0.2, 0.7]) }, i ? 1 : 0.8, i ? 0.6 : 0.2); }),
  eq: (s) => [bench(-18, 14, 44, 0, 30), boxStep(40, 64, 14, 46), dumbbells(s, Z)],
};
export const calfLegPress: Anim = (() => {
  const p = (f: number): Pose => ({ ...LP, lR: foot(...(at([53, 88, 11], [PRESS_DIR, f === -20 ? -2 : -8]) as V3), [-1, 1, 0.1]), f });
  return { ...A.legPress, hi: ['calves'], frames: there(p(-58), p(-20), 0.8, 0.6, 1), eq: (s) => A.legPress.eq!({ ...s, legR: { ...s.legR, c: at(s.toeR, [PRESS_DIR, -4], [unit([-1, 1, 0]), 2]) }, legL: { ...s.legL, c: at(s.toeL, [PRESS_DIR, -4], [unit([-1, 1, 0]), 2]) } }) } as Anim;
})();
const LONG = { hip: [0, 9.3] as [number, number], t: -4, lR: foot(73, 6, 8, [0, 1, 0]) };
export const calfBand: Anim = {
  ...A.calfRaise,
  cam: [30, 14],
  frames: there({ ...LONG, f: -6, aR: ik(22, 33, 14, [-1, -0.2, 0.4]) }, { ...LONG, f: 52, aR: ik(22, 33, 14, [-1, -0.2, 0.4]) }, 0.8, 0.6, 1),
  eq: (s) => [mat(-20, 92), bandLine(s.armR.c, at(s.toeR, [X, 2.5]), at(s.toeL, [X, 2.5]), s.armL.c)],
};

/* ============================== HINGES AND HIPS ============================== */

const ONE_STAND: Pose = { hip: [1, 79.6], t: 2, aR: HANG, lR: foot(-6, 9, 9), lL: foot(0, 5, 7), f: 118, fL: 90 };
const ONE_HINGE: Pose = { hip: [-8, 77], t: 78, look: -10, aR: HANG, lR: fk(dir(263)), lL: foot(0, 5, 5), f: 180, fL: 90 };
export const rdlSingle: Anim = { ...A.rdlDumbbell, cam: [28, 10], frames: there(ONE_STAND, ONE_HINGE, 1.3, 0.3, 1.3), eq: (s) => dumbbell(s.armR.c, across(s.armR, X)) };
export const rdlKettlebell: Anim = { ...A.rdlDumbbell, frames: there(aim({ ...STAND }, [13, 71, 4.5]), aim({ ...RDL }, [7, 33, 4.5]), 1.3, 0.3, 1.3), eq: (s) => kettlebell(hands(s)) };
const PULL_FEET = { lR: foot(0, 5, 15, [1, 0, 0.2]), to: 8 };
export const rdlPullThrough: Anim = {
  ...A.rdlBarbell,
  cam: [35, 10],
  hi: ['glutes', 'hamstrings'],
  frames: there({ ...aim({ hip: [2, 79.2], t: 0, ...PULL_FEET }, [13, 71, 4.5]) }, { ...aim({ hip: [-25, 72.6], t: 68, look: -8, ...PULL_FEET }, [-12, 48, 4.5]) }, 1.2, 0.4, 1.2),
  eq: (s) => [tower(-86, 0, 150), pulley([-80, 14, 0]), rope(s, [-80, 14, 0], 12)],
};
export const rdlSmith: Anim = { ...A.rdlBarbell, frames: there(aim({ ...STAND }, [12, 72, 18]), aim(RDL, [12, 34, 18]), 1.3, 0.3, 1.3), eq: (s) => smith(12, hands(s)[1], 13) };
export const rdlBand: Anim = { ...A.rdlDumbbell, eq: (s) => bandFeet(s) };
export const rdlTrapBar: Anim = { ...A.rdlBarbell, cam: [35, 16], frames: there(aim({ ...STAND, lR: foot(0, 5, 10) }, [3, 71, 23]), aim({ ...RDL, hip: [-23, 72], t: 66, lR: foot(0, 5, 10) }, [6, 36, 23]), 1.3, 0.3, 1.3), eq: (s) => hexBar(s, 13) };
export const rdlStaggered: Anim = {
  ...A.rdlDumbbell,
  frames: there({ hip: [-1, 79], t: 2, aR: HANG, lR: foot(4, 5, 9), lL: foot(-20, 9.8, 9), f: 90, fL: 120 }, { hip: [-21, 73], t: 70, look: -8, aR: fk(dir(178, 2)), lR: foot(4, 5, 9), lL: foot(-20, 9.8, 9), f: 90, fL: 120 }, 1.3, 0.3, 1.3),
  eq: (s) => dumbbells(s, X),
};

const THRUST_BENCH: Shapes = [block([-51, 33, 0], X, Y, [24, 6, 96]), both((k) => rod([-51, 0, k * 38], [-51, 30, k * 38], 2, 'eq', -65))];
export const hipThrustBody = holding(A.hipThrust, { aR: A.CROSS_R, aL: A.CROSS_L }, () => THRUST_BENCH);
export const hipThrustDumbbell = one(A.hipThrust, (s) => [THRUST_BENCH, dumbbell(at(s.hip, [s.pelvis.D, 13.5]), Z, 6.5, 15)], { frames: A.hipThrust.frames.map((f, i) => ({ ...f, pose: { ...f.pose, aR: i ? ik(0, 57, 11, [-0.3, 0.3, 1]) : ik(4, 34, 11, [-0.3, 0, 1]) } })) });
export const hipThrustSmith = one(A.hipThrust, (s) => { const b = at(s.hip, [s.pelvis.D, 11.6]); return [THRUST_BENCH, smith(b[0], b[1], 17, 150), roller(b, 13, 3.6)]; });
export const hipThrustBand: Anim = { ...hipThrustBody, hi: ['glutes', 'abductors'], eq: (s) => [THRUST_BENCH, loopBand(at(s.legR.b, [sub(s.legR.a, s.legR.b), 0.14]), at(s.legL.b, [sub(s.legL.a, s.legL.b), 0.14]), 6.8, unit(sub(s.legR.b, s.legR.a)))] };
export const hipThrustSingle: Anim = { ...hipThrustBody, frames: hipThrustBody.frames.map((f, i) => ({ ...f, pose: { ...f.pose, lR: foot(37, 5, 7, [0.6, 1, 0]), lL: i ? fk(dir(52), dir(120)) : fk(dir(28), dir(110)), fL: 60 } })) };
export const hipThrustMachine = one(A.hipThrust, (s) => {
  const b = at(s.hip, [s.pelvis.D, 12.5]);
  return [pad([-46, 33, 0], Y, X, 16, 60, 20), block([-52, 12, 0], X, Y, [20, 24, 50], 'eq', -65), roller(b, 16, 5), both((k) => [rod([b[0], b[1], k * 24], [-40, 16, k * 34], 2), rod([-40, 0, k * 34], [-40, 16, k * 34], 2.4, 'eq', -60), disc([b[0] + 14, b[1], k * 33], Z, 12, 5, 'eq2'), rod([b[0], b[1], k * 24], [b[0] + 14, b[1], k * 33], 1.8)]), rod([b[0], b[1], -24], [b[0], b[1], 24], 1.8), block([40, 1.4, 0], X, Y, [34, 2.6, 56], 'eq')];
});

export const bridgeSingle = holding(A.gluteBridge, { lL: fk(dir(52)), fL: 50 }, undefined);
bridgeSingle.frames = bridgeSingle.frames.map((f, i) => ({ ...f, pose: { ...f.pose, lL: i ? fk(dir(68)) : fk(dir(38)), fL: i ? 50 : 30 } }));
const kneeLoop = (s: Skel) => loopBand(at(s.legR.b, [sub(s.legR.a, s.legR.b), 0.14]), at(s.legL.b, [sub(s.legL.a, s.legL.b), 0.14]), 6.8, unit(sub(s.legR.b, s.legR.a)));
export const bridgeBand: Anim = { ...A.gluteBridge, hi: ['glutes', 'abductors'], eq: kneeLoop };
const onHips = (z: number) => A.gluteBridge.frames.map((f, i) => ({ ...f, pose: { ...f.pose, aR: i ? ik(-1, 40, z, [-0.4, 0, 1]) : ik(-2, 23, z, [-0.4, 0, 1]) } }));
export const bridgeDumbbell: Anim = { ...A.gluteBridge, frames: onHips(11), eq: (s) => dumbbell(at(s.hip, [s.pelvis.D, 13]), Z, 6.5, 15) };
export const bridgeBarbell: Anim = { ...A.gluteBridge, frames: onHips(22), eq: (s) => { const b = at(s.hip, [s.pelvis.D, 11.6]); return [barbell(b, 17), roller(b, 13, 3.6)]; } };
export const bridgeBall: Anim = {
  ...A.gluteBridge,
  frames: there({ ...lifted(9.4), lR: foot(56, 46, 8, [0, 1, 0]), f: 24 }, { ...lifted(30, -1), lR: foot(56, 45, 8, [0, 1, 0]), f: 40 }, 1, 0.5, 1.1),
  eq: () => [mat(-80, 14), bigBall([60, 20, 0], 20)],
};

const bulg = (p: Partial<Pose>, eq: (s: Skel) => Shapes): Anim => holding(A.bulgarianSplitSquat, p, (s) => [BSS_BENCH, eq(s)]);
const BSS_BENCH: Shapes = [block([-51, SEAT - 3, 0], X, Y, [24, 6, 72]), both((k) => rod([-51, 0, k * 28], [-51, 30, k * 28], 2, 'eq', -65))];
export const bulgarianBody = bulg({ aR: ck(-10, 14, 4, [-0.4, -1, 0.8]) }, () => []);
export const bulgarianGoblet = bulg({ aR: GOB }, chestKb);
export const bulgarianBarbell = bulg({ aR: BACK_GRIP }, (s) => barbell(backBar(s), 14));
export const bulgarianSmith: Anim = { ...bulg({}, (s) => { const b = backBar(s); return smith(b[0], b[1], 14); }), frames: [F({ hip: [4, 77], t: 8, ...BSS, aR: BACK_GRIP }, 1.1, 0.25), F({ hip: [2, 48], t: 10, ...BSS, aR: BACK_GRIP }, 1, 0.2)] };
export const bulgarianTrx = holding(A.bulgarianSplitSquat, { aR: ck(-10, 14, 4, [-0.4, -1, 0.8]) }, (s) => [beam(-44, 190), rod([-44, 190, -9], at(s.legL.c, [Y, 6]), 0.8), { k: 'ring', p: at(s.legL.c, [Y, 0], [X, -2]), n: X, R: 6.5, r: 1.1, c: 'eq' }]);

const BOX_H = 32;
const lat = (hip: V3, t: number, l: [number, number], fL: number): Pose => ({ hip, t, lR: foot(3, BOX_H + 5, 30), lL: foot(0, l[1], -l[0]), f: 90, fL, aR: ck(-10, 14, 4, [-0.4, -1, 0.8]) });
export const stepUpSide: Anim = {
  ...A.stepUp,
  cam: [62, 10],
  hi: ['quads', 'glutes', 'abductors'],
  frames: [F(lat([-8, 76.5, 4], 12, [-6, 5], 90), 0.6, 0.2), F(lat([-3, 90, 18], 14, [0, 38], 115), 0.5), F(lat([1, 111, 22], 0, [14, BOX_H + 5], 90), 0.6, 0.35), F(lat([-3, 90, 18], 14, [0, 38], 115), 0.7)],
  eq: () => block([4, BOX_H / 2, 34], X, Y, [40, BOX_H, 50], 'eq2', -60),
};
const stepWith = (aR: Pose['aR'], eq: (s: Skel) => Shapes): Anim => ({ ...A.stepUp, frames: stepFrames.map((f) => ({ ...f, pose: { ...f.pose, aR, aL: undefined } })), eq: (s) => [boxStep(8, 50, BOX_H, 54), eq(s)] });
export const stepUpGoblet = stepWith(GOB, chestKb);
export const stepUpBarbell = stepWith(BACK_GRIP, (s) => barbell(backBar(s), 14));

export const carryKettlebell = holding(A.farmersCarry, { aR: fk(dir(180, 7)) }, kettlebells);
export const carrySuitcase = holding(A.farmersCarry, { aL: fk(dir(180, 16)) }, (s) => dumbbell(s.armR.c, X), { hi: ['core', 'forearms', 'traps'] });
export const carryTrapBar = holding(A.farmersCarry, { aR: fk(dir(178, 6)) }, (s) => hexBar(s, 16), { cam: [35, 14] });
export const carryGoblet = holding(A.farmersCarry, { aR: GOB }, chestKb, { hi: ['core', 'upperBack', 'forearms'] });
export const carryPlates = one(A.farmersCarry, (s) => both((k) => plate(at(k > 0 ? s.armR.c : s.armL.c, [Y, -11], [Z, k * 1.5]), Z, 12)));

/* ============================== CORE ============================== */

const armPlank = (deg: number, y: number, hx: number): Pose => ({ ...line(0, 13.8, deg), lR: foot(0, 13.8, 7, [0.2, -1, 0]), f: 165, look: -4, aR: ik(hx, y, 18, [-1, 0, 0.3]) });
const hold = (p: Pose): Frame[] => [F(p, 1.3, 0.8), F({ ...p, curl: (p.curl ?? 0) + 2 }, 1.3, 0.8)];
export const plankHigh: Anim = { ...A.plank, frames: hold(armPlank(21.6, 3.5, 116)) };
const kneePlank: Pose = { hip: [36.5, 16.6], t: 78, look: -4, lR: foot(-34, 17, 8, [0.3, -1, 0]), f: 235, aR: fk([0, -1, 0], [1, 0, -0.18]) };
export const plankKnee: Anim = { ...A.plank, frames: hold({ ...kneePlank, hip: [37, 16.9], t: 70.5 }), eq: () => mat(-44, 122) };
export const plankIncline: Anim = {
  ...A.plank,
  frames: hold({ ...line(0, 13.8, 27.5), lR: foot(0, 13.8, 7, [0.2, -1, 0]), f: 155, look: -4, aR: fk([0, -1, 0], [1, 0, -0.18]) }),
  eq: () => [block([122, SEAT - 2.5, 0], X, Y, [40, 6, 70]), both((k) => [rod([108, 0, k * 28], [108, 30, k * 28], 2, 'eq', -65), rod([136, 0, k * 28], [136, 30, k * 28], 2, 'eq', -65)])],
};
const TAP = armPlank(21.6, 3.5, 116);
const TAP_FEET = { ...TAP, lR: foot(0, 13.8, 16, [0.2, -1, 0]) };
const tapArm = ck(-1, 6, -13, [-0.6, 1, 0.8]);
export const plankTaps: Anim = { ...A.plank, hi: ['core', 'delts'], frames: [F(TAP_FEET, 0.5, 0.3), F({ ...TAP_FEET, aR: tapArm, aL: TAP.aR }, 0.5, 0.35), F(TAP_FEET, 0.5, 0.3), F({ ...TAP_FEET, aL: tapArm, aR: TAP.aR }, 0.5, 0.35)] };
export const plankBall: Anim = {
  ...A.plank,
  frames: hold({ ...line(0, 13.8, 31), lR: foot(0, 13.8, 11, [0.2, -1, 0]), f: 152, look: -4, aR: ik(119, 47, 8, [0.2, -1, 0.9]) }),
  eq: () => bigBall([114, 21.5, 0], 21.5),
};
export const plankTrx: Anim = {
  ...A.plank,
  frames: hold({ ...line(0, 30, 1.5), lR: foot(0, 30, 7, [0.2, -1, 0]), f: 190, look: -4, aR: fk([0, -1, 0], [1, 0, -0.18]) }),
  eq: (s) => [beam(-2, 175), [s.legR.c, s.legL.c].map((c, i) => [rod([-2, 175, i ? -5 : 5], at(c, [Y, 5]), 0.8), { k: 'ring' as const, p: c, n: X, R: 6, r: 1.1, c: 'eq' as const }])],
};

const sideAt = (deg: number, y: number, p: Partial<Pose>): Pose => ({ ...A.sidePose(fk([0, 1, 0.02])), hip: [0, y, 0], side: deg, ...p });
const sideRad = (deg: number): V3 => [0, -Math.cos((deg * Math.PI) / 180), -Math.sin((deg * Math.PI) / 180)];
const straight = (deg: number) => { const d = sideRad(deg); return { lR: fk(d), lL: fk([0, d[1] - 0.1, -d[2]]) }; };
export const sidePlankKnee: Anim = {
  ...A.sidePlank,
  frames: ((): Frame[] => { const d = sideRad(66); const p = sideAt(66, 28.8, { lR: fk(d, [-1, 0, 0]), lL: fk([0, d[1] - 0.08, -d[2]], [-1, 0, 0]), f: 270 }); return [F(p, 1.2, 0.8), F({ ...p, hip: [0, 29.4, 0] }, 1.2, 0.8)]; })(),
};
export const sidePlankHigh: Anim = {
  ...A.sidePlank,
  frames: ((): Frame[] => { const p = sideAt(59.8, 50.8, { ...straight(59.8), aR: fk([0, -1, 0]) }); return [F(p, 1.2, 0.8), F({ ...p, aL: fk([0.02, 1, 0.08]) }, 1.2, 0.8)]; })(),
};
export const sidePlankDips: Anim = {
  ...A.sidePlank,
  frames: ((): Frame[] => { const up = sideAt(72.8, 34.2, {}); const low = sideAt(57.5, 21.6, { lR: fk(sideRad(83.5)), lL: fk([0, sideRad(83.5)[1] - 0.1, -sideRad(83.5)[2]]) }); return [F(up, 0.8, 0.4), F(low, 0.8, 0.15)]; })(),
};
export const sidePlankLeg: Anim = {
  ...A.sidePlank,
  hi: ['core', 'abductors', 'glutes'],
  frames: ((): Frame[] => { const p = sideAt(72.8, 34.2, {}); return [F(p, 0.9, 0.3), F({ ...p, lL: fk([0, 0.3, 0.95]) }, 0.9, 0.7)]; })(),
};

const CHAIR = { hip: [-1, 88] as [number, number], t: 0, aR: fk([0.05, -1, 0.1], [1, 0.02, 0]) };
export const captainsChair: Anim = {
  ...A.hangingKneeRaise,
  frames: there({ ...CHAIR, lR: fk(dir(178)), f: 130 }, { ...CHAIR, t: -8, curl: 14, lR: fk(dir(74), dir(172)), f: 100 }, 1, 0.4, 1.1),
  eq: () => [pad([-11.5, 122, 0], Y, X, 44, 24, 6), rod([-18, 0, 0], [-18, 146, 0], 2.8, 'eq', -60), both((k) => [block([14, 101.5, k * 19.5], X, Y, [38, 5, 10], 'eq2', 0), rod([-18, 99, k * 19.5], [30, 99, k * 19.5], 2, 'eq', -20), rod([31, 98, k * 19.5], [31, 114, k * 19.5], 1.8), rod([-18, 1.5, k * 30], [30, 1.5, k * 30], 2.2, 'eq', -60), rod([-18, 99, 0], [-18, 99, k * 19.5], 2, 'eq', -60)]), rod([-18, 1.5, -30], [-18, 1.5, 30], 2.2, 'eq', -60)],
};
export const armStrapRaise: Anim = {
  ...A.hangingKneeRaise,
  frames: there(hang({ hip: [0, 96], sh: 2, aR: fk([0.35, -0.1, 0.94], [0.15, 1, -0.55]) }), hang({ hip: [5, 97], t: -18, curl: 16, sh: 2, lR: fk(dir(75), dir(170)), f: 100, aR: fk([0.35, -0.1, 0.94], [0.15, 1, -0.55]) }), 1, 0.4, 1.1),
  eq: (s) => [chinBar(212), both((k) => { const a = k > 0 ? s.armR : s.armL; const m = at(a.a, [sub(a.b, a.a), 0.7]); return [rod(at(m, [X, -4]), [0, 212, a.c[2]], 0.9), rod(at(m, [X, 4]), [0, 212, a.c[2]], 0.9), block(at(m, [Y, -4.4]), X, Z, [11, 9, 2], 'eq2', 0)]; })],
};
export const lyingLegRaise: Anim = {
  ...A.hangingLegRaise,
  cam: [30, 12],
  frames: there({ hip: [0, 9.3], t: -90, look: 4, lR: fk(dir(86)), f: 20, aR: ik(6, 3.6, 22, [0, 0.2, 1]) }, { hip: [0, 9.8], t: -92, look: 4, lR: fk(dir(4)), f: -60, aR: ik(6, 3.6, 22, [0, 0.2, 1]) }, 1.2, 0.3, 1.5),
  eq: () => mat(-84, 84),
};

const CRUNCH_GRIP = ck(16, 13, 12, [-0.4, -1, 0.6]);
export const cableCrunchStand: Anim = {
  ...A.cableCrunch,
  frames: there({ hip: [0, 79], t: 2, ...SQ, aR: CRUNCH_GRIP }, { hip: [-6, 77.5], t: 14, curl: 44, look: 10, ...SQ, aR: CRUNCH_GRIP }, 1, 0.4, 1.1),
  eq: (s) => [tower(76, 0, 205), rod([66, 200, 0], [76, 200, 0], 2), pulley([66, 196, 0]), rope(s, [66, 196, 0], 18)],
};
export const cableCrunchBand = one(A.cableCrunch, (s) => [tower(84, 0), bandHands(s, [80, 182, 0])]);

export const twistFree = holding(A.russianTwist, { aR: ck(-13, 17, 2, [-1, 0.2, 0.9]) }, undefined);
export const twistBall = one(A.russianTwist, (s) => bigBall(hands(s), 9));
export const twistDumbbell = holding(A.russianTwist, { aR: ck(-14, 18, 5, [-1, 0.2, 0.8]) }, (s) => dumbbell(hands(s), s.chest.R, 6, 11));
const TURN: Pose = { hip: [0, 77.5], t: 4, lR: foot(0, 5, 15, [1, 0, 0.2]), aR: HANG };
const turnArms = ck(-6, 46, 3, [-0.3, -1, 0.7]);
export const cableTwist: Anim = {
  ...A.russianTwist,
  cam: [60, 14],
  frames: there({ ...TURN, tw: -42, aR: turnArms }, { ...TURN, tw: 42, aR: turnArms }, 1, 0.4, 1.1),
  eq: (s) => [tower(20, -100, 150), pulley([20, 118, -97]), stirrup(hands(s), [20, 118, -97], Y)],
};
const mine = (k: 1 | -1): Pose => ({ ...TURN, tw: 24 * k, aR: { k: 'ik', p: [38, 112, 3 + 27 * k], pole: [-0.2, -1, 0.8] }, aL: { k: 'ik', p: [38, 112, 3 - 27 * k], pole: [-0.2, -1, 0.8] } });
export const landmineTwist: Anim = {
  ...A.russianTwist,
  cam: [38, 14],
  frames: [F(mine(1), 0.7, 0.2), F({ ...TURN, t: 8, aR: ik(43, 134, 3, [-0.2, -1, 0.8]) }, 0.7), F(mine(-1), 0.7, 0.2), F({ ...TURN, t: 8, aR: ik(43, 134, 3, [-0.2, -1, 0.8]) }, 0.7)],
  eq: (s) => landmine([140, 3, 0], hands(s), 10, 13),
};

const tap = ik(26, 5, 8, [0.3, 1, 0]);
type IK3 = ReturnType<typeof ik>;
export const deadBugTaps: Anim = { ...A.deadBug, frames: [F({ ...A.bug }, 0.8, 0.15), F({ ...A.bug, lR: tap, f: 60 }, 0.8, 0.25), F({ ...A.bug }, 0.8, 0.15), F({ ...A.bug, lL: tap, fL: 60 }, 0.8, 0.25)] };
export const deadBugLegs: Anim = { ...A.deadBug, frames: [F({ ...A.bug }, 0.9, 0.15), F({ ...A.bug, lR: A.LONG }, 0.9, 0.35), F({ ...A.bug }, 0.9, 0.15), F({ ...A.bug, lL: A.LONG }, 0.9, 0.35)] };
const BUG_BALL: V3 = [-26, 45, 0];
const press = ik(-32, 53, 11, [-0.6, 0, 1]);
const bugHold = { ...A.bug, aR: press, aL: press, lR: fk([-0.1, 0.99, 0], [1, 0, 0]), lL: fk([-0.1, 0.99, 0], [1, 0, 0]) };
export const deadBugBall: Anim = { ...A.deadBug, frames: [F(bugHold, 0.9, 0.2), F({ ...bugHold, aL: A.OVERHEAD, lR: A.LONG }, 0.9, 0.35), F(bugHold, 0.9, 0.2), F({ ...bugHold, aR: A.OVERHEAD, lL: A.LONG }, 0.9, 0.35)], eq: () => bigBall(BUG_BALL, 12) };
export const deadBugBand: Anim = {
  ...A.deadBug,
  frames: [F({ ...A.bug }, 0.9, 0.2), F({ ...A.bug, lR: A.LONG }, 0.9, 0.4), F({ ...A.bug }, 0.9, 0.2), F({ ...A.bug, lL: A.LONG }, 0.9, 0.4)],
  eq: (s) => [rod([-120, 0, 0], [-120, 100, 0], 2.6, 'eq', -60), disc([-120, 1.5, 0], Y, 11, 3), bandHands(s, [-118, 58, 0])],
};
export const birdDogLeg: Anim = { ...A.birdDog, frames: [F(A.FOURS, 1, 0.2), F({ ...A.FOURS, lL: A.KICKED, fL: 195 }, 1, 0.6), F(A.FOURS, 1, 0.2), F({ ...A.FOURS, lR: A.KICKED, f: 195 }, 1, 0.6)] };

const TEMPLES = ck(12, 6, 11, [0.6, 0.2, 1]);
export const crunchBall: Anim = {
  ...A.crunch,
  frames: there({ hip: [10, 44], t: -72, curl: -26, look: 4, lR: foot(47, 5, 12), aR: A.CROSS_R, aL: A.CROSS_L }, { hip: [10, 44], t: -70, curl: 26, look: 12, lR: foot(47, 5, 12), aR: A.CROSS_R, aL: A.CROSS_L }, 1, 0.4, 1.1),
  eq: () => bigBall([-5, 21, 0], 21),
};
const CRUNCH_FLAT = { hip: [0, 9.3] as [number, number], t: -88 };
export const crunchBicycle: Anim = {
  ...A.crunch,
  frames: [F({ ...CRUNCH_FLAT, curl: 34, tw: 26, look: 8, aR: TEMPLES, lR: fk(dir(-12), dir(82)), lL: fk(dir(72), dir(76)), f: 0, fL: 10 }, 0.8, 0.25), F({ ...CRUNCH_FLAT, curl: 34, tw: -26, look: 8, aR: TEMPLES, lL: fk(dir(-12), dir(82)), lR: fk(dir(72), dir(76)), f: 10, fL: 0 }, 0.8, 0.25)],
};
export const crunchReverse: Anim = {
  ...A.crunch,
  frames: there({ hip: [0, 9.3], t: -90, look: 4, lR: fk(dir(4), dir(92)), f: 0, aR: ik(2, 3.6, 22, [0, 0.2, 1]) }, { hip: [-5, 19], t: -101, curl: 12, look: 8, lR: fk(dir(-46), dir(52)), f: -30, aR: ik(2, 3.6, 22, [0, 0.2, 1]) }, 0.9, 0.35, 1.2),
  eq: () => mat(-84, 40),
};
const DEC_CR = { hip: [0, 60] as [number, number], lR: fk(dir(75, 3), dir(176)), f: 72, aR: A.CROSS_R, aL: A.CROSS_L };
export const crunchDecline: Anim = { ...A.crunch, cam: [35, 14], frames: there({ ...DEC_CR, t: -105, look: 6 }, { ...DEC_CR, t: -98, curl: 42, look: 10 }, 1, 0.4, 1.1), eq: A.decRig };
export const crunchPlate = holding(A.crunch, { aR: ck(-9, 14, 9, [-1, 0.2, 0.8]), aL: ck(-9, 14, 9, [-1, 0.2, 0.8]) }, (s) => plate(at(hands(s), [s.chest.D, 0]), s.chest.D, 10));
const AB_SIT = { ...SIT, aR: ck(2, 13, 14, [-0.4, -1, 0.5]) };
export const crunchMachine: Anim = {
  ...A.crunch,
  frames: there({ ...AB_SIT, t: -8 }, { ...AB_SIT, t: 4, curl: 44, look: 8 }, 1, 0.4, 1.2),
  eq: (s) => { const p: V3 = [-4, 74, 0]; return [seat(0, SEAT), pad([-12, 58, 0], Y, X, 26, 24, 6), rod([-20, 0, 0], [-20, 110, 0], 2.8, 'eq', -60), roller([32, 14, 0], 18, 4), rod([32, 14, 0], [4, 3, 0], 1.8, 'eq', -60), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; const o = at(p, [Z, k * 30]); const e: V3 = [h[0], h[1], k * 30]; return [disc(o, Z, 5, 3), rod(o, at(e, [s.chest.D, -14], [s.chest.U, 6]), 2), rod(at(e, [s.chest.D, -14], [s.chest.U, 6]), e, 1.8), rod(e, h, 1.7), rod([-20, 74, k * 30], o, 2, 'eq', -60)]; }), rod([-20, 74, -30], [-20, 74, 30], 2, 'eq', -60)]; },
};

const HALF = { hip: [0, 43.4] as [number, number], t: 2, lR: foot(-36, 7.5, 9, [0.3, -1, 0]), lL: foot(35, 5, 9), f: 235, fL: 90 };
const pallofAt = (base: Omit<Pose, 'aR'>, y: number): Frame[] => there({ ...base, aR: ik(19, y, 4, [-0.4, -1, 0.8]) }, { ...base, aR: reach(base, [58, y + 2, 4], [-0.2, -1, 0.6], 12) }, 0.9, 0.7, 1);
const sideCable = (y: number) => (s: Skel): Shapes => [tower(16, -80, 150), pulley([16, y, -77]), stirrup(hands(s), [16, y, -77], Y)];
export const pallofBand = one(A.pallofPress, (s) => [tower(16, -80, 140), ball([16, 113, -77], 2.6), bandLine([16, 113, -77], hands(s))]);
export const pallofHalf: Anim = { ...A.pallofPress, frames: pallofAt(HALF, 77), eq: (s) => [mat(-48, 14), sideCable(78)(s)] };
export const pallofKneel: Anim = { ...A.pallofPress, frames: pallofAt({ ...KNEEL, t: 2 }, 77), eq: (s) => [mat(-50, 20), sideCable(78)(s)] };
export const pallofOverhead: Anim = { ...A.pallofPress, frames: [F({ ...PALLOF, aR: ik(19, 116, 4, [-0.4, -1, 0.8]) }, 0.6, 0.2), F({ ...PALLOF, aR: ik(28, 146, 4, [0, -0.6, 1]) }, 0.6), F({ ...PALLOF, t: 1, aR: reach({ ...PALLOF, t: 1 }, [8, 184, 4], [0.5, 0, 1], 12) }, 0.6, 0.6), F({ ...PALLOF, aR: ik(28, 146, 4, [0, -0.6, 1]) }, 0.6)], eq: (s) => [tower(12, -80, 150), pulley([12, 113, -77]), stirrup(hands(s), [12, 113, -77], X)] };

export const abWall: Anim = {
  ...A.abWheel,
  frames: there(A.wheelPose(5, 43, 62, [54, 9, 11]), A.wheelPose(17, 40, 72, [92, 9, 11]), 1.1, 0.3, 1.1),
  eq: (s) => [A.abWheel.eq!(s), wall(102, 1, 70), mat(-46, 24)],
};
export const abBarbell = one(A.abWheel, (s) => { const h = hands(s); return barbell([h[0], 13.5, 0], 13, Z, 56); }, { frames: there(A.wheelPose(5, 43, 60, [54, 13.5, 20]), A.wheelPose(24, 34.5, 80, [118, 13.5, 20]), 1.3, 0.3, 1.3) });
export const abBall: Anim = {
  ...A.abWheel,
  frames: there({ ...KNEEL, hip: [2, 43], t: 28, aR: ik(40, 47, 7, [0.3, -1, 0.7]) }, { ...KNEEL, hip: [23, 36], t: 58, curl: 4, look: -6, aR: ik(98, 44, 6, [0, -1, 0.6]) }, 1.2, 0.4, 1.3),
  eq: (s) => [mat(-46, 14), bigBall([s.armR.c[0] - 2, 20.5, 0], 20.5)],
};
const fall = (deg: number): Omit<Pose, 'aR'> => ({ ...line(0, 13.8, deg), lR: foot(0, 13.8, 8, [0.2, -1, 0]), f: 182 - deg / 2, look: -4 });
export const abTrx: Anim = {
  ...A.abWheel,
  fix: undefined,
  cam: [35, 12],
  frames: there({ ...fall(58), aR: reach(fall(58), [106, 88, 14], [0, -1, 0.4], 8) }, { ...fall(38), aR: reach(fall(38), [170, 138, 14], [0, -1, 0.4], 8) }, 1.3, 0.3, 1.3),
  eq: (s) => [beam(118, 215), both((k) => { const h = k > 0 ? s.armR.c : s.armL.c; return [rod(h, [118, 215, k * 9], 0.8), rod(at(h, [Z, -6]), at(h, [Z, 6]), 1.7)]; })],
};

/* ============================== CARDIO ============================== */

const swingArm = (i: number) => { const a = 20 * Math.cos((i * Math.PI) / 3); return fk(dir(180 + a, 5), dir(168 + a, 0)); };
/** Walking on a belt that slopes up by `deg` */
const tread = (deg: number): Anim => {
  const m = Math.tan((deg * Math.PI) / 180);
  const mount = 12;
  const lift = (l: IK3): IK3 => ik(l.p[0], l.p[1] + mount + m * l.p[0], l.p[2], l.pole);
  return {
    ...A.treadmill,
    frames: [0, 1, 2, 3, 4, 5].map((i) => { const w = A.walk(i); return L({ ...w, hip: [deg ? -1 : 0, w.hip[1] + mount - (deg ? 1.5 : 0)], t: 2 + deg * 0.7, lR: lift(w.lR as IK3), lL: lift(w.lL as IK3), f: (w.f ?? 90) - deg, fL: (w.fL ?? 90) - deg, aR: swingArm(i + 3), aL: swingArm(i) }, 0.19); }),
    eq: () => {
      const d = dir(90 - deg);
      const n = dir(-deg);
      const c: V3 = [0, mount - 5, 0];
      const y = 64 * m;
      return [block(c, d, n, [132, 10, 36], 'eq2'), deg ? both((k) => rod([50, 0, k * 20], [50, mount - 6 + 50 * m, k * 20], 2.4, 'eq', -65)) : [], both((k) => [block(at(c, [n, 1], [Z, k * 23]), d, n, [136, 12, 9], 'eq', -58), rod([64, mount + y, k * 25], [62, 112 + y, k * 25], 2.2, 'eq', k > 0 ? 0 : -60), rod([62, 104 + y, k * 25], [30, 98 + y, k * 25], 1.9, 'eq', k > 0 ? 0 : -60)]), block([64, 116 + y, 0], Z, Y, [54, 16, 5], 'eq')];
    },
  };
};
export const treadmillWalk = tread(0);
export const treadmillIncline = tread(8);

/** Pedal positions around a crank; the foot is held at a fixed angle */
const cycle = (c: V3, r: number, f: number, base: Omit<Pose, 'lR'>, knee: V3, arms?: (d: number) => Partial<Pose>): Frame[] => {
  const sole = dir(f + 90);
  const toe = dir(f);
  const p = (deg: number): IK3 => { const q = at([c[0], c[1], 9], [dir(deg), r], [sole, -4], [toe, -5]); return ik(q[0], q[1], 9, knee); };
  return [0, 45, 90, 135, 180, 225, 270, 315].map((d) => L({ ...base, ...arms?.(d), lR: p(d), lL: p(d + 180), f, fL: f }, 0.1));
};
const cranks = (s: Skel, c: V3): Shapes => [disc(c, Z, 7, 4), both((k) => { const m = k > 0 ? mid(s.heelR, s.toeR) : mid(s.heelL, s.toeL); return [rod([c[0], c[1], k * 4], [m[0], m[1] - 1, k * 4], 1.5), rod([m[0], m[1] - 1, k * 4], [m[0], m[1] - 1, k * 13], 1.5)]; })];
const REC: V3 = [66, 44, 0];
export const bikeRecumbent: Anim = {
  ...A.bike,
  cam: [28, 10],
  frames: cycle(REC, 13, 22, { hip: [0, 50], t: -22, aR: ik(2, 46, 21, [-1, 0, 0.4]) }, [0, 1, 0.05]),
  eq: (s) => [block([3, 39.5, 0], X, Y, [32, 6, 32]), pad(at(s.hip, [s.pelvis.U, 27], [s.pelvis.D, -7.8]), s.pelvis.U, s.pelvis.D, 44, 26, 6), rod([-12, 38, 0], [-14, 3, 0], 2.6, 'eq', -60), rod([-34, 3, 0], [104, 3, 0], 2.8, 'eq', -60), rod(REC, [70, 3, 0], 2.8, 'eq', -20), disc([88, 30, 0], Z, 18, 6, 'eq2'), rod([84, 4, 0], [70, 100, 0], 2.4, 'eq', -20), block([69, 104, 0], Z, Y, [28, 16, 4], 'eq'), both((k) => rod([-4, 45, k * 21], [8, 45, k * 21], 1.8)), rod([2, 45, -21], [2, 45, 21], 1.6, 'eq', -60), cranks(s, REC)],
};
const SPIN: V3 = [10, 32, 0];
export const bikeSpin: Anim = {
  ...A.bike,
  frames: cycle(SPIN, 13, 96, { hip: [-14, 96], t: 48, look: -24, aR: ik(56, 97, 14, [-0.4, -1, 0.3]) }, [1, 0.3, 0.05]),
  eq: (s) => [rod([-42, 2, -18], [-42, 2, 18], 2.4, 'eq', -60), rod([70, 2, -18], [70, 2, 18], 2.4, 'eq', -60), rod([-42, 2, 0], SPIN, 2.8, 'eq', -20), rod(SPIN, [70, 2, 0], 2.8, 'eq', -20), rod([-18, 84, 0], SPIN, 2.6, 'eq', -20), rod([54, 92, 0], [30, 24, 0], 2.8, 'eq', -20), disc([48, 26, 0], Z, 23, 5, 'eq2'), block([-15, 87, 0], X, Y, [27, 4, 9], 'eq2', -20), rod([54, 94, -19], [54, 94, 19], 1.8), both((k) => rod([54, 94, k * 14], [68, 97, k * 14], 1.8)), cranks(s, SPIN)],
};
const AIR: V3 = [12, 34, 0];
const airX = (d: number) => 17 * Math.sin((d * Math.PI) / 180);
export const bikeAir: Anim = {
  ...A.bike,
  hi: ['quads', 'glutes', 'delts', 'upperBack'],
  frames: cycle(AIR, 13, 92, { hip: [-11, 97], t: 12, look: -4, aR: HANG }, [1, 0.3, 0.05], (d) => ({ aR: ik(36 - airX(d), 124, 21, [-0.8, -1, 0.5]), aL: ik(36 + airX(d), 124, 21, [-0.8, -1, 0.5]) })),
  eq: (s) => [rod([-40, 2, -16], [-40, 2, 16], 2.4, 'eq', -60), rod([84, 2, -16], [84, 2, 16], 2.4, 'eq', -60), rod([-40, 2, 0], [84, 2, 0], 2.4, 'eq', -60), rod([-14, 86, 0], AIR, 2.6, 'eq', -20), rod(AIR, [10, 2, 0], 2.6, 'eq', -20), rod(AIR, [58, 40, 0], 2.6, 'eq', -20), disc([58, 38, 0], Z, 32, 9, 'eq2'), [0, 60, 120].map((a) => rod(at([58, 38, 0], [dir(a), 29], [Z, 5]), at([58, 38, 0], [dir(a), -29], [Z, 5]), 1)), block([-13, 88.5, 0], X, Y, [26, 5, 10], 'eq2', -20), both((k) => [rod([20, 30, k * 21], k > 0 ? s.armR.c : s.armL.c, 1.8), rod([20, 30, k * 21], [20, 30, 0], 1.8, 'eq', -20)]), cranks(s, AIR)],
};

export const jumpNoRope: Anim = { ...A.jumpRope, eq: undefined };
export const jumpAlternate: Anim = {
  ...A.jumpRope,
  frames: Array.from({ length: 17 }, (_, i): Frame => {
    const y = [6, 3, 0, 0, 0, 0, 0, 3][i % 8];
    const right = i < 8 || i === 16;
    const down = foot(0, 5.5 + y, 5);
    const up = foot(2, 17 + y, 6);
    return { lin: true, d: i === 16 ? 0 : 0.085, pose: { hip: [1, 79 + y], t: 1, lR: right ? down : up, lL: right ? up : down, f: right ? 92 + y * 4 : 112, fL: right ? 112 : 92 + y * 4, aR: fk([-0.1, -1, 0.22], [0.75, -0.12, 0.62]), p: { a: i * 45 } } };
  }),
};

export const burpeeNoPushUp: Anim = { ...A.burpee, hi: ['quads', 'core', 'glutes'], frames: [F(A.bStand, 0.55, 0.1), F(A.bSquat, 0.28, 0.08), F(A.bHop, 0.26), F(A.bPlank, 0.28, 0.25), F(A.bHop, 0.28), F(A.bSquat, 0.4, 0.05), F(A.bLoad, 0.4), F(A.bJump, 0.42, 0.05), F(A.bLoad, 0.4)] };
const stepBack = (hx: number, hy: number): Frame[] => {
  const plankPose: Pose = hy > 10 ? { ...line(hx - 109, 13.8, 40), lR: foot(hx - 109, 13.8, 8, [0.2, -1, 0]), f: 142, look: -6, aR: ik(hx, hy, 24, A.PU_POLE) } : A.bPlank;
  const crouch: Pose = hy > 10 ? { hip: [-24, 58], t: 62, look: -10, lR: foot(-2, 6, 9, [1, 0, 0.1]), f: 95, aR: ik(hx, hy, 24, [-0.5, 0, 1]) } : A.bSquat;
  const feet = plankPose.lR;
  const half: Pose = { ...crouch, hip: [(crouch.hip[0] + plankPose.hip[0]) / 2 + 4, (crouch.hip[1] + plankPose.hip[1]) / 2 + 9], t: hy > 10 ? 60 : 72, lL: feet, fL: plankPose.f };
  return [F(A.bStand, 0.7, 0.2), F(crouch, 0.6, 0.15), F(half, 0.6, 0.05), F(plankPose, 0.6, 0.4), F(half, 0.6, 0.05), F(crouch, 0.8, 0.1)];
};
export const burpeeStep: Anim = { ...A.burpee, hi: ['quads', 'core', 'glutes'], frames: stepBack(30, 3.5) };
export const burpeeBench: Anim = { ...burpeeStep, frames: stepBack(38, 39.5), eq: () => [block([42, SEAT - 3, 0], X, Y, [22, 6, 84]), both((k) => rod([42, 0, k * 32], [42, 30, k * 32], 2, 'eq', -65))] };
