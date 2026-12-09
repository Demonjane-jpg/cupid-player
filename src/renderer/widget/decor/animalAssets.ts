import axolotlImg from '../../assets/animals/axolotl.png';
import batImg from '../../assets/animals/bat.png';
import blackCatImg from '../../assets/animals/black-cat.png';
import bunnyImg from '../../assets/animals/bunny.png';
import calicoCatImg from '../../assets/animals/calico-cat.png';
import capybaraImg from '../../assets/animals/capybara.png';
import crowImg from '../../assets/animals/crow.png';
import duckImg from '../../assets/animals/duck.png';
import ferretImg from '../../assets/animals/ferret.png';
import foxImg from '../../assets/animals/fox.png';
import frogImg from '../../assets/animals/frog.png';
import geckoImg from '../../assets/animals/gecko.png';
import goldfishAquariumImg from '../../assets/animals/goldfish-aquarium.png';
import goldfishBowlBgImg from '../../assets/animals/goldfish-bowl-bg.png';
import goldfishFishImg from '../../assets/animals/goldfish-fish.png';
import goldfishPlantLeftImg from '../../assets/animals/goldfish-plant-left.png';
import goldfishPlantRightImg from '../../assets/animals/goldfish-plant-right.png';
import guineaPigImg from '../../assets/animals/guinea-pig.png';
import hamsterImg from '../../assets/animals/hamster.png';
import miniDragonImg from '../../assets/animals/mini-dragon.png';
import orangeTabbyCatImg from '../../assets/animals/orange-tabby-cat.png';
import owlImg from '../../assets/animals/owl.png';
import possumImg from '../../assets/animals/possum.png';
import puppyImg from '../../assets/animals/puppy.png';
import raccoonImg from '../../assets/animals/raccoon.png';
import redPandaImg from '../../assets/animals/red-panda.png';
import turtleImg from '../../assets/animals/turtle.png';
import whiteCatImg from '../../assets/animals/white-cat.png';
import { RoomDecorId } from '../../../shared/types';

export type AnimalMotionStyle = 'cozy-breath' | 'sleepy' | 'pond-bob' | 'branch-pendulum';

export interface AnimalLayoutMeta {
  src: string;
  /** Square render box size in local decor SVG coords (resting bottom aligned to y = 11). */
  boxSize: number;
  /** Calibrated Desk Right scale for substantial, balanced presence beside the music player. */
  deskScale: number;
  /** Horizontal nudge in Desk Right room coordinates (positive = right). */
  deskOffsetX: number;
  /** Vertical nudge in Desk Right room coordinates (positive = closer to foreground). */
  deskOffsetY: number;
  /** Optical scale multiplier when placed on the wooden windowsill. */
  sillScale: number;
  /** Grounded contact shadow ellipse radii (in local animal coordinates). */
  shadowRx: number;
  shadowRy: number;
  /** Optional contact shadow center offset (tucks shadow cleanly under cushion/base, zero floating!). */
  shadowCx?: number;
  shadowCy?: number;
  /** Cushion/base-anchored living motion style. */
  motion: AnimalMotionStyle;
  /** Wall-branch mounting side when mounted directly onto the bedroom wall instead of the tabletop. */
  wallBranchMounted?: 'right' | 'left';
  /** Optional subtle SVG ambient micro-particles. */
  ambientOverlay?: 'crystals';
}

export const AQUARIUM_LAYER_ASSETS = {
  bowlBg: goldfishBowlBgImg,
  fish: goldfishFishImg,
  plantLeft: goldfishPlantLeftImg,
  plantRight: goldfishPlantRightImg,
} as const;

export const ANIMAL_LAYOUT_META: Record<string, AnimalLayoutMeta> = {
  'black-cat': {
    src: blackCatImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 5.0,
    shadowCy: 7.8,
    motion: 'cozy-breath',
  },
  'orange-tabby-cat': {
    src: orangeTabbyCatImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  'calico-cat': {
    src: calicoCatImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  'white-cat': {
    src: whiteCatImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 7.0,
    motion: 'cozy-breath',
  },
  puppy: {
    src: puppyImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 7.0,
    motion: 'cozy-breath',
  },
  bunny: {
    src: bunnyImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 7.0,
    motion: 'cozy-breath',
  },
  fox: {
    src: foxImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 7.2,
    motion: 'sleepy',
  },
  frog: {
    src: frogImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 6.6,
    motion: 'pond-bob',
  },
  hamster: {
    src: hamsterImg,
    boxSize: 80,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 26,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  'guinea-pig': {
    src: guineaPigImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 7.0,
    motion: 'cozy-breath',
  },
  ferret: {
    src: ferretImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 7.0,
    motion: 'cozy-breath',
  },
  axolotl: {
    src: axolotlImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 0,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  turtle: {
    src: turtleImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 6.8,
    motion: 'sleepy',
  },
  'goldfish-aquarium': {
    src: goldfishAquariumImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 24,
    shadowRy: 6.6,
    motion: 'sleepy',
  },
  gecko: {
    src: geckoImg,
    boxSize: 82,
    deskScale: 0.96,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 6.8,
    motion: 'cozy-breath',
    wallBranchMounted: 'left',
  },
  owl: {
    src: owlImg,
    boxSize: 82,
    deskScale: 0.96,
    deskOffsetX: 0,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 25,
    shadowRy: 6.6,
    motion: 'cozy-breath',
    wallBranchMounted: 'left',
  },
  crow: {
    src: crowImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 5.0,
    shadowCx: 4.5,
    shadowCy: 8.2,
    motion: 'cozy-breath',
  },
  bat: {
    src: batImg,
    boxSize: 82,
    deskScale: 1.04,
    deskOffsetX: 4,
    deskOffsetY: -64,
    sillScale: 0.68,
    shadowRx: 22,
    shadowRy: 5.0,
    motion: 'branch-pendulum',
    wallBranchMounted: 'right',
  },
  duck: {
    src: duckImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 28,
    shadowRy: 6.6,
    motion: 'pond-bob',
  },
  raccoon: {
    src: raccoonImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 0,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  possum: {
    src: possumImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 6.8,
    motion: 'cozy-breath',
  },
  capybara: {
    src: capybaraImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 6.8,
    motion: 'sleepy',
  },
  'red-panda': {
    src: redPandaImg,
    boxSize: 82,
    deskScale: 1.05,
    deskOffsetX: 0,
    deskOffsetY: 2,
    sillScale: 0.68,
    shadowRx: 28,
    shadowRy: 6.8,
    motion: 'sleepy',
  },
  'mini-dragon': {
    src: miniDragonImg,
    boxSize: 82,
    deskScale: 1.06,
    deskOffsetX: 1,
    deskOffsetY: 1,
    sillScale: 0.7,
    shadowRx: 27,
    shadowRy: 6.8,
    motion: 'cozy-breath',
    ambientOverlay: 'crystals',
  },
};

export function getAnimalLayoutMeta(id: RoomDecorId): AnimalLayoutMeta {
  return ANIMAL_LAYOUT_META[id] ?? ANIMAL_LAYOUT_META['black-cat'];
}
