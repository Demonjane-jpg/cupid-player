import { z } from 'zod';
import { CupidFontIdSchema } from './fonts';
import { createDefaultRoomCustomization, RoomCustomizationSchema } from './roomCatalog';

export type { CupidFontId } from './fonts';
export type {
  DecorCategory,
  MusicPlayerId,
  PictureFrameConfig,
  PrideFlagConfig,
  PrideFlagPreset,
  RoomCustomization,
  RoomDecorId,
  RoomDecorSlotValue,
} from './roomCatalog';

export type TextureKind =
  | 'none'
  | 'pixel-stipple'
  | 'paper'
  | 'woodgrain'
  | 'brushed'
  | 'vinyl-grooves'
  | 'marble';

export type ProgressThumbSymbol =
  | 'star'
  | 'heart'
  | 'moon'
  | 'sparkle'
  | 'flower'
  | 'music-note'
  | 'bow'
  | 'vinyl'
  | 'cat'
  | 'cherry';

export const ProgressThumbSymbolSchema = z
  .enum([
    'star',
    'heart',
    'moon',
    'sparkle',
    'flower',
    'music-note',
    'bow',
    'vinyl',
    'cat',
    'cherry',
  ])
  .default('star');

export const FillSpecSchema = z.object({
  mode: z.enum(['solid', 'linear-gradient', 'radial-gradient']).default('solid'),
  primary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#FFFFFF'),
  angleDeg: z.number().min(0).max(360).default(135),
  opacity: z.number().min(0).max(1).default(1),
  texture: z
    .enum(['none', 'pixel-stipple', 'paper', 'woodgrain', 'brushed', 'vinyl-grooves', 'marble'])
    .default('none'),
  textureStrength: z.number().min(0).max(1).default(0.35),
});

export type FillSpec = z.infer<typeof FillSpecSchema>;

export const SceneryColorsSchema = z.object({
  wallLeft: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  wallBack: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  wallTrim: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  tabletop: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  windowFrame: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  skyTop: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  skyBottom: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  celestialPrimary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  celestialSecondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  vase: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  tulipPetals: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  tulipLeaves: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export type SceneryColors = z.infer<typeof SceneryColorsSchema>;

export const ShadowsAndGlowSchema = z.object({
  shadowColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  shadowOpacity: z.number().min(0).max(1),
  glowColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  glowOpacity: z.number().min(0).max(1),
});

export type ShadowsAndGlow = z.infer<typeof ShadowsAndGlowSchema>;

export const TurntablePartsSchema = z.object({
  knobs: FillSpecSchema,
  accents: FillSpecSchema,
  lighting: FillSpecSchema,
  dustCoverTint: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  dustCoverOpacity: z.number().min(0.05).max(0.85),
  centerLabelRing: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export type TurntableParts = z.infer<typeof TurntablePartsSchema>;

export const ThemePaletteSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(60),
  builtIn: z.boolean().optional(),
  // 1. Main widget background
  widgetBackground: FillSpecSchema,
  // 2. Record player body
  recordPlayerBody: FillSpecSchema,
  // 3. Vinyl record
  vinylRecord: FillSpecSchema,
  // 4. Tonearm
  tonearm: FillSpecSchema,
  // 5. Buttons and playback controls
  buttonsAndControls: FillSpecSchema,
  // 6. Primary and secondary text
  primaryText: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  primaryTextOpacity: z.number().min(0.1).max(1).default(1),
  secondaryText: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryTextOpacity: z.number().min(0.1).max(1).default(1),
  // 7. Borders and outlines
  bordersAndOutlines: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  borderOpacity: z.number().min(0.1).max(1).default(1),
  innerBorderColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  // 8. Accent colours (bow, hearts, scalloped brackets)
  accentColor: FillSpecSchema,
  // 9. Progress bar & custom thumb symbol
  progressBar: FillSpecSchema,
  progressStarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  progressThumbSymbol: ProgressThumbSymbolSchema,
  // 9c. Font family (12 offline-bundled Cupid Player fonts!)
  fontFamily: CupidFontIdSchema,
  // 10. Environmental lighting
  environmentalLighting: FillSpecSchema,
  // 11. Day and night scenery (independently stored for Day & Night inside Theme)
  dayScenery: SceneryColorsSchema,
  nightScenery: SceneryColorsSchema,
  dayLightingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  nightLightingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  // 12. Shadows and glow effects
  shadowsAndGlow: ShadowsAndGlowSchema,
  // Independent record player sub-parts
  turntableParts: TurntablePartsSchema,
});

export type ThemePalette = z.infer<typeof ThemePaletteSchema>;

export const DayNightSettingsSchema = z.object({
  mode: z.enum(['day', 'night', 'auto']).default('night'),
  sunriseTime: z.string().regex(/^\d{2}:\d{2}$/).default('06:30'),
  sunsetTime: z.string().regex(/^\d{2}:\d{2}$/).default('18:30'),
  reverseSchedule: z.boolean().default(false),
  swapAppearances: z.boolean().default(false),
  disableAutoTransitions: z.boolean().default(false),
  transitionSpeedSec: z.number().min(0).max(15).default(2.2),
});

export type DayNightSettings = z.infer<typeof DayNightSettingsSchema>;

export const TurntableSettingsSchema = z.object({
  rpm: z.number().min(16).max(78).default(33.33),
  spinInertiaSec: z.number().min(0.2).max(4).default(1.35),
  tonearmGrooveTracking: z.boolean().default(true),
  showAlbumArtOnVinyl: z.boolean().default(true),
  vinylLabelScale: z.number().min(0.26).max(0.46).default(0.34),
});

export type TurntableSettings = z.infer<typeof TurntableSettingsSchema>;

export const WindowBoundsSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().min(220).max(1200).default(360),
  height: z.number().min(378).max(2066).default(620),
  displayId: z.number().optional(),
  isShowcaseMaximized: z.boolean().default(false),
  preShowcaseBounds: z
    .object({
      x: z.number(),
      y: z.number(),
      width: z.number(),
      height: z.number(),
    })
    .optional(),
});

export type WindowBounds = z.infer<typeof WindowBoundsSchema>;

export const DesktopSettingsSchema = z.object({
  widgetScale: z.number().min(0.65).max(2.0).default(1.0),
  opacity: z.number().min(0.25).max(1.0).default(1.0),
  lockPosition: z.boolean().default(false),
  alwaysOnTop: z.boolean().default(false),
  desktopLayerMode: z.boolean().default(false),
  clickThroughMode: z.boolean().default(false),
  clickThroughShortcut: z.string().default('CommandOrControl+Shift+L'),
  autoStartup: z.boolean().default(false),
  systemTrayEnabled: z.boolean().default(true),
  hideWhenSpotifyClosed: z.boolean().default(false),
  secondaryControlsMode: z.enum(['hover', 'always', 'compact']).default('hover'),
  showRemainingTime: z.boolean().default(false),
  waylandCompatibilityX11: z.boolean().default(false),
  windowBounds: WindowBoundsSchema.default({
    width: 360,
    height: 620,
    isShowcaseMaximized: false,
  }),
});

export type DesktopSettings = z.infer<typeof DesktopSettingsSchema>;

export const PerformanceSettingsSchema = z.object({
  targetFps: z.union([z.literal(60), z.literal(30)]).default(60),
  pauseWhenHidden: z.boolean().default(true),
  reducedEffects: z.boolean().default(false),
  webApiPollIntervalMs: z.number().min(1500).max(10000).default(2500),
});

export type PerformanceSettings = z.infer<typeof PerformanceSettingsSchema>;

export const SpotifySettingsSchema = z.object({
  providerMode: z.enum(['hybrid', 'native', 'webapi']).default('hybrid'),
  clientId: z.string().default(''),
  redirectPort: z.number().int().min(1024).max(65535).default(43821),
  autoReconnect: z.boolean().default(true),
  soloistEnabled: z.boolean().default(false),
  soloistWsUrl: z.string().default('ws://127.0.0.1:8765'),
});

export type SpotifySettings = z.infer<typeof SpotifySettingsSchema>;

export type LibraryDisplayMode = 'integrated' | 'floating' | 'docked';
export type DockSide = 'left' | 'right';
export type MusicVideoPreference = 'audio-only' | 'video-when-available' | 'ask-before-playing';

export type LibraryCornerSticker = 'none' | 'kitty' | 'bunny' | 'cherub' | 'tulips' | 'stars';
export type LibraryPatternStyle = 'none' | 'gingham' | 'polka-hearts' | 'pixel-stars' | 'stipple';
export type LibraryBotanicalStyle =
  | 'leafy-vines'
  | 'strawberry-vines'
  | 'rose-clusters'
  | 'celestial-floral'
  | 'none';

export const LibraryDecorationsSchema = z.object({
  vinesEnabled: z.boolean().default(true),
  botanicalStyle: z
    .enum(['leafy-vines', 'strawberry-vines', 'rose-clusters', 'celestial-floral', 'none'])
    .default('leafy-vines'),
  laceAndBows: z.boolean().default(true),
  ambientSparkles: z.boolean().default(true),
  cornerSticker: z
    .enum(['none', 'kitty', 'bunny', 'cherub', 'tulips', 'stars'])
    .default('kitty'),
  libraryPattern: z
    .enum(['none', 'gingham', 'polka-hearts', 'pixel-stars', 'stipple'])
    .default('gingham'),
});

export type LibraryDecorationsConfig = z.infer<typeof LibraryDecorationsSchema>;
export type CornerStickerKind = LibraryCornerSticker;
export type LibraryPatternKind = LibraryPatternStyle;
export type LibraryDecorations = LibraryDecorationsConfig;

export const PlaylistFolderSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  playlistIds: z.array(z.string()).default([]),
  collapsed: z.boolean().default(false),
});

export type PlaylistFolder = z.infer<typeof PlaylistFolderSchema>;

export const LibrarySettingsSchema = z.object({
  bookcaseEnabled: z.boolean().default(true),
  bookcaseHoverEffects: z.boolean().default(true),
  displayMode: z.enum(['integrated', 'floating', 'docked']).default('integrated'),
  dockSide: z.enum(['left', 'right']).default('left'),
  dockWidth: z.number().min(560).max(980).default(780),
  sidebarWidth: z.number().min(74).max(420).default(252),
  dockSnapEnabled: z.boolean().default(true),
  rememberWindowBounds: z.boolean().default(true),
  floatingAlwaysOnTop: z.boolean().default(false),
  enableTransitionAnimations: z.boolean().default(true),
  musicVideoEnabled: z.boolean().default(true),
  musicVideoPreference: z
    .enum(['audio-only', 'video-when-available', 'ask-before-playing'])
    .default('ask-before-playing'),
  enableSpotifyEmbedFallback: z.boolean().default(true),
  folders: z.array(PlaylistFolderSchema).default([]),
  recentSearches: z.array(z.string()).default([]),
  decorations: LibraryDecorationsSchema.default({
    vinesEnabled: true,
    botanicalStyle: 'leafy-vines',
    laceAndBows: true,
    ambientSparkles: true,
    cornerSticker: 'kitty',
    libraryPattern: 'gingham',
  }),
  integratedSize: z
    .object({
      width: z.number().min(780).max(1600).default(1040),
      height: z.number().min(540).max(1100).default(680),
    })
    .default({ width: 1040, height: 680 }),
  floatingBounds: z
    .object({
      x: z.number().optional(),
      y: z.number().optional(),
      width: z.number().min(780).max(1600).default(1040),
      height: z.number().min(540).max(1100).default(680),
      isMaximized: z.boolean().default(false),
    })
    .default({ width: 1040, height: 680, isMaximized: false }),
});

export type LibrarySettings = z.infer<typeof LibrarySettingsSchema>;

export const AppConfigSchema = z.object({
  configVersion: z.number().int().default(2),
  activeThemeId: z.string().default('cupid-reference'),
  activeTheme: ThemePaletteSchema,
  savedThemes: z.array(ThemePaletteSchema).default([]),
  dayNight: DayNightSettingsSchema,
  turntable: TurntableSettingsSchema,
  desktop: DesktopSettingsSchema,
  performance: PerformanceSettingsSchema,
  spotify: SpotifySettingsSchema,
  room: RoomCustomizationSchema.default(createDefaultRoomCustomization()),
  library: LibrarySettingsSchema.default({
    bookcaseEnabled: true,
    bookcaseHoverEffects: true,
    displayMode: 'integrated',
    dockSide: 'left',
    dockWidth: 780,
    dockSnapEnabled: true,
    rememberWindowBounds: true,
    floatingAlwaysOnTop: false,
    enableTransitionAnimations: true,
    musicVideoEnabled: true,
    musicVideoPreference: 'ask-before-playing',
    decorations: {
      vinesEnabled: true,
      laceAndBows: true,
      ambientSparkles: true,
      cornerSticker: 'kitty',
      libraryPattern: 'gingham',
    },
    integratedSize: { width: 1040, height: 680 },
    floatingBounds: { width: 1040, height: 680, isMaximized: false },
  }),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

export interface SpotifyDevice {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  volumePercent: number | null;
}

export type RepeatMode = 'off' | 'context' | 'track';

export interface PlaybackState {
  isConnected: boolean;
  isSpotifyRunning: boolean;
  connectionStatus:
    | 'connected'
    | 'reconnecting'
    | 'waiting_for_spotify'
    | 'auth_required'
    | 'disconnected';
  activeProvider: 'native-win' | 'native-linux' | 'spotify-web-api' | 'hybrid' | 'none';
  isWebApiAuthenticated: boolean;
  hasLibraryScopes: boolean;
  userProduct: 'premium' | 'free' | 'unknown';
  trackId: string;
  trackUri?: string;
  artistId?: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  lastUpdatedEpochMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volumePercent: number;
  supportsVolume: boolean;
  supportsShuffleRepeat: boolean;
  supportsSeek: boolean;
  supportsSpotifyConnect: boolean;
  activeDevice: SpotifyDevice | null;
  devices: SpotifyDevice[];
  lastError: string | null;
}

export interface DisplayInfo {
  id: number;
  label: string;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  scaleFactor: number;
  isPrimary: boolean;
}

export interface PlatformCapabilities {
  platform: 'win32' | 'linux' | 'darwin';
  sessionType: 'win32' | 'x11' | 'wayland' | 'unknown';
  desktopEnvironment: string;
  canDesktopLayer: boolean;
  canClickThrough: boolean;
  canGlobalPosition: boolean;
  canSystemTray: boolean;
  secureStorageAvailable: boolean;
  notes: string[];
  hyprlandRuleSnippet?: string;
}

export interface RuntimeDiagnostics {
  memoryRssMb: number;
  cpuPercent: number;
  platform: PlatformCapabilities;
  displays: DisplayInfo[];
  isWidgetVisible: boolean;
}

export type SpotifyCommand =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'togglePlayPause' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'seek'; positionMs: number }
  | { type: 'setVolume'; volumePercent: number }
  | { type: 'setShuffle'; shuffle: boolean }
  | { type: 'setRepeat'; repeat: RepeatMode }
  | { type: 'transferDevice'; deviceId: string }
  | { type: 'refreshDevices' }
  | { type: 'reconnect' };

export const WIDGET_ASPECT_RATIO = 360 / 620;
export const WIDGET_BASE_WIDTH = 360;
export const WIDGET_BASE_HEIGHT = 620;

// ============================================================================
// SPOTIFY LIBRARY & OFFICIAL MUSIC VIDEO DOMAIN MODELS
// ============================================================================

export interface SpotifyUserProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  product: 'premium' | 'free' | 'unknown';
}

export interface SpotifyArtistRef {
  id: string;
  name: string;
}

export interface SpotifyTrackItem {
  id: string;
  uri: string;
  name: string;
  artists: SpotifyArtistRef[];
  albumId: string;
  albumName: string;
  artworkUrl: string | null;
  durationMs: number;
  explicit: boolean;
  isLiked?: boolean;
}

export interface SpotifyPlaylistSummary {
  id: string;
  uri: string;
  name: string;
  description: string;
  ownerName: string;
  ownerId: string;
  artworkUrl: string | null;
  trackCount: number;
  isPublic: boolean;
  collaborative: boolean;
}

export interface SpotifyPlaylistDetail extends SpotifyPlaylistSummary {
  tracks: SpotifyTrackItem[];
  totalDurationMs: number;
  isRestrictedByApi?: boolean;
}

export interface SpotifyAlbumSummary {
  id: string;
  uri: string;
  name: string;
  artistName: string;
  artistId: string;
  artworkUrl: string | null;
  releaseDate: string;
  totalTracks: number;
}

export interface SpotifyAlbumDetail extends SpotifyAlbumSummary {
  tracks: SpotifyTrackItem[];
}

export interface SpotifyArtistSummary {
  id: string;
  uri: string;
  name: string;
  artworkUrl: string | null;
  followers: number;
  genres: string[];
}

export interface SpotifyArtistDetail extends SpotifyArtistSummary {
  topTracks: SpotifyTrackItem[];
  albums: SpotifyAlbumSummary[];
}

export interface SpotifySearchResults {
  query: string;
  tracks: SpotifyTrackItem[];
  artists: SpotifyArtistSummary[];
  albums: SpotifyAlbumSummary[];
  playlists: SpotifyPlaylistSummary[];
}

export interface SpotifyHomeFeed {
  profile: SpotifyUserProfile | null;
  recentlyPlayed: SpotifyTrackItem[];
  recentPlaylistIds?: string[];
  recentAlbums?: SpotifyAlbumSummary[];
  topTracks: SpotifyTrackItem[];
  topArtists?: SpotifyArtistSummary[];
  playlists: SpotifyPlaylistSummary[];
  suggestedPlaylists?: SpotifyPlaylistSummary[];
  savedAlbums: SpotifyAlbumSummary[];
  likedSongsTotal?: number;
}

export interface LyricsLine {
  timeMs: number;
  text: string;
}

export interface TrackLyricsResult {
  available: boolean;
  synced: boolean;
  instrumental: boolean;
  lines: LyricsLine[];
  plainText: string;
  source: 'lrclib' | 'none';
  trackKey: string;
}

export interface SpotifyQueueState {
  currentlyPlaying: SpotifyTrackItem | null;
  queue: SpotifyTrackItem[];
}

export interface MusicVideoMatch {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
  provider: 'youtube-official';
  embedUrl: string;
}

export interface MusicVideoLookupResult {
  available: boolean;
  match?: MusicVideoMatch;
  reason?: 'disabled' | 'no_api_key' | 'not_found' | 'error';
  error?: string;
}

export interface LibraryWindowState {
  widgetViewMode: 'room' | 'integrated-library';
  companionOpen: boolean;
  isDocked: boolean;
  isCollapsed: boolean;
  dockSide: DockSide;
}

export interface LibraryPlayPayload {
  contextUri?: string;
  uris?: string[];
  offsetUri?: string;
  offsetPosition?: number;
  positionMs?: number;
}

