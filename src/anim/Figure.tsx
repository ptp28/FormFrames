import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { tokens } from '@fluentui/react-components';
import { B, add, at, bodyParts, cross, dot, flatShapes, mid, sample, solve, totalDuration, unit, type Anim, type BodyGroup, type Muscle, type Shape, type V3 } from './engine';

/* ---------- shared animation clock: one requestAnimationFrame for every figure ---------- */
type Sub = (now: number) => void;
const subs = new Set<Sub>();
let raf = 0;
function loop(now: number) {
  subs.forEach((f) => f(now));
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
function subscribe(fn: Sub) {
  subs.add(fn);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(fn);
  };
}

function useInView<T extends Element>(ref: React.RefObject<T>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

/* ---------- rendering ---------- */
const mix = (c: string, k: number) => `color-mix(in srgb, ${c} ${k}%, ${tokens.colorNeutralBackground1})`;
export const VAR_STYLE = {
  '--fig': tokens.colorBrandBackground,
  '--fig-far': mix(tokens.colorBrandBackground, 58),
  '--hi': tokens.colorPaletteRedBackground3,
  '--hi-far': mix(tokens.colorPaletteRedBackground3, 58),
  '--halo': tokens.colorNeutralBackground1,
  '--eq': tokens.colorNeutralForeground3,
  '--eq2': tokens.colorNeutralBackground5,
  '--band': tokens.colorPaletteMarigoldBorderActive,
  '--cable': tokens.colorNeutralForeground4,
  '--ground': tokens.colorNeutralStroke1,
} as CSSProperties;

const W = 240;
const H = 200;
const D2R = Math.PI / 180;
const TINT = { eq: 'var(--eq)', eq2: 'var(--eq2)', cable: 'var(--cable)', band: 'var(--band)' } as const;
export const DEFAULT_CAM: [number, number] = [35, 12];

/** Screen axes for a card camera: right, up and toward the viewer. */
export function camAxes([yaw, pitch]: [number, number]) {
  const cy = Math.cos(yaw * D2R);
  const sy = Math.sin(yaw * D2R);
  const cp = Math.cos(pitch * D2R);
  const sp = Math.sin(pitch * D2R);
  const to: V3 = [sy * cp, sp, cy * cp];
  const right: V3 = [cy, 0, -sy];
  return { right, up: cross(to, right), to };
}

/** Points that bound a shape, for framing */
export function shapePoints(s: Shape): V3[] {
  switch (s.k) {
    case 'rod':
      return [s.a, s.b];
    case 'path':
      return s.pts;
    case 'box': {
      const z = cross(s.x, s.y);
      return [1, -1].flatMap((i) => [1, -1].flatMap((j) => [1, -1].map((k) => at(s.p, [s.x, (i * s.s[0]) / 2], [s.y, (j * s.s[1]) / 2], [z, (k * s.s[2]) / 2]))));
    }
    default: {
      const r = s.k === 'ring' ? s.R : s.r;
      return [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map((v) => add(s.p, v as V3));
    }
  }
}

/** Everything the movement touches over one loop: body first, then equipment. */
export function motionPoints(anim: Anim): { body: V3[]; gear: V3[] } {
  const body: V3[] = [];
  const gear: V3[] = [];
  const total = totalDuration(anim);
  for (let i = 0; i < 12; i++) {
    const s = solve(sample(anim, (total * i) / 12));
    body.push(at(s.head, [s.headU, B.HR]), s.head, s.hip, s.sc, s.toeR, s.toeL, s.heelR, s.heelL);
    for (const l of [s.armR, s.armL, s.legR, s.legL]) body.push(l.a, l.b, l.c);
    if (anim.eq) flatShapes(anim.eq(s)).forEach((x) => gear.push(...shapePoints(x)));
  }
  return { body, gear };
}

type Fit = { k: number; cx: number; cy: number };
const fits = new WeakMap<Anim, Fit>();
/** Scale and centre so that the body always fits and most of the equipment does. */
function fitOf(anim: Anim): Fit {
  const known = fits.get(anim);
  if (known) return known;
  const { right, up } = camAxes(anim.cam ?? DEFAULT_CAM);
  const { body, gear } = motionPoints(anim);
  const span = (pts: V3[], u: V3) => {
    const v = pts.map((p) => dot(p, u));
    return [Math.min(...v), Math.max(...v)];
  };
  const bx = span(body, right);
  const by = span(body, up);
  const gx = gear.length ? span(gear, right) : bx;
  const gy = gear.length ? span(gear, up) : by;
  // equipment may run off the card by a third of the body's own size, never the body
  const lim = (b: number[], g: number[], m: number) => [Math.min(b[0], Math.max(g[0], b[0] - m)) - 9, Math.max(b[1], Math.min(g[1], b[1] + m)) + 9];
  const x = lim(bx, gx, 34);
  const y = lim(by, gy, 34);
  const fit = { k: Math.min(1.3, (W - 8) / (x[1] - x[0]), (H - 8) / (y[1] - y[0])), cx: (x[0] + x[1]) / 2, cy: (y[0] + y[1]) / 2 };
  fits.set(anim, fit);
  return fit;
}

function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

export function Figure({ anim, time, title, showHighlight = true }: { anim: Anim; time: number; title?: string; showHighlight?: boolean }) {
  const s = solve(sample(anim, time));
  const cam = anim.cam ?? DEFAULT_CAM;
  const { right, up, to } = camAxes(cam);
  const { k, cx, cy } = fitOf(anim);
  const n1 = (v: number) => Math.round(v * 10) / 10;
  const P = (p: V3): [number, number] => [n1(W / 2 + (dot(p, right) - cx) * k), n1(H / 2 - (dot(p, up) - cy) * k)];
  const depth = (p: V3) => dot(p, to);
  const pts = (list: [number, number][]) => list.map((q) => q.join(',')).join(' ');
  const items: { z: number; el: ReactNode }[] = [];
  let key = 0;
  const line = (a: V3, b: V3, w: number, c: string, extra?: object) => {
    const [x1, y1] = P(a);
    const [x2, y2] = P(b);
    return <line key={key++} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={n1(w * k)} strokeLinecap="round" {...extra} />;
  };
  const circle = (p: V3, r: number, c: string) => {
    const [x, y] = P(p);
    return <circle key={key++} cx={x} cy={y} r={n1(r * k)} fill={c} />;
  };

  /* body, one group per limb so parts of a limb never swap with the trunk */
  const parts = bodyParts(s, new Set<Muscle>(showHighlight ? anim.hi : []));
  // In side-on cards the limbs on the far side are paler.
  const farSide = Math.abs(Math.sin(cam[0] * D2R)) < 0.75 ? (Math.cos(cam[0] * D2R) > 0 ? 'L' : 'R') : '';
  for (const g of ['trunk', 'head', 'armR', 'armL', 'legR', 'legL'] as BodyGroup[]) {
    const mine = parts.filter((p) => p.g === g);
    const far = farSide && g.endsWith(farSide) ? '-far' : '';
    const col = (c: string) => (c === 'face' ? 'var(--halo)' : `var(--${c}${far})`);
    const limb = g.length === 4;
    const drawn = mine.map((p) => {
      // the spine core sits under the trunk blocks and muscle patches
      if (p.k === 'cap') return { z: depth(mid(p.a, p.b)) - (g === 'trunk' && p.c === 'fig' ? 60 : 0), el: line(p.a, p.b, p.r * 2, col(p.c)), halo: limb && line(p.a, p.b, p.r * 2 + 1.6, 'var(--halo)') };
      if (p.k === 'ball') return { z: depth(p.p), el: circle(p.p, p.c === 'face' ? 1.7 : p.r, col(p.c)), halo: limb && circle(p.p, p.r + 0.8, 'var(--halo)') };
      if (p.k === 'slab') {
        const c = [1, -1].flatMap((i) => [1, -1].flatMap((j) => [1, -1].map((l) => P(at(p.p, [p.b.R, i * (p.s[0] / 2 - p.r)], [p.b.U, j * (p.s[1] / 2 - p.r)], [p.b.D, l * (p.s[2] / 2 - p.r)])))));
        return { z: depth(p.p) - 40, el: <polygon key={key++} points={pts(hull(c))} fill={col(p.c)} stroke={col(p.c)} strokeWidth={n1(p.r * 2 * k)} strokeLinejoin="round" /> };
      }
      // muscle patches lie on the surface, so they only show from the side they face
      const facing = dot(p.n, to);
      if (facing < 0.12) return null;
      const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => P(at(p.p, [p.b.R, i * (p.w / 2 - 2)], [p.b.U, j * (p.h / 2 - 2)])));
      return { z: depth(p.p) - 20, el: <polygon key={key++} points={pts(c)} fill={col('hi')} stroke={col('hi')} strokeWidth={n1(4 * k)} strokeLinejoin="round" opacity={Math.min(1, facing * 3)} /> };
    });
    const list = drawn.filter((x) => x !== null).sort((a, b) => a.z - b.z);
    const hub: V3 = g === 'trunk' ? mid(s.hip, s.sc) : g === 'head' ? s.head : mid(s[g].b, mid(s[g].a, s[g].c));
    items.push({
      z: depth(hub),
      el: (
        <g key={g}>
          {list.map((x) => 'halo' in x && x.halo)}
          {list.map((x) => x.el)}
        </g>
      ),
    });
  }
  // The head sits between the shoulders: never let it fall behind its own trunk.
  const trunkZ = items[0].z;
  const bodyNear = Math.max(...items.map((x) => x.z));

  for (const q of flatShapes(anim.eq?.(s) ?? [])) {
    const c = TINT[q.c];
    const bias = q.bias ?? 0;
    const push = (p: V3, el: ReactNode) => items.push({ z: depth(p) + bias, el });
    if (q.k === 'rod' || q.k === 'path') {
      const list = q.k === 'path' ? q.pts : [];
      if (q.k === 'rod') {
        // long bars are cut into pieces so each piece can pass in front of or behind the body
        // (posts that always stay behind the body need no cutting)
        const n = bias <= -20 ? 1 : Math.max(1, Math.ceil(Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]) / 14));
        const d: V3 = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]];
        for (let i = 0; i <= n; i++) list.push(at(q.a, [d, i / n]));
      }
      const cut = q.k === 'rod' && list.length > 2;
      for (let i = 1; i < list.length; i++) push(mid(list[i - 1], list[i]), line(list[i - 1], list[i], Math.max(1, q.r * 2), c, cut ? { strokeLinecap: 'butt' } : undefined));
      if (cut) for (const e of [q.a, q.b]) push(e, circle(e, Math.max(0.5, q.r), c));
    } else if (q.k === 'ball') push(q.p, circle(q.p, q.r, c));
    else if (q.k === 'box') {
      const el = <polygon key={key++} points={pts(hull(shapePoints(q).map(P)))} fill={c} stroke="var(--eq)" strokeWidth={1.2} strokeLinejoin="round" />;
      push(q.p, el);
    } else {
      // discs and rings: outline of both faces
      const e1 = unit(cross(q.n, Math.abs(q.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const e2 = cross(q.n, e1);
      const R = q.k === 'ring' ? q.R : q.r;
      const h = q.k === 'ring' ? 0 : q.h / 2;
      const rim = (o: number) => Array.from({ length: 16 }, (_, i) => P(at(q.p, [q.n, o], [e1, R * Math.cos((i * Math.PI) / 8)], [e2, R * Math.sin((i * Math.PI) / 8)])));
      if (q.k === 'ring') push(q.p, <polygon key={key++} points={pts(rim(0))} fill="none" stroke={c} strokeWidth={n1(q.r * 2 * k)} />);
      else {
        const z = depth(q.p) + bias;
        // big plates on the viewer's side turn see-through so they never hide the lifter
        const clear = R > 8 && R > q.h && z > bodyNear;
        push(q.p, <polygon key={key++} points={pts(hull([...rim(h), ...rim(-h)]))} fill={c} stroke="var(--eq)" strokeWidth={q.c === 'eq2' ? 1.2 : 0.4} strokeLinejoin="round" opacity={clear ? 0.5 : 1} />);
      }
    }
  }
  items[1].z = Math.max(items[1].z, trunkZ + 0.1);
  items.sort((a, b) => a.z - b.z);

  const [gx, gy] = P([s.hip[0], 0, s.hip[2]]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} style={{ ...VAR_STYLE, width: '100%', height: '100%', display: 'block' }}>
      {title && <title>{title}</title>}
      <ellipse cx={(gx + W / 2) / 2} cy={gy} rx={W * 0.47} ry={n1(Math.max(2, 92 * k * Math.sin(cam[1] * D2R)))} fill="var(--ground)" opacity={0.38} />
      {items.map((x) => x.el)}
    </svg>
  );
}

/** A figure that plays its animation in a loop while visible. */
export function AnimatedFigure({
  anim,
  playing = true,
  speed = 1,
  title,
  showHighlight,
  offset = 0,
}: {
  anim: Anim;
  playing?: boolean;
  speed?: number;
  title?: string;
  showHighlight?: boolean;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const [time, setTime] = useState(offset);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!playing || !visible) return;
    let last: number | null = null;
    return subscribe((now) => {
      if (last !== null) {
        const dt = Math.min(0.1, (now - last) / 1000) * speedRef.current;
        setTime((t) => t + dt);
      }
      last = now;
    });
  }, [playing, visible]);

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <Figure anim={anim} time={time} title={title} showHighlight={showHighlight} />
    </div>
  );
}
