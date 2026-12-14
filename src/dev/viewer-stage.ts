// § viewer stage: the asset viewer's Three.js side (devtools.md, T2). A turntable on a ground disc with a 1 m grid,
// lit by a preset (data/light-presets.json); orbit by drag, pinch, wheel or arrow keys; the game's camera angle;
// wireframe. Also renders the thumbnail grid with one short-lived renderer. Used by the dev tab and the gallery page.
import * as THREE from 'three';
import { CAMERA } from '../render/camera-rig';
import { makeDetailTextures, makeEnvironment, makeSky, type DetailTextures } from '../render/materials';
import { assetStats, lightById, type AssetDef, type AssetStats, type LightPreset } from '../render/asset-catalog';
import { SHAPE_SEED } from '../render/props';

export type CameraMode = 'orbit' | 'game';
/** The Front button's view: a little to the side of straight on, just above chest height (radians). */
const FRONT = { az: 0.38, el: 0.16 };
const ORBIT = { fov: 35, spin: 0.45, drag: 0.008, wheel: 0.0015, minZoom: 0.35, maxZoom: 3, minEl: 0.04, maxEl: 1.45 };
/** The sun's compass direction (radians): the game's own sun (scene.ts), from the front left of the game camera. */
const SUN_AZIMUTH = Math.atan2(-60, 30);

interface Rig {
  scene: THREE.Scene; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; sky: THREE.Mesh;
  ground: THREE.Mesh; grid: THREE.GridHelper; holder: THREE.Group;
}

// § rig: sky, lights, ground and a holder for the asset.
function makeRig(env: THREE.Texture | null): Rig {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.fog = new THREE.Fog(0xffffff, 60, 220);
  const sky = makeSky();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  const grid = new THREE.GridHelper(1, 1, 0xffffff, 0xffffff);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.22;
  grid.position.y = -0.01;
  const holder = new THREE.Group();
  scene.add(sky, hemi, sun, sun.target, ground, grid, holder);
  return { scene, sun, hemi, sky, ground, grid, holder };
}

function applyLight(rig: Rig, renderer: THREE.WebGLRenderer, l: LightPreset, radius: number): void {
  const u = (rig.sky.material as THREE.ShaderMaterial).uniforms;
  (u.top.value as THREE.Color).set(l.skyTop);
  (u.hz.value as THREE.Color).set(l.skyHorizon);
  rig.hemi.color.set(l.skyTop);
  rig.hemi.groundColor.set(l.ground);
  rig.hemi.intensity = l.hemi;
  rig.sun.color.set(l.sun);
  rig.sun.intensity = l.sunIntensity;
  const el = (l.sunElevation * Math.PI) / 180, d = radius * 4 + 10;
  rig.sun.position.set(Math.sin(SUN_AZIMUTH) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(SUN_AZIMUTH) * Math.cos(el) * d);
  const sc = rig.sun.shadow.camera, half = radius * 1.6 + 1;
  sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.near = 0.1; sc.far = d * 2;
  sc.updateProjectionMatrix();
  const fog = rig.scene.fog as THREE.Fog;
  fog.color.set(l.fog); fog.near = l.fogNear; fog.far = l.fogFar;
  (rig.ground.material as THREE.MeshStandardMaterial).color.set(l.ground);
  rig.scene.environmentIntensity = l.env;
  renderer.toneMappingExposure = l.exposure;
}

function fitGround(rig: Rig, radius: number): void {
  const r = Math.max(3, Math.ceil(radius * 2.2));
  rig.ground.scale.setScalar(r);
  rig.scene.remove(rig.grid);
  rig.grid.geometry.dispose();
  const mat = rig.grid.material as THREE.LineBasicMaterial;
  rig.grid = new THREE.GridHelper(r * 2, r * 2, 0xffffff, 0xffffff);
  rig.grid.material = mat;
  rig.grid.position.y = -0.01;
  rig.scene.add(rig.grid);
}

/** Frees a model's geometry, materials and its own textures (shared detail textures are kept). */
function disposeModel(o: THREE.Object3D, keep: Set<THREE.Texture>): void {
  o.traverse((n) => {
    const mesh = n as THREE.Mesh;
    mesh.geometry?.dispose();
    for (const m of ([] as THREE.Material[]).concat(mesh.material ?? [])) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture && !keep.has(v)) v.dispose();
      m.dispose();
    }
  });
}

function newRenderer(canvas?: HTMLCanvasElement, keepPixels = false): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: keepPixels });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

/** Camera position around `target` for an azimuth, elevation and distance (same convention as the game's rig). */
export function orbitPosition(az: number, el: number, dist: number, target: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    .multiplyScalar(dist).add(target);
}

// § stage
export interface Stage {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  show(def: AssetDef, seed: number): AssetStats;
  setLight(id: string): void;
  setWireframe(on: boolean): void;
  setMode(m: CameraMode): void;
  setSpin(on: boolean): void;
  zoomBy(factor: number): void;
  /** Stops the spin and turns to a slightly-turned front view (comparing figures). */
  front(): void;
  dispose(): void;
  /** Called when a drag leaves the game angle or stops the spin, so buttons can re-label. */
  onChange: () => void;
  readonly mode: CameraMode;
  readonly spin: boolean;
}

export function createStage(host: HTMLElement): Stage {
  const renderer = newRenderer();
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Asset turntable: drag to turn, pinch or scroll to zoom, arrow keys turn');
  host.appendChild(canvas);
  const tex: DetailTextures = makeDetailTextures(SHAPE_SEED);
  const keep = new Set<THREE.Texture>(Object.values(tex));
  const env = makeEnvironment(renderer);
  const rig = makeRig(env);
  const camera = new THREE.PerspectiveCamera(ORBIT.fov, 1, 0.05, 1500);
  const target = new THREE.Vector3();
  let model: THREE.Object3D | null = null;
  let radius = 1, light = lightById('day'), wire = false;
  let az = CAMERA.azimuth, el = 0.42, zoom = 1, mode: CameraMode = 'orbit', spin = true;

  const place = (): void => {
    const fov = mode === 'game' ? CAMERA.far.fov : ORBIT.fov;
    const elev = mode === 'game' ? CAMERA.far.elevation : el;
    const dist = (radius / Math.sin((fov * Math.PI) / 360)) * 1.1 * zoom;
    camera.fov = fov;
    camera.near = Math.max(0.02, dist * 0.01);
    camera.far = dist + 1200;
    camera.position.copy(orbitPosition(mode === 'game' ? CAMERA.azimuth : az, elev, dist, target));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    rig.sky.position.copy(camera.position);
  };
  const resize = (): void => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // § input: one finger or the mouse turns, two fingers pinch, the wheel zooms, arrows and +/- on the canvas.
  const pts = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const leaveGame = (): void => {
    if (mode === 'game') { az = CAMERA.azimuth; el = CAMERA.far.elevation; mode = 'orbit'; }
    if (spin) spin = false;
    handle.onChange();
  };
  const turn = (dAz: number, dEl: number): void => {
    leaveGame();
    az += dAz;
    el = Math.min(ORBIT.maxEl, Math.max(ORBIT.minEl, el + dEl));
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) turn(-(e.clientX - p.x) * ORBIT.drag, (e.clientY - p.y) * ORBIT.drag);
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) handle.zoomBy(pinch / d);
      pinch = d;
    }
  });
  const lift = (e: PointerEvent): void => { pts.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); handle.zoomBy(Math.exp(e.deltaY * ORBIT.wheel)); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const k: Record<string, () => void> = {
      ArrowLeft: () => turn(0.15, 0), ArrowRight: () => turn(-0.15, 0), ArrowUp: () => turn(0, 0.1),
      ArrowDown: () => turn(0, -0.1), '+': () => handle.zoomBy(0.85), '=': () => handle.zoomBy(0.85), '-': () => handle.zoomBy(1.18),
    };
    if (!k[e.key]) return;
    e.preventDefault();
    e.stopPropagation(); // the game's own +/- zoom listens on window
    k[e.key]();
  });

  // § loop: draws only while the page is shown (requestAnimationFrame pauses when hidden).
  let raf = 0, last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (spin && mode === 'orbit') az += dt * ORBIT.spin;
    place();
    renderer.render(rig.scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  const handle: Stage = {
    canvas, renderer, onChange: () => undefined,
    get mode() { return mode; },
    get spin() { return spin; },
    show(def, seed) {
      if (model) { rig.holder.remove(model); disposeModel(model, keep); }
      model = def.build({ tex, env, seed });
      const stats = assetStats(model);
      const box = new THREE.Box3().setFromObject(model);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      radius = Math.max(0.3, sphere.radius);
      target.copy(sphere.center);
      zoom = 1;
      rig.holder.add(model);
      handle.setWireframe(wire);
      fitGround(rig, radius);
      applyLight(rig, renderer, light, radius);
      return stats;
    },
    setLight(id) { light = lightById(id); applyLight(rig, renderer, light, radius); },
    setWireframe(on) {
      wire = on;
      model?.traverse((n) => {
        for (const m of ([] as THREE.Material[]).concat((n as THREE.Mesh).material ?? [])) {
          if ('wireframe' in m) (m as THREE.MeshStandardMaterial).wireframe = on;
        }
      });
    },
    setMode(m) { mode = m; if (m === 'game') spin = false; },
    setSpin(on) { spin = on; if (on) mode = 'orbit'; },
    front() { mode = 'orbit'; spin = false; az = FRONT.az; el = FRONT.el; handle.onChange(); },
    zoomBy(f) { zoom = Math.min(ORBIT.maxZoom, Math.max(ORBIT.minZoom, zoom * f)); },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (model) disposeModel(model, keep);
      disposeModel(rig.scene, keep);
      for (const t of keep) t.dispose();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  return handle;
}

// § thumbnails: one small renderer draws each asset at the game's angle in day light, then is freed.
export async function renderThumbnails(defs: AssetDef[], px: number, seed: number,
  each: (id: string, url: string) => void, stopped: () => boolean): Promise<void> {
  const renderer = newRenderer(undefined, true);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(px, px, false);
  const tex = makeDetailTextures(SHAPE_SEED), keep = new Set<THREE.Texture>(Object.values(tex));
  const env = makeEnvironment(renderer);
  const rig = makeRig(env);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 1500);
  try {
    for (const def of defs) {
      if (stopped()) break;
      const model = def.build({ tex, env, seed });
      const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
      const r = Math.max(0.3, sphere.radius), dist = (r / Math.sin((30 * Math.PI) / 360)) * 1.05;
      rig.holder.add(model);
      fitGround(rig, r);
      applyLight(rig, renderer, lightById('day'), r);
      camera.near = dist * 0.01;
      camera.position.copy(orbitPosition(CAMERA.azimuth, 0.5, dist, sphere.center));
      camera.lookAt(sphere.center);
      camera.updateProjectionMatrix();
      rig.sky.position.copy(camera.position);
      renderer.render(rig.scene, camera);
      each(def.id, renderer.domElement.toDataURL('image/png'));
      rig.holder.remove(model);
      disposeModel(model, keep);
      await new Promise((done) => setTimeout(done, 0)); // let the page breathe between models
    }
  } finally {
    disposeModel(rig.scene, keep);
    for (const t of keep) t.dispose();
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
