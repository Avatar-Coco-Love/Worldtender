// § terrain material: one shared material for every chunk. Vertex colours carry the biome blend; steep faces turn to
// rock per pixel, from the smooth world normal, so the edge follows the slope, not the triangles. At HQ the sand
// ripples and tint fade out on steep faces, so cliffs no longer show sand stretched down the wall. Side-projected rock
// grain (full triplanar) was tried: invisible at overview, +20% frame time in software rendering (LOG PR 16).
// The ripples also fade where they would shimmer (materials.ts).
import * as THREE from 'three';
import { FADE, TEX, type DetailTextures } from './materials';

/** Metres per repeat of the detail textures. */
export const DETAIL_TILE = 6.8;
/** A face turns to rock as its normal's up part falls from `from` to `to`. */
export const STEEP = { from: 0.86, to: 0.66 };
/** The tint texture's mean (linear), used on steep faces instead of the stretched lookup. */
const TINT_MEAN = 0.76;

const f = (n: number): string => n.toFixed(3);
const FADE_OF = (uv: string): string => `(1.0 - smoothstep(${f(FADE.start)}, ${f(FADE.end)}, length(fwidth(${uv})) * ${f(TEX)}))`;

const VERT_PARS = 'attribute vec3 wtRock;\nvarying vec3 vWtRock;\nvarying vec3 vWtNrm;\n';
const VERT_MAIN = 'vWtRock = wtRock;\nvWtNrm = normalize(mat3(modelMatrix) * objectNormal);\n';
const FRAG_PARS = 'varying vec3 vWtRock;\nvarying vec3 vWtNrm;\n';

// Steepness per pixel; the tint lookup only on gentle ground.
const MAP_CHUNK = `float wtSteep = smoothstep(${f(STEEP.from)}, ${f(STEEP.to)}, normalize(vWtNrm).y);
#ifdef USE_MAP
  diffuseColor *= mix(texture2D(map, vMapUv), vec4(${f(TINT_MEAN)}), wtSteep); // no tint stretched down cliffs
#endif`;
// Rock colour (a vertex attribute, so it keeps its own noise and bands) over the biome colour on steep faces.
const COLOR_CHUNK = '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vWtRock, wtSteep);';

// Normals: sand ripples fade out with distance (materials.ts) and with steepness.
const NORMAL_CHUNK = `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
  mapN.xy *= normalScale * ${FADE_OF('vNormalMapUv')} * (1.0 - wtSteep);
  normal = normalize(tbn * mapN);
#endif`;

export function terrainMaterial(tex: DetailTextures | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  if (tex) {
    m.normalMap = tex.sandN;
    m.normalScale.set(0.35, 0.35);
    m.map = tex.tint;
  }
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <map_fragment>', MAP_CHUNK)
      .replace('#include <color_fragment>', COLOR_CHUNK)
      .replace('#include <normal_fragment_maps>', NORMAL_CHUNK);
  };
  m.customProgramCacheKey = () => (tex ? 'wt-terrain-hq' : 'wt-terrain-lq');
  return m;
}

/** True when this Three.js still has the chunks the terrain material replaces (a test checks it on upgrades). */
export const terrainHooked = (): boolean => ['#include <map_fragment>', '#include <color_fragment>',
  '#include <normal_fragment_maps>', '#include <begin_vertex>']
  .every((c) => THREE.ShaderLib.standard.fragmentShader.includes(c) || THREE.ShaderLib.standard.vertexShader.includes(c));
