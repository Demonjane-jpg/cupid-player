import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDefaultAppConfig,
  createInitialPlaybackState,
} from '../../shared/referenceTheme';
import { CupidBridgeApi } from '../../shared/ipcContract';
import {
  AppConfig,
  LibraryWindowState,
  PlaybackState,
  RuntimeDiagnostics,
  SpotifyCommand,
} from '../../shared/types';

const DEFAULT_LIB_WIN_STATE: LibraryWindowState = {
  widgetViewMode: 'room',
  companionOpen: false,
  isDocked: false,
  isCollapsed: false,
  dockSide: 'left',
};

const fallbackBridge: CupidBridgeApi = {
  getInitialState: async () => ({
    config: createDefaultAppConfig(),
    playback: createInitialPlaybackState(),
    libraryWindowState: DEFAULT_LIB_WIN_STATE,
    hasYoutubeApiKey: false,
    diagnostics: {
      memoryRssMb: 64,
      cpuPercent: 0.4,
      isWidgetVisible: true,
      displays: [
        {
          id: 1,
          label: 'Primary Display (1920×1080)',
          bounds: { x: 0, y: 0, width: 1920, height: 1080 },
          workArea: { x: 0, y: 0, width: 1920, height: 1040 },
          scaleFactor: 1,
          isPrimary: true,
        },
      ],
      platform: {
        platform: 'win32',
        sessionType: 'win32',
        desktopEnvironment: 'Windows Desktop',
        canDesktopLayer: true,
        canClickThrough: true,
        canGlobalPosition: true,
        canSystemTray: true,
        secureStorageAvailable: true,
        notes: [],
      },
    },
  }),
  updateConfig: async (cfg: AppConfig) => cfg,
  resetReferenceTheme: async () => createDefaultAppConfig(),
  sendSpotifyCommand: async (_cmd: SpotifyCommand) => {},
  connectSpotifyWebApi: async () => ({ ok: false, error: 'Unavailable in browser preview' }),
  disconnectSpotifyWebApi: async () => {},
  launchSpotifyApp: async () => {},
  openSettingsWindow: async () => {},
  closeSettingsWindow: async () => {},
  windowAction: async () => {},
  resizeWidget: async () => {},
  moveToDisplay: async () => {},
  exportThemeFile: async () => ({ saved: false }),
  importThemeFile: async () => ({}),
  exportFoldersFile: async () => ({ saved: false }),
  importFoldersFile: async () => ({}),
  getSoloistStatus: async () => ({
    enabled: false,
    connected: false,
    wsUrl: 'ws://127.0.0.1:8765',
    queueCount: 0,
    lastError: null,
  }),
  copyTextToClipboard: async (text: string) => {
    await navigator.clipboard?.writeText(text);
  },
  openExternalUrl: async () => {},
  getDiagnostics: async () => (await fallbackBridge.getInitialState()).diagnostics,

  openMusicLibrary: async () => ({ ...DEFAULT_LIB_WIN_STATE, widgetViewMode: 'integrated-library' }),
  closeMusicLibrary: async () => DEFAULT_LIB_WIN_STATE,
  openRoomPicker: async () => {},
  closeRoomPicker: async () => {},
  pickCustomFrameImage: async () => ({}),
  toggleDockedCollapse: async () => DEFAULT_LIB_WIN_STATE,
  detachDockedLibrary: async () => DEFAULT_LIB_WIN_STATE,
  redockLibrary: async () => DEFAULT_LIB_WIN_STATE,
  libraryWindowAction: async () => {},
  resizeLibraryWindow: async () => {},

  libraryGetHome: async () => ({ error: 'Connect Spotify Web API in Settings to load your library.' }),
  libraryGetPlaylists: async () => ({ data: [] }),
  libraryGetPlaylist: async () => ({ error: 'Not connected.' }),
  libraryGetLikedSongs: async () => ({ data: [] }),
  libraryGetSavedAlbums: async () => ({ data: [] }),
  libraryGetAlbum: async () => ({ error: 'Not connected.' }),
  libraryGetFollowedArtists: async () => ({ data: [] }),
  libraryGetArtist: async () => ({ error: 'Not connected.' }),
  librarySearch: async (query) => ({
    data: { query, tracks: [], artists: [], albums: [], playlists: [] },
  }),
  libraryGetQueue: async () => ({ data: { currentlyPlaying: null, queue: [] } }),
  libraryPlay: async () => ({ ok: false, error: 'Not connected.' }),
  libraryToggleLike: async () => ({ ok: false, error: 'Not connected.' }),
  libraryAddToQueue: async () => ({ ok: false, error: 'Not connected.' }),
  libraryCreatePlaylist: async () => ({ error: 'Not connected.' }),
  libraryUpdatePlaylist: async () => ({ ok: false, error: 'Not connected.' }),
  libraryAddTracksToPlaylist: async () => ({ ok: false, error: 'Not connected.' }),
  libraryRemoveTrackFromPlaylist: async () => ({ ok: false, error: 'Not connected.' }),
  findMusicVideo: async () => ({ available: false, reason: 'no_api_key' }),
  setYoutubeApiKey: async () => ({ hasKey: false }),
  getTrackLyrics: async (p) => ({
    available: false,
    synced: false,
    instrumental: false,
    lines: [],
    plainText: '',
    source: 'none',
    trackKey: p.trackId || p.title,
  }),

  onConfigUpdated: () => () => {},
  onPlaybackUpdated: () => () => {},
  onSettingsNavigateTab: () => () => {},
  onRoomPickerNavigate: () => () => {},
  onWidgetVisibilityChanged: () => () => {},
  onLibraryWindowStateChanged: () => () => {},
};

export function getBridge(): CupidBridgeApi {
  return typeof window !== 'undefined' && window.cupidApi ? window.cupidApi : fallbackBridge;
}

export function useCupidAppState() {
  const [config, setConfig] = useState<AppConfig>(() => createDefaultAppConfig());
  const [playback, setPlayback] = useState<PlaybackState>(() => createInitialPlaybackState());
  const [diagnostics, setDiagnostics] = useState<RuntimeDiagnostics | null>(null);
  const [libraryWindowState, setLibraryWindowState] =
    useState<LibraryWindowState>(DEFAULT_LIB_WIN_STATE);
  const [hasYoutubeApiKey, setHasYoutubeApiKey] = useState<boolean>(false);
  const [isWidgetVisible, setIsWidgetVisible] = useState<boolean>(true);
  const [ready, setReady] = useState<boolean>(false);
  const latestConfigRef = useRef<AppConfig>(config);
  latestConfigRef.current = config;

  useEffect(() => {
    const bridge = getBridge();
    let mounted = true;

    bridge.getInitialState().then((init) => {
      if (!mounted) return;
      setConfig(init.config);
      setPlayback(init.playback);
      setDiagnostics(init.diagnostics);
      setLibraryWindowState(init.libraryWindowState ?? DEFAULT_LIB_WIN_STATE);
      setHasYoutubeApiKey(Boolean(init.hasYoutubeApiKey));
      setIsWidgetVisible(init.diagnostics.isWidgetVisible);
      setReady(true);
    });

    const offCfg = bridge.onConfigUpdated((nextCfg) => {
      if (mounted) setConfig(nextCfg);
    });
    const offPb = bridge.onPlaybackUpdated((nextPb) => {
      if (mounted) setPlayback(nextPb);
    });
    const offVis = bridge.onWidgetVisibilityChanged((vis) => {
      if (mounted) setIsWidgetVisible(vis);
    });
    const offLibWin = bridge.onLibraryWindowStateChanged((lw) => {
      if (mounted) setLibraryWindowState(lw);
    });

    const onDocVis = () => {
      setIsWidgetVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onDocVis);

    return () => {
      mounted = false;
      offCfg();
      offPb();
      offVis();
      offLibWin();
      document.removeEventListener('visibilitychange', onDocVis);
    };
  }, []);

  const updateConfig = useCallback(async (updater: AppConfig | ((prev: AppConfig) => AppConfig)) => {
    const next = typeof updater === 'function' ? updater(latestConfigRef.current) : updater;
    setConfig(next);
    latestConfigRef.current = next;
    await getBridge().updateConfig(next);
  }, []);

  const sendCommand = useCallback(async (cmd: SpotifyCommand) => {
    await getBridge().sendSpotifyCommand(cmd);
  }, []);

  const refreshDiagnostics = useCallback(async () => {
    const d = await getBridge().getDiagnostics();
    setDiagnostics(d);
    return d;
  }, []);

  return {
    ready,
    config,
    playback,
    diagnostics,
    libraryWindowState,
    hasYoutubeApiKey,
    setHasYoutubeApiKey,
    isWidgetVisible,
    updateConfig,
    sendCommand,
    refreshDiagnostics,
  };
}
