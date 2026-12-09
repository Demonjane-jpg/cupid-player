import { EventEmitter } from 'node:events';
import { SpotifyQueueState, SpotifyTrackItem } from '../../src/shared/types';

export interface SoloistStatus {
  enabled: boolean;
  connected: boolean;
  wsUrl: string;
  queueCount: number;
  lastError: string | null;
}

function mapSoloistTrack(raw: any): SpotifyTrackItem | null {
  if (!raw) return null;
  const uri = String(raw.uri || '');
  const id =
    String(raw.id || '') ||
    (uri.startsWith('spotify:track:') ? uri.slice('spotify:track:'.length) : '');
  const name = String(raw.name || raw.title || '');
  if (!name) return null;

  const artistsRaw = Array.isArray(raw.artists)
    ? raw.artists
    : typeof raw.artist === 'string'
      ? [{ id: '', name: raw.artist }]
      : [];
  const artists = artistsRaw.map((a: any) =>
    typeof a === 'string'
      ? { id: '', name: a }
      : { id: String(a?.id || ''), name: String(a?.name || '') }
  );

  const imgList = raw.album?.images ?? raw.images;
  const artworkUrl =
    (typeof raw.artworkUrl === 'string' && raw.artworkUrl) ||
    (typeof raw.image_url === 'string' && raw.image_url) ||
    (Array.isArray(imgList) && imgList[0]?.url ? String(imgList[0].url) : null);

  return {
    id: id || `${name}::${artists.map((a: any) => a.name).join(',')}`,
    uri: uri || (id ? `spotify:track:${id}` : ''),
    name,
    artists,
    albumId: String(raw.album?.id || ''),
    albumName: String(raw.album?.name || raw.album_name || ''),
    artworkUrl,
    durationMs: Number(raw.duration_ms ?? raw.durationMs ?? 0),
    explicit: Boolean(raw.explicit),
  };
}

/**
 * Parses a JSON frame from Spotify Soloist's local WebSocket API (`--ws ADDR:PORT`)
 * into normalized Cupid Player queue items (supporting up to 80 upcoming tracks!).
 */
export function parseSoloistQueuePayload(payload: unknown): SpotifyQueueState | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, any>;
  const queueArr =
    (Array.isArray(obj.queue) ? obj.queue : null) ??
    (Array.isArray(obj.tracks) ? obj.tracks : null) ??
    (Array.isArray(obj.data?.queue) ? obj.data.queue : null);

  const curRaw =
    obj.currently_playing ??
    obj.currentTrack ??
    obj.current ??
    obj.now ??
    obj.data?.currently_playing;
  const currentlyPlaying = mapSoloistTrack(curRaw);

  if (!queueArr && !currentlyPlaying) return null;

  const queue = (queueArr || [])
    .map(mapSoloistTrack)
    .filter((t: SpotifyTrackItem | null): t is SpotifyTrackItem => Boolean(t))
    .slice(0, 80);

  return { currentlyPlaying, queue };
}

/**
 * Optional local WebSocket connector for user-run Spotify Soloist (`ws://127.0.0.1:PORT`).
 * Disabled by default; never downloads or distributes Soloist binaries.
 */
export class SpotifySoloistClient extends EventEmitter {
  private enabled = false;
  private wsUrl = 'ws://127.0.0.1:8765';
  private socket: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private connected = false;
  private lastError: string | null = null;
  private latestQueue: SpotifyQueueState = { currentlyPlaying: null, queue: [] };

  public configure(enabled: boolean, wsUrl: string): void {
    const cleanUrl = (wsUrl || 'ws://127.0.0.1:8765').trim();
    const changed = this.enabled !== enabled || this.wsUrl !== cleanUrl;
    this.enabled = enabled;
    this.wsUrl = cleanUrl;
    if (!changed) return;

    this.disconnect();
    if (this.enabled) {
      this.connect();
    }
  }

  public getStatus(): SoloistStatus {
    return {
      enabled: this.enabled,
      connected: this.connected,
      wsUrl: this.wsUrl,
      queueCount: this.latestQueue.queue.length,
      lastError: this.lastError,
    };
  }

  public getQueue(): SpotifyQueueState | null {
    if (!this.enabled || !this.connected) return null;
    if (!this.latestQueue.currentlyPlaying && this.latestQueue.queue.length === 0) return null;
    return this.latestQueue;
  }

  public disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Ignore close errors
      }
      this.socket = null;
    }
    this.connected = false;
  }

  private connect(): void {
    if (!this.enabled) return;
    if (!this.wsUrl.startsWith('ws://127.0.0.1') && !this.wsUrl.startsWith('ws://localhost')) {
      this.lastError = 'Soloist WebSocket URL must point to localhost / 127.0.0.1.';
      return;
    }
    if (typeof WebSocket === 'undefined') {
      this.lastError = 'WebSocket runtime unavailable.';
      return;
    }

    try {
      const ws = new WebSocket(this.wsUrl);
      this.socket = ws;

      ws.addEventListener('open', () => {
        this.connected = true;
        this.lastError = null;
        try {
          ws.send(JSON.stringify({ type: 'queue' }));
        } catch {
          // Some Soloist builds push events automatically without needing a request frame
        }
        this.emit('status', this.getStatus());
      });

      ws.addEventListener('message', (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data));
          const q = parseSoloistQueuePayload(parsed);
          if (q) {
            this.latestQueue = q;
            this.emit('queue', q);
          }
        } catch {
          // Ignore non-JSON frames
        }
      });

      ws.addEventListener('error', () => {
        this.lastError = `Could not reach Spotify Soloist at ${this.wsUrl}`;
      });

      ws.addEventListener('close', () => {
        this.connected = false;
        this.socket = null;
        this.emit('status', this.getStatus());
        if (this.enabled && !this.reconnectTimer) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 8000);
        }
      });
    } catch (err: any) {
      this.lastError = err?.message || 'Failed to connect to Spotify Soloist.';
    }
  }
}
