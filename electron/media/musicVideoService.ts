import { URL } from 'node:url';
import { MusicVideoLookupResult, MusicVideoMatch } from '../../src/shared/types';
import { CredentialVault } from '../storage/credentialVault';

/**
 * Official Music Video lookup service.
 *
 * Because Spotify does not expose music video streams via its public Web API or Web Playback SDK,
 * Cupid Player uses the official YouTube Data API v3 (`videoCategoryId=10`, `videoEmbeddable=true`)
 * paired with the official `youtube-nocookie.com` IFrame Player API as a clearly labelled
 * supported alternative, without bypassing DRM or authentication restrictions.
 */
export function scoreOfficialMusicVideoCandidate(
  item: { title: string; channelTitle: string },
  trackTitle: string,
  artistName: string
): number {
  const t = item.title.toLowerCase();
  const ch = item.channelTitle.toLowerCase();
  const normTrack = trackTitle.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
  const normArtist = artistName.toLowerCase().split(',')[0].trim();

  let score = 0;
  if (normTrack && t.includes(normTrack)) score += 35;
  if (normArtist && (t.includes(normArtist) || ch.includes(normArtist))) score += 25;
  if (t.includes('official music video')) score += 30;
  else if (t.includes('official video')) score += 24;
  else if (t.includes('official visualizer')) score += 10;
  if (ch.includes('vevo') || ch.includes('official')) score += 20;

  // Penalize covers, karaoke, reactions, sped-up, or lyric-only videos
  if (t.includes('cover') || t.includes('karaoke') || t.includes('reaction')) score -= 40;
  if (t.includes('sped up') || t.includes('slowed') || t.includes('nightcore')) score -= 35;
  if (t.includes('lyrics') && !t.includes('official music video')) score -= 12;

  return score;
}

export class MusicVideoService {
  private readonly cache = new Map<string, MusicVideoLookupResult>();

  constructor(private readonly vault: CredentialVault) {}

  public clearCache(): void {
    this.cache.clear();
  }

  public async lookupOfficialVideo(params: {
    trackId: string;
    title: string;
    artist: string;
    enabled: boolean;
  }): Promise<MusicVideoLookupResult> {
    if (!params.enabled) {
      return { available: false, reason: 'disabled' };
    }

    const cleanTitle = params.title.trim();
    const cleanArtist = params.artist.trim();
    if (!cleanTitle || cleanTitle === 'Not Playing' || cleanTitle === 'Waiting for Spotify') {
      return { available: false, reason: 'not_found' };
    }

    const apiKey = this.vault.loadYoutubeApiKey() || process.env.YOUTUBE_API_KEY || '';
    if (!apiKey) {
      return { available: false, reason: 'no_api_key' };
    }

    const cacheKey = `${params.trackId || cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      searchUrl.searchParams.set('part', 'snippet');
      searchUrl.searchParams.set('type', 'video');
      searchUrl.searchParams.set('videoCategoryId', '10'); // Music category
      searchUrl.searchParams.set('videoEmbeddable', 'true');
      searchUrl.searchParams.set('maxResults', '5');
      searchUrl.searchParams.set('q', `${cleanArtist} ${cleanTitle} official music video`);
      searchUrl.searchParams.set('key', apiKey);

      const res = await fetch(searchUrl.toString());
      if (!res.ok) {
        const result: MusicVideoLookupResult = {
          available: false,
          reason: 'error',
          error:
            res.status === 403
              ? 'YouTube API quota exceeded or key restricted (HTTP 403).'
              : `YouTube API error (HTTP ${res.status}).`,
        };
        return result;
      }

      const json = (await res.json()) as { items?: any[] };
      const items = Array.isArray(json.items) ? json.items : [];

      let bestItem: any = null;
      let bestScore = -Infinity;

      for (const item of items) {
        const videoId = item?.id?.videoId;
        const snippet = item?.snippet;
        if (!videoId || !snippet) continue;
        const score = scoreOfficialMusicVideoCandidate(
          {
            title: String(snippet.title || ''),
            channelTitle: String(snippet.channelTitle || ''),
          },
          cleanTitle,
          cleanArtist
        );
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      }

      if (!bestItem || bestScore < 30) {
        const miss: MusicVideoLookupResult = { available: false, reason: 'not_found' };
        this.rememberCache(cacheKey, miss);
        return miss;
      }

      const videoId = String(bestItem.id.videoId);
      const match: MusicVideoMatch = {
        videoId,
        title: String(bestItem.snippet.title || `${cleanArtist} — ${cleanTitle}`),
        channelTitle: String(bestItem.snippet.channelTitle || 'YouTube Official'),
        thumbnailUrl:
          bestItem.snippet.thumbnails?.high?.url ||
          bestItem.snippet.thumbnails?.medium?.url ||
          null,
        provider: 'youtube-official',
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
          videoId
        )}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`,
      };

      const hit: MusicVideoLookupResult = { available: true, match };
      this.rememberCache(cacheKey, hit);
      return hit;
    } catch (err: any) {
      return {
        available: false,
        reason: 'error',
        error: err?.message || 'Network error looking up official music video.',
      };
    }
  }

  private rememberCache(key: string, value: MusicVideoLookupResult): void {
    if (this.cache.size >= 120) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, value);
  }
}
