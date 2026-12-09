import { FillSpec, SceneryColors } from './types';

export interface RGB {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface HSV {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

export interface OKLCH {
  l: number; // 0..1
  c: number; // 0..0.4
  h: number; // 0..360
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(input: string, fallback = '#F5D5CE'): string {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return fallback.toUpperCase();
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex, '#000000');
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toByte = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / d) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / d + 2);
    } else {
      h = 60 * ((rn - gn) / d + 4);
    }
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

export function hsvToRgb({ h, s, v }: HSV): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;
  let r1 = 0,
    g1 = 0,
    b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const c = clamp(v, 0, 1);
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(Math.round(s * 255), 0, 255);
}

export function rgbToOklch({ r, g, b }: RGB): OKLCH {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(a * a + b2 * b2);
  let H = (Math.atan2(b2, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: clamp(L, 0, 1), c: C, h: C < 1e-4 ? 0 : H };
}

export function oklchToRgb({ l, c, h }: OKLCH): RGB {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return {
    r: linearToSrgb(lr),
    g: linearToSrgb(lg),
    b: linearToSrgb(lb),
  };
}

export function mixHexColors(hexA: string, hexB: string, t: number): string {
  const k = clamp(t, 0, 1);
  if (k === 0) return normalizeHex(hexA);
  if (k === 1) return normalizeHex(hexB);

  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  const okA = rgbToOklch(rgbA);
  const okB = rgbToOklch(rgbB);

  // Shortest hue arc when both colors are chromatic
  let hDiff = okB.h - okA.h;
  if (hDiff > 180) hDiff -= 360;
  if (hDiff < -180) hDiff += 360;

  let h: number;
  if (okA.c < 0.005) h = okB.h;
  else if (okB.c < 0.005) h = okA.h;
  else h = (okA.h + hDiff * k + 360) % 360;

  return rgbToHex(
    oklchToRgb({
      l: okA.l + (okB.l - okA.l) * k,
      c: okA.c + (okB.c - okA.c) * k,
      h,
    })
  );
}

export interface ShadedPlanes {
  specular: string;
  highlight: string;
  topFace: string;
  midFace: string;
  sideShade: string;
  deepShade: string;
}

/**
 * Computes realistic 3D shading & bevel planes from any custom color (from jet black to pastel cream)
 * while factoring in ambient shadow & environmental lighting tint so custom themes never look flat.
 */
export function deriveShadedPlanes(
  baseHex: string,
  shadowHex = '#4A2433',
  envLightHex = '#FFF0EB',
  envStrength = 0.12
): ShadedPlanes {
  const tintedBase = mixHexColors(baseHex, envLightHex, clamp(envStrength, 0, 0.45));
  const ok = rgbToOklch(hexToRgb(tintedBase));

  // Ensure dark colors still get visible highlights and bright colors still get rich shadows
  const specL = clamp(ok.l < 0.25 ? ok.l + 0.34 : ok.l + 0.16, 0.18, 0.985);
  const highL = clamp(ok.l < 0.25 ? ok.l + 0.2 : ok.l + 0.09, 0.12, 0.96);
  const topL = clamp(ok.l + 0.03, 0.08, 0.94);
  const sideL = clamp(ok.l - 0.085, 0.04, 0.86);
  const deepL = clamp(ok.l - 0.17, 0.02, 0.76);

  const rawSide = rgbToHex(oklchToRgb({ l: sideL, c: clamp(ok.c * 1.06, 0, 0.32), h: ok.h }));
  const rawDeep = rgbToHex(oklchToRgb({ l: deepL, c: clamp(ok.c * 1.1, 0, 0.32), h: ok.h }));

  return {
    specular: rgbToHex(oklchToRgb({ l: specL, c: clamp(ok.c * 0.55, 0, 0.25), h: ok.h })),
    highlight: rgbToHex(oklchToRgb({ l: highL, c: clamp(ok.c * 0.8, 0, 0.28), h: ok.h })),
    topFace: rgbToHex(oklchToRgb({ l: topL, c: ok.c, h: ok.h })),
    midFace: tintedBase,
    sideShade: mixHexColors(rawSide, shadowHex, 0.22),
    deepShade: mixHexColors(rawDeep, shadowHex, 0.38),
  };
}

export function fillSpecToCss(fill: FillSpec): string {
  const p = hexWithAlpha(fill.primary, fill.opacity);
  const s = hexWithAlpha(fill.secondary || fill.primary, fill.opacity);
  if (fill.mode === 'linear-gradient') {
    return `linear-gradient(${fill.angleDeg ?? 135}deg, ${p} 0%, ${s} 100%)`;
  }
  if (fill.mode === 'radial-gradient') {
    return `radial-gradient(circle at 38% 35%, ${p} 0%, ${s} 100%)`;
  }
  return p;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Guarantees readable text contrast across all 12 built-in themes and arbitrary
 * user-selected custom palettes without creating an independent theme config.
 */
export function ensureContrastText(
  preferredTextHex: string,
  surfaceHex: string,
  minRatio = 4.2
): string {
  if (contrastRatio(preferredTextHex, surfaceHex) >= minRatio) {
    return normalizeHex(preferredTextHex);
  }
  const darkCandidate = '#22141C';
  const lightCandidate = '#FFF8F6';
  return contrastRatio(darkCandidate, surfaceHex) >= contrastRatio(lightCandidate, surfaceHex)
    ? darkCandidate
    : lightCandidate;
}

export function interpolateScenery(
  day: SceneryColors,
  night: SceneryColors,
  nightFactor: number
): SceneryColors {
  const t = clamp(nightFactor, 0, 1);
  return {
    wallLeft: mixHexColors(day.wallLeft, night.wallLeft, t),
    wallBack: mixHexColors(day.wallBack, night.wallBack, t),
    wallTrim: mixHexColors(day.wallTrim, night.wallTrim, t),
    tabletop: mixHexColors(day.tabletop, night.tabletop, t),
    windowFrame: mixHexColors(day.windowFrame, night.windowFrame, t),
    skyTop: mixHexColors(day.skyTop, night.skyTop, t),
    skyBottom: mixHexColors(day.skyBottom, night.skyBottom, t),
    celestialPrimary: mixHexColors(day.celestialPrimary, night.celestialPrimary, t),
    celestialSecondary: mixHexColors(day.celestialSecondary, night.celestialSecondary, t),
    vase: mixHexColors(day.vase, night.vase, t),
    tulipPetals: mixHexColors(day.tulipPetals, night.tulipPetals, t),
    tulipLeaves: mixHexColors(day.tulipLeaves, night.tulipLeaves, t),
  };
}
