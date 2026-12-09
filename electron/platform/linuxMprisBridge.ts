import { ChildProcess, execFile, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { promisify } from 'node:util';
import { RepeatMode, SpotifyCommand } from '../../src/shared/types';
import { NativeMediaSnapshot } from './windowsNativeBridge';

const execFileAsync = promisify(execFile);

function normalizeSpotifyArtUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  // Linux Spotify MPRIS historically emits open.spotify.com/image/<id>; rewrite to CDN URL
  return trimmed.replace('https://open.spotify.com/image/', 'https://i.scdn.co/image/');
}

/**
 * Native Linux MPRIS2 bridge communicating over Session D-Bus via `gdbus`
 * (zero native C++ addon dependencies; works identically on X11 & Wayland across
 * KDE Plasma, GNOME, and Hyprland).
 */
export class LinuxMprisBridge extends EventEmitter {
  private monitorProc: ChildProcess | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private disposed = false;
  private lastTrackObjectPath = '/com/spotify/track/0';
  private debounceQueryTimer: NodeJS.Timeout | null = null;

  public start(): void {
    if (process.platform !== 'linux' || this.disposed) return;

    this.spawnGdbusMonitor();
    void this.queryNow();

    // Lightweight 3s sync for timeline drift & process presence detection
    this.pollTimer = setInterval(() => {
      void this.queryNow();
    }, 3000);
  }

  private spawnGdbusMonitor(): void {
    if (this.monitorProc || this.disposed) return;
    try {
      const proc = spawn(
        'gdbus',
        [
          'monitor',
          '--session',
          '--dest',
          'org.mpris.MediaPlayer2.spotify',
          '--object-path',
          '/org/mpris/MediaPlayer2',
        ],
        { stdio: ['ignore', 'pipe', 'ignore'] }
      );
      this.monitorProc = proc;

      proc.stdout?.on('data', () => {
        if (this.debounceQueryTimer) clearTimeout(this.debounceQueryTimer);
        this.debounceQueryTimer = setTimeout(() => {
          void this.queryNow();
        }, 65);
      });

      proc.on('exit', () => {
        this.monitorProc = null;
        if (!this.disposed) {
          setTimeout(() => this.spawnGdbusMonitor(), 4000);
        }
      });

      proc.on('error', () => {
        this.monitorProc = null;
      });
    } catch {
      // Fallback relies on lightweight gdbus/playerctl query interval
    }
  }

  public async queryNow(): Promise<void> {
    if (process.platform !== 'linux' || this.disposed) return;

    try {
      const { stdout } = await execFileAsync(
        'gdbus',
        [
          'call',
          '--session',
          '--dest',
          'org.mpris.MediaPlayer2.spotify',
          '--object-path',
          '/org/mpris/MediaPlayer2',
          '--method',
          'org.freedesktop.DBus.Properties.GetAll',
          'org.mpris.MediaPlayer2.Player',
        ],
        { timeout: 1800 }
      );

      const snapshot = this.parseGdbusProperties(stdout);
      this.emit('state', snapshot);
    } catch {
      // Spotify MPRIS bus name is not owned -> Spotify is closed
      const closedSnapshot: NativeMediaSnapshot = {
        isSpotifyRunning: false,
        hasSession: false,
        title: '',
        artist: '',
        album: '',
        artworkUrl: null,
        isPlaying: false,
        positionMs: 0,
        durationMs: 0,
        shuffle: false,
        repeat: 'off',
        volumePercent: 80,
      };
      this.emit('state', closedSnapshot);
    }
  }

  private parseGdbusProperties(raw: string): NativeMediaSnapshot {
    const extractString = (key: string): string => {
      const re = new RegExp(`'${key}':\\s*<(?:\\['([^']*)'|'([^']*)')`, 's');
      const m = re.exec(raw);
      return m ? (m[1] ?? m[2] ?? '') : '';
    };

    const statusMatch = /'PlaybackStatus':\s*<'([^']+)'>/.exec(raw);
    const isPlaying = statusMatch?.[1] === 'Playing';

    const shuffleMatch = /'Shuffle':\s*<(true|false)>/.exec(raw);
    const shuffle = shuffleMatch?.[1] === 'true';

    const loopMatch = /'LoopStatus':\s*<'([^']+)'>/.exec(raw);
    const repeat: RepeatMode =
      loopMatch?.[1] === 'Track'
        ? 'track'
        : loopMatch?.[1] === 'Playlist'
          ? 'context'
          : 'off';

    const volMatch = /'Volume':\s*<([0-9.]+)>/.exec(raw);
    const volumePercent = volMatch ? Math.round(Math.min(1, Math.max(0, Number(volMatch[1]))) * 100) : 80;

    const posMatch = /'Position':\s*<(?:int64\s+)?(\d+)>/.exec(raw);
    const positionMs = posMatch ? Math.floor(Number(posMatch[1]) / 1000) : 0;

    const lenMatch = /'mpris:length':\s*<(?:uint64\s+|int64\s+)?(\d+)>/.exec(raw);
    const durationMs = lenMatch ? Math.floor(Number(lenMatch[1]) / 1000) : 0;

    const trackIdMatch = /'mpris:trackid':\s*<(?:objectpath\s+)?'([^']+)'>/.exec(raw);
    if (trackIdMatch?.[1]) {
      this.lastTrackObjectPath = trackIdMatch[1];
    }

    const title = extractString('xesam:title');
    const artist = extractString('xesam:artist');
    const album = extractString('xesam:album');
    const artRaw = extractString('mpris:artUrl');

    return {
      isSpotifyRunning: true,
      hasSession: Boolean(title || isPlaying || durationMs > 0),
      title,
      artist,
      album,
      artworkUrl: normalizeSpotifyArtUrl(artRaw || null),
      isPlaying,
      positionMs,
      durationMs,
      shuffle,
      repeat,
      volumePercent,
    };
  }

  public async sendCommand(cmd: SpotifyCommand): Promise<void> {
    if (process.platform !== 'linux') return;
    try {
      switch (cmd.type) {
        case 'play':
          await this.callPlayerMethod('Play');
          break;
        case 'pause':
          await this.callPlayerMethod('Pause');
          break;
        case 'togglePlayPause':
          await this.callPlayerMethod('PlayPause');
          break;
        case 'next':
          await this.callPlayerMethod('Next');
          break;
        case 'previous':
          await this.callPlayerMethod('Previous');
          break;
        case 'seek': {
          const microSec = Math.max(0, Math.round(cmd.positionMs * 1000));
          await execFileAsync('gdbus', [
            'call',
            '--session',
            '--dest',
            'org.mpris.MediaPlayer2.spotify',
            '--object-path',
            '/org/mpris/MediaPlayer2',
            '--method',
            'org.mpris.MediaPlayer2.Player.SetPosition',
            this.lastTrackObjectPath,
            String(microSec),
          ]);
          break;
        }
        case 'setVolume': {
          const v = Math.min(1, Math.max(0, cmd.volumePercent / 100)).toFixed(3);
          await this.setPlayerProperty('Volume', `<double ${v}>`);
          break;
        }
        case 'setShuffle':
          await this.setPlayerProperty('Shuffle', `<${cmd.shuffle ? 'true' : 'false'}>`);
          break;
        case 'setRepeat': {
          const val =
            cmd.repeat === 'track' ? 'Track' : cmd.repeat === 'context' ? 'Playlist' : 'None';
          await this.setPlayerProperty('LoopStatus', `<'${val}'>`);
          break;
        }
      }
      setTimeout(() => void this.queryNow(), 90);
    } catch {
      // Ignore transient D-Bus errors
    }
  }

  private async callPlayerMethod(method: string): Promise<void> {
    await execFileAsync('gdbus', [
      'call',
      '--session',
      '--dest',
      'org.mpris.MediaPlayer2.spotify',
      '--object-path',
      '/org/mpris/MediaPlayer2',
      '--method',
      `org.mpris.MediaPlayer2.Player.${method}`,
    ]);
  }

  private async setPlayerProperty(prop: string, gvariantValue: string): Promise<void> {
    await execFileAsync('gdbus', [
      'call',
      '--session',
      '--dest',
      'org.mpris.MediaPlayer2.spotify',
      '--object-path',
      '/org/mpris/MediaPlayer2',
      '--method',
      'org.freedesktop.DBus.Properties.Set',
      'org.mpris.MediaPlayer2.Player',
      prop,
      gvariantValue,
    ]);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.debounceQueryTimer) clearTimeout(this.debounceQueryTimer);
    if (this.monitorProc) {
      this.monitorProc.kill();
      this.monitorProc = null;
    }
  }
}
