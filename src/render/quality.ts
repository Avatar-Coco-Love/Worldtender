// § quality: the low/high setting (D-054). High adds soft shadows, fine surface detail, pebbles and dust; low keeps
// a phone cool. Stored in localStorage (every access in try/catch: private modes and sandboxed frames throw).

export type Quality = 'low' | 'high';

export interface QualityPreset {
  /** Cap on device pixels per CSS pixel. */
  maxPixelRatio: number;
  /** Shadow map side in texels; 0 = no shadows. */
  shadowSize: number;
  softShadows: boolean;
  /** Terrain grid cells per side. */
  terrainSegments: number;
  /** Code-made normal maps (sand ripples, rock grain, water ripples). */
  detail: boolean;
  pebbles: number;
  dust: number;
}

export const QUALITY: Record<Quality, QualityPreset> = {
  low: { maxPixelRatio: 1, shadowSize: 1024, softShadows: false, terrainSegments: 160, detail: false, pebbles: 0, dust: 0 },
  high: { maxPixelRatio: 2, shadowSize: 2048, softShadows: true, terrainSegments: 220, detail: true, pebbles: 900, dust: 500 },
};

export const QUALITY_KEY = 'wt.quality';
export const DEFAULT_QUALITY: Quality = 'high';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadQuality(store: Store | null = defaultStore()): Quality {
  try {
    const v = store?.getItem(QUALITY_KEY);
    return v === 'low' || v === 'high' ? v : DEFAULT_QUALITY;
  } catch { return DEFAULT_QUALITY; }
}

export function saveQuality(q: Quality, store: Store | null = defaultStore()): void {
  try { store?.setItem(QUALITY_KEY, q); } catch { /* not stored; the setting still applies this session */ }
}
