import { shell } from 'electron';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { createInitialPlaybackState } from '../../src/shared/referenceTheme';
import {
  PlaybackState,
  PerformanceSettings,
  SpotifyCommand,
  SpotifyDevice,
  SpotifySettings,
} from '../../src/shared/types';
import { LinuxMprisBridge } from '../platform/linuxMprisBridge';
import { NativeMediaSnapshot, WindowsNativeBridge } from '../platform/windowsNativeBridge';
import { SpotifyWebApiClient, WebApiPlaybackSnapshot } from './spotifyWebApiClient';

export class SpotifyOrchestrator extends EventEmitter {
  private state: PlaybackState = createInitialPlaybackState();
  private nativeSnapshot: NativeMediaSnapshot | null = null;
  private webSnapshot: WebApiPlaybackSnapshot | null = null;
  private devices: SpotifyDevice[] = [];
  private webPollTimer: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pausedPolling = false;
  private spotifySettings: SpotifySettings;
  private perfSettings: PerformanceSettings;

  constructor(
    private readonly winBridge: WindowsNativeBridge | null,
    private readonly linuxBridge: LinuxMprisBridge | null,
    private readonly webClient: SpotifyWebApiClient,
    initialSpotify: SpotifySettings,
    initialPerf: PerformanceSettings
  ) {
    super();
    this.spotifySettings = initialSpotify;
    this.perfSettings = initialPerf;

    if (this.winBridge) {
      this.winBridge.on('state', (snap: NativeMediaSnapshot) => {
        const prevTitle = this.nativeSnapshot?.title || '';
        this.nativeSnapshot = snap;
        this.recomputeMergedState();
        if (snap.title && snap.title !== prevTitle && this.webClient.isAuthenticated()) {
          setTimeout(() => void this.pollWebApiOnce(false), 300);
        }
      });
    }

    if (this.linuxBridge) {
      this.linuxBridge.on('state', (snap: NativeMediaSnapshot) => {
        const prevTitle = this.nativeSnapshot?.title || '';
        this.nativeSnapshot = snap;
        this.recomputeMergedState();
        if (snap.title && snap.title !== prevTitle && this.webClient.isAuthenticated()) {
          setTimeout(() => void this.pollWebApiOnce(false), 300);
        }
      });
    }
  }

  public start(): void {
    if (this.winBridge) this.winBridge.start();
    if (this.linuxBridge) this.linuxBridge.start();
    this.scheduleWebPolling();
    void this.pollWebApiOnce(true);
  }

  public updateSettings(spotify: SpotifySettings, perf: PerformanceSettings): void {
    this.spotifySettings = spotify;
    this.perfSettings = perf;
    this.scheduleWebPolling();
    this.recomputeMergedState();
  }

  public setWidgetHidden(hidden: boolean): void {
    if (this.pausedPolling === hidden) return;
    this.pausedPolling = hidden;
    this.scheduleWebPolling();
  }

  public getState(): PlaybackState {
    return this.state;
  }

  private hasTestMockOverride = false;

  public injectMockStateForTesting(partial: Partial<PlaybackState>): PlaybackState {
    this.hasTestMockOverride = true;
    this.state = {
      ...this.state,
      ...partial,
      lastUpdatedEpochMs: Date.now(),
    };
    this.emit('state', this.state);
    return this.state;
  }

  private scheduleWebPolling(): void {
    if (this.webPollTimer) {
      clearInterval(this.webPollTimer);
      this.webPollTimer = null;
    }

    if (this.spotifySettings.providerMode === 'native') return;
    if (!this.webClient.isAuthenticated()) return;

    const interval = this.pausedPolling
      ? Math.max(8000, this.perfSettings.webApiPollIntervalMs * 3)
      : this.perfSettings.webApiPollIntervalMs;

    this.webPollTimer = setInterval(() => {
      void this.pollWebApiOnce(false);
    }, interval);
  }

  public async pollWebApiOnce(includeDevices = false): Promise<void> {
    if (this.spotifySettings.providerMode === 'native' || !this.webClient.isAuthenticated()) {
      this.webSnapshot = null;
      this.recomputeMergedState();
      return;
    }

    try {
      const cid = this.spotifySettings.clientId || process.env.SPOTIFY_CLIENT_ID || '';
      const snap = await this.webClient.fetchPlaybackState(cid);
      this.webSnapshot = snap;
      if (includeDevices || this.devices.length === 0) {
        this.devices = await this.webClient.fetchDevices(cid);
      }
      this.state.lastError = null;
    } catch (err: any) {
      this.state.lastError = err?.message || 'Spotify Web API sync error';
      this.scheduleAutoReconnect();
    }
    this.recomputeMergedState();
  }

  private scheduleAutoReconnect(): void {
    if (!this.spotifySettings.autoReconnect || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.winBridge) this.winBridge.queryNow();
      if (this.linuxBridge) void this.linuxBridge.queryNow();
      void this.pollWebApiOnce(true);
    }, 4000);
  }

  private recomputeMergedState(): void {
    if (this.hasTestMockOverride && !this.nativeSnapshot && !this.webSnapshot) {
      this.emit('state', this.state);
      return;
    }
    const mode = this.spotifySettings.providerMode;
    const isWebAuth = this.webClient.isAuthenticated();
    const useNative = mode !== 'webapi';
    const useWeb = mode !== 'native' && isWebAuth;

    const nat = useNative ? this.nativeSnapshot : null;
    const web = useWeb ? this.webSnapshot : null;

    const isSpotifyRunning = Boolean(nat?.isSpotifyRunning) || Boolean(web);
    const hasNativeTrack = Boolean(nat?.hasSession && nat.title);
    const hasWebTrack = Boolean(web && web.title);

    let activeProvider: PlaybackState['activeProvider'] = 'none';
    if (hasNativeTrack && hasWebTrack) activeProvider = 'hybrid';
    else if (hasWebTrack) activeProvider = 'spotify-web-api';
    else if (hasNativeTrack || nat?.isSpotifyRunning)
      activeProvider = process.platform === 'win32' ? 'native-win' : 'native-linux';

    let connectionStatus: PlaybackState['connectionStatus'] = 'waiting_for_spotify';
    if (mode === 'webapi' && !isWebAuth) {
      connectionStatus = 'auth_required';
    } else if (hasNativeTrack || hasWebTrack || nat?.isSpotifyRunning) {
      connectionStatus = 'connected';
    } else if (this.reconnectTimer) {
      connectionStatus = 'reconnecting';
    } else {
      connectionStatus = 'waiting_for_spotify';
    }

    const title =
      (hasNativeTrack ? nat!.title : web?.title) ||
      (isSpotifyRunning ? 'Spotify Ready' : 'Waiting for Spotify');
    const artist =
      (hasNativeTrack ? nat!.artist : web?.artist) ||
      (isSpotifyRunning ? 'Play a song in Spotify' : 'Open Spotify to sync');
    const album = (hasNativeTrack ? nat!.album : web?.album) || '';

    // Prefer high-res Web API CDN cover art if same song, otherwise native stream thumbnail
    const sameTrack =
      hasNativeTrack &&
      hasWebTrack &&
      nat!.title.toLowerCase() === web!.title.toLowerCase();
    const artworkUrl = sameTrack
      ? web!.artworkUrl || nat!.artworkUrl
      : nat?.artworkUrl || web?.artworkUrl || null;

    const isPlaying = hasNativeTrack ? nat!.isPlaying : Boolean(web?.isPlaying);
    const durationMs =
      (nat?.durationMs && nat.durationMs > 0 ? nat.durationMs : web?.durationMs) ?? 0;
    const positionMs =
      (hasNativeTrack && nat!.durationMs > 0 ? nat!.positionMs : web?.positionMs ?? nat?.positionMs) ?? 0;

    const shuffle = useWeb && web ? web.shuffle : Boolean(nat?.shuffle);
    const repeat = useWeb && web ? web.repeat : (nat?.repeat ?? 'off');
    const volumePercent =
      nat && nat.isSpotifyRunning ? nat.volumePercent : (web?.volumePercent ?? 80);

    const prevRunning = this.state.isSpotifyRunning;

    const trustedWebMatches = !hasNativeTrack || sameTrack;
    this.state = {
      isConnected: connectionStatus === 'connected',
      isSpotifyRunning,
      connectionStatus,
      activeProvider,
      isWebApiAuthenticated: isWebAuth,
      hasLibraryScopes: this.webClient.hasLibraryScopes(),
      userProduct: this.webClient.getCachedUserProduct(),
      trackId: (trustedWebMatches && web?.trackId) || `${title}::${artist}`,
      trackUri: (trustedWebMatches && web?.trackUri) || undefined,
      artistId: (trustedWebMatches && web?.artistId) || undefined,
      title,
      artist,
      album,
      artworkUrl,
      isPlaying,
      positionMs,
      durationMs,
      lastUpdatedEpochMs: Date.now(),
      shuffle,
      repeat,
      volumePercent,
      supportsVolume: true,
      supportsShuffleRepeat: true,
      supportsSeek: durationMs > 0,
      supportsSpotifyConnect: isWebAuth,
      activeDevice: web?.activeDevice ?? null,
      devices: this.devices,
      lastError: this.state.lastError,
    };

    this.emit('state', this.state);
    if (prevRunning !== isSpotifyRunning) {
      this.emit('spotifyRunningChanged', isSpotifyRunning);
    }
  }

  public async executeCommand(cmd: SpotifyCommand): Promise<void> {
    const cid = this.spotifySettings.clientId || process.env.SPOTIFY_CLIENT_ID || '';
    const mode = this.spotifySettings.providerMode;
    const canUseWeb = mode !== 'native' && this.webClient.isAuthenticated();
    const canUseNative = mode !== 'webapi';

    if (cmd.type === 'reconnect') {
      if (this.winBridge) this.winBridge.queryNow();
      if (this.linuxBridge) await this.linuxBridge.queryNow();
      await this.pollWebApiOnce(true);
      return;
    }

    if (cmd.type === 'refreshDevices') {
      if (canUseWeb) {
        this.devices = await this.webClient.fetchDevices(cid);
        this.recomputeMergedState();
      }
      return;
    }

    if (cmd.type === 'transferDevice') {
      if (canUseWeb) {
        await this.webClient.transferDevice(cmd.deviceId, cid);
        setTimeout(() => void this.pollWebApiOnce(true), 450);
      }
      return;
    }

    // Optimistic UI feedback for continuous sliders & Web API remote lag;
    // for local native Play/Pause, let real OS GSMTC/MPRIS2 events drive isPlaying
    // so the turntable never spins without actual Spotify audio.
    const usingLocalNative = canUseNative && Boolean(this.nativeSnapshot?.isSpotifyRunning);
    if (!usingLocalNative) {
      if (cmd.type === 'togglePlayPause') {
        this.state = {
          ...this.state,
          isPlaying: !this.state.isPlaying,
          lastUpdatedEpochMs: Date.now(),
        };
        this.emit('state', this.state);
      } else if (cmd.type === 'play') {
        this.state = { ...this.state, isPlaying: true, lastUpdatedEpochMs: Date.now() };
        this.emit('state', this.state);
      } else if (cmd.type === 'pause') {
        this.state = { ...this.state, isPlaying: false, lastUpdatedEpochMs: Date.now() };
        this.emit('state', this.state);
      }
    }
    if (cmd.type === 'seek') {
      this.state = { ...this.state, positionMs: cmd.positionMs, lastUpdatedEpochMs: Date.now() };
      this.emit('state', this.state);
    } else if (cmd.type === 'setVolume') {
      this.state = { ...this.state, volumePercent: cmd.volumePercent };
      this.emit('state', this.state);
    } else if (cmd.type === 'setShuffle') {
      this.state = { ...this.state, shuffle: cmd.shuffle };
      this.emit('state', this.state);
    } else if (cmd.type === 'setRepeat') {
      this.state = { ...this.state, repeat: cmd.repeat };
      this.emit('state', this.state);
    }

    // If Spotify is completely closed and user presses Play, launch Spotify desktop client!
    if (
      !this.state.isSpotifyRunning &&
      !canUseWeb &&
      (cmd.type === 'play' || cmd.type === 'togglePlayPause')
    ) {
      await this.launchSpotifyDesktop();
      return;
    }

    // Prefer Native OS Media when local Spotify is running for zero-latency control
    if (canUseNative && this.nativeSnapshot?.isSpotifyRunning) {
      if (this.winBridge) this.winBridge.sendCommand(cmd);
      if (this.linuxBridge) await this.linuxBridge.sendCommand(cmd);

      // If Web API is also connected and user toggles Shuffle/Repeat when GSMTC lacks support, sync Web API too
      if (canUseWeb && (cmd.type === 'setShuffle' || cmd.type === 'setRepeat')) {
        if (cmd.type === 'setShuffle') await this.webClient.setShuffle(cmd.shuffle, cid);
        if (cmd.type === 'setRepeat') await this.webClient.setRepeat(cmd.repeat, cid);
      }
      return;
    }

    if (canUseWeb) {
      switch (cmd.type) {
        case 'play':
          await this.webClient.play(cid);
          break;
        case 'pause':
          await this.webClient.pause(cid);
          break;
        case 'togglePlayPause':
          if (!this.state.isPlaying) await this.webClient.pause(cid);
          else await this.webClient.play(cid);
          break;
        case 'next':
          await this.webClient.next(cid);
          break;
        case 'previous':
          await this.webClient.previous(cid);
          break;
        case 'seek':
          await this.webClient.seek(cmd.positionMs, cid);
          break;
        case 'setVolume':
          await this.webClient.setVolume(cmd.volumePercent, cid);
          break;
        case 'setShuffle':
          await this.webClient.setShuffle(cmd.shuffle, cid);
          break;
        case 'setRepeat':
          await this.webClient.setRepeat(cmd.repeat, cid);
          break;
      }
      setTimeout(() => void this.pollWebApiOnce(false), 320);
    }
  }

  public async launchSpotifyDesktop(): Promise<void> {
    try {
      if (process.platform === 'win32') {
        const appDataSpotify = path.join(process.env.APPDATA || '', 'Spotify', 'Spotify.exe');
        if (fs.existsSync(appDataSpotify)) {
          const child = spawn(appDataSpotify, [], { detached: true, stdio: 'ignore' });
          child.unref();
          return;
        }
        await shell.openExternal('spotify:');
      } else if (process.platform === 'linux') {
        const child = spawn('spotify', [], { detached: true, stdio: 'ignore' });
        child.on('error', () => {
          void shell.openExternal('spotify:');
        });
        child.unref();
      }
    } catch {
      // Ignore launch failure
    }
  }

  public dispose(): void {
    if (this.webPollTimer) clearInterval(this.webPollTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.winBridge) this.winBridge.dispose();
    if (this.linuxBridge) this.linuxBridge.dispose();
  }
}
