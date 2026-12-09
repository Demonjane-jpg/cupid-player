import bonsaiTreeImg from '../../assets/plants/bonsai-tree.png';
import cactusImg from '../../assets/plants/cactus.png';
import cherryBlossomsImg from '../../assets/plants/cherry-blossoms.png';
import lavenderImg from '../../assets/plants/lavender.png';
import monsteraImg from '../../assets/plants/monstera.png';
import mushroomTerrariumImg from '../../assets/plants/mushroom-terrarium.png';
import orchidImg from '../../assets/plants/orchid.png';
import peaceLilyImg from '../../assets/plants/peace-lily.png';
import pothosImg from '../../assets/plants/pothos.png';
import rosesImg from '../../assets/plants/roses.png';
import snakePlantImg from '../../assets/plants/snake-plant.png';
import succulentsImg from '../../assets/plants/succulents.png';
import sunflowersImg from '../../assets/plants/sunflowers.png';
import tulipsImg from '../../assets/plants/tulips.png';
import venusFlytrapImg from '../../assets/plants/venus-flytrap.png';
import { RoomDecorId } from '../../../shared/types';

export type PlantMotionStyle = 'breeze' | 'gentle-pulse';

export interface PlantLayoutMeta {
  src: string;
  /** Square render box size in local decor SVG coords (resting bottom aligned to y = 11). */
  boxSize: number;
  /** Calibrated Desk Right scale so plant looks substantial beside the player with zero wall clipping. */
  deskScale: number;
  /** Horizontal nudge in Desk Right room coordinates (positive = right). */
  deskOffsetX: number;
  /** Vertical nudge in Desk Right room coordinates (positive = closer to foreground). */
  deskOffsetY: number;
  /** Optical scale multiplier when placed on the wooden windowsill. */
  sillScale: number;
  /** Grounded contact shadow ellipse radii (in local plant coordinates). */
  shadowRx: number;
  shadowRy: number;
  /** Optional contact shadow center offset (tucks shadow cleanly under vessel base, never detached below). */
  shadowCx?: number;
  shadowCy?: number;
  /** Organic motion physics style (anchored cleanly at vessel base). */
  motion: PlantMotionStyle;
  /** Optional lightweight SVG ambient micro-particles. */
  ambientOverlay?: 'petals' | 'spores';
}

export const PLANT_LAYOUT_META: Record<string, PlantLayoutMeta> = {
  tulips: {
    src: tulipsImg,
    boxSize: 82,
    deskScale: 1.07,
    deskOffsetX: 2,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 20,
    shadowRy: 6.2,
    motion: 'breeze',
  },
  roses: {
    src: rosesImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 21,
    shadowRy: 6.4,
    motion: 'breeze',
  },
  sunflowers: {
    src: sunflowersImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 24,
    shadowRy: 6.8,
    motion: 'breeze',
  },
  lavender: {
    src: lavenderImg,
    boxSize: 82,
    deskScale: 1.07,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 15,
    shadowRy: 4.4,
    shadowCy: 8.5,
    motion: 'breeze',
  },
  'cherry-blossoms': {
    src: cherryBlossomsImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.68,
    shadowRx: 18,
    shadowRy: 4.6,
    shadowCx: -2.5,
    shadowCy: 8.4,
    motion: 'breeze',
    ambientOverlay: 'petals',
  },
  monstera: {
    src: monsteraImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 16,
    shadowRy: 4.6,
    shadowCx: 2.0,
    shadowCy: 8.4,
    motion: 'breeze',
  },
  'snake-plant': {
    src: snakePlantImg,
    boxSize: 84,
    deskScale: 1.08,
    deskOffsetX: 2,
    deskOffsetY: 0,
    sillScale: 0.72,
    shadowRx: 17,
    shadowRy: 4.6,
    shadowCy: 8.4,
    motion: 'gentle-pulse',
  },
  'bonsai-tree': {
    src: bonsaiTreeImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 25,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'gentle-pulse',
  },
  cactus: {
    src: cactusImg,
    boxSize: 80,
    deskScale: 1.06,
    deskOffsetX: 2,
    deskOffsetY: 0,
    sillScale: 0.68,
    shadowRx: 25,
    shadowRy: 5.0,
    shadowCx: -2.5,
    shadowCy: 8.2,
    motion: 'gentle-pulse',
  },
  succulents: {
    src: succulentsImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 29,
    shadowRy: 5.0,
    shadowCx: -3.5,
    shadowCy: 7.8,
    motion: 'gentle-pulse',
  },
  pothos: {
    src: pothosImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 30,
    shadowRy: 5.0,
    shadowCx: 3.5,
    shadowCy: 7.6,
    motion: 'breeze',
  },
  'peace-lily': {
    src: peaceLilyImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 12,
    shadowRy: 4.2,
    shadowCy: 8.6,
    motion: 'breeze',
  },
  orchid: {
    src: orchidImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 14,
    shadowRy: 4.4,
    shadowCx: -2.4,
    shadowCy: 8.5,
    motion: 'breeze',
  },
  'venus-flytrap': {
    src: venusFlytrapImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 17,
    shadowRy: 4.6,
    shadowCy: 8.4,
    motion: 'breeze',
  },
  'mushroom-terrarium': {
    src: mushroomTerrariumImg,
    boxSize: 80,
    deskScale: 1.05,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 5.0,
    shadowCy: 8.2,
    motion: 'gentle-pulse',
    ambientOverlay: 'spores',
  },
};

export function getPlantLayoutMeta(id: RoomDecorId): PlantLayoutMeta {
  return PLANT_LAYOUT_META[id] ?? PLANT_LAYOUT_META.tulips;
}
