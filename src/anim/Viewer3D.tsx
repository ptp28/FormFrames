import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { B, G, sample, solve, type Anim, type Muscle, type P, type Skel, type View } from './engine';
import { CABLE, EQ, EQ2, HI, collectShapes, type ShapeProps } from './kit';
import { VAR_STYLE } from './Figure';

/* =====================================================================
 * Rotatable 3D viewer. It plays the same keyframes as the 2D figure:
 * the engine solves the skeleton in 3D, and the equipment drawing is
 * read as shape descriptions and rebuilt from simple meshes each frame.
 * ===================================================================== */

export type CameraPreset = 'angle' | 'front' | 'side' | 'back' | 'top';

type Role = 'fig' | 'hi' | 'eq' | 'eq2' | 'cable' | 'ground' | 'face';
const ROLE_VARS: Record<Role, string> = {
  fig: '--fig',
  hi: '--hi',
  eq: '--eq',
  eq2: '--eq2',
  cable: '--cable',
  ground: '--ground',
  face: '--eq2',
};
const roleOf = (c: string): Role => (c === CABLE ? 'cable' : c === EQ2 ? 'eq2' : c === HI ? 'hi' : 'eq');

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** engine coordinates (y down, z toward the 2D camera) → world (y up) */
const W = (p: P) => V(p.x - 120, G - p.y, p.z ?? 0);
const Y_AXIS = V(0, 1, 0);
const Z_AXIS = V(0, 0, 1);

/** Forward and "near side" directions of the figure for each authored view */
function frameOf(view: View) {
  return view === 'side' ? { F: V(1, 0, 0), L: V(0, 0, 1) } : { F: V(0, 0, 1), L: V(1, 0, 0) };
}
export function presetDir(name: CameraPreset, view: View) {
  const { F, L } = frameOf(view);
  const up = Y_AXIS.clone();
  const d =
    name === 'front'
      ? F.clone().addScaledVector(up, 0.12)
      : name === 'side'
        ? L.clone().addScaledVector(up, 0.08)
        : name === 'back'
          ? F.clone().negate().addScaledVector(up, 0.2)
          : name === 'top'
            ? up.clone().addScaledVector(F, 0.04)
            : F.clone().multiplyScalar(0.8).addScaledVector(L, 0.9).addScaledVector(up, 0.38);
  return d.normalize();
}

/* ------------------------- mesh pool (no per-frame allocation of geometry) ------------------------- */

type GeoKind = 'cyl' | 'sph' | 'box' | 'tor';
class Pool {
  geos: Record<GeoKind, THREE.BufferGeometry> = {
    cyl: new THREE.CylinderGeometry(1, 1, 1, 22),
    sph: new THREE.SphereGeometry(1, 22, 16),
    box: new THREE.BoxGeometry(1, 1, 1),
    tor: new THREE.TorusGeometry(1, 0.22, 10, 28),
  };
  lists: Record<GeoKind, THREE.Mesh[]> = { cyl: [], sph: [], box: [], tor: [] };
  used: Record<GeoKind, number> = { cyl: 0, sph: 0, box: 0, tor: 0 };
  private m4 = new THREE.Matrix4();

  constructor(
    private group: THREE.Group,
    private mats: Record<Role, THREE.Material>,
  ) {}

  begin() {
    (Object.keys(this.used) as GeoKind[]).forEach((k) => (this.used[k] = 0));
  }
  end() {
    (Object.keys(this.lists) as GeoKind[]).forEach((k) => {
      for (let i = this.used[k]; i < this.lists[k].length; i++) this.lists[k][i].visible = false;
    });
  }
  private take(kind: GeoKind, role: Role) {
    const list = this.lists[kind];
    let m = list[this.used[kind]];
    if (!m) {
      m = new THREE.Mesh(this.geos[kind], this.mats[role]);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      list.push(m);
    }
    this.used[kind]++;
    m.material = this.mats[role];
    m.visible = true;
    m.rotation.set(0, 0, 0);
    return m;
  }
  sph(c: THREE.Vector3, r: number, role: Role) {
    const m = this.take('sph', role);
    m.position.copy(c);
    m.quaternion.identity();
    m.scale.setScalar(r);
  }
  cyl(a: THREE.Vector3, b: THREE.Vector3, r: number, role: Role) {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 1e-4) return;
    const m = this.take('cyl', role);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Y_AXIS, d.divideScalar(len));
    m.scale.set(r, len, r);
  }
  capsule(a: THREE.Vector3, b: THREE.Vector3, r: number, role: Role) {
    this.cyl(a, b, r, role);
    this.sph(a, r, role);
    this.sph(b, r, role);
  }
  /** flat cylinder centered at c with its axis along n */
  disc(c: THREE.Vector3, n: THREE.Vector3, r: number, thick: number, role: Role) {
    const m = this.take('cyl', role);
    m.position.copy(c);
    m.quaternion.setFromUnitVectors(Y_AXIS, n.clone().normalize());
    m.scale.set(r, thick, r);
  }
  /** box with unit axes x, y (z is derived) and sizes along them */
  box(c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, sx: number, sy: number, sz: number, role: Role) {
    const m = this.take('box', role);
    const z = x.clone().cross(y).normalize();
    m.position.copy(c);
    m.quaternion.setFromRotationMatrix(this.m4.makeBasis(x, y, z));
    m.scale.set(sx, sy, sz);
  }
  torus(c: THREE.Vector3, n: THREE.Vector3, R: number, role: Role) {
    const m = this.take('tor', role);
    m.position.copy(c);
    m.quaternion.setFromUnitVectors(Z_AXIS, n.clone().normalize());
    m.scale.setScalar(R);
  }
  dispose() {
    Object.values(this.geos).forEach((g) => g.dispose());
  }
}

/* ------------------------------- the figure ------------------------------- */

function drawBody(pool: Pool, s: Skel, hi: Set<Muscle>) {
  const has = (...m: Muscle[]) => m.some((x) => hi.has(x));
  const arm: Role = has('biceps', 'triceps') ? 'hi' : 'fig';
  const fore: Role = has('forearms') ? 'hi' : 'fig';
  const thigh: Role = has('quads', 'hamstrings', 'adductors', 'abductors') ? 'hi' : 'fig';
  const shin: Role = has('calves') ? 'hi' : 'fig';

  const sides = [
    [s.shN, s.elN, s.haN, s.hipN, s.knN, s.anN, s.toN],
    [s.shF, s.elF, s.haF, s.hipF, s.knF, s.anF, s.toF],
  ] as const;
  for (const [sh, el, ha, hp, kn, an, to] of sides) {
    pool.capsule(W(hp), W(kn), 4.6, thigh);
    pool.capsule(W(kn), W(an), 3.8, shin);
    pool.capsule(W(an), W(to), 2.7, 'fig');
    pool.capsule(W(sh), W(el), 3.5, arm);
    pool.capsule(W(el), W(ha), 2.9, fore);
    pool.sph(W(ha), 3.5, fore);
    pool.sph(W(sh), 5.2, has('delts') ? 'hi' : 'fig');
  }

  // Torso frame: U along the spine, Wd across the shoulders, Dp the way the chest faces.
  const t = (s.t * Math.PI) / 180;
  const U = V(Math.sin(t), Math.cos(t), 0);
  const inPlanePerp = V(Math.cos(t), -Math.sin(t), 0);
  const front = s.view === 'front';
  const Wd = front ? inPlanePerp : Z_AXIS.clone();
  const Dp = front ? Z_AXIS.clone() : inPlanePerp;
  const hip = W(s.hip);
  const at = (k: number) => hip.clone().addScaledVector(U, B.T * k);

  pool.box(at(0.74), Wd, U, 2 * B.SW + 2, B.T * 0.52, 14, has('chest', 'upperBack', 'lats') ? 'hi' : 'fig');
  pool.box(at(0.27), Wd, U, 2 * B.HW + 8, B.T * 0.56, 12, has('lowerBack', 'core') ? 'hi' : 'fig');
  const glute: Role = has('glutes') ? 'hi' : 'fig';
  pool.sph(W(s.hipN).addScaledVector(Dp, -1.5), 5.8, glute);
  pool.sph(W(s.hipF).addScaledVector(Dp, -1.5), 5.8, glute);

  const sc = W(s.sc);
  const neckTop = hip.clone().addScaledVector(U, B.T + B.NECK);
  pool.capsule(sc, neckTop, 3.2, 'fig');
  if (has('traps')) {
    const base = sc.clone().addScaledVector(U, 4);
    pool.capsule(W(s.shN), base, 3.2, 'hi');
    pool.capsule(W(s.shF), base, 3.2, 'hi');
  }
  const head = W(s.head);
  pool.sph(head, B.HR, 'fig');
  // A small nose so you can always tell which way the figure faces.
  pool.sph(head.clone().addScaledVector(Dp, B.HR - 1).addScaledVector(U, -1), 2.6, 'face');
}

/* ------------------------------- equipment ------------------------------- */

/**
 * Equipment drawn without depth sits in the view plane. In the front view the 2D "back"
 * layer is behind the figure, so frames, columns and backrests move behind the body,
 * while low pieces (seats and their supports) stay underneath it.
 */
function drawShape(pool: Pool, sh: ShapeProps, view: View, layer: 'back' | 'front') {
  const behind = view === 'front' && layer === 'back';
  const flatZ = (p: P, low: boolean) => (p.z !== undefined ? p.z : behind ? (low ? 6 : -16) : 0);
  switch (sh.k) {
    case 'line': {
      const role = roleOf(sh.c);
      const low = sh.a.y > 135 && sh.b.y > 135;
      const a = W(sh.a).setZ(flatZ(sh.a, low));
      const b = W(sh.b).setZ(flatZ(sh.b, low));
      if (role === 'cable') pool.cyl(a, b, 0.55, role);
      else pool.capsule(a, b, Math.max(0.8, sh.w / 2), role);
      return;
    }
    case 'box': {
      const c = W({ x: sh.x + sh.w / 2, y: sh.y + sh.h / 2 });
      const role = sh.fill === EQ ? 'eq' : 'eq2';
      if (behind && sh.h > 30) pool.box(c.setZ(-13), V(1, 0, 0), Y_AXIS, sh.w, sh.h, 10, role); // backrest
      else if (behind) pool.box(c.setZ(8), V(1, 0, 0), Y_AXIS, sh.w, sh.h, 32, role); // seat
      else pool.box(c, V(1, 0, 0), Y_AXIS, sh.w, sh.h, 26, role);
      return;
    }
    case 'pad': {
      const furniture = sh.a.z === undefined && sh.b.z === undefined;
      const a = W(sh.a);
      const b = W(sh.b);
      const x = b.clone().sub(a);
      const len = x.length();
      if (len < 1e-4) return;
      x.divideScalar(len);
      let y = Z_AXIS.clone().cross(x);
      if (y.lengthSq() < 1e-6) y = Y_AXIS.clone();
      y.normalize();
      const c = a.clone().add(b).multiplyScalar(0.5);
      pool.box(c, x, y, len + sh.w * 0.5, sh.w + 2, furniture ? 28 : sh.w + 4, 'eq2');
      return;
    }
    case 'pulley':
      pool.disc(W(sh.p).setZ(flatZ(sh.p, false)), Z_AXIS, 4.5, 3, 'eq');
      return;
    case 'knob': {
      const c = W(sh.p);
      if (sh.len >= 20) c.z = 0;
      pool.capsule(c.clone().addScaledVector(Z_AXIS, -sh.len / 2), c.clone().addScaledVector(Z_AXIS, sh.len / 2), Math.max(1.2, sh.r * 0.55), 'eq');
      return;
    }
    case 'handle': {
      const c = W(sh.a).add(W(sh.b)).multiplyScalar(0.5);
      c.z = 0;
      pool.capsule(c.clone().addScaledVector(Z_AXIS, -sh.span / 2), c.clone().addScaledVector(Z_AXIS, sh.span / 2), Math.max(1.3, sh.w / 2.4), 'eq');
      return;
    }
    case 'dbEnd': {
      const c = W(sh.p);
      pool.cyl(c.clone().addScaledVector(Z_AXIS, -9), c.clone().addScaledVector(Z_AXIS, 9), 1.3, 'eq');
      pool.disc(c.clone().addScaledVector(Z_AXIS, -7.5), Z_AXIS, sh.r, 5, 'eq');
      pool.disc(c.clone().addScaledVector(Z_AXIS, 7.5), Z_AXIS, sh.r, 5, 'eq');
      return;
    }
    case 'db': {
      const a = (sh.ang * Math.PI) / 180;
      const ax = V(-Math.sin(a), -Math.cos(a), 0);
      const c = W(sh.p);
      pool.cyl(c.clone().addScaledVector(ax, -sh.len / 2), c.clone().addScaledVector(ax, sh.len / 2), 1.25, 'eq');
      pool.disc(c.clone().addScaledVector(ax, -sh.len / 2 + 0.75), ax, 5, 5.5, 'eq');
      pool.disc(c.clone().addScaledVector(ax, sh.len / 2 - 0.75), ax, 5, 5.5, 'eq');
      return;
    }
    case 'bbEnd': {
      const c = W(sh.p);
      if (view === 'front') {
        pool.disc(c, Z_AXIS, sh.r, 4, 'eq2');
        pool.disc(c, Z_AXIS, 2.6, 4.6, 'eq');
        return;
      }
      c.z = 0;
      pool.cyl(c.clone().setZ(-66), c.clone().setZ(66), 1.5, 'eq');
      for (const sgn of [-1, 1]) {
        pool.disc(c.clone().setZ(sgn * 44), Z_AXIS, 2.6, 3, 'eq');
        pool.disc(c.clone().setZ(sgn * 49), Z_AXIS, sh.r, 5, 'eq2');
        pool.disc(c.clone().setZ(sgn * 54.5), Z_AXIS, sh.r * 0.8, 4, 'eq2');
      }
      return;
    }
    case 'bbFront': {
      const l = W(sh.l);
      const r = W(sh.r);
      const z = (l.z + r.z) / 2;
      l.z = z;
      r.z = z;
      const ax = r.clone().sub(l);
      const span = ax.length() || 1;
      ax.divideScalar(span);
      const a = l.clone().addScaledVector(ax, -sh.ext);
      const b = r.clone().addScaledVector(ax, sh.ext);
      pool.cyl(a, b, 1.5, 'eq');
      pool.disc(l.clone().addScaledVector(ax, -sh.ext + 6), ax, 12, 6, 'eq');
      pool.disc(r.clone().addScaledVector(ax, sh.ext - 6), ax, 12, 6, 'eq');
      return;
    }
    case 'kb': {
      const a = (sh.ang * Math.PI) / 180;
      const ly = V(-Math.sin(a), -Math.cos(a), 0);
      const lx = V(Math.cos(a), -Math.sin(a), 0);
      const p = W(sh.p);
      pool.sph(p.clone().addScaledVector(ly, -15), 8.5, 'eq');
      pool.torus(p.clone().addScaledVector(ly, -4), lx, 5, 'eq');
      return;
    }
    case 'plateEdge': {
      const a = (sh.ang * Math.PI) / 180;
      pool.disc(W(sh.p), V(-Math.sin(a), -Math.cos(a), 0), 13, 5.6, 'eq');
      return;
    }
    case 'stack': {
      const { x, top, lift } = sh;
      const n = 7;
      pool.capsule(W({ x, y: top }), W({ x, y: G }), 1.6, 'eq');
      pool.capsule(W({ x: x + 22, y: top }), W({ x: x + 22, y: G }), 1.6, 'eq');
      pool.capsule(W({ x, y: top }), W({ x: x + 22, y: top }), 1.6, 'eq');
      pool.cyl(W({ x: x + 11, y: top }), W({ x: x + 11, y: G - 4 - n * 6 - lift * 20 }), 0.55, 'cable');
      for (let i = 0; i < n; i++) {
        const raised = i >= n - 3 ? lift * 20 : 0;
        const y = G - 4 - (i + 1) * 6 - raised + 2.5;
        pool.box(W({ x: x + 11, y }), V(1, 0, 0), Y_AXIS, 16, 5, 18, i >= n - 3 ? 'eq' : 'eq2');
      }
      return;
    }
    case 'wheel': {
      const c = W(sh.p);
      pool.disc(c, Z_AXIS, sh.r, 4, 'eq2');
      pool.torus(c, Z_AXIS, sh.r, 'eq');
      return;
    }
    case 'roller': {
      const c = W(sh.p);
      if (sh.len >= 16) c.z = 0;
      pool.disc(c, Z_AXIS, sh.r, sh.len, 'eq2');
      return;
    }
    case 'dot':
      pool.sph(W(sh.p), sh.r, 'eq');
      return;
    case 'hexBar': {
      const l = W(sh.l);
      const r = W(sh.r);
      const y = (l.y + r.y) / 2;
      const pts = [V(l.x - 8, y, 0), V(l.x - 2, y, -16), V(r.x + 2, y, -16), V(r.x + 8, y, 0), V(r.x + 2, y, 16), V(l.x - 2, y, 16)];
      pts.forEach((p, i) => pool.capsule(p, pts[(i + 1) % pts.length], 1.4, 'eq'));
      pool.capsule(V(l.x - 2, y, 0), V(l.x + 2, y, 0), 1.5, 'eq');
      pool.capsule(V(r.x - 2, y, 0), V(r.x + 2, y, 0), 1.5, 'eq');
      pool.cyl(V(l.x - 8, y, 0), V(l.x - 32, y, 0), 1.5, 'eq');
      pool.cyl(V(r.x + 8, y, 0), V(r.x + 32, y, 0), 1.5, 'eq');
      pool.disc(V(l.x - 25, y, 0), V(1, 0, 0), 12, 5, 'eq');
      pool.disc(V(r.x + 25, y, 0), V(1, 0, 0), 12, 5, 'eq');
      return;
    }
    case 'rope': {
      const a = W(sh.a);
      const b = W(sh.b);
      const c = a.clone().add(b).multiplyScalar(0.5);
      const th = 2 * Math.PI * sh.ph;
      const cs = Math.cos(th);
      // The rope turns around the line through the hands: over the head, in front, under the feet.
      const mid = c.clone().add(V(0, cs > 0 ? 105 * cs : 70 * cs, 55 * Math.sin(th)));
      const q = mid.clone().multiplyScalar(2).sub(c);
      let prev = a;
      for (let i = 1; i <= 16; i++) {
        const u = i / 16;
        const p = a
          .clone()
          .multiplyScalar((1 - u) * (1 - u))
          .addScaledVector(q, 2 * u * (1 - u))
          .addScaledVector(b, u * u);
        pool.cyl(prev, p, 0.7, 'eq');
        prev = p;
      }
      return;
    }
  }
}

/** Where to look and how far away to stand so the whole movement stays in frame. */
function framing(anim: Anim, aspect: number) {
  const box = new THREE.Box3();
  const total = anim.frames.reduce((t, f) => t + f.d + (f.h ?? 0), 0);
  for (let i = 0; i < 12; i++) {
    const s = solve(sample(anim, (total * i) / 12), anim.view);
    [s.head, s.haN, s.haF, s.toN, s.toF, s.anN, s.anF, s.knN, s.knF, s.elN, s.elF, s.hip].forEach((p) => box.expandByPoint(W(p)));
  }
  box.expandByScalar(14);
  const center = box.getCenter(V(0, 0, 0));
  const size = box.getSize(V(0, 0, 0));
  const radius = Math.max(size.x, size.y, size.z, 90) / 2;
  const fov = (32 * Math.PI) / 180;
  const fit = radius / Math.sin(Math.min(fov, fov * aspect) / 2);
  return { center, distance: Math.min(760, Math.max(200, fit * 1.05)) };
}

/* ------------------------------- component ------------------------------- */

export interface Viewer3DProps {
  anim: Anim;
  playing: boolean;
  speed: number;
  preset: CameraPreset;
  /** bump to re-apply the same preset */
  presetNonce: number;
  autoRotate: boolean;
  title?: string;
}

export default function Viewer3D({ anim, playing, speed, preset, presetNonce, autoRotate, title }: Viewer3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef({ anim, playing, speed, autoRotate });
  live.current = { anim, playing, speed, autoRotate };
  const camRef = useRef<{ go: (p: CameraPreset, instant?: boolean, reframe?: boolean) => void } | null>(null);

  useEffect(() => {
    const host = hostRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('role', 'img');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 5, 4000);
    const aspect0 = host.clientWidth / Math.max(1, host.clientHeight) || 1.2;
    const fr = framing(anim, aspect0);
    const target = fr.center;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 140;
    controls.maxDistance = 900;
    controls.maxPolarAngle = Math.PI - 0.05;
    controls.autoRotateSpeed = 1.6;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(140, 320, 220);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera;
    sc.left = -170;
    sc.right = 170;
    sc.top = 220;
    sc.bottom = -120;
    sc.near = 50;
    sc.far = 800;
    sun.shadow.bias = -0.0008;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-200, 120, -160);
    scene.add(fill);

    const mats = {} as Record<Role, THREE.MeshStandardMaterial>;
    (Object.keys(ROLE_VARS) as Role[]).forEach((r) => {
      mats[r] = new THREE.MeshStandardMaterial({ roughness: r === 'eq' ? 0.45 : 0.62, metalness: r === 'eq' ? 0.25 : 0.02 });
    });
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, opacity: 0.55 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.6;
    floor.receiveShadow = true;
    scene.add(floor);
    const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(150, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.4;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const group = new THREE.Group();
    scene.add(group);
    const pool = new Pool(group, mats);

    // Theme colors come from the same CSS variables as the 2D figure.
    const cs = getComputedStyle(host);
    const last: Partial<Record<Role | 'floor', string>> = {};
    const syncColors = () => {
      (Object.keys(ROLE_VARS) as Role[]).forEach((r) => {
        const v = cs.getPropertyValue(ROLE_VARS[r]).trim();
        if (v && v !== last[r]) {
          last[r] = v;
          mats[r].color.setStyle(v);
          if (r === 'face') mats[r].color.multiplyScalar(0.85);
        }
      });
      const g = cs.getPropertyValue('--eq2').trim();
      if (g && g !== last.floor) {
        last.floor = g;
        floorMat.color.setStyle(g);
      }
    };
    syncColors();

    // Camera presets with a short eased move.
    let distance = fr.distance;
    let tween: { from: THREE.Vector3; to: THREE.Vector3; t0: number } | null = null;
    const go = (p: CameraPreset, instant = false, reframe = false) => {
      const to = presetDir(p, live.current.anim.view);
      if (reframe) {
        const f = framing(live.current.anim, camera.aspect);
        controls.target.copy(f.center);
        distance = f.distance;
      } else distance = camera.position.distanceTo(controls.target) || distance;
      if (instant) {
        camera.position.copy(controls.target).addScaledVector(to, distance);
        tween = null;
      } else {
        tween = { from: camera.position.clone().sub(controls.target).normalize(), to, t0: performance.now() };
      }
    };
    camera.position.copy(target).addScaledVector(presetDir('angle', anim.view), distance);
    camRef.current = { go };

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let time = 0;
    let prev = performance.now();
    let frame = 0;
    let raf = 0;
    const tick = (now: number) => {
      const { anim: a, playing: pl, speed: sp, autoRotate: ar } = live.current;
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      if (pl) time += dt * sp;
      if (++frame % 30 === 0) syncColors();

      if (tween) {
        const u = Math.min(1, (now - tween.t0) / 550);
        const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        const d = tween.from.clone().lerp(tween.to, e);
        if (d.lengthSq() < 1e-6) d.copy(tween.to);
        camera.position.copy(controls.target).addScaledVector(d.normalize(), distance);
        if (u >= 1) tween = null;
      }
      controls.autoRotate = ar && !tween;
      controls.update();

      floor.visible = a.ground !== false;
      shadowFloor.visible = a.ground !== false;
      const s = solve(sample(a, time), a.view);
      pool.begin();
      drawBody(pool, s, new Set(a.hi));
      for (const shp of collectShapes(a.back?.(s))) drawShape(pool, shp, a.view, 'back');
      for (const shp of collectShapes(a.front?.(s))) drawShape(pool, shp, a.view, 'front');
      pool.end();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      pool.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      floorMat.dispose();
      floor.geometry.dispose();
      shadowFloor.geometry.dispose();
      (shadowFloor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
      camRef.current = null;
    };
  }, []);

  // A new variant re-frames the camera around the new movement.
  const firstAnim = useRef(true);
  useEffect(() => {
    if (firstAnim.current) {
      firstAnim.current = false;
      return;
    }
    camRef.current?.go(preset, true, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim]);

  const firstPreset = useRef(true);
  useEffect(() => {
    if (firstPreset.current) {
      firstPreset.current = false;
      if (preset === 'angle') return;
    }
    camRef.current?.go(preset);
  }, [preset, presetNonce]);

  useEffect(() => {
    hostRef.current?.querySelector('canvas')?.setAttribute('aria-label', title ?? '3D exercise animation');
  }, [title]);

  return <div ref={hostRef} style={{ ...VAR_STYLE, width: '100%', height: '100%', cursor: 'grab' }} />;
}
