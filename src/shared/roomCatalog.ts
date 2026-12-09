import { z } from 'zod';

export const MusicPlayerIdSchema = z
  .enum([
    'vintage-vinyl',
    'modern-turntable',
    'retro-boombox',
    'cassette-player',
    'walkman',
    'portable-cd',
    'retro-jukebox',
    'vintage-radio',
    'retro-tv',
    'ipod-classic',
    'retro-stereo-system',
    'reel-to-reel',
    'gramophone',
    'retro-alarm-clock',
    'bluetooth-speaker',
    'wooden-music-box-player',
    'retro-arcade',
    'retro-computer',
    'cyberpunk-player',
  ])
  .catch('vintage-vinyl')
  .default('vintage-vinyl');

export type MusicPlayerId = z.infer<typeof MusicPlayerIdSchema>;

export const RoomDecorIdSchema = z.enum([
  // Plants (15)
  'tulips',
  'roses',
  'sunflowers',
  'lavender',
  'cherry-blossoms',
  'monstera',
  'snake-plant',
  'bonsai-tree',
  'cactus',
  'succulents',
  'pothos',
  'peace-lily',
  'orchid',
  'venus-flytrap',
  'mushroom-terrarium',
  // Animals (24)
  'black-cat',
  'orange-tabby-cat',
  'calico-cat',
  'white-cat',
  'puppy',
  'bunny',
  'fox',
  'frog',
  'hamster',
  'guinea-pig',
  'ferret',
  'axolotl',
  'turtle',
  'goldfish-aquarium',
  'gecko',
  'owl',
  'crow',
  'bat',
  'duck',
  'raccoon',
  'possum',
  'capybara',
  'red-panda',
  'mini-dragon',
  // Figurines & Collectibles (16)
  'greek-goddess',
  'greek-marble-bust',
  'angel-figurine',
  'cupid-figurine',
  'skeleton-figurine',
  'teddy-bear',
  'bunny-plushie',
  'anime-figurine',
  'mini-ghost',
  'mushroom-figurine',
  'dinosaur-figurine',
  'crystal-dragon',
  'porcelain-doll',
  'snow-globe',
  'rubber-duck',
  'mini-robot',
  // Room Accents & More Room Decor (36)
  'scented-candles',
  'lava-lamp',
  'moon-lamp',
  'himalayan-salt-lamp',
  'fairy-lights',
  'crystal-collection',
  'tarot-cards',
  'incense-burner',
  'hourglass',
  'potion-bottles',
  'stack-of-books',
  'framed-photographs',
  'framed-artwork',
  'vinyl-collection',
  'coffee-mug',
  'teacup',
  'mini-fountain',
  'vintage-telephone',
  'film-camera',
  'decorative-skull',
  'dreamcatcher',
  'music-box',
  'seasonal-decor',
  'mini-christmas-tree',
  'jack-o-lantern',
  'custom-pride-flag',
  'personalized-frame',
  'window-curtains',
  'wall-shelf-display',
  'star-garland',
  'plush-floor-cushion',
  'hanging-moon-mobile',
  'butterfly-wall-art',
  'tiny-desk-lamp',
  'ribbon-mirror',
  'cozy-rug',
]);

export type RoomDecorId = z.infer<typeof RoomDecorIdSchema>;
export type RoomDecorSlotValue = RoomDecorId | 'none';
export type DecorCategory = 'plants' | 'animals' | 'figurines' | 'decor';

export const PrideFlagPresetSchema = z
  .enum([
    'rainbow',
    'progress',
    'trans',
    'bi',
    'lesbian',
    'nonbinary',
    'pan',
    'ace',
    'aro',
    'genderfluid',
    'custom',
  ])
  .default('rainbow');

export type PrideFlagPreset = z.infer<typeof PrideFlagPresetSchema>;

export const PrideFlagConfigSchema = z.object({
  preset: PrideFlagPresetSchema,
  customStripes: z
    .array(z.string().regex(/^#[0-9A-Fa-f]{6}$/))
    .min(2)
    .max(6)
    .default(['#F3A4B5', '#FCE694', '#A8DFC6', '#A7C7F9']),
});

export type PrideFlagConfig = z.infer<typeof PrideFlagConfigSchema>;

export const PictureFrameConfigSchema = z.object({
  frameStyle: z.enum(['pastel', 'wood', 'gold', 'heart']).default('pastel'),
  imageDataUrl: z.string().nullable().default(null),
});

export type PictureFrameConfig = z.infer<typeof PictureFrameConfigSchema>;

export const PlayerScreenModeSchema = z
  .enum(['auto', 'lyrics', 'artwork'])
  .catch('auto')
  .default('auto');

export type PlayerScreenMode = z.infer<typeof PlayerScreenModeSchema>;

export const ClockFormatSchema = z.enum(['12h', '24h']).catch('12h').default('12h');

export type ClockFormat = z.infer<typeof ClockFormatSchema>;

export const SCREEN_EQUIPPED_PLAYER_IDS: ReadonlySet<MusicPlayerId> = new Set<MusicPlayerId>([
  'retro-tv',
  'retro-computer',
  'retro-arcade',
  'ipod-classic',
  'cyberpunk-player',
  'portable-cd',
]);

export const RoomCustomizationSchema = z.object({
  musicPlayer: MusicPlayerIdSchema,
  deskDecor: z.union([RoomDecorIdSchema, z.literal('none')]).catch('tulips').default('tulips'),
  windowsillDecor: z.union([RoomDecorIdSchema, z.literal('none')]).catch('none').default('none'),
  screenDisplayMode: PlayerScreenModeSchema,
  clockFormat: ClockFormatSchema,
  prideFlagConfig: PrideFlagConfigSchema.default({
    preset: 'rainbow',
    customStripes: ['#F3A4B5', '#FCE694', '#A8DFC6', '#A7C7F9'],
  }),
  pictureFrameConfig: PictureFrameConfigSchema.default({
    frameStyle: 'pastel',
    imageDataUrl: null,
  }),
});

export type RoomCustomization = z.infer<typeof RoomCustomizationSchema>;

export interface MusicPlayerCatalogEntry {
  id: MusicPlayerId;
  name: string;
  tagline: string;
  spritePath: string;
}

export const MUSIC_PLAYER_CATALOG: MusicPlayerCatalogEntry[] = [
  { id: 'vintage-vinyl', name: 'Vintage vinyl record player', tagline: 'Spinning LP & glowing stylus', spritePath: './room-sprites/vintage-vinyl.png' },
  { id: 'modern-turntable', name: 'Modern turntable', tagline: 'Acrylic lid & pastel deck', spritePath: './room-sprites/modern-turntable.png' },
  { id: 'retro-boombox', name: 'Retro boombox', tagline: 'Pulsing bass & cassette deck', spritePath: './room-sprites/retro-boombox.png' },
  { id: 'cassette-player', name: 'Cassette player', tagline: 'Spinning tape & headphones', spritePath: './room-sprites/cassette-player.png' },
  { id: 'walkman', name: 'Sony Walkman-style player', tagline: 'Pocket cassette & earbuds', spritePath: './room-sprites/walkman.png' },
  { id: 'portable-cd', name: 'Portable CD player', tagline: 'Pastel Discman & shimmer', spritePath: './room-sprites/portable-cd.png' },
  { id: 'retro-jukebox', name: 'Retro jukebox', tagline: 'Glowing neon arches & heart', spritePath: './room-sprites/retro-jukebox.png' },
  { id: 'vintage-radio', name: 'Vintage radio', tagline: 'Warm backlit analog dial', spritePath: './room-sprites/vintage-radio.png' },
  { id: 'retro-tv', name: 'Retro television', tagline: 'Cozy CRT with live album art', spritePath: './room-sprites/retro-tv.png' },
  { id: 'ipod-classic', name: 'iPod Classic-style player', tagline: 'Click wheel & live cover screen', spritePath: './room-sprites/ipod-classic.png' },
  { id: 'retro-stereo-system', name: 'Retro stereo system', tagline: 'Dual speakers & glowing EQ', spritePath: './room-sprites/retro-stereo-system.png' },
  { id: 'reel-to-reel', name: 'Reel-to-reel tape player', tagline: 'Spinning twin studio reels', spritePath: './room-sprites/reel-to-reel.png' },
  { id: 'gramophone', name: 'Gramophone', tagline: 'Antique brass horn & vinyl', spritePath: './room-sprites/gramophone.png' },
  { id: 'retro-alarm-clock', name: 'Retro alarm clock radio', tagline: 'Glowing LED clock & chime', spritePath: './room-sprites/retro-alarm-clock.png' },
  { id: 'bluetooth-speaker', name: 'Modern Bluetooth speaker', tagline: 'Pulsing bass & glowing icon', spritePath: './room-sprites/bluetooth-speaker.png' },
  { id: 'wooden-music-box-player', name: 'Vintage wooden music box', tagline: 'Spinning ballerina & sparkle', spritePath: './room-sprites/wooden-music-box-player.png' },
  { id: 'retro-arcade', name: 'Retro arcade machine', tagline: 'Bouncing pixel EQ cabinet', spritePath: './room-sprites/retro-arcade.png' },
  { id: 'retro-computer', name: 'Retro computer monitor', tagline: 'Cozy CRT PC with live art', spritePath: './room-sprites/retro-computer.png' },
  { id: 'cyberpunk-player', name: 'Neon cyberpunk music player', tagline: 'Holographic synth deck', spritePath: './room-sprites/cyberpunk-player.png' },
];

export interface DecorCatalogEntry {
  id: RoomDecorId;
  name: string;
  category: DecorCategory;
  spritePath?: string;
  customizable?: 'pride-flag' | 'picture-frame';
}

export const ROOM_DECOR_CATALOG: DecorCatalogEntry[] = [
  // Plants (15)
  { id: 'tulips', name: 'Tulips', category: 'plants', spritePath: './room-sprites/tulips.png' },
  { id: 'roses', name: 'Roses', category: 'plants', spritePath: './room-sprites/roses.png' },
  { id: 'sunflowers', name: 'Sunflowers', category: 'plants', spritePath: './room-sprites/sunflowers.png' },
  { id: 'lavender', name: 'Lavender', category: 'plants', spritePath: './room-sprites/lavender.png' },
  { id: 'cherry-blossoms', name: 'Cherry blossoms', category: 'plants', spritePath: './room-sprites/cherry-blossoms.png' },
  { id: 'monstera', name: 'Monstera', category: 'plants', spritePath: './room-sprites/monstera.png' },
  { id: 'snake-plant', name: 'Snake plant', category: 'plants', spritePath: './room-sprites/snake-plant.png' },
  { id: 'bonsai-tree', name: 'Bonsai tree', category: 'plants', spritePath: './room-sprites/bonsai-tree.png' },
  { id: 'cactus', name: 'Cactus', category: 'plants', spritePath: './room-sprites/cactus.png' },
  { id: 'succulents', name: 'Succulents', category: 'plants', spritePath: './room-sprites/succulents.png' },
  { id: 'pothos', name: 'Pothos', category: 'plants', spritePath: './room-sprites/pothos.png' },
  { id: 'peace-lily', name: 'Peace lily', category: 'plants', spritePath: './room-sprites/peace-lily.png' },
  { id: 'orchid', name: 'Orchid', category: 'plants', spritePath: './room-sprites/orchid.png' },
  { id: 'venus-flytrap', name: 'Venus flytrap', category: 'plants', spritePath: './room-sprites/venus-flytrap.png' },
  { id: 'mushroom-terrarium', name: 'Mushroom terrarium', category: 'plants', spritePath: './room-sprites/mushroom-terrarium.png' },
  // Animals (24)
  { id: 'black-cat', name: 'Black cat', category: 'animals', spritePath: './room-sprites/black-cat.png' },
  { id: 'orange-tabby-cat', name: 'Orange tabby cat', category: 'animals', spritePath: './room-sprites/orange-tabby-cat.png' },
  { id: 'calico-cat', name: 'Calico cat', category: 'animals', spritePath: './room-sprites/calico-cat.png' },
  { id: 'white-cat', name: 'White cat', category: 'animals', spritePath: './room-sprites/white-cat.png' },
  { id: 'puppy', name: 'Puppy', category: 'animals', spritePath: './room-sprites/puppy.png' },
  { id: 'bunny', name: 'Bunny', category: 'animals', spritePath: './room-sprites/bunny.png' },
  { id: 'fox', name: 'Fox', category: 'animals', spritePath: './room-sprites/fox.png' },
  { id: 'frog', name: 'Frog', category: 'animals', spritePath: './room-sprites/frog.png' },
  { id: 'hamster', name: 'Hamster', category: 'animals', spritePath: './room-sprites/hamster.png' },
  { id: 'guinea-pig', name: 'Guinea pig', category: 'animals', spritePath: './room-sprites/guinea-pig.png' },
  { id: 'ferret', name: 'Ferret', category: 'animals', spritePath: './room-sprites/ferret.png' },
  { id: 'axolotl', name: 'Axolotl', category: 'animals', spritePath: './room-sprites/axolotl.png' },
  { id: 'turtle', name: 'Turtle', category: 'animals', spritePath: './room-sprites/turtle.png' },
  { id: 'goldfish-aquarium', name: 'Goldfish aquarium', category: 'animals', spritePath: './room-sprites/goldfish-aquarium.png' },
  { id: 'gecko', name: 'Gecko', category: 'animals', spritePath: './room-sprites/gecko.png' },
  { id: 'owl', name: 'Owl', category: 'animals', spritePath: './room-sprites/owl.png' },
  { id: 'crow', name: 'Crow', category: 'animals', spritePath: './room-sprites/crow.png' },
  { id: 'bat', name: 'Bat', category: 'animals', spritePath: './room-sprites/bat.png' },
  { id: 'duck', name: 'Duck', category: 'animals', spritePath: './room-sprites/duck.png' },
  { id: 'raccoon', name: 'Raccoon', category: 'animals', spritePath: './room-sprites/raccoon.png' },
  { id: 'possum', name: 'Possum', category: 'animals', spritePath: './room-sprites/possum.png' },
  { id: 'capybara', name: 'Capybara', category: 'animals', spritePath: './room-sprites/capybara.png' },
  { id: 'red-panda', name: 'Red panda', category: 'animals', spritePath: './room-sprites/red-panda.png' },
  { id: 'mini-dragon', name: 'Miniature dragon', category: 'animals', spritePath: './room-sprites/mini-dragon.png' },
  // Figurines & Collectibles (16)
  { id: 'greek-goddess', name: 'Greek goddess statue', category: 'figurines', spritePath: './room-sprites/greek-goddess.png' },
  { id: 'greek-marble-bust', name: 'Greek marble bust', category: 'figurines', spritePath: './room-sprites/greek-marble-bust.png' },
  { id: 'angel-figurine', name: 'Angel figurine', category: 'figurines', spritePath: './room-sprites/angel-figurine.png' },
  { id: 'cupid-figurine', name: 'Cupid figurine', category: 'figurines', spritePath: './room-sprites/cupid-figurine.png' },
  { id: 'skeleton-figurine', name: 'Skeleton figurine', category: 'figurines', spritePath: './room-sprites/skeleton-figurine.png' },
  { id: 'teddy-bear', name: 'Teddy bear', category: 'figurines', spritePath: './room-sprites/teddy-bear.png' },
  { id: 'bunny-plushie', name: 'Bunny plushie', category: 'figurines', spritePath: './room-sprites/bunny-plushie.png' },
  { id: 'anime-figurine', name: 'Anime figurine', category: 'figurines', spritePath: './room-sprites/anime-figurine.png' },
  { id: 'mini-ghost', name: 'Miniature ghost', category: 'figurines', spritePath: './room-sprites/mini-ghost.png' },
  { id: 'mushroom-figurine', name: 'Mushroom figurine', category: 'figurines', spritePath: './room-sprites/mushroom-figurine.png' },
  { id: 'dinosaur-figurine', name: 'Dinosaur figurine', category: 'figurines', spritePath: './room-sprites/dinosaur-figurine.png' },
  { id: 'crystal-dragon', name: 'Crystal dragon', category: 'figurines', spritePath: './room-sprites/crystal-dragon.png' },
  { id: 'porcelain-doll', name: 'Porcelain doll', category: 'figurines', spritePath: './room-sprites/porcelain-doll.png' },
  { id: 'snow-globe', name: 'Snow globe', category: 'figurines', spritePath: './room-sprites/snow-globe.png' },
  { id: 'rubber-duck', name: 'Rubber duck', category: 'figurines', spritePath: './room-sprites/rubber-duck.png' },
  { id: 'mini-robot', name: 'Miniature robot', category: 'figurines', spritePath: './room-sprites/mini-robot.png' },
  // Room Accents & More Room Decor (36)
  { id: 'scented-candles', name: 'Scented candles', category: 'decor', spritePath: './room-sprites/scented-candles.png' },
  { id: 'lava-lamp', name: 'Lava lamp', category: 'decor', spritePath: './room-sprites/lava-lamp.png' },
  { id: 'moon-lamp', name: 'Moon lamp', category: 'decor', spritePath: './room-sprites/moon-lamp.png' },
  { id: 'himalayan-salt-lamp', name: 'Himalayan salt lamp', category: 'decor', spritePath: './room-sprites/himalayan-salt-lamp.png' },
  { id: 'fairy-lights', name: 'Fairy lights', category: 'decor', spritePath: './room-sprites/fairy-lights.png' },
  { id: 'crystal-collection', name: 'Crystal collection', category: 'decor', spritePath: './room-sprites/crystal-collection.png' },
  { id: 'tarot-cards', name: 'Tarot cards', category: 'decor', spritePath: './room-sprites/tarot-cards.png' },
  { id: 'incense-burner', name: 'Incense burner', category: 'decor', spritePath: './room-sprites/incense-burner.png' },
  { id: 'hourglass', name: 'Hourglass', category: 'decor', spritePath: './room-sprites/hourglass.png' },
  { id: 'potion-bottles', name: 'Potion bottles', category: 'decor', spritePath: './room-sprites/potion-bottles.png' },
  { id: 'stack-of-books', name: 'Stack of books', category: 'decor', spritePath: './room-sprites/stack-of-books.png' },
  { id: 'framed-photographs', name: 'Framed photographs', category: 'decor', spritePath: './room-sprites/framed-photographs.png' },
  { id: 'framed-artwork', name: 'Framed artwork', category: 'decor', spritePath: './room-sprites/framed-artwork.png' },
  { id: 'vinyl-collection', name: 'Vinyl record collection', category: 'decor', spritePath: './room-sprites/vinyl-collection.png' },
  { id: 'coffee-mug', name: 'Coffee mug', category: 'decor', spritePath: './room-sprites/coffee-mug.png' },
  { id: 'teacup', name: 'Teacup', category: 'decor', spritePath: './room-sprites/teacup.png' },
  { id: 'mini-fountain', name: 'Miniature fountain', category: 'decor', spritePath: './room-sprites/mini-fountain.png' },
  { id: 'vintage-telephone', name: 'Vintage telephone', category: 'decor', spritePath: './room-sprites/vintage-telephone.png' },
  { id: 'film-camera', name: 'Film camera', category: 'decor', spritePath: './room-sprites/film-camera.png' },
  { id: 'decorative-skull', name: 'Decorative skull', category: 'decor', spritePath: './room-sprites/decorative-skull.png' },
  { id: 'dreamcatcher', name: 'Dreamcatcher', category: 'decor', spritePath: './room-sprites/dreamcatcher.png' },
  { id: 'music-box', name: 'Music box', category: 'decor', spritePath: './room-sprites/music-box.png' },
  { id: 'seasonal-decor', name: 'Seasonal decorations', category: 'decor', spritePath: './room-sprites/seasonal-decor.png' },
  { id: 'mini-christmas-tree', name: 'Miniature Christmas tree', category: 'decor', spritePath: './room-sprites/mini-christmas-tree.png' },
  { id: 'jack-o-lantern', name: "Jack-o'-lantern", category: 'decor', spritePath: './room-sprites/jack-o-lantern.png' },
  {
    id: 'custom-pride-flag',
    name: 'Custom pride flags',
    category: 'decor',
    spritePath: './room-sprites/custom-pride-flag.png',
    customizable: 'pride-flag',
  },
  {
    id: 'personalized-frame',
    name: 'Personalized picture frames',
    category: 'decor',
    spritePath: './room-sprites/personalized-frame.png',
    customizable: 'picture-frame',
  },
  { id: 'window-curtains', name: 'Window curtains set', category: 'decor', spritePath: './room-sprites/window-curtains.png' },
  { id: 'wall-shelf-display', name: 'Wall shelf display', category: 'decor', spritePath: './room-sprites/wall-shelf-display.png' },
  { id: 'star-garland', name: 'Star garland', category: 'decor', spritePath: './room-sprites/star-garland.png' },
  { id: 'plush-floor-cushion', name: 'Plush floor cushion', category: 'decor', spritePath: './room-sprites/plush-floor-cushion.png' },
  { id: 'hanging-moon-mobile', name: 'Hanging moon mobile', category: 'decor', spritePath: './room-sprites/hanging-moon-mobile.png' },
  { id: 'butterfly-wall-art', name: 'Butterfly wall art', category: 'decor', spritePath: './room-sprites/butterfly-wall-art.png' },
  { id: 'tiny-desk-lamp', name: 'Tiny desk lamp', category: 'decor', spritePath: './room-sprites/tiny-desk-lamp.png' },
  { id: 'ribbon-mirror', name: 'Ribbon mirror', category: 'decor', spritePath: './room-sprites/ribbon-mirror.png' },
  { id: 'cozy-rug', name: 'Cozy rug', category: 'decor', spritePath: './room-sprites/cozy-rug.png' },
];

export const PRIDE_FLAG_PRESETS: Record<
  Exclude<PrideFlagPreset, 'custom'>,
  { label: string; stripes: string[]; chevron?: string[] }
> = {
  rainbow: {
    label: 'Rainbow',
    stripes: ['#E40303', '#FF8C00', '#FFED00', '#008026', '#24408E', '#732982'],
  },
  progress: {
    label: 'Progress',
    stripes: ['#E40303', '#FF8C00', '#FFED00', '#008026', '#24408E', '#732982'],
    chevron: ['#FFFFFF', '#FFAFC8', '#74D7EE', '#613915', '#1B1B1B'],
  },
  trans: {
    label: 'Trans',
    stripes: ['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA'],
  },
  bi: {
    label: 'Bisexual',
    stripes: ['#D60270', '#D60270', '#9B4F96', '#0038A8', '#0038A8'],
  },
  lesbian: {
    label: 'Lesbian',
    stripes: ['#D52D00', '#FF9A56', '#FFFFFF', '#D362A4', '#A30262'],
  },
  nonbinary: {
    label: 'Non-Binary',
    stripes: ['#FCF434', '#FFFFFF', '#9C59D1', '#2C2C2C'],
  },
  pan: {
    label: 'Pansexual',
    stripes: ['#FF218C', '#FFD800', '#21B1FF'],
  },
  ace: {
    label: 'Asexual',
    stripes: ['#1C1C1C', '#A3A3A3', '#FFFFFF', '#800080'],
  },
  aro: {
    label: 'Aromantic',
    stripes: ['#3DA542', '#A7D379', '#FFFFFF', '#A9A9A9', '#1C1C1C'],
  },
  genderfluid: {
    label: 'Genderfluid',
    stripes: ['#FF76A4', '#FFFFFF', '#BF11D7', '#1C1C1C', '#303CBE'],
  },
};

export function createDefaultRoomCustomization(): RoomCustomization {
  return {
    musicPlayer: 'vintage-vinyl',
    deskDecor: 'tulips',
    windowsillDecor: 'none',
    screenDisplayMode: 'auto',
    clockFormat: '12h',
    prideFlagConfig: {
      preset: 'rainbow',
      customStripes: ['#F3A4B5', '#FCE694', '#A8DFC6', '#A7C7F9'],
    },
    pictureFrameConfig: {
      frameStyle: 'pastel',
      imageDataUrl: null,
    },
  };
}
