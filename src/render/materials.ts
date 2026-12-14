// § materials: the realistic look (D-054). Palette, code-made detail textures (tileable normal maps), the sky dome,
// and the detail fade that removes fine ripples where they would shimmer or streak (far away, low angles).
import * as THREE from 'three';
import { hash2 } from '../world/noise';

export const PALETTE = {
  sand: 0xcdb08a, sand2: 0xb89a74, wet: 0x6f5f4c, salt: 0xe7e1d4, rock: 0x7d7268, rock2: 0x5e554e,
  band: 0x9a8572, algae: 0x5f5a3c, water: 0x1f5466, coral: 0xe6dccb, suit: 0xd9692a, metal: 0xc9ced2,
  skyTop: 0x5d8fbf, skyHorizon: 0xe9d8bf, sun: 0xfff0d8, haze: 0xdccbb1, dark: 0x3b4148,
  stone: 0xa7a9a3, scrap: 0xa0603c, fibre: 0xb7a463,
};

/** Detail texture side in texels; normal maps tile seamlessly. */
export const TEX = 256;
/** Detail fades out between these texels-per-screen-pixel (more texels per pixel = farther or more slanted). */
export const FADE = { start: 0.8, end: 2.4 };

// § tileable noise: lattice wraps every `period` cells, so the texture edges meet without a seam.
function tnoise(x: number, y: number, period: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = (a: number): number => ((a % period) + period) % period;
  const a = hash2(w(i), w(j), seed), b = hash2(w(i + 1), w(j), seed);
  const c = hash2(w(i), w(j + 1), seed), d = hash2(w(i + 1), w(j + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
/** Tileable fbm over u, v in [0, 1): `base` cells across at the coarsest octave. */
function tfbm(u: number, v: number, base: number, octaves: number, seed: number): number {
  let sum = 0, amp = 0.5, f = base;
  for (let k = 0; k < octaves; k++) { sum += amp * tnoise(u * f, v * f, f, seed + k); amp *= 0.5; f *= 2; }
  return sum;
}

function canvasTexture(fill: (data: Uint8ClampedArray, n: number) => void, color = false, size = TEX): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const img = g.createImageData(size, size);
  fill(img.data, size);
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Normal map from a height function over u, v in [0, 1). Heights are sampled once, then differenced. */
function normalMap(height: (u: number, v: number) => number, strength: number): THREE.CanvasTexture {
  return canvasTexture((d, n) => {
    const h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
    const at = (x: number, y: number): number => h[((y + n) % n) * n + ((x + n) % n)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength;
      const l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4;
      d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  });
}

export interface DetailTextures { sandN: THREE.Texture; rockN: THREE.Texture; waterN: THREE.Texture; tint: THREE.Texture }

// § detail textures: sand ripples (14 crests across, bent by noise), rock grain, water ripples, a soft sand tint.
export function makeDetailTextures(seed: number): DetailTextures {
  const ripple = (u: number, v: number): number =>
    Math.sin(u * Math.PI * 2 * 14 + tfbm(u, v, 6, 3, seed) * 7) * 0.35 + tfbm(u, v, 32, 2, seed + 10) * 0.5;
  const grain = (u: number, v: number): number => tfbm(u, v, 16, 4, seed + 20) + tfbm(u, v, 64, 2, seed + 30) * 0.4;
  const waves = (u: number, v: number): number => tfbm(u, v, 8, 4, seed + 40);
  const tint = canvasTexture((d, n) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const val = Math.min(255, 200 + tfbm(x / n, y / n, 20, 4, seed + 50) * 55), i = (y * n + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = val; d[i + 3] = 255;
    }
  }, true);
  return { sandN: normalMap(ripple, 2.2), rockN: normalMap(grain, 3.5), waterN: normalMap(waves, 1.6), tint };
}

const FADE_LINE = 'mapN.xy *= normalScale;';
const FADED_NORMAL_CHUNK = THREE.ShaderChunk.normal_fragment_maps.replace(FADE_LINE,
  `float wtTexels = length( fwidth( vNormalMapUv ) ) * ${TEX.toFixed(1)};
  mapN.xy *= normalScale * ( 1.0 - smoothstep( ${FADE.start.toFixed(2)}, ${FADE.end.toFixed(2)}, wtTexels ) );`);
/** True when the installed Three.js still has the line the fade hooks into (a test checks this on upgrades). */
export const detailFadeHooked = (): boolean => THREE.ShaderChunk.normal_fragment_maps.includes(FADE_LINE);

/** Fade the normal map by how many texels fall in one screen pixel: crisp up close, gone where it would alias. */
export function fadeDetail(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = (shader) => {
    // The shader still holds #include lines here: swap in a copy of the normal-map chunk with the fade added.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', FADED_NORMAL_CHUNK);
  };
  m.customProgramCacheKey = () => 'wt-detail-fade';
}

// § sky: a gradient dome (horizon to zenith), drawn behind everything and ignoring fog.
export function makeSky(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(PALETTE.skyTop) }, hz: { value: new THREE.Color(PALETTE.skyHorizon) } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 hz;varying vec3 v;' +
      'void main(){float t=pow(clamp(v.y,0.,1.),.55);gl_FragColor=vec4(mix(hz,top,t),1.);\n#include <colorspace_fragment>\n}',
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), m);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return sky;
}

/** A soft round dot for dust motes (points are square without one). */
export function makeDotTexture(): THREE.CanvasTexture {
  return canvasTexture((d, n) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), i = (y * n + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(0, 1 - r) ** 2 * 255;
    }
  }, true, 32);
}

/** Sky lighting for reflections (water, metal), baked once from the sky dome. */
export function makeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(makeSky());
  const env = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return env;
}
