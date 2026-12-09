import { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { RepeatMode, SpotifyCommand } from '../../src/shared/types';

export interface NativeMediaSnapshot {
  isSpotifyRunning: boolean;
  hasSession: boolean;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volumePercent: number;
}

export class WindowsNativeBridge extends EventEmitter {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private restartTimer: NodeJS.Timeout | null = null;
  private disposed = false;
  private helperPath: string;
  private cachedArtworkUrl: string | null = null;
  private pendingCommands: Record<string, unknown>[] = [];

  constructor(resourcesBaseDir: string) {
    super();
    this.helperPath = path.join(resourcesBaseDir, 'bin', 'win32', 'cupid-win-helper.exe');
  }

  public start(): void {
    if (process.platform !== 'win32' || this.disposed) return;
    if (this.proc) return;

    if (!fs.existsSync(this.helperPath)) {
      this.emit('error', new Error(`Windows helper binary not found at ${this.helperPath}`));
      return;
    }

    const child = spawn(this.helperPath, [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.proc = child;

    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const msg = JSON.parse(trimmed);
        if (msg.type === 'state') {
          let resolvedArt: string | null = this.cachedArtworkUrl;
          if (!msg.artworkUnchanged) {
            resolvedArt = typeof msg.artworkUrl === 'string' ? msg.artworkUrl : null;
            this.cachedArtworkUrl = resolvedArt;
          }
          const snapshot: NativeMediaSnapshot = {
            isSpotifyRunning: Boolean(msg.isSpotifyRunning),
            hasSession: Boolean(msg.hasSession),
            title: String(msg.title ?? ''),
            artist: String(msg.artist ?? ''),
            album: String(msg.album ?? ''),
            artworkUrl: resolvedArt,
            isPlaying: Boolean(msg.isPlaying),
            positionMs: Number(msg.positionMs ?? 0),
            durationMs: Number(msg.durationMs ?? 0),
            shuffle: Boolean(msg.shuffle),
            repeat:
              msg.repeat === 'track' || msg.repeat === 'context' ? msg.repeat : ('off' as RepeatMode),
            volumePercent: Number(msg.volumePercent ?? 80),
          };
          this.emit('state', snapshot);
        }
      } catch {
        // Ignore malformed stdout lines
      }
    });

    child.on('exit', () => {
      this.proc = null;
      if (!this.disposed) {
        this.restartTimer = setTimeout(() => this.start(), 2500);
      }
    });

    child.on('error', (err) => {
      this.emit('error', err);
    });

    // Flush any early window-strip commands queued before spawn completed
    if (this.pendingCommands.length > 0 && child.stdin.writable) {
      const queued = this.pendingCommands.splice(0, this.pendingCommands.length);
      for (const cmd of queued) {
        this.writeRaw(cmd);
      }
    }
  }

  public sendCommand(cmd: SpotifyCommand): void {
    this.writeRaw(cmd);
  }

  public queryNow(): void {
    this.writeRaw({ type: 'query' });
  }

  public setDesktopLayer(hwndBigInt: bigint, enabled: boolean): void {
    this.writeRaw({
      type: 'setDesktopLayer',
      hwnd: Number(hwndBigInt),
      enabled,
    });
  }

  public stripWindowFrame(hwndBigInt: bigint): void {
    this.writeRaw({
      type: 'stripFrame',
      hwnd: Number(hwndBigInt),
    });
  }

  private writeRaw(payload: Record<string, unknown>): void {
    if (!this.proc || !this.proc.stdin.writable) {
      if (this.pendingCommands.length < 32) {
        this.pendingCommands.push(payload);
      }
      return;
    }
    try {
      this.proc.stdin.write(JSON.stringify(payload) + '\n');
    } catch {
      // Ignore write failures during process restart
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.restartTimer) clearTimeout(this.restartTimer);
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }
}
