// § contrast: WCAG contrast between two colours, for the palette page (game colours against the UI and the water).
// Pure math, tested headless.

/** Relative luminance of a 0xRRGGBB colour (sRGB, WCAG 2 formula). */
export function luminance(hex: number): number {
  const ch = (v: number): number => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((hex >> 16) & 255) + 0.7152 * ch((hex >> 8) & 255) + 0.0722 * ch(hex & 255);
}

/** Contrast ratio from 1 (same) to 21 (black on white). */
export function contrastRatio(a: number, b: number): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** WCAG's floor for shapes and UI parts against what is behind them. */
export const MIN_SHAPE_CONTRAST = 3;
/** The UI's dark panel colour (title, dev panel, page background). */
export const UI_DARK = 0x1d2b3a;

export const hexString = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;
export const parseHex = (s: string): number => parseInt(s.replace('#', ''), 16);
