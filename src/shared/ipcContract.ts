import {
  AppConfig,
  LibraryPlayPayload,
  LibraryWindowState,
  MusicVideoLookupResult,
  PlaybackState,
  PlaylistFolder,
  RuntimeDiagnostics,
  SpotifyAlbumDetail,
  SpotifyAlbumSummary,
  SpotifyArtistDetail,
  SpotifyArtistSummary,
  SpotifyCommand,
  SpotifyHomeFeed,
  SpotifyPlaylistDetail,
  SpotifyPlaylistSummary,
  SpotifyQueueState,
  SpotifySearchResults,
  SpotifyTrackItem,
  ThemePalette,
  TrackLyricsResult,
} from './types';

export interface CupidBridgeApi {
  getInitialState: () => Promise<{
    config: AppConfig;
    playback: PlaybackState;
    diagnostics: RuntimeDiagnostics;
    libraryWindowState: LibraryWindowState;
    hasYoutubeApiKey: boolean;
  }>;
  updateConfig: (nextConfig: AppConfig) => Promise<AppConfig>;
  resetReferenceTheme: () => Promise<AppConfig>;
  sendSpotifyCommand: (command: SpotifyCommand) => Promise<void>;
  connectSpotifyWebApi: (clientId: string, redirectPort: number) => Promise<{ ok: boolean; error?: string }>;
  disconnectSpotifyWebApi: () => Promise<void>;
  launchSpotifyApp: () => Promise<void>;
  openSettingsWindow: (initialTab?: string) => Promise<void>;
  closeSettingsWindow: () => Promise<void>;
  windowAction: (
    action: 'minimize' | 'toggleShowcase' | 'close' | 'resetPosition'
  ) => Promise<void>;
  resizeWidget: (params: { width: number; height: number; x?: number; y?: number }) => Promise<void>;
  moveToDisplay: (displayId: number) => Promise<void>;
  exportThemeFile: (theme: ThemePalette) => Promise<{ saved: boolean; filePath?: string; error?: string }>;
  importThemeFile: () => Promise<{ theme?: ThemePalette; error?: string }>;
  exportFoldersFile: (
    folders: PlaylistFolder[]
  ) => Promise<{ saved: boolean; filePath?: string; error?: string }>;
  importFoldersFile: () => Promise<{ folders?: PlaylistFolder[]; error?: string }>;
  getSoloistStatus: () => Promise<{
    enabled: boolean;
    connected: boolean;
    wsUrl: string;
    queueCount: number;
    lastError: string | null;
  }>;
  copyTextToClipboard: (text: string) => Promise<void>;
  openExternalUrl: (url: string) => Promise<void>;
  getDiagnostics: () => Promise<RuntimeDiagnostics>;

  // Library window & display mode management
  openMusicLibrary: () => Promise<LibraryWindowState>;
  closeMusicLibrary: () => Promise<LibraryWindowState>;
  openRoomPicker: (section: 'players' | 'desk-decor' | 'windowsill-decor') => Promise<void>;
  closeRoomPicker: () => Promise<void>;
  pickCustomFrameImage: () => Promise<{ dataUrl?: string; error?: string }>;
  toggleDockedCollapse: () => Promise<LibraryWindowState>;
  detachDockedLibrary: () => Promise<LibraryWindowState>;
  redockLibrary: () => Promise<LibraryWindowState>;
  libraryWindowAction: (
    action: 'minimize' | 'toggleMaximize' | 'close',
    source: 'integrated' | 'companion'
  ) => Promise<void>;
  resizeLibraryWindow: (params: {
    width: number;
    height: number;
    x?: number;
    y?: number;
    source: 'integrated' | 'companion';
  }) => Promise<void>;

  // Real Spotify Library & Playlist CRUD APIs
  libraryGetHome: () => Promise<{ data?: SpotifyHomeFeed; error?: string }>;
  libraryGetPlaylists: () => Promise<{ data?: SpotifyPlaylistSummary[]; error?: string }>;
  libraryGetPlaylist: (playlistId: string) => Promise<{ data?: SpotifyPlaylistDetail; error?: string }>;
  libraryGetLikedSongs: () => Promise<{ data?: SpotifyTrackItem[]; error?: string }>;
  libraryGetSavedAlbums: () => Promise<{ data?: SpotifyAlbumSummary[]; error?: string }>;
  libraryGetAlbum: (albumId: string) => Promise<{ data?: SpotifyAlbumDetail; error?: string }>;
  libraryGetFollowedArtists: () => Promise<{ data?: SpotifyArtistSummary[]; error?: string }>;
  libraryGetArtist: (artistId: string) => Promise<{ data?: SpotifyArtistDetail; error?: string }>;
  librarySearch: (query: string) => Promise<{ data?: SpotifySearchResults; error?: string }>;
  libraryGetQueue: () => Promise<{ data?: SpotifyQueueState; error?: string }>;
  libraryPlay: (payload: LibraryPlayPayload) => Promise<{ ok: boolean; error?: string }>;
  libraryToggleLike: (trackId: string, save: boolean) => Promise<{ ok: boolean; error?: string }>;
  libraryAddToQueue: (uri: string) => Promise<{ ok: boolean; error?: string }>;
  libraryCreatePlaylist: (params: {
    name: string;
    description?: string;
    isPublic?: boolean;
  }) => Promise<{ data?: SpotifyPlaylistSummary; error?: string }>;
  libraryUpdatePlaylist: (params: {
    playlistId: string;
    name: string;
    description?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  libraryAddTracksToPlaylist: (params: {
    playlistId: string;
    uris: string[];
  }) => Promise<{ ok: boolean; error?: string }>;
  libraryRemoveTrackFromPlaylist: (params: {
    playlistId: string;
    uri: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Official YouTube Music Video integration
  findMusicVideo: (params: {
    trackId: string;
    title: string;
    artist: string;
  }) => Promise<MusicVideoLookupResult>;
  setYoutubeApiKey: (apiKey: string) => Promise<{ hasKey: boolean }>;

  // Live Synchronized Lyrics (LRCLIB)
  getTrackLyrics: (params: {
    trackId: string;
    title: string;
    artist: string;
    album?: string;
    durationMs?: number;
  }) => Promise<TrackLyricsResult>;

  // Testing hooks
  injectTestPlayback?: (partial: Partial<PlaybackState>) => Promise<PlaybackState>;

  // Reactive subscriptions
  onConfigUpdated: (listener: (config: AppConfig) => void) => () => void;
  onPlaybackUpdated: (listener: (state: PlaybackState) => void) => () => void;
  onSettingsNavigateTab: (listener: (tab: string) => void) => () => void;
  onRoomPickerNavigate?: (
    listener: (section: 'players' | 'desk-decor' | 'windowsill-decor') => void
  ) => () => void;
  onWidgetVisibilityChanged: (listener: (visible: boolean) => void) => () => void;
  onLibraryWindowStateChanged: (listener: (state: LibraryWindowState) => void) => () => void;
}

declare global {
  interface Window {
    cupidApi: CupidBridgeApi;
  }
}
