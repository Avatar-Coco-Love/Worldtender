// § thumbs: small pictures of code-made models for the blueprint cards (D-073), drawn once with the game's own
// renderer into an off-screen target and read back as PNG data URLs. No image files (CLAUDE.md hard rules).
import * as THREE from 'three';

/** `models`: id → model standing on y = 0. Returns id → data URL ('' where the browser cannot read pixels back). */
export function renderThumbs(renderer: THREE.WebGLRenderer, models: Record<string, THREE.Object3D>, px = 144): Record<string, string> {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b5a48, 2.2));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  sun.position.set(-4, 8, 6);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const rt = new THREE.WebGLRenderTarget(px, px, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const buf = new Uint8Array(px * px * 4), canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d');
  const out: Record<string, string> = {};
  const before = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  for (const [id, m] of Object.entries(models)) {
    scene.add(m);
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()).length();
    const c = box.getCenter(new THREE.Vector3());
    camera.position.set(c.x + size * 1.05, c.y + size * 0.95, c.z + size * 1.6);
    camera.lookAt(c);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    try {
      renderer.readRenderTargetPixels(rt, 0, 0, px, px, buf);
      const img = ctx?.createImageData(px, px);
      if (img && ctx) {
        for (let y = 0; y < px; y++) img.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); // flip rows
        ctx.putImageData(img, 0, 0);
        out[id] = canvas.toDataURL('image/png');
      } else out[id] = '';
    } catch { out[id] = ''; }
    scene.remove(m);
  }
  renderer.setRenderTarget(before);
  renderer.setClearColor(clear, alpha);
  rt.dispose();
  return out;
}
