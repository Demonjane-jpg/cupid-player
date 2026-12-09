import { shell } from 'electron';
import crypto from 'node:crypto';
import http from 'node:http';
import { URL } from 'node:url';
import {
  LibraryPlayPayload,
  RepeatMode,
  SpotifyAlbumDetail,
  SpotifyAlbumSummary,
  SpotifyArtistDetail,
  SpotifyArtistSummary,
  SpotifyDevice,
  SpotifyHomeFeed,
  SpotifyPlaylistDetail,
  SpotifyPlaylistSummary,
  SpotifyQueueState,
  SpotifySearchResults,
  SpotifyTrackItem,
  SpotifyUserProfile,
} from '../../src/shared/types';
import { CredentialVault, StoredSpotifyTokens } from '../storage/credentialVault';

export interface WebApiPlaybackSnapshot {
  isPlaying: boolean;
  trackId: string;
  trackUri: string;
  artistId: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string | null;
  positionMs: number;
  durationMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volumePercent: number;
  activeDevice: SpotifyDevice | null;
}

export const REQUIRED_LIBRARY_SCOPES = [
  'user-read-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-library-read',
  'user-library-modify',
  'user-follow-read',
  'user-follow-modify',
  'user-read-recently-played',
  'user-top-read',
];

const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  ...REQUIRED_LIBRARY_SCOPES,
].join(' ');

function base64UrlEncode(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pickBestImage(images: any): string | null {
  if (!Array.isArray(images) || images.length === 0) return null;
  return String(images[0]?.url || '') || null;
}

function mapTrack(raw: any): SpotifyTrackItem | null {
  if (!raw || !raw.id) return null;
  const artists = Array.isArray(raw.artists)
    ? raw.artists.map((a: any) => ({ id: String(a?.id || ''), name: String(a?.name || '') }))
    : [];
  return {
    id: String(raw.id),
    uri: String(raw.uri || `spotify:track:${raw.id}`),
    name: String(raw.name || 'Untitled'),
    artists,
    albumId: String(raw.album?.id || ''),
    albumName: String(raw.album?.name || ''),
    artworkUrl: pickBestImage(raw.album?.images ?? raw.images),
    durationMs: Number(raw.duration_ms ?? 0),
    explicit: Boolean(raw.explicit),
  };
}

function mapPlaylistSummary(raw: any): SpotifyPlaylistSummary | null {
  if (!raw || !raw.id) return null;
  // Spotify Web API Feb 2026 renamed playlist.tracks -> playlist.items! Support both seamlessly.
  const container = raw.items ?? raw.tracks;
  const rawTotal =
    typeof container?.total === 'number'
      ? container.total
      : Array.isArray(container?.items)
        ? container.items.length
        : 0;
  return {
    id: String(raw.id),
    uri: String(raw.uri || `spotify:playlist:${raw.id}`),
    name: String(raw.name || 'Untitled Playlist'),
    description: String(raw.description || ''),
    ownerName: String(raw.owner?.display_name || raw.owner?.id || 'Spotify'),
    ownerId: String(raw.owner?.id || ''),
    artworkUrl: pickBestImage(raw.images),
    trackCount: Number(rawTotal) || 0,
    isPublic: Boolean(raw.public),
    collaborative: Boolean(raw.collaborative),
  };
}

function mapAlbumSummary(raw: any): SpotifyAlbumSummary | null {
  if (!raw || !raw.id) return null;
  const firstArtist = Array.isArray(raw.artists) && raw.artists[0] ? raw.artists[0] : null;
  return {
    id: String(raw.id),
    uri: String(raw.uri || `spotify:album:${raw.id}`),
    name: String(raw.name || 'Untitled Album'),
    artistName: Array.isArray(raw.artists)
      ? raw.artists.map((a: any) => a?.name).filter(Boolean).join(', ')
      : '',
    artistId: String(firstArtist?.id || ''),
    artworkUrl: pickBestImage(raw.images),
    releaseDate: String(raw.release_date || ''),
    totalTracks: Number(raw.total_tracks ?? 0),
  };
}

function mapArtistSummary(raw: any): SpotifyArtistSummary | null {
  if (!raw || !raw.id) return null;
  return {
    id: String(raw.id),
    uri: String(raw.uri || `spotify:artist:${raw.id}`),
    name: String(raw.name || 'Artist'),
    artworkUrl: pickBestImage(raw.images),
    followers: Number(raw.followers?.total ?? 0),
    genres: Array.isArray(raw.genres) ? raw.genres.slice(0, 4).map(String) : [],
  };
}

export class SpotifyWebApiClient {
  private tokens: StoredSpotifyTokens | null;
  private authServer: http.Server | null = null;
  private rateLimitedUntilEpochMs = 0;
  private refreshPromise: Promise<string | null> | null = null;
  private cachedProfile: { data: SpotifyUserProfile; fetchedAt: number } | null = null;

  constructor(private readonly vault: CredentialVault) {
    this.tokens = this.vault.loadTokens();
  }

  public isAuthenticated(): boolean {
    return Boolean(this.tokens?.refreshToken);
  }

  public hasLibraryScopes(): boolean {
    if (!this.isAuthenticated()) return false;
    const scopes = this.tokens?.grantedScopes ?? [];
    return (
      scopes.includes('playlist-read-private') &&
      scopes.includes('user-library-read')
    );
  }

  public getCachedUserProduct(): 'premium' | 'free' | 'unknown' {
    return this.cachedProfile?.data.product ?? 'unknown';
  }

  public getRedirectUri(port: number): string {
    return `http://127.0.0.1:${port}/callback`;
  }

  public disconnect(): void {
    this.tokens = null;
    this.cachedProfile = null;
    this.vault.clearTokens();
    if (this.authServer) {
      this.authServer.close();
      this.authServer = null;
    }
  }

  public async authenticateWithPkce(clientId: string, port: number): Promise<void> {
    const cleanClientId = clientId.trim();
    if (!cleanClientId) {
      throw new Error('Please enter your Spotify Developer Client ID first.');
    }

    if (this.authServer) {
      this.authServer.close();
      this.authServer = null;
    }

    const codeVerifier = base64UrlEncode(crypto.randomBytes(48));
    const codeChallenge = base64UrlEncode(
      crypto.createHash('sha256').update(codeVerifier).digest()
    );
    const expectedState = base64UrlEncode(crypto.randomBytes(16));
    const redirectUri = this.getRedirectUri(port);

    const authCodePromise = new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => {
        server.close();
        this.authServer = null;
        reject(new Error('Spotify login timed out after 3 minutes.'));
      }, 180_000);

      const server = http.createServer((req, res) => {
        try {
          const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
          if (reqUrl.pathname !== '/callback') {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }

          const err = reqUrl.searchParams.get('error');
          const code = reqUrl.searchParams.get('code');
          const state = reqUrl.searchParams.get('state');

          const renderHtml = (heading: string, msg: string) => `<!doctype html>
<html><head><meta charset="utf-8"><title>Cupid Player</title>
<style>
  body { background:#2B254C; color:#5F3441; font-family:monospace; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; }
  .card { background:#F6D7CF; border:3px solid #6B3B48; border-radius:16px; padding:28px 36px; text-align:center; box-shadow:0 10px 30px rgba(0,0,0,0.35); max-width:380px; }
  h2 { margin:0 0 10px; color:#5F3441; }
  p { margin:0; color:#8C5863; line-height:1.5; }
</style></head>
<body><div class="card"><h2>♥ ${heading}</h2><p>${msg}</p></div></body></html>`;

          if (err) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(renderHtml('Authorization Cancelled', `Spotify returned: ${err}`));
            clearTimeout(timeout);
            server.close();
            this.authServer = null;
            reject(new Error(`Spotify authorization denied: ${err}`));
            return;
          }

          if (!code || state !== expectedState) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(renderHtml('Invalid Callback', 'Security state mismatch. Please try again.'));
            clearTimeout(timeout);
            server.close();
            this.authServer = null;
            reject(new Error('OAuth state verification failed.'));
            return;
          }

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(
            renderHtml(
              'Cupid Player Connected!',
              'Spotify Music Library & Spotify Connect are now active. You may close this tab.'
            )
          );
          clearTimeout(timeout);
          server.close();
          this.authServer = null;
          resolve(code);
        } catch (e) {
          clearTimeout(timeout);
          server.close();
          this.authServer = null;
          reject(e);
        }
      });

      server.on('error', (err) => {
        clearTimeout(timeout);
        this.authServer = null;
        reject(new Error(`Could not start local callback server on port ${port}: ${err.message}`));
      });

      server.listen(port, '127.0.0.1');
      this.authServer = server;
    });

    const authorizeUrl = new URL('https://accounts.spotify.com/authorize');
    authorizeUrl.searchParams.set('client_id', cleanClientId);
    authorizeUrl.searchParams.set('response_type', 'code');
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('code_challenge_method', 'S256');
    authorizeUrl.searchParams.set('code_challenge', codeChallenge);
    authorizeUrl.searchParams.set('state', expectedState);
    authorizeUrl.searchParams.set('scope', SPOTIFY_SCOPES);

    // Open Spotify's official OAuth approval page in the user's real default browser
    // (Chrome/Edge/Firefox) so existing Spotify & Google Sign-In sessions work natively
    // without embedded-webview OAuth rejections!
    await shell.openExternal(authorizeUrl.toString());

    const code = await authCodePromise;

    const body = new URLSearchParams({
      client_id: cleanClientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    });

    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!tokenRes.ok) {
      const detail = await tokenRes.text();
      throw new Error(`Token exchange failed (${tokenRes.status}): ${detail}`);
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
      scope?: string;
    };

    const grantedScopes = (tokenData.scope || SPOTIFY_SCOPES).split(/\s+/).filter(Boolean);

    this.tokens = {
      clientId: cleanClientId,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresAtEpochMs: Date.now() + Math.max(60, tokenData.expires_in - 60) * 1000,
      grantedScopes,
    };
    this.cachedProfile = null;
    this.vault.saveTokens(this.tokens);
    await this.getCurrentUserProfile(cleanClientId).catch(() => null);
  }

  private async ensureAccessToken(overrideClientId?: string): Promise<string | null> {
    if (!this.tokens) return null;
    if (Date.now() < this.tokens.expiresAtEpochMs && this.tokens.accessToken) {
      return this.tokens.accessToken;
    }

    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        if (!this.tokens) return null;
        const cid = (overrideClientId || this.tokens.clientId).trim();
        if (!cid) return null;

        const body = new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: this.tokens.refreshToken,
          client_id: cid,
        });

        const res = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        if (!res.ok) {
          if (res.status === 400 || res.status === 401) {
            this.disconnect();
          }
          return null;
        }

        const data = (await res.json()) as {
          access_token: string;
          refresh_token?: string;
          expires_in: number;
          scope?: string;
        };

        this.tokens = {
          clientId: cid,
          accessToken: data.access_token,
          refreshToken: data.refresh_token || this.tokens.refreshToken,
          expiresAtEpochMs: Date.now() + Math.max(60, data.expires_in - 60) * 1000,
          grantedScopes: data.scope
            ? data.scope.split(/\s+/).filter(Boolean)
            : this.tokens.grantedScopes,
        };
        this.vault.saveTokens(this.tokens);
        return this.tokens.accessToken;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request(
    endpoint: string,
    init: RequestInit = {},
    clientId?: string
  ): Promise<Response | null> {
    if (Date.now() < this.rateLimitedUntilEpochMs) {
      return null;
    }

    const token = await this.ensureAccessToken(clientId);
    if (!token) return null;

    const res = await fetch(`https://api.spotify.com/v1${endpoint}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.headers || {}),
      },
    });

    if (res.status === 429) {
      const retrySec = Number(res.headers.get('Retry-After') || '3');
      this.rateLimitedUntilEpochMs = Date.now() + Math.max(1, retrySec) * 1000;
      return null;
    }

    if (res.status === 401 && this.tokens) {
      this.tokens.expiresAtEpochMs = 0;
      const retryToken = await this.ensureAccessToken(clientId);
      if (!retryToken) return null;
      return fetch(`https://api.spotify.com/v1${endpoint}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${retryToken}`,
          ...(init.headers || {}),
        },
      });
    }

    return res;
  }

  private async parseErrorReason(res: Response | null, fallback: string): Promise<string> {
    if (!res) return fallback;
    if (res.status === 403) {
      const txt = await res.text().catch(() => '');
      if (txt.includes('PREMIUM_REQUIRED')) {
        return 'Spotify requires a Premium account for remote playback commands via Web API.';
      }
      if (txt.includes('scope') || txt.includes('Insufficient')) {
        return 'Additional Spotify library permissions are required. Click Reconnect Spotify in Settings.';
      }
      return 'Spotify denied this action (403).';
    }
    if (res.status === 404) {
      return 'No active Spotify playback device found. Open Spotify and start playback on a device first.';
    }
    if (res.status === 429) {
      return 'Spotify rate limit reached. Retrying shortly...';
    }
    return `${fallback} (HTTP ${res.status})`;
  }

  // ============================================================================
  // PLAYBACK & SPOTIFY CONNECT
  // ============================================================================

  public async fetchPlaybackState(clientId?: string): Promise<WebApiPlaybackSnapshot | null> {
    const res = await this.request('/me/player?additional_types=track,episode', {}, clientId);
    if (!res || res.status === 204 || !res.ok) return null;

    const data = (await res.json()) as Record<string, any>;
    const item = data.item;
    const device = data.device
      ? ({
          id: String(data.device.id || ''),
          name: String(data.device.name || 'Spotify Device'),
          type: String(data.device.type || 'Computer'),
          isActive: Boolean(data.device.is_active),
          volumePercent:
            typeof data.device.volume_percent === 'number' ? data.device.volume_percent : null,
        } satisfies SpotifyDevice)
      : null;

    const artists = Array.isArray(item?.artists)
      ? item.artists.map((a: any) => a.name).join(', ')
      : item?.show?.name || '';
    const firstArtistId = Array.isArray(item?.artists) && item.artists[0]?.id
      ? String(item.artists[0].id)
      : '';
    const images = item?.album?.images ?? item?.images ?? [];
    const artworkUrl = Array.isArray(images) && images.length > 0 ? String(images[0].url) : null;

    const repeatRaw = String(data.repeat_state || 'off');
    const repeat: RepeatMode =
      repeatRaw === 'track' ? 'track' : repeatRaw === 'context' ? 'context' : 'off';

    return {
      isPlaying: Boolean(data.is_playing),
      trackId: String(item?.id || ''),
      trackUri: String(item?.uri || ''),
      artistId: firstArtistId,
      title: String(item?.name || ''),
      artist: String(artists || ''),
      album: String(item?.album?.name || ''),
      artworkUrl,
      positionMs: Number(data.progress_ms ?? 0),
      durationMs: Number(item?.duration_ms ?? 0),
      shuffle: Boolean(data.shuffle_state),
      repeat,
      volumePercent: device?.volumePercent ?? 80,
      activeDevice: device,
    };
  }

  public async fetchDevices(clientId?: string): Promise<SpotifyDevice[]> {
    const res = await this.request('/me/player/devices', {}, clientId);
    if (!res || !res.ok) return [];
    const data = (await res.json()) as { devices?: any[] };
    if (!Array.isArray(data.devices)) return [];
    return data.devices
      .filter((d) => d && d.id)
      .map((d) => ({
        id: String(d.id),
        name: String(d.name || 'Device'),
        type: String(d.type || 'Speaker'),
        isActive: Boolean(d.is_active),
        volumePercent: typeof d.volume_percent === 'number' ? d.volume_percent : null,
      }));
  }

  public async play(clientId?: string): Promise<boolean> {
    const res = await this.request('/me/player/play', { method: 'PUT' }, clientId);
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async playContextOrTrack(
    payload: LibraryPlayPayload,
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const body: Record<string, unknown> = {};
    if (payload.contextUri) {
      body.context_uri = payload.contextUri;
      if (payload.offsetUri) {
        body.offset = { uri: payload.offsetUri };
      } else if (typeof payload.offsetPosition === 'number') {
        body.offset = { position: payload.offsetPosition };
      }
    } else if (payload.uris && payload.uris.length > 0) {
      body.uris = payload.uris;
    }
    if (typeof payload.positionMs === 'number') {
      body.position_ms = Math.max(0, Math.round(payload.positionMs));
    }

    const res = await this.request(
      '/me/player/play',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      clientId
    );
    if (res && (res.ok || res.status === 204)) return { ok: true };
    return { ok: false, error: await this.parseErrorReason(res, 'Could not start playback') };
  }

  public async pause(clientId?: string): Promise<boolean> {
    const res = await this.request('/me/player/pause', { method: 'PUT' }, clientId);
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async next(clientId?: string): Promise<boolean> {
    const res = await this.request('/me/player/next', { method: 'POST' }, clientId);
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async previous(clientId?: string): Promise<boolean> {
    const res = await this.request('/me/player/previous', { method: 'POST' }, clientId);
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async seek(positionMs: number, clientId?: string): Promise<boolean> {
    const pos = Math.max(0, Math.round(positionMs));
    const res = await this.request(
      `/me/player/seek?position_ms=${pos}`,
      { method: 'PUT' },
      clientId
    );
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async setVolume(volumePercent: number, clientId?: string): Promise<boolean> {
    const vol = Math.min(100, Math.max(0, Math.round(volumePercent)));
    const res = await this.request(
      `/me/player/volume?volume_percent=${vol}`,
      { method: 'PUT' },
      clientId
    );
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async setShuffle(shuffle: boolean, clientId?: string): Promise<boolean> {
    const res = await this.request(
      `/me/player/shuffle?state=${shuffle ? 'true' : 'false'}`,
      { method: 'PUT' },
      clientId
    );
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async setRepeat(repeat: RepeatMode, clientId?: string): Promise<boolean> {
    const res = await this.request(
      `/me/player/repeat?state=${repeat}`,
      { method: 'PUT' },
      clientId
    );
    return Boolean(res && (res.ok || res.status === 204));
  }

  public async transferDevice(deviceId: string, clientId?: string): Promise<boolean> {
    const res = await this.request(
      '/me/player',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_ids: [deviceId], play: true }),
      },
      clientId
    );
    return Boolean(res && (res.ok || res.status === 204));
  }

  // ============================================================================
  // REAL SPOTIFY LIBRARY, SEARCH, QUEUE & PLAYLIST CRUD
  // ============================================================================

  public async getCurrentUserProfile(clientId?: string): Promise<SpotifyUserProfile | null> {
    if (this.cachedProfile && Date.now() - this.cachedProfile.fetchedAt < 300_000) {
      return this.cachedProfile.data;
    }
    const res = await this.request('/me', {}, clientId);
    if (!res || !res.ok) return null;
    const d = (await res.json()) as any;
    const profile: SpotifyUserProfile = {
      id: String(d.id || ''),
      displayName: String(d.display_name || d.id || 'Spotify User'),
      avatarUrl: pickBestImage(d.images),
      product: d.product === 'premium' ? 'premium' : d.product === 'free' ? 'free' : 'unknown',
    };
    this.cachedProfile = { data: profile, fetchedAt: Date.now() };
    return profile;
  }

  public async getUserPlaylists(clientId?: string): Promise<{
    data?: SpotifyPlaylistSummary[];
    error?: string;
  }> {
    const all: SpotifyPlaylistSummary[] = [];
    const seenIds = new Set<string>();
    let nextPath: string | null = '/me/playlists?limit=50';
    let pages = 0;

    // Paginate up to 500 playlists and deduplicate strictly by playlist ID!
    while (nextPath && pages < 10) {
      const res = await this.request(nextPath, {}, clientId);
      if (!res || !res.ok) {
        if (all.length > 0) break;
        return { error: await this.parseErrorReason(res, 'Could not load playlists') };
      }
      const json = (await res.json()) as { items?: any[]; next?: string | null };
      const batch = (json.items || [])
        .map(mapPlaylistSummary)
        .filter((x): x is SpotifyPlaylistSummary => Boolean(x));
      for (const pl of batch) {
        if (!seenIds.has(pl.id)) {
          seenIds.add(pl.id);
          all.push(pl);
        }
      }
      if (json.next && json.next.startsWith('https://api.spotify.com/v1')) {
        const candidateNext = json.next.slice('https://api.spotify.com/v1'.length);
        if (candidateNext === nextPath) break;
        nextPath = candidateNext;
      } else {
        nextPath = null;
      }
      pages += 1;
    }

    return { data: all };
  }

  public async getPlaylistDetail(
    playlistId: string,
    clientId?: string
  ): Promise<{ data?: SpotifyPlaylistDetail; error?: string }> {
    const enc = encodeURIComponent(playlistId);
    const res = await this.request(`/playlists/${enc}`, {}, clientId);
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Could not load playlist') };
    }
    const raw = (await res.json()) as any;
    const summary = mapPlaylistSummary(raw);
    if (!summary) return { error: 'Playlist not found.' };

    // Spotify Web API Feb 2026 renamed playlist.tracks -> playlist.items and entry.track -> entry.item!
    const container = raw.items ?? raw.tracks;
    let rawEntries: any[] = Array.isArray(container?.items) ? [...container.items] : [];
    let nextUrl: string | null = typeof container?.next === 'string' ? container.next : null;
    let isRestrictedByApi = false;

    // If playlist detail didn't embed items, try fetching /items (2026) then /tracks (legacy) explicitly
    if (rawEntries.length === 0) {
      let itemsRes = await this.request(`/playlists/${enc}/items?limit=100`, {}, clientId);
      if (!itemsRes || itemsRes.status === 404) {
        itemsRes = await this.request(`/playlists/${enc}/tracks?limit=100`, {}, clientId);
      }
      if (itemsRes && itemsRes.ok) {
        const ij = (await itemsRes.json()) as { items?: any[]; next?: string | null; total?: number };
        rawEntries = Array.isArray(ij.items) ? ij.items : [];
        nextUrl = typeof ij.next === 'string' ? ij.next : null;
        if (typeof ij.total === 'number' && ij.total > summary.trackCount) {
          summary.trackCount = ij.total;
        }
      } else if (itemsRes && itemsRes.status === 403 && !container) {
        isRestrictedByApi = true;
      }
    }

    // Paginate up to 300 tracks so large playlists show accurate counts and total duration!
    let extraPages = 0;
    while (nextUrl && extraPages < 2 && nextUrl.startsWith('https://api.spotify.com/v1')) {
      const pagePath = nextUrl.slice('https://api.spotify.com/v1'.length);
      const pageRes = await this.request(pagePath, {}, clientId);
      if (!pageRes || !pageRes.ok) break;
      const pj = (await pageRes.json()) as { items?: any[]; next?: string | null };
      if (Array.isArray(pj.items)) rawEntries.push(...pj.items);
      nextUrl = typeof pj.next === 'string' ? pj.next : null;
      extraPages += 1;
    }

    const tracks = rawEntries
      .map((entry: any) => mapTrack(entry?.item ?? entry?.track ?? (entry?.id ? entry : null)))
      .filter((t: SpotifyTrackItem | null): t is SpotifyTrackItem => Boolean(t));

    // Enrich with saved/liked status in batches
    await this.enrichLikedFlags(tracks, clientId);

    const totalDurationMs = tracks.reduce((acc: number, t: SpotifyTrackItem) => acc + t.durationMs, 0);
    const resolvedTrackCount = Math.max(summary.trackCount, tracks.length);
    const profile = await this.getCurrentUserProfile(clientId);
    const isNonOwned = Boolean(profile?.id && summary.ownerId && summary.ownerId !== profile.id && !summary.collaborative);
    const restricted = tracks.length === 0 && (isRestrictedByApi || isNonOwned || !container);
    return {
      data: {
        ...summary,
        trackCount: resolvedTrackCount,
        tracks,
        totalDurationMs,
        isRestrictedByApi: restricted,
      },
    };
  }

  public async getLikedSongs(clientId?: string): Promise<{
    data?: SpotifyTrackItem[];
    total?: number;
    error?: string;
  }> {
    const all: SpotifyTrackItem[] = [];
    let total = 0;
    let nextPath: string | null = '/me/tracks?limit=50';
    let pages = 0;

    while (nextPath && pages < 3) {
      const res = await this.request(nextPath, {}, clientId);
      if (!res || !res.ok) {
        if (all.length > 0) break;
        return { error: await this.parseErrorReason(res, 'Could not load Liked Songs') };
      }
      const json = (await res.json()) as { items?: any[]; total?: number; next?: string | null };
      if (pages === 0 && typeof json.total === 'number') {
        total = json.total;
      }
      const batch = (json.items || [])
        .map((item) => {
          const t = mapTrack(item?.track ?? item?.item);
          if (t) t.isLiked = true;
          return t;
        })
        .filter((t): t is SpotifyTrackItem => Boolean(t));
      all.push(...batch);
      if (json.next && json.next.startsWith('https://api.spotify.com/v1')) {
        nextPath = json.next.slice('https://api.spotify.com/v1'.length);
      } else {
        nextPath = null;
      }
      pages += 1;
    }

    return { data: all, total: Math.max(total, all.length) };
  }

  public async getSavedAlbums(clientId?: string): Promise<{
    data?: SpotifyAlbumSummary[];
    error?: string;
  }> {
    const res = await this.request('/me/albums?limit=50', {}, clientId);
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Could not load saved albums') };
    }
    const json = (await res.json()) as { items?: any[] };
    const albums = (json.items || [])
      .map((i) => mapAlbumSummary(i?.album))
      .filter((a): a is SpotifyAlbumSummary => Boolean(a));
    return { data: albums };
  }

  public async getAlbumDetail(
    albumId: string,
    clientId?: string
  ): Promise<{ data?: SpotifyAlbumDetail; error?: string }> {
    const res = await this.request(`/albums/${encodeURIComponent(albumId)}`, {}, clientId);
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Could not load album') };
    }
    const raw = (await res.json()) as any;
    const summary = mapAlbumSummary(raw);
    if (!summary) return { error: 'Album not found.' };

    const tracks = (raw.tracks?.items || [])
      .map((t: any) =>
        mapTrack({
          ...t,
          album: { id: summary.id, name: summary.name, images: raw.images },
        })
      )
      .filter((t: SpotifyTrackItem | null): t is SpotifyTrackItem => Boolean(t));

    await this.enrichLikedFlags(tracks, clientId);
    return { data: { ...summary, tracks } };
  }

  public async getFollowedArtists(clientId?: string): Promise<{
    data?: SpotifyArtistSummary[];
    error?: string;
  }> {
    const res = await this.request('/me/following?type=artist&limit=50', {}, clientId);
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Could not load followed artists') };
    }
    const json = (await res.json()) as { artists?: { items?: any[] } };
    const artists = (json.artists?.items || [])
      .map(mapArtistSummary)
      .filter((a): a is SpotifyArtistSummary => Boolean(a));
    return { data: artists };
  }

  public async getArtistDetail(
    artistId: string,
    clientId?: string
  ): Promise<{ data?: SpotifyArtistDetail; error?: string }> {
    const enc = encodeURIComponent(artistId);
    const [artistRes, topRes, albumsRes] = await Promise.all([
      this.request(`/artists/${enc}`, {}, clientId),
      this.request(`/artists/${enc}/top-tracks`, {}, clientId),
      this.request(`/artists/${enc}/albums?include_groups=album,single&limit=20`, {}, clientId),
    ]);

    if (!artistRes || !artistRes.ok) {
      return { error: await this.parseErrorReason(artistRes, 'Could not load artist') };
    }
    const artistSummary = mapArtistSummary(await artistRes.json());
    if (!artistSummary) return { error: 'Artist not found.' };

    const topJson = topRes && topRes.ok ? ((await topRes.json()) as { tracks?: any[] }) : {};
    const topTracks = (topJson.tracks || [])
      .map(mapTrack)
      .filter((t): t is SpotifyTrackItem => Boolean(t));
    await this.enrichLikedFlags(topTracks, clientId);

    const albJson = albumsRes && albumsRes.ok ? ((await albumsRes.json()) as { items?: any[] }) : {};
    const albums = (albJson.items || [])
      .map(mapAlbumSummary)
      .filter((a): a is SpotifyAlbumSummary => Boolean(a));

    return { data: { ...artistSummary, topTracks, albums } };
  }

  public async getHomeFeed(clientId?: string): Promise<{
    data?: SpotifyHomeFeed;
    error?: string;
  }> {
    if (!this.isAuthenticated()) {
      return { error: 'Not authenticated with Spotify Web API.' };
    }
    const [
      profile,
      playlistsRes,
      albumsRes,
      recentRes,
      topRes,
      topArtistsRes,
      followedArtistsRes,
      likedMetaRes,
    ] = await Promise.all([
      this.getCurrentUserProfile(clientId),
      this.getUserPlaylists(clientId),
      this.getSavedAlbums(clientId),
      this.request('/me/player/recently-played?limit=50', {}, clientId),
      this.request('/me/top/tracks?limit=15&time_range=short_term', {}, clientId),
      this.request('/me/top/artists?limit=12&time_range=short_term', {}, clientId),
      this.getFollowedArtists(clientId),
      this.request('/me/tracks?limit=1', {}, clientId),
    ]);

    let likedSongsTotal: number | undefined;
    if (likedMetaRes && likedMetaRes.ok) {
      const lj = (await likedMetaRes.json()) as { total?: number };
      if (typeof lj.total === 'number') likedSongsTotal = lj.total;
    }

    const recentTracks: SpotifyTrackItem[] = [];
    const recentPlaylistIds: string[] = [];
    const recentAlbums: SpotifyAlbumSummary[] = [];
    const seenRecentPlaylistIds = new Set<string>();
    const seenRecentAlbumIds = new Set<string>();

    if (recentRes && recentRes.ok) {
      const rj = (await recentRes.json()) as { items?: any[] };
      const seenTracks = new Set<string>();
      for (const item of rj.items || []) {
        // Capture REAL most recently played playlist contexts in exact played_at order!
        const ctxUri = typeof item?.context?.uri === 'string' ? item.context.uri : '';
        if (item?.context?.type === 'playlist' && ctxUri.startsWith('spotify:playlist:')) {
          const plId = ctxUri.slice('spotify:playlist:'.length);
          if (plId && !seenRecentPlaylistIds.has(plId)) {
            seenRecentPlaylistIds.add(plId);
            recentPlaylistIds.push(plId);
          }
        }

        // Capture REAL most recently played albums in exact played_at order!
        const rawAlb = item?.track?.album;
        if (rawAlb?.id && !seenRecentAlbumIds.has(String(rawAlb.id))) {
          seenRecentAlbumIds.add(String(rawAlb.id));
          const mappedAlb = mapAlbumSummary(rawAlb);
          if (mappedAlb) recentAlbums.push(mappedAlb);
        }

        const t = mapTrack(item?.track);
        if (t && !seenTracks.has(t.id)) {
          seenTracks.add(t.id);
          recentTracks.push(t);
        }
      }
    }

    const topTracks: SpotifyTrackItem[] = [];
    if (topRes && topRes.ok) {
      const tj = (await topRes.json()) as { items?: any[] };
      for (const raw of tj.items || []) {
        const t = mapTrack(raw);
        if (t) topTracks.push(t);
      }
    }

    const topArtists: SpotifyArtistSummary[] = [];
    const seenArtistIds = new Set<string>();
    if (topArtistsRes && topArtistsRes.ok) {
      const aj = (await topArtistsRes.json()) as { items?: any[] };
      for (const raw of aj.items || []) {
        const a = mapArtistSummary(raw);
        if (a && !seenArtistIds.has(a.id)) {
          seenArtistIds.add(a.id);
          topArtists.push(a);
        }
      }
    }
    // Supplement top artists with followed artists so the Artists shelf is always rich
    for (const fa of followedArtistsRes.data || []) {
      if (!seenArtistIds.has(fa.id) && topArtists.length < 12) {
        seenArtistIds.add(fa.id);
        topArtists.push(fa);
      }
    }

    // Reorder playlists so actually recently-played playlists surface first in Recents order!
    const rawPlaylists = playlistsRes.data || [];
    const byId = new Map(rawPlaylists.map((p) => [p.id, p]));
    const orderedPlaylists: SpotifyPlaylistSummary[] = [];
    const placedIds = new Set<string>();
    for (const rid of recentPlaylistIds) {
      const match = byId.get(rid);
      if (match && !placedIds.has(match.id)) {
        placedIds.add(match.id);
        orderedPlaylists.push(match);
      }
    }
    for (const pl of rawPlaylists) {
      if (!placedIds.has(pl.id)) {
        placedIds.add(pl.id);
        orderedPlaylists.push(pl);
      }
    }

    // Fetch real suggested Spotify playlists matching the user's top artist/genre (limit=10 per 2026 spec!)
    let suggestedPlaylists: SpotifyPlaylistSummary[] = [];
    const seedTerm =
      topArtists[0]?.genres?.[0] ||
      topArtists[0]?.name ||
      topTracks[0]?.artists?.[0]?.name ||
      'indie chill mix';
    if (seedTerm) {
      const sugRes = await this.request(
        `/search?q=${encodeURIComponent(`${seedTerm} mix`)}&type=playlist&limit=10`,
        {},
        clientId
      );
      if (sugRes && sugRes.ok) {
        const sj = (await sugRes.json()) as any;
        const ownedIds = new Set(orderedPlaylists.map((p) => p.id));
        suggestedPlaylists = (sj.playlists?.items || [])
          .filter(Boolean)
          .map(mapPlaylistSummary)
          .filter(
            (p: SpotifyPlaylistSummary | null): p is SpotifyPlaylistSummary =>
              Boolean(p && !ownedIds.has(p.id))
          )
          .slice(0, 8);
      }
    }

    await this.enrichLikedFlags([...recentTracks, ...topTracks].slice(0, 40), clientId);

    return {
      data: {
        profile,
        recentlyPlayed: recentTracks,
        recentPlaylistIds,
        recentAlbums,
        topTracks,
        topArtists,
        playlists: orderedPlaylists,
        suggestedPlaylists,
        savedAlbums: albumsRes.data || [],
        likedSongsTotal,
      },
    };
  }

  public async searchCatalog(
    query: string,
    clientId?: string
  ): Promise<{ data?: SpotifySearchResults; error?: string }> {
    const q = query.trim();
    if (!q) {
      return {
        data: { query: '', tracks: [], artists: [], albums: [], playlists: [] },
      };
    }
    // Spotify Web API Feb 2026 capped /search limit at 10 (was 50) — requesting >10 returns HTTP 400!
    const res = await this.request(
      `/search?q=${encodeURIComponent(q)}&type=track,artist,album,playlist&limit=10`,
      {},
      clientId
    );
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Search failed') };
    }
    const json = (await res.json()) as any;
    const tracks = (json.tracks?.items || [])
      .filter(Boolean)
      .map(mapTrack)
      .filter((t: SpotifyTrackItem | null): t is SpotifyTrackItem => Boolean(t));
    await this.enrichLikedFlags(tracks, clientId);

    return {
      data: {
        query: q,
        tracks,
        artists: (json.artists?.items || [])
          .filter(Boolean)
          .map(mapArtistSummary)
          .filter((a: SpotifyArtistSummary | null): a is SpotifyArtistSummary => Boolean(a)),
        albums: (json.albums?.items || [])
          .filter(Boolean)
          .map(mapAlbumSummary)
          .filter((a: SpotifyAlbumSummary | null): a is SpotifyAlbumSummary => Boolean(a)),
        playlists: (json.playlists?.items || [])
          .filter(Boolean)
          .map(mapPlaylistSummary)
          .filter((p: SpotifyPlaylistSummary | null): p is SpotifyPlaylistSummary => Boolean(p)),
      },
    };
  }

  public async getQueue(clientId?: string): Promise<{
    data?: SpotifyQueueState;
    error?: string;
  }> {
    const res = await this.request('/me/player/queue', {}, clientId);
    if (!res || !res.ok) {
      return { data: { currentlyPlaying: null, queue: [] } };
    }
    const json = (await res.json()) as any;
    const currentlyPlaying = mapTrack(json.currently_playing);
    const queue = (json.queue || [])
      .map(mapTrack)
      .filter((t: SpotifyTrackItem | null): t is SpotifyTrackItem => Boolean(t));
    const toEnrich = [
      ...(currentlyPlaying ? [currentlyPlaying] : []),
      ...queue.slice(0, 39),
    ];
    if (toEnrich.length > 0) {
      await this.enrichLikedFlags(toEnrich, clientId);
    }
    return { data: { currentlyPlaying, queue } };
  }

  public async addToQueue(
    uri: string,
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const res = await this.request(
      `/me/player/queue?uri=${encodeURIComponent(uri)}`,
      { method: 'POST' },
      clientId
    );
    if (res && (res.ok || res.status === 204)) return { ok: true };
    return { ok: false, error: await this.parseErrorReason(res, 'Could not add to queue') };
  }

  private async resolveSpotifyTrackId(
    rawIdOrTitleArtist: string,
    clientId?: string
  ): Promise<string | null> {
    const cleaned = rawIdOrTitleArtist.trim();
    if (/^spotify:track:[A-Za-z0-9]{22}$/.test(cleaned)) {
      return cleaned.slice('spotify:track:'.length);
    }
    if (/^[A-Za-z0-9]{22}$/.test(cleaned)) {
      return cleaned;
    }

    // Fallback when native OS media sent "Title::Artist" before Web API playback polled:
    const [rawTitle = '', rawArtist = ''] = cleaned.split('::');
    const live = await this.fetchPlaybackState(clientId);
    if (
      live?.trackId &&
      /^[A-Za-z0-9]{22}$/.test(live.trackId) &&
      (!rawTitle || live.title.toLowerCase() === rawTitle.trim().toLowerCase())
    ) {
      return live.trackId;
    }

    if (rawTitle.trim()) {
      const q = rawArtist.trim() ? `${rawTitle.trim()} ${rawArtist.trim()}` : rawTitle.trim();
      const searchRes = await this.request(
        `/search?q=${encodeURIComponent(q)}&type=track&limit=1`,
        {},
        clientId
      );
      if (searchRes && searchRes.ok) {
        const sj = (await searchRes.json()) as any;
        const foundId = sj?.tracks?.items?.[0]?.id;
        if (typeof foundId === 'string' && /^[A-Za-z0-9]{22}$/.test(foundId)) {
          return foundId;
        }
      }
    }

    return live?.trackId && /^[A-Za-z0-9]{22}$/.test(live.trackId) ? live.trackId : null;
  }

  public async toggleLikeTrack(
    trackId: string,
    save: boolean,
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const realId = await this.resolveSpotifyTrackId(trackId, clientId);
    if (!realId) {
      return {
        ok: false,
        error: 'Could not identify the Spotify track ID yet—try again in a second.',
      };
    }

    const uri = `spotify:track:${realId}`;
    // Try Feb 2026 unified /me/library endpoint first, then fall back to legacy /me/tracks
    let res = await this.request(
      `/me/library?uris=${encodeURIComponent(uri)}`,
      { method: save ? 'PUT' : 'DELETE' },
      clientId
    );
    if (!res || (!res.ok && res.status !== 204)) {
      res = await this.request(
        `/me/tracks?ids=${encodeURIComponent(realId)}`,
        { method: save ? 'PUT' : 'DELETE' },
        clientId
      );
    }
    if (res && (res.ok || res.status === 200 || res.status === 204)) return { ok: true };
    return { ok: false, error: await this.parseErrorReason(res, 'Could not update Liked Songs') };
  }

  public async createPlaylist(
    params: { name: string; description?: string; isPublic?: boolean },
    clientId?: string
  ): Promise<{ data?: SpotifyPlaylistSummary; error?: string }> {
    const payload = JSON.stringify({
      name: params.name.trim() || 'New Cupid Playlist',
      description: params.description?.trim() || '',
      public: params.isPublic ?? false,
    });
    // Feb 2026 endpoint: POST /me/playlists (fallback to /users/{id}/playlists)
    let res = await this.request(
      '/me/playlists',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      },
      clientId
    );
    if (!res || !res.ok) {
      const profile = await this.getCurrentUserProfile(clientId);
      if (profile?.id) {
        res = await this.request(
          `/users/${encodeURIComponent(profile.id)}/playlists`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
          },
          clientId
        );
      }
    }
    if (!res || !res.ok) {
      return { error: await this.parseErrorReason(res, 'Could not create playlist') };
    }
    const summary = mapPlaylistSummary(await res.json());
    return summary ? { data: summary } : { error: 'Unexpected playlist response.' };
  }

  public async updatePlaylist(
    params: { playlistId: string; name: string; description?: string },
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const res = await this.request(
      `/playlists/${encodeURIComponent(params.playlistId)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: params.name.trim(),
          description: params.description?.trim() ?? '',
        }),
      },
      clientId
    );
    if (res && (res.ok || res.status === 200 || res.status === 204)) return { ok: true };
    return { ok: false, error: await this.parseErrorReason(res, 'Could not update playlist') };
  }

  public async addTracksToPlaylist(
    playlistId: string,
    uris: string[],
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const enc = encodeURIComponent(playlistId);
    let res = await this.request(
      `/playlists/${enc}/items`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uris }),
      },
      clientId
    );
    if (!res || !res.ok) {
      res = await this.request(
        `/playlists/${enc}/tracks`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uris }),
        },
        clientId
      );
    }
    if (res && res.ok) return { ok: true };
    return { ok: false, error: await this.parseErrorReason(res, 'Could not add track to playlist') };
  }

  public async removeTrackFromPlaylist(
    playlistId: string,
    uri: string,
    clientId?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const enc = encodeURIComponent(playlistId);
    let res = await this.request(
      `/playlists/${enc}/items`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ uri }] }),
      },
      clientId
    );
    if (!res || !res.ok) {
      res = await this.request(
        `/playlists/${enc}/tracks`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracks: [{ uri }] }),
        },
        clientId
      );
    }
    if (res && res.ok) return { ok: true };
    return {
      ok: false,
      error: await this.parseErrorReason(res, 'Could not remove track from playlist'),
    };
  }

  private async enrichLikedFlags(tracks: SpotifyTrackItem[], clientId?: string): Promise<void> {
    if (tracks.length === 0) return;
    const batch = tracks.slice(0, 40);
    const uris = batch.map((t) => t.uri).filter(Boolean);
    const ids = batch.map((t) => t.id).filter(Boolean);
    if (ids.length === 0) return;
    try {
      let res = await this.request(
        `/me/library/contains?uris=${encodeURIComponent(uris.join(','))}`,
        {},
        clientId
      );
      if (!res || !res.ok) {
        res = await this.request(
          `/me/tracks/contains?ids=${encodeURIComponent(ids.join(','))}`,
          {},
          clientId
        );
      }
      if (!res || !res.ok) return;
      const flags = (await res.json()) as boolean[];
      if (!Array.isArray(flags)) return;
      batch.forEach((t, i) => {
        if (typeof flags[i] === 'boolean') {
          t.isLiked = flags[i];
        }
      });
    } catch {
      // Non-critical enrichment
    }
  }
}
