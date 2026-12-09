import { z } from 'zod';

export const CupidFontIdSchema = z
  .enum([
    'pixelify-sans',
    'silkscreen',
    'vt323',
    'press-start-2p',
    'dotgothic16',
    'jersey-10',
    'quicksand',
    'nunito',
    'fredoka',
    'patrick-hand',
    'cormorant-garamond',
    'space-mono',
  ])
  .default('pixelify-sans');

export type CupidFontId = z.infer<typeof CupidFontIdSchema>;

export interface CupidFontOption {
  id: CupidFontId;
  label: string;
  vibe: 'Pixel' | 'Cozy Rounded' | 'Handwritten' | 'Classic' | 'Mono';
  cssFamily: string;
  /** Optical size multiplier so wide pixel fonts (like Press Start 2P) stay tidy */
  sizeScale: number;
  sample: string;
}

export const CUPID_FONT_OPTIONS: CupidFontOption[] = [
  {
    id: 'pixelify-sans',
    label: 'Pixelify Sans',
    vibe: 'Pixel',
    cssFamily: "'Pixelify Sans', 'Silkscreen', monospace",
    sizeScale: 1.0,
    sample: 'cupid player ♪',
  },
  {
    id: 'silkscreen',
    label: 'Silkscreen',
    vibe: 'Pixel',
    cssFamily: "'Silkscreen', 'Pixelify Sans', monospace",
    sizeScale: 0.88,
    sample: 'cupid player ♪',
  },
  {
    id: 'vt323',
    label: 'VT323 CRT',
    vibe: 'Pixel',
    cssFamily: "'VT323', 'Pixelify Sans', monospace",
    sizeScale: 1.15,
    sample: 'cupid player ♪',
  },
  {
    id: 'press-start-2p',
    label: 'Press Start 2P',
    vibe: 'Pixel',
    cssFamily: "'Press Start 2P', 'Silkscreen', monospace",
    sizeScale: 0.72,
    sample: 'CUPID 8-BIT',
  },
  {
    id: 'dotgothic16',
    label: 'DotGothic16',
    vibe: 'Pixel',
    cssFamily: "'DotGothic16', 'Pixelify Sans', monospace",
    sizeScale: 0.94,
    sample: 'cupid player ♥',
  },
  {
    id: 'jersey-10',
    label: 'Jersey 10',
    vibe: 'Pixel',
    cssFamily: "'Jersey 10', 'Pixelify Sans', sans-serif",
    sizeScale: 1.12,
    sample: 'cupid player ♪',
  },
  {
    id: 'quicksand',
    label: 'Quicksand',
    vibe: 'Cozy Rounded',
    cssFamily: "'Quicksand', sans-serif",
    sizeScale: 0.96,
    sample: 'cupid player ♪',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    vibe: 'Cozy Rounded',
    cssFamily: "'Nunito', sans-serif",
    sizeScale: 0.96,
    sample: 'cupid player ♪',
  },
  {
    id: 'fredoka',
    label: 'Fredoka',
    vibe: 'Cozy Rounded',
    cssFamily: "'Fredoka', sans-serif",
    sizeScale: 0.98,
    sample: 'cupid player ♪',
  },
  {
    id: 'patrick-hand',
    label: 'Patrick Hand',
    vibe: 'Handwritten',
    cssFamily: "'Patrick Hand', cursive",
    sizeScale: 1.06,
    sample: 'cupid player ♡',
  },
  {
    id: 'cormorant-garamond',
    label: 'Cormorant Garamond',
    vibe: 'Classic',
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    sizeScale: 1.08,
    sample: 'Cupid Player ✦',
  },
  {
    id: 'space-mono',
    label: 'Space Mono',
    vibe: 'Mono',
    cssFamily: "'Space Mono', monospace",
    sizeScale: 0.88,
    sample: 'cupid player ♪',
  },
];

export function resolveCupidFont(fontId?: CupidFontId | string): CupidFontOption {
  return (
    CUPID_FONT_OPTIONS.find((f) => f.id === fontId) ?? CUPID_FONT_OPTIONS[0]
  );
}
