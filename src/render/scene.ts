// § scene: the empty isometric-style scene. Orthographic camera, flat low-poly ground, one sun and a fill light.
import * as THREE from 'three';

/** World units visible across the short side of the screen (portrait: the width). */
const VIEW_SPAN = 24;
const GROUND_SIZE = 48;
const GROUND_SEGMENTS = 24;
const COLORS = { sky: 0x9cc3d5, sand: 0xd9b77a, sandDark: 0xc49a5e, rock: 0x8a7a66 };

export interface SceneHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  resize(): void;
  render(): void;
}

// § ground: a gently uneven tile grid, coloured per face so it reads as low-poly.
function makeGround(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE, GROUND_SEGMENTS, GROUND_SEGMENTS).toNonIndexed();
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Deterministic bumps so the same vertex always gets the same height.
    pos.setY(i, 0.25 * Math.sin(x * 0.7) * Math.cos(z * 0.55));
  }
  const colors: number[] = [];
  const palette = [COLORS.sand, COLORS.sandDark, COLORS.rock].map((c) => new THREE.Color(c));
  for (let f = 0; f < pos.count / 3; f++) {
    const pick = palette[(f * 7 + (f >> 3)) % 11 === 0 ? 2 : f % 5 === 0 ? 1 : 0];
    for (let v = 0; v < 3; v++) colors.push(pick.r, pick.g, pick.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  return new THREE.Mesh(geo, mat);
}

// § setup
export function createScene(container: HTMLElement): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.add(makeGround());
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x7a6040, 1.2));
  const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
  sun.position.set(10, 20, 6);
  scene.add(sun);

  // Isometric angle: 45° around, ~35° down (the classic (1,1,1) view). The camera can spin and tilt later (D-038).
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(30, 30, 30);
  camera.lookAt(0, 0, 0);

  function resize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const half = VIEW_SPAN / 2;
    const aspect = w / h;
    // Portrait first: fit the span to the short side.
    if (aspect < 1) {
      camera.left = -half; camera.right = half;
      camera.top = half / aspect; camera.bottom = -half / aspect;
    } else {
      camera.top = half; camera.bottom = -half;
      camera.left = -half * aspect; camera.right = half * aspect;
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // re-read: moving screens or zooming changes it
    renderer.setSize(w, h);
  }

  resize();
  return { renderer, scene, camera, resize, render: () => renderer.render(scene, camera) };
}
