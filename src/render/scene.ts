// § scene: the baked map in the realistic look (D-054), seen through the zooming camera rig (D-055). Terrain and
// props are drawn per 32×32-tile chunk (D-058). Owns the renderer, the world meshes and the low/high quality
// setting; input and UI only call its methods. The water height is read from the sim every frame.
import * as THREE from 'three';
import { groundAt } from '../sim/grid';
import type { GameMap } from '../world/map-load';
import { CAMERA, groundLift, poseFor, type OrbitState, type ZoomState } from './camera-rig';
import { createCameraControl } from './camera-control';
import type { FollowState } from './camera-follow';
import type { PresetId } from './camera-presets';
import type { CameraSettings } from './camera-settings';
import type { IndoorState } from './camera-indoor';
import { makeBarrierView, type BarrierView } from './barrier-view';
import { makeChunkBorders } from './chunk-borders';
import { makeChunkProps, type ChunkProps } from './chunk-props';
import { PALETTE, makeDetailTextures, makeEnvironment, makeSky, type DetailTextures } from './materials';
import { SHAPE_SEED, explorerModel, makeDust, makeWater } from './props';
import { QUALITY, loadQuality, saveQuality, type Quality } from './quality';
import { makeTerrainChunks, type TerrainChunks } from './terrain-chunks';
import { LOOK, makeWalkerView, type WalkerPose } from './walker-view';

export interface SceneHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Current zoom (eases toward `zoom.target`). 0 = overview, 1 = close view. */
  zoom: ZoomState;
  /** Spin and tilt (radians; view only, never saved, D-038). `orbit.reset` is set while easing back. */
  orbit: OrbitState;
  quality: Quality;
  zoomBy(delta: number): void;
  setZoom(z: number, instant?: boolean): void;
  /** Positive turns the picture clockwise. */
  spinBy(rad: number): void;
  /** Positive looks more steeply down; held within 30°–60° at the overview. */
  tiltBy(rad: number): void;
  /** Ease back to the default view: the Overview preset (spin, tilt and zoom; Audit 50 finding 3). */
  resetView(): void;
  /** Ease to a view preset (D-121): Overview, Close (behind the explorer) or Top-down. */
  preset(id: PresetId): void;
  /** Follow behind me (D-119, D-121): its state (tests read it), the stored settings and the switch (saved). */
  follow: FollowState;
  cameraSettings: CameraSettings;
  setFollow(on: boolean): void;
  /** The camera settings panel (Build 54): change some settings and store them. */
  setCameraSettings(patch: Partial<CameraSettings>): void;
  /** Auto-zoom indoors (Build 54): inside as the camera has taken it, and the zoom to give back (tests read it). */
  indoor: IndoorState;
  /** The facing the walk stick and WASD walk by: the camera's, less follow's own turns while they are held. */
  walkForward(): { x: number; z: number };
  setQuality(q: Quality): void;
  resize(): void;
  /** Advance animations by `dt` seconds and draw. */
  frame(dt: number): void;
  /** The terrain chunk meshes (one per chunk; the tap raycast and tests read them). */
  chunks(): THREE.Mesh[];
  /** The ground point under a screen point (CSS pixels), or null (sky, off the map). With `y`: the point on the flat
   * plane at that height instead (an upper floor in build mode, M3 step 5a). */
  groundPoint(clientX: number, clientY: number, y?: number): { x: number; z: number } | null;
  /** Where world (x, z) on the ground (or at height `y`) is on screen, in CSS pixels (tests tap there). */
  toScreen(x: number, z: number, y?: number): { x: number; y: number };
  /** The camera's facing on the ground (unit x, z away from the viewer): WASD walks relative to it. */
  forward(): { x: number; z: number };
  /** The explorer as drawn: position and facing (tests read it). */
  explorer(): { x: number; y: number; z: number; heading: number };
  /** Dev: move the camera to look at (x, z) until the explorer next walks ("Look here" on the Map tab). */
  lookAt(x: number, z: number): void;
  /** The point the camera looks at now (x, z). */
  focus(): { x: number; z: number };
  /** Dev: draw chunk borders, flashing a chunk when it rebuilds (the `chunkBorders` flag). */
  setChunkBorders(on: boolean): void;
  /** Dev: borders shown, chunks flashing now, chunk rebuilds and border flashes since the page opened. */
  chunkInfo(): { borders: boolean; flashing: number; rebuilds: number; flashes: number };
  /** Boulders in the closed zones' barriers now, and how often the barrier was rebuilt (a zone opened or closed). */
  barrierInfo(): { rocks: number; rebuilds: number };
  /** Inside buildings (M3 step 3): the floor height under a point, or null; the explorer stands on it. */
  setFloor(fn: (x: number, z: number) => number | null): void;
  /** Hide scenery props on these world rectangles (building footprints, B-020). Returns how many are hidden. */
  coverProps(rects: [number, number, number, number][]): number;
}

const SUN = { position: [-60, 38, 30] as const, intensity: 3.2, shadowHalf: 55 };

/** `map`: the baked map to draw. `waterLevel`: the sim's water height (state.water.level), read every frame.
 * `pose`: the local player, blended between ticks, read every frame (the camera follows it). */
export function createScene(
  container: HTMLElement, map: GameMap, waterLevel: () => number,
  pose: () => WalkerPose & { steering?: boolean; hold?: boolean; indoors?: boolean },
): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog(PALETTE.haze, 200, 400);
  const sky = makeSky();
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(PALETTE.skyTop, PALETTE.wet, 0.9));
  const sun = new THREE.DirectionalLight(PALETTE.sun, SUN.intensity);
  sun.position.set(...SUN.position);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -SUN.shadowHalf; sc.right = sc.top = SUN.shadowHalf; sc.far = 300;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  /** Keep the shadow box and sun centred on the focus, snapped to whole tiles so shadows do not crawl. */
  function placeSun(): void {
    const sx = Math.round(focus[0] / map.grid.tile) * map.grid.tile, sz = Math.round(focus[2] / map.grid.tile) * map.grid.tile;
    sun.position.set(sx + SUN.position[0], SUN.position[1], sz + SUN.position[2]);
    sun.target.position.set(sx, 0, sz);
    sun.target.updateMatrixWorld();
  }

  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 1000);
  const { x: ex, z: ez } = map.spawn;
  const focus: [number, number, number] = [ex, groundAt(map.grid, ex, ez) + 1, ez];
  const mapSize = map.grid.w * map.grid.tile;
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const cam = createCameraControl(() => !!reduce?.matches);
  const { zoom, orbit } = cam;
  const walker = makeWalkerView(map.grid, CAMERA.azimuth + Math.PI); // back to the camera: the close view is from behind (D-055)
  scene.add(walker.group);
  let explorer = new THREE.Object3D();
  placeSun();
  const borders = makeChunkBorders(map.grid);
  borders.lines.visible = false;
  scene.add(borders.lines);
  let rebuilds = 0, flashes = 0;
  let look: { x: number; z: number } | null = null; // "Look here": followed instead of the explorer until it walks
  let floorAt: (x: number, z: number) => number | null = () => null;
  let covered: [number, number, number, number][] = [];

  // § world: rebuilt whenever the quality changes (detail, shadows and counts all depend on it)
  let world = new THREE.Group();
  let water: THREE.Mesh | null = null;
  let dust: THREE.Points | null = null;
  let tex: DetailTextures | null = null;
  let terrain: TerrainChunks | null = null;
  let props: ChunkProps | null = null;
  let barrier: BarrierView | null = null;
  let barrierRebuilds = 0;
  let builtLevel = waterLevel();
  function build(q: Quality): void {
    const preset = QUALITY[q];
    scene.remove(world);
    terrain?.dispose();
    props?.dispose();
    barrier?.dispose();
    (water?.material as THREE.MeshPhysicalMaterial | undefined)?.normalMap?.dispose(); // its own clone
    world.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.name.startsWith('chunk ') || (o as THREE.InstancedMesh).isInstancedMesh) {
        (o as THREE.InstancedMesh).dispose?.(); // instance buffers; shared shapes and materials go with their owner
        return;
      }
      mesh.geometry?.dispose();
      const mats = mesh.material ? ([] as THREE.Material[]).concat(mesh.material) : [];
      mats.forEach((m) => m.dispose());
    });
    if (preset.detail && !tex) tex = makeDetailTextures(SHAPE_SEED);
    const t = preset.detail ? tex : null;
    world = new THREE.Group();
    builtLevel = waterLevel();
    water = makeWater(t, scene.environment as THREE.Texture, mapSize, builtLevel);
    dust = preset.dust > 0 ? makeDust(preset.dust) : null;
    // Coarse low-quality shadow maps streak where hills shadow themselves, so low terrain casts none.
    terrain = makeTerrainChunks(map, preset.vertsPerTile, builtLevel, t, preset.softShadows);
    props = makeChunkProps(map, { tex: t, rockDetail: preset.detail ? 4 : 2, pebblesPerChunk: preset.pebblesPerChunk });
    if (covered.length) props.cover(covered);
    const was = explorer;
    explorer = explorerModel();
    explorer.position.copy(was.position);
    explorer.rotation.y = walker.heading();
    barrier = makeBarrierView(map, t, preset.detail ? 3 : 1); // many big boulders: one step coarser than scattered rocks
    world.add(terrain.group, water, props.group, barrier.group, explorer);
    if (dust) { dust.position.set(ex, 0, ez); world.add(dust); }
    scene.add(world);
    renderer.shadowMap.type = preset.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    sun.shadow.radius = preset.softShadows ? 4 : 1;
    sun.shadow.map?.dispose();
    sun.shadow.map = null; // re-created at the new size on the next draw
    renderer.shadowMap.needsUpdate = true;
  }

  /** Metres the camera is raised to stay clear of the ground: up at once, back down slowly (no bounce on bumps). */
  let lift = 0;
  const ground = (x: number, z: number): number => groundAt(map.grid, x, z);
  /** `dt`: seconds since the last placement (Infinity snaps the lift, e.g. on resize). */
  function placeCamera(dt = Infinity): void {
    const aspect = renderer.domElement.clientWidth / Math.max(1, renderer.domElement.clientHeight) || 1;
    const p = poseFor(zoom.zoom, aspect, focus, orbit);
    const need = groundLift(p, ground);
    lift = need >= lift ? need : lift + (need - lift) * (1 - Math.exp(-CAMERA.ground.settle * dt));
    p.position[1] += lift;
    camera.position.set(...p.position);
    camera.lookAt(...p.lookAt);
    camera.fov = p.fov; camera.near = p.near; camera.far = p.far; camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const fog = scene.fog as THREE.Fog;
    fog.near = p.fogNear; fog.far = p.fogFar;
    sky.position.copy(camera.position);
  }

  function resize(): void {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    // Re-read every time: moving screens or zooming the page changes it.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[handle.quality].maxPixelRatio));
    renderer.setSize(w, h);
    placeCamera();
  }

  let time = 0;
  const handle: SceneHandle = {
    renderer, scene, camera, zoom, orbit, quality: loadQuality(),
    zoomBy: cam.zoomBy, setZoom: cam.setZoom, spinBy: cam.spinBy, tiltBy: cam.tiltBy, resetView: cam.resetView,
    preset: (id) => cam.preset(id, pose().heading),
    follow: cam.follow, cameraSettings: cam.settings, setFollow: cam.setFollow, walkForward: cam.walkForward,
    setCameraSettings: cam.setSettings, indoor: cam.indoor,
    setQuality(q) {
      if (q === handle.quality) return;
      handle.quality = q;
      saveQuality(q);
      build(q);
      resize();
      window.dispatchEvent(new Event('wt:quality')); // buttons showing the quality re-label
    },
    resize,
    frame(dt) {
      time += dt;
      const p = pose();
      cam.step(dt, { moving: p.moving, heading: p.heading, steering: !!p.steering, hold: !!p.hold || look !== null,
        indoors: !!p.indoors });
      const under = floorAt(p.x, p.z);
      walker.update(explorer, p, dt, zoom.zoom, under);
      // § follow: the focus eases to the explorer at every zoom (systems/map.md step 2), or to a dev "Look here";
      // upstairs it rises with the explorer's floor (M3 step 5b).
      if (p.moving) look = null;
      const f = look ?? p, fy = Math.max(groundAt(map.grid, f.x, f.z), look ? -Infinity : under ?? -Infinity);
      const k = 1 - Math.exp(-LOOK.cameraFollow * dt);
      focus[0] += (f.x - focus[0]) * k;
      focus[1] += (fy + 1 - focus[1]) * k;
      focus[2] += (f.z - focus[2]) * k;
      placeSun();
      if (dust) { dust.position.x = focus[0]; dust.position.z = focus[2]; }
      placeCamera(dt);
      const level = waterLevel();
      if (level !== builtLevel && terrain) {
        rebuilds += terrain.refresh(level);
        builtLevel = level;
        if (borders.lines.visible) { borders.flash(terrain.rebuilt); flashes += terrain.rebuilt.length; }
      }
      if (barrier?.refresh()) barrierRebuilds++;
      borders.update(dt);
      if (water) {
        water.position.y = level + Math.sin(time * 0.6) * 0.04;
        const nm = (water.material as THREE.MeshPhysicalMaterial).normalMap;
        if (nm) { nm.offset.x = time * 0.01; nm.offset.y = time * 0.006; }
      }
      if (dust) { dust.rotation.y = time * 0.01; dust.position.y = Math.sin(time * 0.3) * 0.3; }
      renderer.render(scene, camera);
    },
    chunks: () => terrain?.meshes ?? [],
    groundPoint(clientX, clientY, y) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (y !== undefined) {
        const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
        return p ? { x: p.x, z: p.z } : null;
      }
      const hit = ray.intersectObjects(handle.chunks(), false)[0];
      return hit ? { x: hit.point.x, z: hit.point.z } : null;
    },
    toScreen(x, z, y) {
      const v = new THREE.Vector3(x, y ?? groundAt(map.grid, x, z), z).project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    forward: cam.forward,
    explorer: () => ({ x: explorer.position.x, y: explorer.position.y, z: explorer.position.z, heading: walker.heading() }),
    lookAt(x, z) { look = { x, z }; },
    focus: () => ({ x: focus[0], z: focus[2] }),
    setChunkBorders(on) { borders.lines.visible = on; },
    barrierInfo: () => ({ rocks: barrier?.count() ?? 0, rebuilds: barrierRebuilds }),
    chunkInfo: () => ({ borders: borders.lines.visible, flashing: borders.flashing(), rebuilds, flashes }),
    setFloor(fn) { floorAt = fn; },
    coverProps(rects) { covered = rects; return props?.cover(rects) ?? 0; },
  };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  build(handle.quality);
  resize();
  return handle;
}
