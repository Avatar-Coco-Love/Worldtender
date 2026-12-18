// § catalogue shot (Build 53, D-124): one building piece drawn alone for the base catalogue (`npm run catalogue`,
// tools/catalogue.mjs). Opened as tools/gallery.html?shot=<kind>: the piece at the game camera's 3/4 angle, the roof
// left off and the walls facing the camera faded as the in-game cutaway does, a storage room with every crate out.
// Clear background (the page card shows through) and a soft shadow on an unseen ground. Not part of the game.
// Build 56: `?shot=obj:<kind>` draws an object (render/object-models.ts) the same way.
import * as THREE from 'three';
import blueprints from '../data/blueprints.json';
import { CAMERA } from '../render/camera-rig';
import { lightById } from '../render/asset-catalog';
import { makeEnvironment } from '../render/materials';
import { BUILDING_LOOK, buildingModel, defaultFills, moduleModel } from '../render/building-models';
import { BASE_LOOK, crateStack } from '../render/base-parts';
import type { CrateDef } from '../sim/solids';
import { orbitPosition } from './viewer-stage';
import { objectModel } from '../render/object-models';

declare global {
  interface Window { __wtShot?: { kind: string; ready: boolean } }
}

/** Picture size in CSS pixels (drawn at 2× for sharp phones), view angle and the cutaway's wall opacity. */
export const SHOT = { w: 360, h: 270, dpr: 2, fov: 28, elevation: 0.62, wallFade: 0.15, fill: 1.08 };

type Bp = { size: number[]; part?: boolean; crates?: CrateDef };
const SIDE_OUT = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)];

/** The piece as the catalogue shows it: rooms open on top with the near walls faded, parts and stand-alones whole. */
function pieceModel(kind: string, toCamera: THREE.Vector3): THREE.Object3D {
  const bp = (blueprints.blueprints as unknown as Record<string, Bp>)[kind];
  if (!bp || bp.part || kind === 'beacon' || kind === 'tap') return buildingModel(kind);
  const g = moduleModel(kind, bp.size, defaultFills(kind));
  g.getObjectByName('roof')?.removeFromParent();
  SIDE_OUT.forEach((n, side) => {
    if (n.dot(toCamera) < 0.25) return;
    g.getObjectByName(`wall${side}`)?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.material = Object.assign((m.material as THREE.MeshStandardMaterial).clone(), { transparent: true, opacity: SHOT.wallFade, depthWrite: false });
      m.castShadow = false;
    });
  });
  if (bp.crates) {
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const stack = crateStack(BUILDING_LOOK.floor, bp.crates, unit, new THREE.MeshStandardMaterial({ color: BASE_LOOK.crate, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: BASE_LOOK.crateBand, roughness: 0.6, metalness: 0.3 }));
    stack.count(bp.crates.at.length);
    stack.obj.traverse((o) => { o.castShadow = true; });
    g.add(stack.obj);
  }
  return g;
}

/** Draws piece `kind` into a canvas in `host`; sets window.__wtShot.ready when the picture is on screen. */
export function showShot(host: HTMLElement, kind: string): void {
  window.__wtShot = { kind, ready: false };
  document.documentElement.style.background = document.body.style.background = 'transparent';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SHOT.dpr);
  renderer.setSize(SHOT.w, SHOT.h);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.id = 'shot';
  host.replaceChildren(renderer.domElement);

  const l = lightById('day'), scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = l.env;
  renderer.toneMappingExposure = l.exposure;
  scene.add(new THREE.HemisphereLight(l.skyTop, l.ground, l.hemi));
  const toCamera = orbitPosition(CAMERA.azimuth, SHOT.elevation, 1, new THREE.Vector3()).setY(0).normalize();
  const model = kind.startsWith('obj:') ? objectModel(kind.slice(4)) : pieceModel(kind, toCamera); // Build 56: objects too
  scene.add(model);
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  const r = Math.max(sphere.radius, 0.5), c = sphere.center;

  const sun = new THREE.DirectionalLight(l.sun, l.sunIntensity);
  sun.position.set(c.x - r * 2.2, c.y + r * 4, c.z + r * 1.2);
  sun.target.position.copy(c);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -r * 1.8; sc.right = sc.top = r * 1.8; sc.near = 0.1; sc.far = r * 10;
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(r * 8, r * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(SHOT.fov, SHOT.w / SHOT.h, 0.05, 500);
  const vfov = (SHOT.fov * Math.PI) / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const dist = (r * SHOT.fill) / Math.sin(Math.min(vfov, hfov) / 2);
  camera.position.copy(orbitPosition(CAMERA.azimuth, SHOT.elevation, dist, c));
  camera.lookAt(c);
  renderer.render(scene, camera);
  requestAnimationFrame(() => { renderer.render(scene, camera); window.__wtShot!.ready = true; });
}
