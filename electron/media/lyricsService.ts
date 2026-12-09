import { LyricsLine, TrackLyricsResult } from '../../src/shared/types';

/**
 * Parses standard LRC format (`[01:23.45] Line text`) into sorted millisecond-timestamped lines.
 */
export function parseLrcTimestampedLyrics(lrc: string): LyricsLine[] {
  if (!lrc || !lrc.trim()) return [];
  const lines: LyricsLine[] = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lrc.split(/\r?\n/)) {
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    timeRegex.lastIndex = 0;
    while ((match = timeRegex.exec(rawLine)) !== null) {
      const mins = Number(match[1]);
      const secs = Number(match[2]);
      const fracRaw = match[3] || '0';
      const ms =
        fracRaw.length === 1
          ? Number(fracRaw) * 100
          : fracRaw.length === 2
            ? Number(fracRaw) * 10
            : Number(fracRaw.slice(0, 3));
      timestamps.push(mins * 60_000 + secs * 1000 + ms);
    }
    const text = rawLine.replace(timeRegex, '').trim();
    if (timestamps.length > 0 && text.length > 0) {
      for (const timeMs of timestamps) {
        lines.push({ timeMs, text });
      }
    }
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

function cleanTrackTitleForSearch(title: string): string {
  return title
    .replace(/\s*\([^)]*(remaster|feat\.|ft\.|radio edit|version|bonus|explicit|live)[^)]*\)/gi, '')
    .replace(/\s*-\s*(remaster|radio edit|single version|album version|live).*$/i, '')
    .trim();
}

function primaryArtistName(artist: string): string {
  return artist.split(/,|&|feat\.|ft\./i)[0]?.trim() || artist.trim();
}

interface LrcLibRecord {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

/**
 * Free, keyless synchronized Lyrics service powered by LRCLIB (https://lrclib.net).
 * Returns timestamped synced lyrics when available, falling back to plain lyrics.
 */
export class LyricsService {
  private readonly cache = new Map<string, TrackLyricsResult>();

  public async lookupLyrics(params: {
    trackId: string;
    title: string;
    artist: string;
    album?: string;
    durationMs?: number;
  }): Promise<TrackLyricsResult> {
    const cleanTitle = params.title.trim();
    const cleanArtist = params.artist.trim();
    const trackKey = `${params.trackId || ''}:${cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;

    const emptyResult: TrackLyricsResult = {
      available: false,
      synced: false,
      instrumental: false,
      lines: [],
      plainText: '',
      source: 'none',
      trackKey,
    };

    if (!cleanTitle || !cleanArtist) return emptyResult;
    const cached = this.cache.get(trackKey);
    if (cached) return cached;

    const headers = {
      'User-Agent': 'CupidPlayer/1.0.0 (https://github.com/cupid-player)',
      Accept: 'application/json',
    };

    try {
      // 1. Try exact match first
      const exactUrl = new URL('https://lrclib.net/api/get');
      exactUrl.searchParams.set('track_name', cleanTitle);
      exactUrl.searchParams.set('artist_name', primaryArtistName(cleanArtist));
      if (params.album?.trim()) exactUrl.searchParams.set('album_name', params.album.trim());
      if (params.durationMs && params.durationMs > 1000) {
        exactUrl.searchParams.set('duration', String(Math.round(params.durationMs / 1000)));
      }

      let record: LrcLibRecord | null = null;
      const exactRes = await fetch(exactUrl.toString(), {
        headers,
        signal: AbortSignal.timeout(6500),
      }).catch(() => null);

      if (exactRes && exactRes.ok) {
        record = (await exactRes.json()) as LrcLibRecord;
      }

      // 2. Fallback to fuzzy search with cleaned title & primary artist
      if (!record || (!record.syncedLyrics && !record.plainLyrics && !record.instrumental)) {
        const strippedTitle = cleanTrackTitleForSearch(cleanTitle);
        const searchUrl = new URL('https://lrclib.net/api/search');
        searchUrl.searchParams.set('track_name', strippedTitle || cleanTitle);
        searchUrl.searchParams.set('artist_name', primaryArtistName(cleanArtist));

        const searchRes = await fetch(searchUrl.toString(), {
          headers,
          signal: AbortSignal.timeout(6500),
        }).catch(() => null);

        if (searchRes && searchRes.ok) {
          const candidates = (await searchRes.json()) as LrcLibRecord[];
          if (Array.isArray(candidates) && candidates.length > 0) {
            const targetSec = params.durationMs ? params.durationMs / 1000 : null;
            // Prefer synced lyrics closest to track duration
            const scored = candidates
              .filter((c) => c.syncedLyrics || c.plainLyrics || c.instrumental)
              .sort((a, b) => {
                const aSync = a.syncedLyrics ? 1000 : 0;
                const bSync = b.syncedLyrics ? 1000 : 0;
                const aDiff =
                  targetSec && typeof a.duration === 'number'
                    ? Math.abs(a.duration - targetSec)
                    : 30;
                const bDiff =
                  targetSec && typeof b.duration === 'number'
                    ? Math.abs(b.duration - targetSec)
                    : 30;
                return bSync - bDiff - (aSync - aDiff);
              });
            if (scored[0]) {
              record = scored[0];
            }
          }
        }
      }

      if (!record) {
        this.remember(trackKey, emptyResult);
        return emptyResult;
      }

      const syncedLines = record.syncedLyrics ? parseLrcTimestampedLyrics(record.syncedLyrics) : [];
      const plainText = (record.plainLyrics || '').trim();
      const plainLines: LyricsLine[] =
        syncedLines.length > 0
          ? syncedLines
          : plainText
              .split(/\r?\n/)
              .map((t) => t.trim())
              .filter(Boolean)
              .map((text, idx) => ({ timeMs: idx * 3000, text }));

      const result: TrackLyricsResult = {
        available: syncedLines.length > 0 || plainLines.length > 0 || Boolean(record.instrumental),
        synced: syncedLines.length > 0,
        instrumental: Boolean(record.instrumental) && syncedLines.length === 0 && plainLines.length === 0,
        lines: plainLines,
        plainText: plainText || syncedLines.map((l) => l.text).join('\n'),
        source: 'lrclib',
        trackKey,
      };
      this.remember(trackKey, result);
      return result;
    } catch {
      return emptyResult;
    }
  }

  private remember(key: string, val: TrackLyricsResult): void {
    if (this.cache.size >= 150) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, val);
  }
}
