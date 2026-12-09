import angelFigurineImg from '../../assets/figurines/angel-figurine.png';
import animeFigurineImg from '../../assets/figurines/anime-figurine.png';
import bunnyPlushieImg from '../../assets/figurines/bunny-plushie.png';
import crystalDragonImg from '../../assets/figurines/crystal-dragon.png';
import cupidFigurineImg from '../../assets/figurines/cupid-figurine.png';
import dinosaurFigurineImg from '../../assets/figurines/dinosaur-figurine.png';
import greekGoddessImg from '../../assets/figurines/greek-goddess.png';
import greekMarbleBustImg from '../../assets/figurines/greek-marble-bust.png';
import miniGhostImg from '../../assets/figurines/mini-ghost.png';
import miniRobotImg from '../../assets/figurines/mini-robot.png';
import mushroomFigurineImg from '../../assets/figurines/mushroom-figurine.png';
import porcelainDollImg from '../../assets/figurines/porcelain-doll.png';
import rubberDuckImg from '../../assets/figurines/rubber-duck.png';
import skeletonFigurineImg from '../../assets/figurines/skeleton-figurine.png';
import snowGlobeImg from '../../assets/figurines/snow-globe.png';
import teddyBearImg from '../../assets/figurines/teddy-bear.png';
import { RoomDecorId } from '../../../shared/types';

export type FigurineMotionStyle = 'statue' | 'plush-breath' | 'celestial' | 'wave-bob';

export interface FigurineLayoutMeta {
  /** Empty string only for live vector-customizable 'custom-chibi'. */
  src: string;
  /** Square render box size in local decor SVG coords (resting bottom aligned to y = 11). */
  boxSize: number;
  /** Calibrated Desk Right scale matching Plants & Animals with zero wall clipping or overlap. */
  deskScale: number;
  /** Horizontal nudge in Desk Right room coordinates. */
  deskOffsetX: number;
  /** Vertical nudge in Desk Right room coordinates. */
  deskOffsetY: number;
  /** Optical scale multiplier when placed on the wooden windowsill. */
  sillScale: number;
  /** Grounded contact shadow ellipse radii (in local figurine coordinates). */
  shadowRx: number;
  shadowRy: number;
  /** Optional contact shadow center offset (tucks shadow cleanly under base, zero floating!). */
  shadowCx?: number;
  shadowCy?: number;
  /** Base-anchored subtle living motion style. */
  motion: FigurineMotionStyle;
  /** Optional lightweight SVG ambient micro-effects. */
  ambientOverlay?: 'snow' | 'lantern' | 'crystals' | 'robot-glow' | 'halo';
}

export const FIGURINE_LAYOUT_META: Record<string, FigurineLayoutMeta> = {
  'greek-goddess': {
    src: greekGoddessImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 24,
    shadowRy: 4.8,
    shadowCy: 8.4,
    motion: 'statue',
  },
  'greek-marble-bust': {
    src: greekMarbleBustImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 15,
    shadowRy: 4.4,
    shadowCx: -2.5,
    shadowCy: 8.5,
    motion: 'statue',
  },
  'angel-figurine': {
    src: angelFigurineImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCy: 8.0,
    motion: 'celestial',
    ambientOverlay: 'halo',
  },
  'cupid-figurine': {
    src: cupidFigurineImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCx: -1.4,
    shadowCy: 8.0,
    motion: 'celestial',
  },
  'skeleton-figurine': {
    src: skeletonFigurineImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 30,
    shadowRy: 5.0,
    shadowCx: -1.8,
    shadowCy: 8.2,
    motion: 'plush-breath',
    ambientOverlay: 'lantern',
  },
  'teddy-bear': {
    src: teddyBearImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 5.0,
    shadowCx: 2.0,
    shadowCy: 8.0,
    motion: 'plush-breath',
  },
  'bunny-plushie': {
    src: bunnyPlushieImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 5.0,
    shadowCx: 4.0,
    shadowCy: 8.0,
    motion: 'plush-breath',
  },
  'anime-figurine': {
    src: animeFigurineImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 22,
    shadowRy: 4.8,
    shadowCx: -1.8,
    shadowCy: 8.4,
    motion: 'statue',
  },
  'mini-ghost': {
    src: miniGhostImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 31,
    shadowRy: 5.2,
    shadowCy: 8.2,
    motion: 'celestial',
  },
  'mushroom-figurine': {
    src: mushroomFigurineImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 29,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'plush-breath',
  },
  'dinosaur-figurine': {
    src: dinosaurFigurineImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 29,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'plush-breath',
  },
  'crystal-dragon': {
    src: crystalDragonImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 22,
    shadowRy: 4.8,
    shadowCy: 8.4,
    motion: 'celestial',
    ambientOverlay: 'crystals',
  },
  'porcelain-doll': {
    src: porcelainDollImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 29,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'statue',
  },
  'snow-globe': {
    src: snowGlobeImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCy: 8.4,
    motion: 'statue',
    ambientOverlay: 'snow',
  },
  'rubber-duck': {
    src: rubberDuckImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 31,
    shadowRy: 5.2,
    shadowCy: 8.0,
    motion: 'wave-bob',
  },
  'mini-robot': {
    src: miniRobotImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 5.0,
    shadowCx: 2.0,
    shadowCy: 8.0,
    motion: 'plush-breath',
    ambientOverlay: 'robot-glow',
  },
};

export const ILLUSTRATED_FIGURINE_IDS: ReadonlySet<string> = new Set(
  Object.keys(FIGURINE_LAYOUT_META)
);

export function getFigurineLayoutMeta(id: RoomDecorId): FigurineLayoutMeta {
  return FIGURINE_LAYOUT_META[id] ?? FIGURINE_LAYOUT_META['teddy-bear'];
}
