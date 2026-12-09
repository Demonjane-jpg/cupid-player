import butterflyWallArtImg from '../../assets/decor/butterfly-wall-art.png';
import coffeeMugImg from '../../assets/decor/coffee-mug.png';
import cozyRugImg from '../../assets/decor/cozy-rug.png';
import crystalCollectionImg from '../../assets/decor/crystal-collection.png';
import decorativeSkullImg from '../../assets/decor/decorative-skull.png';
import dreamcatcherImg from '../../assets/decor/dreamcatcher.png';
import fairyLightsImg from '../../assets/decor/fairy-lights.png';
import filmCameraImg from '../../assets/decor/film-camera.png';
import framedArtworkImg from '../../assets/decor/framed-artwork.png';
import framedPhotographsImg from '../../assets/decor/framed-photographs.png';
import hangingMoonMobileImg from '../../assets/decor/hanging-moon-mobile.png';
import himalayanSaltLampImg from '../../assets/decor/himalayan-salt-lamp.png';
import hourglassImg from '../../assets/decor/hourglass.png';
import incenseBurnerImg from '../../assets/decor/incense-burner.png';
import jackOLanternImg from '../../assets/decor/jack-o-lantern.png';
import lavaLampImg from '../../assets/decor/lava-lamp.png';
import miniChristmasTreeImg from '../../assets/decor/mini-christmas-tree.png';
import miniFountainImg from '../../assets/decor/mini-fountain.png';
import moonLampImg from '../../assets/decor/moon-lamp.png';
import musicBoxImg from '../../assets/decor/music-box.png';
import personalizedFrameImg from '../../assets/decor/personalized-frame.png';
import plushFloorCushionImg from '../../assets/decor/plush-floor-cushion.png';
import potionBottlesImg from '../../assets/decor/potion-bottles.png';
import ribbonMirrorImg from '../../assets/decor/ribbon-mirror.png';
import scentedCandlesImg from '../../assets/decor/scented-candles.png';
import seasonalDecorImg from '../../assets/decor/seasonal-decor.png';
import stackOfBooksImg from '../../assets/decor/stack-of-books.png';
import starGarlandImg from '../../assets/decor/star-garland.png';
import tarotCardsImg from '../../assets/decor/tarot-cards.png';
import teacupImg from '../../assets/decor/teacup.png';
import tinyDeskLampImg from '../../assets/decor/tiny-desk-lamp.png';
import vintageTelephoneImg from '../../assets/decor/vintage-telephone.png';
import vinylCollectionImg from '../../assets/decor/vinyl-collection.png';
import wallShelfDisplayImg from '../../assets/decor/wall-shelf-display.png';
import windowCurtainsOpenImg from '../../assets/decor/window-curtains-open.png';
import windowCurtainsImg from '../../assets/decor/window-curtains.png';
import { RoomDecorId } from '../../../shared/types';

export type RoomDecorMountZone =
  | 'tabletop'
  | 'desk-mat'
  | 'left-wall-mount'
  | 'upper-drape'
  | 'window-frame';

export type RoomDecorMotionKind =
  | 'still'
  | 'cozy-breath'
  | 'pendulum-sway'
  | 'music-shimmer'
  | 'flag-wave';

export type RoomDecorAmbientOverlay =
  | 'lamp-glow'
  | 'pumpkin-flicker'
  | 'tree-twinkle'
  | 'music-sparkle'
  | 'garland-twinkle'
  | 'mirror-glint'
  | 'candle-flicker'
  | 'lava-blobs'
  | 'lunar-glow'
  | 'salt-glow'
  | 'fairy-twinkle'
  | 'incense-smoke'
  | 'drink-steam'
  | 'fountain-drops'
  | 'crystal-glint'
  | 'shelf-orb-glow';

export interface RoomDecorLayoutMeta {
  /** Primary 512x512 studio PNG (empty string only for live-customizable waving 'custom-pride-flag'). */
  src: string;
  /** Optional alternate PNG used strictly when mounted live in the room (e.g. open-center window curtains). */
  liveOverlaySrc?: string;
  /** True when the PNG was matted with pinTop=true (hanging from ceiling/rod). */
  pinTop?: boolean;
  /** True architectural mounting zone in the live Cupid Player bedroom. */
  mountZone: RoomDecorMountZone;
  /** Square local SVG box size inside RoomDecorRenderer (normalized around x = 0, base y = 11). */
  boxSize: number;
  /** Foreground scale on the desk or wall mount. */
  deskScale: number;
  deskOffsetX: number;
  deskOffsetY: number;
  /** Scale when explicitly placed on the windowsill slot. */
  sillScale: number;
  /** Ground contact shadow geometry (ignored for wall/window/ceiling mounts). */
  shadowRx: number;
  shadowRy: number;
  shadowCx?: number;
  shadowCy?: number;
  motion: RoomDecorMotionKind;
  ambientOverlay?: RoomDecorAmbientOverlay;
}

/**
 * Calibrated studio layout, architectural bedroom mounting zones, grounded contact shadows,
 * and living animations for ALL 36 Room Decor & Accent items (35 studio PNGs + waving Pride Flags).
 */
export const ROOM_DECOR_LAYOUT_META: Partial<Record<RoomDecorId, RoomDecorLayoutMeta>> = {
  // === 20 Room Accents ===
  'scented-candles': {
    src: scentedCandlesImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'still',
    ambientOverlay: 'candle-flicker',
  },
  'lava-lamp': {
    src: lavaLampImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 14,
    shadowRy: 4.4,
    shadowCy: 8.5,
    motion: 'still',
    ambientOverlay: 'lava-blobs',
  },
  'moon-lamp': {
    src: moonLampImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 24,
    shadowRy: 4.8,
    shadowCy: 8.4,
    motion: 'still',
    ambientOverlay: 'lunar-glow',
  },
  'himalayan-salt-lamp': {
    src: himalayanSaltLampImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 22,
    shadowRy: 4.8,
    shadowCy: 8.4,
    motion: 'still',
    ambientOverlay: 'salt-glow',
  },
  'fairy-lights': {
    src: fairyLightsImg,
    pinTop: true,
    mountZone: 'upper-drape',
    boxSize: 82,
    deskScale: 1.0,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
    ambientOverlay: 'fairy-twinkle',
  },
  'crystal-collection': {
    src: crystalCollectionImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 32,
    shadowRy: 5.2,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'crystal-glint',
  },
  'tarot-cards': {
    src: tarotCardsImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 4.8,
    shadowCy: 8.4,
    motion: 'still',
    ambientOverlay: 'crystal-glint',
  },
  'incense-burner': {
    src: incenseBurnerImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'still',
    ambientOverlay: 'incense-smoke',
  },
  hourglass: {
    src: hourglassImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 21,
    shadowRy: 4.6,
    shadowCy: 8.4,
    motion: 'still',
    ambientOverlay: 'crystal-glint',
  },
  'potion-bottles': {
    src: potionBottlesImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 30,
    shadowRy: 5.0,
    shadowCx: 1.4,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'crystal-glint',
  },
  'stack-of-books': {
    src: stackOfBooksImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 5.0,
    shadowCx: 5.5,
    shadowCy: 7.8,
    motion: 'still',
  },
  'framed-photographs': {
    src: framedPhotographsImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.0,
    shadowCx: 3.0,
    shadowCy: 8.2,
    motion: 'still',
  },
  'framed-artwork': {
    src: framedArtworkImg,
    mountZone: 'left-wall-mount',
    boxSize: 82,
    deskScale: 0.9,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.68,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
  },
  'vinyl-collection': {
    src: vinylCollectionImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCx: 2.4,
    shadowCy: 7.8,
    motion: 'still',
  },
  'coffee-mug': {
    src: coffeeMugImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.04,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 30,
    shadowRy: 5.2,
    shadowCx: -1.3,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'drink-steam',
  },
  teacup: {
    src: teacupImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 29,
    shadowRy: 5.0,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'drink-steam',
  },
  'mini-fountain': {
    src: miniFountainImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.2,
    shadowCx: 1.8,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'fountain-drops',
  },
  'vintage-telephone': {
    src: vintageTelephoneImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 32,
    shadowRy: 5.2,
    shadowCx: -1.0,
    shadowCy: 8.0,
    motion: 'still',
  },
  'film-camera': {
    src: filmCameraImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 23,
    shadowRy: 4.8,
    shadowCx: -8.5,
    shadowCy: 7.8,
    motion: 'still',
    ambientOverlay: 'crystal-glint',
  },
  'decorative-skull': {
    src: decorativeSkullImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.2,
    shadowCx: -2.5,
    shadowCy: 8.0,
    motion: 'still',
  },

  // === 16 More Room Decor ===
  'music-box': {
    src: musicBoxImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 5.0,
    shadowCx: 5.5,
    shadowCy: 7.8,
    motion: 'music-shimmer',
    ambientOverlay: 'music-sparkle',
  },
  'seasonal-decor': {
    src: seasonalDecorImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 30,
    shadowRy: 5.0,
    shadowCx: -4.5,
    shadowCy: 8.0,
    motion: 'still',
  },
  'mini-christmas-tree': {
    src: miniChristmasTreeImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 17,
    shadowRy: 4.6,
    shadowCy: 8.4,
    motion: 'still',
    ambientOverlay: 'tree-twinkle',
  },
  'jack-o-lantern': {
    src: jackOLanternImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'still',
    ambientOverlay: 'pumpkin-flicker',
  },
  'custom-pride-flag': {
    src: '',
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'flag-wave',
  },
  'personalized-frame': {
    src: personalizedFrameImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 33,
    shadowRy: 5.2,
    shadowCy: 8.0,
    motion: 'still',
  },
  'window-curtains': {
    src: windowCurtainsImg,
    liveOverlaySrc: windowCurtainsOpenImg,
    pinTop: true,
    mountZone: 'window-frame',
    boxSize: 82,
    deskScale: 1.0,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 1.0,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
  },
  'wall-shelf-display': {
    src: wallShelfDisplayImg,
    mountZone: 'left-wall-mount',
    boxSize: 82,
    deskScale: 0.94,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
    ambientOverlay: 'shelf-orb-glow',
  },
  'star-garland': {
    src: starGarlandImg,
    pinTop: true,
    mountZone: 'upper-drape',
    boxSize: 82,
    deskScale: 1.0,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
    ambientOverlay: 'garland-twinkle',
  },
  'plush-floor-cushion': {
    src: plushFloorCushionImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.08,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.72,
    shadowRx: 29,
    shadowRy: 5.2,
    shadowCx: 1.0,
    shadowCy: 8.0,
    motion: 'cozy-breath',
  },
  dreamcatcher: {
    src: dreamcatcherImg,
    pinTop: true,
    mountZone: 'left-wall-mount',
    boxSize: 86,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'pendulum-sway',
  },
  'hanging-moon-mobile': {
    src: hangingMoonMobileImg,
    pinTop: true,
    mountZone: 'left-wall-mount',
    boxSize: 86,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'pendulum-sway',
  },
  'butterfly-wall-art': {
    src: butterflyWallArtImg,
    mountZone: 'left-wall-mount',
    boxSize: 82,
    deskScale: 0.9,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.68,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
  },
  'tiny-desk-lamp': {
    src: tinyDeskLampImg,
    mountZone: 'tabletop',
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCy: 8.0,
    motion: 'still',
    ambientOverlay: 'lamp-glow',
  },
  'ribbon-mirror': {
    src: ribbonMirrorImg,
    mountZone: 'left-wall-mount',
    boxSize: 82,
    deskScale: 0.94,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 0,
    shadowRy: 0,
    motion: 'still',
    ambientOverlay: 'mirror-glint',
  },
  'cozy-rug': {
    src: cozyRugImg,
    mountZone: 'desk-mat',
    boxSize: 84,
    deskScale: 1.08,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.74,
    shadowRx: 31,
    shadowRy: 7.4,
    shadowCy: 6.2,
    motion: 'still',
  },
};

export const UPGRADED_ROOM_DECOR_IDS: ReadonlySet<string> = new Set(
  Object.keys(ROOM_DECOR_LAYOUT_META)
);

export const ILLUSTRATED_ROOM_DECOR_IDS: ReadonlySet<string> = new Set(
  Object.entries(ROOM_DECOR_LAYOUT_META)
    .filter(([, meta]) => Boolean(meta?.src))
    .map(([id]) => id)
);

export function getRoomDecorLayoutMeta(id: RoomDecorId): RoomDecorLayoutMeta | null {
  return ROOM_DECOR_LAYOUT_META[id] ?? null;
}

export function isArchitecturalRoomDecor(id: RoomDecorId): boolean {
  const meta = ROOM_DECOR_LAYOUT_META[id];
  if (!meta) return false;
  return (
    meta.mountZone === 'left-wall-mount' ||
    meta.mountZone === 'upper-drape' ||
    meta.mountZone === 'window-frame'
  );
}
