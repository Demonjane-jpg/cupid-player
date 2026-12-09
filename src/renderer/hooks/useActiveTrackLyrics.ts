import { useEffect, useState } from 'react';
import { LyricsLine, PlaybackState, TrackLyricsResult } from '../../shared/types';
import { getBridge } from './useCupidAppState';

const lyricsMemoryCache = new Map<string, TrackLyricsResult>();

export interface ActiveLyricSnippet {
  prev: string;
  current: string;
  next: string;
  hasLyrics: boolean;
  instrumental: boolean;
}

/**
 * Finds the active synchronized lyric line (plus previous/next preview) for a given playback position.
 * Gracefully supports unsynced plain-text lyrics by stepping proportionally through lines.
 */
export function getActiveLyricSnippet(
  lyrics: TrackLyricsResult | null | undefined,
  positionMs: number,
  durationMs = 0
): ActiveLyricSnippet {
  if (!lyrics || !lyrics.available) {
    return { prev: '', current: '', next: '', hasLyrics: false, instrumental: false };
  }
  if (lyrics.instrumental) {
    return { prev: '', current: '♪ Instrumental ♪', next: '', hasLyrics: false, instrumental: true };
  }

  const lines: LyricsLine[] = lyrics.lines;
  if (lines.length > 0 && lyrics.synced) {
    let activeIdx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].timeMs <= positionMs + 180) {
        activeIdx = i;
      } else {
        break;
      }
    }
    return {
      prev: activeIdx > 0 ? lines[activeIdx - 1].text : '',
      current: lines[activeIdx]?.text ?? '',
      next: activeIdx + 1 < lines.length ? lines[activeIdx + 1].text : '',
      hasLyrics: true,
      instrumental: false,
    };
  }

  // Fallback for plain unsynced lyrics
  const plainLines = lyrics.plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (plainLines.length > 0) {
    const ratio = durationMs > 0 ? Math.min(0.99, Math.max(0, positionMs / durationMs)) : 0;
    const idx = Math.min(plainLines.length - 1, Math.floor(ratio * plainLines.length));
    return {
      prev: idx > 0 ? plainLines[idx - 1] : '',
      current: plainLines[idx] ?? '',
      next: idx + 1 < plainLines.length ? plainLines[idx + 1] : '',
      hasLyrics: true,
      instrumental: false,
    };
  }

  return { prev: '', current: '', next: '', hasLyrics: false, instrumental: false };
}

/**
 * Word-wraps a lyric line cleanly to fit inside compact SVG player screens.
 */
export function wrapLyricText(text: string, maxCharsPerLine: number, maxLines = 2): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const out: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        out.push(current);
        if (out.length >= maxLines) break;
        current = w.length > maxCharsPerLine ? `${w.slice(0, maxCharsPerLine - 1)}…` : w;
      } else {
        out.push(`${w.slice(0, maxCharsPerLine - 1)}…`);
        if (out.length >= maxLines) break;
        current = '';
      }
    }
  }
  if (current && out.length < maxLines) {
    out.push(current);
  } else if (current && out.length === maxLines) {
    const last = out[maxLines - 1];
    if (!last.endsWith('…')) {
      out[maxLines - 1] =
        last.length >= maxCharsPerLine ? `${last.slice(0, maxCharsPerLine - 1)}…` : `${last}…`;
    }
  }
  return out;
}

/**
 * Fetches & caches LRCLIB synchronized lyrics for the currently playing Spotify track
 * so any screen-equipped music player in the room can render live lyrics effortlessly.
 */
export function useActiveTrackLyrics(
  playback: PlaybackState,
  enabled: boolean
): TrackLyricsResult | null {
  const trackKey =
    playback.title && playback.title !== 'Waiting for Spotify'
      ? `${playback.trackId || ''}::${playback.title}::${playback.artist}`
      : '';

  const [lyrics, setLyrics] = useState<TrackLyricsResult | null>(() =>
    trackKey ? lyricsMemoryCache.get(trackKey) ?? null : null
  );

  useEffect(() => {
    if (!enabled || !trackKey) {
      setLyrics(null);
      return;
    }
    const cached = lyricsMemoryCache.get(trackKey);
    if (cached) {
      setLyrics(cached);
      return;
    }

    let cancelled = false;
    void getBridge()
      .getTrackLyrics({
        title: playback.title,
        artist: playback.artist,
        album: playback.album,
        durationMs: playback.durationMs,
        trackId: playback.trackId ?? undefined,
      })
      .then((res) => {
        if (cancelled) return;
        lyricsMemoryCache.set(trackKey, res);
        setLyrics(res);
      })
      .catch(() => {
        if (!cancelled) setLyrics(null);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, trackKey, playback.title, playback.artist, playback.album, playback.durationMs, playback.trackId]);

  return lyrics;
}
