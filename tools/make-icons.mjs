// § make-icons: draws the app icons in code and writes PNGs with Node's zlib (no dependencies).
// Run by hand after changing the motif: `node tools/make-icons.mjs`. Output is committed under public/icons/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../public/icons/', import.meta.url);
const NAVY = [0x1d, 0x2b, 0x3a];
const SAND_TOP = [0xd9, 0xb7, 0x7a];
const SAND_LEFT = [0xc4, 0x9a, 0x5e];
const SAND_RIGHT = [0xa8, 0x82, 0x4c];
const WATER = [0x4a, 0x9c, 0xc9];
const WATER_SIDE = [0x2f, 0x77, 0xa3];
const SAMPLES = 4; // 4×4 supersampling per pixel for smooth edges

// § shapes: one isometric tile in unit space (0..1), centred. Polygons are drawn back to front.
function tileShapes() {
  const cx = 0.5, top = 0.26, w = 0.42, h = w / 2, depth = 0.12;
  const T = [cx, top], R = [cx + w, top + h], B = [cx, top + 2 * h], L = [cx - w, top + h];
  const down = ([x, y]) => [x, y + depth];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // The back half of the top face is water: a shore line across the middle, the sea behind it.
  const s1 = lerp(L, T, 0.45), s2 = lerp(B, R, 0.45);
  return [
    { pts: [L, B, down(B), down(L)], color: SAND_LEFT },
    { pts: [B, R, down(R), down(B)], color: SAND_RIGHT },
    // The right face under the sea shows water, so the slab reads as a cut through sand and sea.
    { pts: [s2, R, lerp(R, down(R), 0.55), lerp(s2, down(s2), 0.55)], color: WATER_SIDE },
    { pts: [T, R, B, L], color: SAND_TOP },
    { pts: [s1, T, R, s2], color: WATER },
  ];
}

function inside(pts, x, y) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// § raster: scale the tile by `scale` around the centre; RGB pixels.
export function drawIcon(size, scale) {
  const shapes = tileShapes().map((s) => ({
    color: s.color,
    pts: s.pts.map(([x, y]) => [0.5 + (x - 0.5) * scale, 0.5 + (y - 0.5) * scale]),
  }));
  const px = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const u = (x + (sx + 0.5) / SAMPLES) / size, v = (y + (sy + 0.5) / SAMPLES) / size;
          let c = NAVY;
          for (const s of shapes) if (inside(s.pts, u, v)) c = s.color;
          for (let k = 0; k < 3; k++) sum[k] += c[k];
        }
      }
      for (let k = 0; k < 3; k++) px[(y * size + x) * 3 + k] = Math.round(sum[k] / SAMPLES ** 2);
    }
  }
  return px;
}

// § png: minimal truecolour PNG encoder (IHDR, one IDAT, IEND).
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
export function encodePng(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// § main: regular icons fill ~80%; the maskable one keeps the tile inside the central safe circle.
const ICONS = [
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.72 },
];
mkdirSync(OUT, { recursive: true });
for (const { file, size, scale } of ICONS) {
  writeFileSync(new URL(file, OUT), encodePng(size, drawIcon(size, scale)));
  console.log(`public/icons/${file}`);
}
