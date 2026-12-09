import { contextBridge, ipcRenderer } from 'electron';
import { CupidBridgeApi } from '../src/shared/ipcContract';
import {
  AppConfig,
  LibraryPlayPayload,
  LibraryWindowState,
  PlaybackState,
  PlaylistFolder,
  SpotifyCommand,
  ThemePalette,
} from '../src/shared/types';

const api: CupidBridgeApi = {
  getInitialState: () => ipcRenderer.invoke('cupid:getInitialState'),
  updateConfig: (nextConfig: AppConfig) => ipcRenderer.invoke('cupid:updateConfig', nextConfig),
  resetReferenceTheme: () => ipcRenderer.invoke('cupid:resetReferenceTheme'),
  sendSpotifyCommand: (command: SpotifyCommand) =>
    ipcRenderer.invoke('cupid:spotifyCommand', command),
  connectSpotifyWebApi: (clientId: string, redirectPort: number) =>
    ipcRenderer.invoke('cupid:connectSpotifyWebApi', clientId, redirectPort),
  disconnectSpotifyWebApi: () => ipcRenderer.invoke('cupid:disconnectSpotifyWebApi'),
  launchSpotifyApp: () => ipcRenderer.invoke('cupid:launchSpotifyApp'),
  openSettingsWindow: (initialTab?: string) =>
    ipcRenderer.invoke('cupid:openSettingsWindow', initialTab),
  closeSettingsWindow: () => ipcRenderer.invoke('cupid:closeSettingsWindow'),
  windowAction: (action) => ipcRenderer.invoke('cupid:windowAction', action),
  resizeWidget: (params) => ipcRenderer.invoke('cupid:resizeWidget', params),
  moveToDisplay: (displayId: number) => ipcRenderer.invoke('cupid:moveToDisplay', displayId),
  exportThemeFile: (theme: ThemePalette) => ipcRenderer.invoke('cupid:exportThemeFile', theme),
  importThemeFile: () => ipcRenderer.invoke('cupid:importThemeFile'),
  exportFoldersFile: (folders: PlaylistFolder[]) =>
    ipcRenderer.invoke('cupid:exportFoldersFile', folders),
  importFoldersFile: () => ipcRenderer.invoke('cupid:importFoldersFile'),
  getSoloistStatus: () => ipcRenderer.invoke('cupid:getSoloistStatus'),
  copyTextToClipboard: (text: string) => ipcRenderer.invoke('cupid:copyClipboard', text),
  openExternalUrl: (url: string) => ipcRenderer.invoke('cupid:openExternalUrl', url),
  getDiagnostics: () => ipcRenderer.invoke('cupid:getDiagnostics'),

  // Library window & display modes
  openMusicLibrary: () => ipcRenderer.invoke('cupid:openMusicLibrary'),
  closeMusicLibrary: () => ipcRenderer.invoke('cupid:closeMusicLibrary'),
  openRoomPicker: (section) => ipcRenderer.invoke('cupid:openRoomPicker', section),
  closeRoomPicker: () => ipcRenderer.invoke('cupid:closeRoomPicker'),
  pickCustomFrameImage: () => ipcRenderer.invoke('cupid:pickCustomFrameImage'),
  toggleDockedCollapse: () => ipcRenderer.invoke('cupid:toggleDockedCollapse'),
  detachDockedLibrary: () => ipcRenderer.invoke('cupid:detachDockedLibrary'),
  redockLibrary: () => ipcRenderer.invoke('cupid:redockLibrary'),
  libraryWindowAction: (action, source) =>
    ipcRenderer.invoke('cupid:libraryWindowAction', action, source),
  resizeLibraryWindow: (params) => ipcRenderer.invoke('cupid:resizeLibraryWindow', params),

  // Real Spotify Library & Playlist CRUD
  libraryGetHome: () => ipcRenderer.invoke('cupid:libraryGetHome'),
  libraryGetPlaylists: () => ipcRenderer.invoke('cupid:libraryGetPlaylists'),
  libraryGetPlaylist: (playlistId: string) =>
    ipcRenderer.invoke('cupid:libraryGetPlaylist', playlistId),
  libraryGetLikedSongs: () => ipcRenderer.invoke('cupid:libraryGetLikedSongs'),
  libraryGetSavedAlbums: () => ipcRenderer.invoke('cupid:libraryGetSavedAlbums'),
  libraryGetAlbum: (albumId: string) => ipcRenderer.invoke('cupid:libraryGetAlbum', albumId),
  libraryGetFollowedArtists: () => ipcRenderer.invoke('cupid:libraryGetFollowedArtists'),
  libraryGetArtist: (artistId: string) => ipcRenderer.invoke('cupid:libraryGetArtist', artistId),
  librarySearch: (query: string) => ipcRenderer.invoke('cupid:librarySearch', query),
  libraryGetQueue: () => ipcRenderer.invoke('cupid:libraryGetQueue'),
  libraryPlay: (payload: LibraryPlayPayload) => ipcRenderer.invoke('cupid:libraryPlay', payload),
  libraryToggleLike: (trackId: string, save: boolean) =>
    ipcRenderer.invoke('cupid:libraryToggleLike', trackId, save),
  libraryAddToQueue: (uri: string) => ipcRenderer.invoke('cupid:libraryAddToQueue', uri),
  libraryCreatePlaylist: (params) => ipcRenderer.invoke('cupid:libraryCreatePlaylist', params),
  libraryUpdatePlaylist: (params) => ipcRenderer.invoke('cupid:libraryUpdatePlaylist', params),
  libraryAddTracksToPlaylist: (params) =>
    ipcRenderer.invoke('cupid:libraryAddTracksToPlaylist', params),
  libraryRemoveTrackFromPlaylist: (params) =>
    ipcRenderer.invoke('cupid:libraryRemoveTrackFromPlaylist', params),

  // Official Music Video
  findMusicVideo: (params) => ipcRenderer.invoke('cupid:findMusicVideo', params),
  setYoutubeApiKey: (apiKey: string) => ipcRenderer.invoke('cupid:setYoutubeApiKey', apiKey),
  getTrackLyrics: (params) => ipcRenderer.invoke('cupid:getTrackLyrics', params),

  // Testing hook
  injectTestPlayback: (partial: Partial<PlaybackState>) =>
    ipcRenderer.invoke('cupid:injectTestPlayback', partial),

  // Subscriptions
  onConfigUpdated: (listener) => {
    const handler = (_event: unknown, cfg: AppConfig) => listener(cfg);
    ipcRenderer.on('cupid:configUpdated', handler);
    return () => ipcRenderer.removeListener('cupid:configUpdated', handler);
  },
  onPlaybackUpdated: (listener) => {
    const handler = (_event: unknown, state: PlaybackState) => listener(state);
    ipcRenderer.on('cupid:playbackUpdated', handler);
    return () => ipcRenderer.removeListener('cupid:playbackUpdated', handler);
  },
  onSettingsNavigateTab: (listener) => {
    const handler = (_event: unknown, tab: string) => listener(tab);
    ipcRenderer.on('cupid:navigateSettingsTab', handler);
    return () => ipcRenderer.removeListener('cupid:navigateSettingsTab', handler);
  },
  onRoomPickerNavigate: (listener) => {
    const handler = (
      _event: unknown,
      section: 'players' | 'desk-decor' | 'windowsill-decor'
    ) => listener(section);
    ipcRenderer.on('cupid:navigateRoomPicker', handler);
    return () => ipcRenderer.removeListener('cupid:navigateRoomPicker', handler);
  },
  onWidgetVisibilityChanged: (listener) => {
    const handler = (_event: unknown, visible: boolean) => listener(visible);
    ipcRenderer.on('cupid:widgetVisibility', handler);
    return () => ipcRenderer.removeListener('cupid:widgetVisibility', handler);
  },
  onLibraryWindowStateChanged: (listener) => {
    const handler = (_event: unknown, state: LibraryWindowState) => listener(state);
    ipcRenderer.on('cupid:libraryWindowStateChanged', handler);
    return () => ipcRenderer.removeListener('cupid:libraryWindowStateChanged', handler);
  },
};

contextBridge.exposeInMainWorld('cupidApi', api);
