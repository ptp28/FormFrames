import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SLABS, bodyParts, cross, flatShapes, sample, solve, unit, type Anim, type Muscle, type Shape, type Skel, type V3 } from './engine';
import { DEFAULT_CAM, VAR_STYLE, camAxes, motionPoints } from './Figure';

/* =====================================================================
 * Rotatable 3D viewer. It draws the same solved skeleton and the same
 * equipment shapes as the 2D cards, built from simple meshes each frame.
 * ===================================================================== */

export type CameraPreset = 'angle' | 'front' | 'side' | 'back' | 'top';

type Role = 'fig' | 'hi' | 'eq' | 'eq2' | 'cable' | 'band' | 'ground' | 'face';
const ROLE_VARS: Record<Role, string> = {
  fig: '--fig',
  hi: '--hi',
  eq: '--eq',
  eq2: '--eq2',
  cable: '--cable',
  band: '--band',
  ground: '--ground',
  face: '--eq2',
};

const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** The figure faces +x with its right side toward +z. "Angle" matches the card's own camera. */
export function presetDir(name: CameraPreset, anim: Anim) {
  const cam = anim.cam ?? DEFAULT_CAM;
  const at: Record<CameraPreset, [number, number]> = { angle: [cam[0], cam[1] + 6], front: [90, 7], side: [0, 5], back: [-90, 11], top: [89, 87] };
  return v3(camAxes(at[name]).to).normalize();
}

/* ------------------------- mesh pool (no per-frame allocation of geometry) ------------------------- */

type GeoKind = 'cyl' | 'sph' | 'box' | 'soft' | 'tor' | keyof typeof SLABS;
const slabGeo = (id: keyof typeof SLABS) => new RoundedBoxGeometry(SLABS[id][0], SLABS[id][1], SLABS[id][2], 5, 5.5);
class Pool {
  geos: Record<GeoKind, THREE.BufferGeometry> = {
    cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
    sph: new THREE.SphereGeometry(1, 22, 16),
    box: new RoundedBoxGeometry(1, 1, 1, 2, 0.04),
    soft: new RoundedBoxGeometry(1, 1, 1, 4, 0.3),
    tor: new THREE.TorusGeometry(1, 0.24, 10, 28),
    chest: slabGeo('chest'),
    waist: slabGeo('waist'),
    pelvis: slabGeo('pelvis'),
  };
  private lists = {} as Record<GeoKind, THREE.Mesh[]>;
  private used = {} as Record<GeoKind, number>;
  private m4 = new THREE.Matrix4();

  constructor(
    private group: THREE.Group,
    private mats: Record<Role, THREE.Material>,
  ) {
    (Object.keys(this.geos) as GeoKind[]).forEach((k) => (this.lists[k] = []));
    this.begin();
  }
  begin() {
    (Object.keys(this.geos) as GeoKind[]).forEach((k) => (this.used[k] = 0));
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
    return m;
  }
  sph(c: V3, r: number, role: Role) {
    const m = this.take('sph', role);
    m.position.set(...c);
    m.quaternion.identity();
    m.scale.setScalar(r);
  }
  cyl(a: V3, b: V3, r: number, role: Role) {
    const d = v3(b).sub(v3(a));
    const len = d.length();
    if (len < 1e-4) return;
    const m = this.take('cyl', role);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(Y_AXIS, d.divideScalar(len));
    m.scale.set(r, len, r);
  }
  capsule(a: V3, b: V3, r: number, role: Role) {
    this.cyl(a, b, r, role);
    this.sph(a, r, role);
    this.sph(b, r, role);
  }
  disc(c: V3, n: V3, r: number, thick: number, role: Role) {
    const m = this.take('cyl', role);
    m.position.set(...c);
    m.quaternion.setFromUnitVectors(Y_AXIS, v3(n).normalize());
    m.scale.set(r, thick, r);
  }
  /** block with unit axes x and y (z is derived) */
  block(kind: GeoKind, c: V3, x: V3, y: V3, size: V3, role: Role) {
    const m = this.take(kind, role);
    m.position.set(...c);
    m.quaternion.setFromRotationMatrix(this.m4.makeBasis(v3(x), v3(y), v3(unit(cross(x, y)))));
    m.scale.set(...size);
  }
  torus(c: V3, n: V3, R: number, role: Role) {
    const m = this.take('tor', role);
    m.position.set(...c);
    m.quaternion.setFromUnitVectors(Z_AXIS, v3(n).normalize());
    m.scale.setScalar(R);
  }
  dispose() {
    Object.values(this.geos).forEach((g) => g.dispose());
  }
}

function drawBody(pool: Pool, s: Skel, hi: Set<Muscle>) {
  for (const p of bodyParts(s, hi)) {
    if (p.k === 'cap') pool.capsule(p.a, p.b, p.r, p.c);
    else if (p.k === 'ball') pool.sph(p.p, p.r, p.c);
    else if (p.k === 'slab') pool.block(p.id, p.p, p.b.R, p.b.U, [1, 1, 1], p.c);
    else pool.block('soft', p.p, p.b.R, p.b.U, [p.w, p.h, 2.6], p.c);
  }
}

function drawShape(pool: Pool, q: Shape) {
  switch (q.k) {
    case 'rod':
      return q.c === 'cable' ? pool.cyl(q.a, q.b, q.r, q.c) : pool.capsule(q.a, q.b, q.r, q.c);
    case 'disc':
      return pool.disc(q.p, q.n, q.r, q.h, q.c);
    case 'box':
      return pool.block('box', q.p, q.x, q.y, q.s, q.c);
    case 'ball':
      return pool.sph(q.p, q.r, q.c);
    case 'ring':
      return pool.torus(q.p, q.n, q.R, q.c);
    case 'path':
      for (let i = 1; i < q.pts.length; i++) pool.cyl(q.pts[i - 1], q.pts[i], q.r, q.c);
  }
}

/** Where to look and how far away to stand so the whole movement stays in frame. */
function framing(anim: Anim, aspect: number) {
  const { body, gear } = motionPoints(anim);
  const box = new THREE.Box3().setFromPoints(body.map(v3)).expandByScalar(12);
  // include nearby equipment, but do not zoom out for a distant cable tower
  const reach = box.clone().expandByScalar(16);
  gear.forEach((p) => box.expandByPoint(reach.clampPoint(v3(p), new THREE.Vector3())));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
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
      const to = presetDir(p, live.current.anim);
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
    camera.position.copy(target).addScaledVector(presetDir('angle', anim), distance);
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

      const s = solve(sample(a, time));
      pool.begin();
      drawBody(pool, s, new Set(a.hi));
      if (a.eq) flatShapes(a.eq(s)).forEach((q) => drawShape(pool, q));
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
