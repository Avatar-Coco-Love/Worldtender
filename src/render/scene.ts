// § scene: the baked map in the realistic look (D-054), seen through the zooming camera rig (D-055). Terrain and
// props are drawn per 32×32-tile chunk (D-058). Owns the renderer, the world meshes and the low/high quality
// setting; input and UI only call its methods. The water height is read from the sim every frame.
import * as THREE from 'three';
import { groundAt } from '../sim/grid';
import type { GameMap } from '../world/map-load';
import { CAMERA, clampZoom, easeZoom, poseFor, type ZoomState } from './camera-rig';
import { makeChunkProps, type ChunkProps } from './chunk-props';
import { PALETTE, makeDetailTextures, makeEnvironment, makeSky, type DetailTextures } from './materials';
import { SHAPE_SEED, explorerModel, makeDust, makeWater } from './props';
import { QUALITY, loadQuality, saveQuality, type Quality } from './quality';
import { makeTerrainChunks, type TerrainChunks } from './terrain-chunks';

export interface SceneHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Current zoom (eases toward `zoom.target`). 0 = overview, 1 = close view. */
  zoom: ZoomState;
  quality: Quality;
  zoomBy(delta: number): void;
  setZoom(z: number, instant?: boolean): void;
  setQuality(q: Quality): void;
  resize(): void;
  /** Advance animations by `dt` seconds and draw. */
  frame(dt: number): void;
  /** The terrain chunk meshes (one per chunk; tests and, later, the tap raycast read them). */
  chunks(): THREE.Mesh[];
}

const SUN = { position: [-60, 38, 30] as const, intensity: 3.2, shadowHalf: 55 };

/** `map`: the baked map to draw. `waterLevel`: the sim's water height (state.water.level), read every frame. */
export function createScene(container: HTMLElement, map: GameMap, waterLevel: () => number): SceneHandle {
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

  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 1000);
  const { x: ex, z: ez } = map.spawn;
  const focus: [number, number, number] = [ex, groundAt(map.grid, ex, ez) + 1, ez];
  const mapSize = map.grid.w * map.grid.tile;
  const zoom: ZoomState = { zoom: 0, target: 0 };

  // § world: rebuilt whenever the quality changes (detail, shadows and counts all depend on it)
  let world = new THREE.Group();
  let water: THREE.Mesh | null = null;
  let dust: THREE.Points | null = null;
  let tex: DetailTextures | null = null;
  let terrain: TerrainChunks | null = null;
  let props: ChunkProps | null = null;
  let builtLevel = waterLevel();
  function build(q: Quality): void {
    const preset = QUALITY[q];
    scene.remove(world);
    terrain?.dispose();
    props?.dispose();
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
    const explorer = explorerModel();
    explorer.position.set(ex, groundAt(map.grid, ex, ez), ez);
    explorer.rotation.y = CAMERA.azimuth + Math.PI; // back to the camera: the close view is from behind (D-055)
    world.add(terrain.group, water, props.group, explorer);
    if (dust) { dust.position.set(ex, 0, ez); world.add(dust); }
    scene.add(world);
    renderer.shadowMap.type = preset.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    sun.shadow.radius = preset.softShadows ? 4 : 1;
    sun.shadow.map?.dispose();
    sun.shadow.map = null; // re-created at the new size on the next draw
    renderer.shadowMap.needsUpdate = true;
  }

  function placeCamera(): void {
    const aspect = renderer.domElement.clientWidth / Math.max(1, renderer.domElement.clientHeight) || 1;
    const p = poseFor(zoom.zoom, aspect, focus);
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
    renderer, scene, camera, zoom, quality: loadQuality(),
    zoomBy(delta) { zoom.target = clampZoom(zoom.target + delta); },
    setZoom(z, instant = false) { zoom.target = clampZoom(z); if (instant) zoom.zoom = zoom.target; },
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
      easeZoom(zoom, dt);
      placeCamera();
      const level = waterLevel();
      if (level !== builtLevel && terrain) { terrain.refresh(level); builtLevel = level; }
      if (water) {
        water.position.y = level + Math.sin(time * 0.6) * 0.04;
        const nm = (water.material as THREE.MeshPhysicalMaterial).normalMap;
        if (nm) { nm.offset.x = time * 0.01; nm.offset.y = time * 0.006; }
      }
      if (dust) { dust.rotation.y = time * 0.01; dust.position.y = Math.sin(time * 0.3) * 0.3; }
      renderer.render(scene, camera);
    },
    chunks: () => terrain?.meshes ?? [],
  };
  build(handle.quality);
  resize();
  return handle;
}
