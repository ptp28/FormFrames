import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { G, add, along, angleOf, dir, mul, pt, type P } from './engine';

/**
 * Equipment kit. Every helper returns a <S> element: a small, typed description of one
 * piece of equipment. In the 2D figure <S> renders itself as SVG; the 3D viewer walks the
 * same tree with collectShapes() and builds meshes from the descriptions instead.
 * Colors come from CSS variables set by <Figure>.
 */
export const EQ = 'var(--eq)';
export const EQ2 = 'var(--eq2)';
export const CABLE = 'var(--cable)';
export const HI = 'var(--hi)';

export type ShapeProps =
  /** straight bar / frame member / line */
  | { k: 'line'; a: P; b: P; w: number; c: string }
  /** box in the view plane (seat, console); gets furniture depth in 3D */
  | { k: 'box'; x: number; y: number; w: number; h: number; r: number; fill: string }
  /** padded beam between two points */
  | { k: 'pad'; a: P; b: P; w: number }
  | { k: 'pulley'; p: P }
  /** handle seen end-on; in 3D a cylinder along the depth axis */
  | { k: 'knob'; p: P; r: number; len: number }
  /** straight handle drawn as a short line in 2D; in 3D a bar of `span` across the body */
  | { k: 'handle'; a: P; b: P; w: number; span: number }
  | { k: 'dbEnd'; p: P; r: number }
  | { k: 'db'; p: P; ang: number; len: number }
  | { k: 'bbEnd'; p: P; r: number }
  | { k: 'bbFront'; l: P; r: P; ext: number }
  | { k: 'kb'; p: P; ang: number }
  | { k: 'plateEdge'; p: P; ang: number }
  | { k: 'stack'; x: number; top: number; lift: number }
  /** wheel lying in the view plane (flywheel, bike wheel) */
  | { k: 'wheel'; p: P; r: number; sw: number }
  /** roller pad seen end-on; in 3D a cylinder along the depth axis */
  | { k: 'roller'; p: P; r: number; len: number }
  | { k: 'dot'; p: P; r: number }
  | { k: 'hexBar'; l: P; r: P }
  | { k: 'rope'; a: P; b: P; ph: number };

export function S(p: ShapeProps): ReactElement | null {
  switch (p.k) {
    case 'line':
      return <line x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} stroke={p.c} strokeWidth={p.w} strokeLinecap="round" />;
    case 'box':
      return <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill={p.fill} stroke={EQ} strokeWidth={1.5} />;
    case 'pad':
      return (
        <g>
          <S k="line" a={p.a} b={p.b} w={p.w + 3} c={EQ} />
          <S k="line" a={p.a} b={p.b} w={p.w} c={EQ2} />
        </g>
      );
    case 'pulley':
      return <circle cx={p.p.x} cy={p.p.y} r={4} fill={EQ2} stroke={EQ} strokeWidth={2} />;
    case 'knob':
      return <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ} />;
    case 'handle':
      return <S k="line" a={p.a} b={p.b} w={p.w} c={EQ} />;
    case 'dbEnd':
      return (
        <g>
          <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ} />
          <circle cx={p.p.x} cy={p.p.y} r={p.r * 0.35} fill={EQ2} />
        </g>
      );
    case 'db':
      return (
        <g transform={`translate(${p.p.x} ${p.p.y}) rotate(${p.ang})`}>
          <line x1={0} y1={-p.len / 2} x2={0} y2={p.len / 2} stroke={EQ} strokeWidth={2.5} strokeLinecap="round" />
          <rect x={-5} y={-p.len / 2 - 2} width={10} height={5.5} rx={1.6} fill={EQ} />
          <rect x={-5} y={p.len / 2 - 3.5} width={10} height={5.5} rx={1.6} fill={EQ} />
        </g>
      );
    case 'bbEnd':
      return (
        <g>
          <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ2} stroke={EQ} strokeWidth={2.5} />
          <circle cx={p.p.x} cy={p.p.y} r={2.6} fill={EQ} />
        </g>
      );
    case 'bbFront': {
      const { l, r, ext } = p;
      const span = Math.hypot(r.x - l.x, r.y - l.y);
      const a = along(r, l, span + ext);
      const b = along(l, r, span + ext);
      const pl = along(r, l, span + ext - 6);
      const pr = along(l, r, span + ext - 6);
      return (
        <g>
          <S k="line" a={a} b={b} w={3} c={EQ} />
          <rect x={pl.x - 3} y={pl.y - 12} width={6} height={24} rx={2} fill={EQ} />
          <rect x={pr.x - 3} y={pr.y - 12} width={6} height={24} rx={2} fill={EQ} />
        </g>
      );
    }
    case 'kb':
      return (
        <g transform={`translate(${p.p.x} ${p.p.y}) rotate(${p.ang})`}>
          <rect x={-5.5} y={-8} width={11} height={10} rx={5} fill="none" stroke={EQ} strokeWidth={2.6} />
          <circle cx={0} cy={-15} r={8.5} fill={EQ} />
        </g>
      );
    case 'plateEdge':
      return (
        <g transform={`translate(${p.p.x} ${p.p.y}) rotate(${p.ang})`}>
          <rect x={-13} y={-2.8} width={26} height={5.6} rx={2} fill={EQ} />
        </g>
      );
    case 'stack': {
      const { x, top, lift } = p;
      const n = 7;
      const plates = [];
      for (let i = 0; i < n; i++) {
        const y = G - 4 - (i + 1) * 6;
        const raised = i >= n - 3 ? lift * 20 : 0;
        plates.push(
          <rect key={i} x={x + 3} y={y - raised} width={16} height={5} rx={1} fill={i >= n - 3 ? EQ : EQ2} stroke={EQ} strokeWidth={1} />,
        );
      }
      return (
        <g>
          <S k="line" a={pt(x, top)} b={pt(x, G)} w={2.5} c={EQ} />
          <S k="line" a={pt(x + 22, top)} b={pt(x + 22, G)} w={2.5} c={EQ} />
          <S k="line" a={pt(x, top)} b={pt(x + 22, top)} w={2.5} c={EQ} />
          <S k="line" a={pt(x + 11, top)} b={pt(x + 11, G - 4 - n * 6 - lift * 20)} w={1.4} c={CABLE} />
          {plates}
        </g>
      );
    }
    case 'wheel':
      return <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ2} stroke={EQ} strokeWidth={p.sw} />;
    case 'roller':
      return <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ2} stroke={EQ} strokeWidth={p.r < 4 ? 1.5 : 2} />;
    case 'dot':
      return <circle cx={p.p.x} cy={p.p.y} r={p.r} fill={EQ} />;
    case 'hexBar': {
      const a = add(p.l, pt(-8, 0));
      const b = add(p.r, pt(8, 0));
      const pts = [a, add(p.l, pt(-2, -6)), add(p.r, pt(2, -6)), b, add(p.r, pt(2, 6)), add(p.l, pt(-2, 6))];
      return (
        <g>
          <polygon points={pts.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={EQ} strokeWidth={2.5} />
          <S k="line" a={add(a, pt(-22, 0))} b={a} w={3} c={EQ} />
          <S k="line" a={b} b={add(b, pt(22, 0))} w={3} c={EQ} />
          <rect x={a.x - 20} y={a.y - 12} width={6} height={24} rx={2} fill={EQ} />
          <rect x={b.x + 14} y={b.y - 12} width={6} height={24} rx={2} fill={EQ} />
        </g>
      );
    }
    case 'rope': {
      const cy = 82.5 - 167.5 * Math.cos(2 * Math.PI * p.ph);
      return <path d={`M ${p.a.x} ${p.a.y} Q 120 ${cy} ${p.b.x} ${p.b.y}`} fill="none" stroke={EQ} strokeWidth={1.8} />;
    }
  }
}

/** Walk a back/front drawing and return the shape descriptions in draw order. */
export function collectShapes(node: ReactNode, out: ShapeProps[] = []): ShapeProps[] {
  if (Array.isArray(node)) {
    node.forEach((n) => collectShapes(n, out));
  } else if (isValidElement(node)) {
    if (node.type === S) out.push(node.props as ShapeProps);
    else collectShapes((node.props as { children?: ReactNode }).children, out);
  }
  return out;
}

/* ------------------------------- helpers ------------------------------- */

export const ln = (a: P, b: P, w = 3, c = EQ) => <S k="line" a={a} b={b} w={w} c={c} />;

export const box = (x: number, y: number, w: number, h: number, r = 2, fill = EQ2) => <S k="box" x={x} y={y} w={w} h={h} r={r} fill={fill} />;

/** A padded beam (seat, backrest, bench pad) between two points */
export const pad = (a: P, b: P, w = 9) => <S k="pad" a={a} b={b} w={w} />;

export const post = (x: number, y1: number, y2 = G, w = 4) => ln(pt(x, y1), pt(x, y2), w);

export const cable = (a: P, b: P) => ln(a, b, 1.4, CABLE);

export const pulley = (p: P) => <S k="pulley" p={p} />;

/** Handle seen end-on. `len` is its length across the body in 3D. */
export const knob = (p: P, r = 3.2, len = 12) => <S k="knob" p={p} r={r} len={len} />;

/** A straight bar gripped with both hands, drawn as a short line in 2D */
export const handle = (a: P, b: P, w = 4, span = 40) => <S k="handle" a={a} b={b} w={w} span={span} />;

/** Dumbbell seen end-on (handle points at the viewer) */
export const dbEnd = (p: P, r = 6) => <S k="dbEnd" p={p} r={r} />;

/** Dumbbell drawn along an axis angle (engine convention) */
export const db = (p: P, ang: number, len = 18) => <S k="db" p={p} ang={ang} len={len} />;

/** Barbell seen end-on: a weight plate */
export const bbEnd = (p: P, r = 12) => <S k="bbEnd" p={p} r={r} />;

/** Barbell seen from the front between two hands */
export const bbFront = (l: P, r: P, ext = 34) => <S k="bbFront" l={l} r={r} ext={ext} />;

/** Kettlebell hanging past the hand along the forearm direction */
export const kb = (hand: P, ang: number) => <S k="kb" p={hand} ang={ang} />;

/** Weight plate seen edge-on, perpendicular to `ang` */
export const plateEdge = (p: P, ang: number) => <S k="plateEdge" p={p} ang={ang} />;

/** Weight stack; lift 0..1 raises the top plates */
export const stack = (x: number, top: number, lift = 0) => <S k="stack" x={x} top={top} lift={lift} />;

/** Wheel lying in the view plane */
export const wheel = (p: P, r: number, sw = 2.5) => <S k="wheel" p={p} r={r} sw={sw} />;

/** Roller pad / pivot seen end-on. `len` is its length across the body in 3D. */
export const roller = (p: P, r = 6.5, len = 24) => <S k="roller" p={p} r={r} len={len} />;

export const dot = (p: P, r = 4) => <S k="dot" p={p} r={r} />;

export const hexBar = (l: P, r: P) => <S k="hexBar" l={l} r={r} />;

export const jumpRope = (a: P, b: P, ph: number) => <S k="rope" a={a} b={b} ph={ph} />;

/** Bench with two legs */
export const bench = (x1: number, x2: number, y: number) => (
  <g>
    {post(x1 + 6, y)}
    {post(x2 - 6, y)}
    {pad(pt(x1, y), pt(x2, y), 8)}
  </g>
);

/** Pad running alongside a segment, offset perpendicular */
export const sidePad = (a: P, b: P, off: number, w = 7) => {
  const n = dir(angleOf(a, b) + 90);
  return pad(add(a, mul(n, off)), add(b, mul(n, off)), w);
};
