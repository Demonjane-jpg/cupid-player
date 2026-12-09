import React, { useEffect, useMemo, useRef } from 'react';
import { deriveShadedPlanes, ensureContrastText } from '../../shared/colorEngine';
import { PlaybackState, ThemePalette, TrackLyricsResult } from '../../shared/types';

interface LyricsCanvasViewProps {
  theme: ThemePalette;
  playback: PlaybackState;
  positionMs: number;
  lyrics: TrackLyricsResult | null;
  loading: boolean;
  onSeekMs: (positionMs: number) => void;
  onClose: () => void;
}

/**
 * Finds the active lyric line index for the current playback position.
 */
export function findActiveLyricIndex(lyrics: TrackLyricsResult | null, positionMs: number): number {
  if (!lyrics || !lyrics.available || !lyrics.synced || lyrics.lines.length === 0) return -1;
  let activeIdx = -1;
  for (let i = 0; i < lyrics.lines.length; i++) {
    if (lyrics.lines[i].timeMs <= positionMs + 180) {
      activeIdx = i;
    } else {
      break;
    }
  }
  return activeIdx;
}

/**
 * Full-canvas Spotify-style Synchronized Lyrics View dressed in Cupid Player's
 * custom pastel theme: auto-scrolls smoothly with live playback and lets you
 * click any synced line to seek directly to that lyric!
 */
export const LyricsCanvasView: React.FC<LyricsCanvasViewProps> = ({
  theme,
  playback,
  positionMs,
  lyrics,
  loading,
  onSeekMs,
  onClose,
}) => {
  const shellPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const btnPlanes = deriveShadedPlanes(
    theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const textPrimary = ensureContrastText(theme.primaryText, shellPlanes.midFace);
  const textSecondary = ensureContrastText(theme.secondaryText, shellPlanes.midFace, 3.0);

  const activeIdx = useMemo(
    () => findActiveLyricIndex(lyrics, positionMs),
    [lyrics, positionMs]
  );

  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const lineEl = activeLineRef.current;
    if (activeIdx < 0 || !lineEl) return;
    // Scroll ONLY the immediate scrollable center pane (never jump outer Electron window!)
    const scrollParent = lineEl.closest('.cupid-scroll-pane') as HTMLElement | null;
    if (scrollParent) {
      const parentRect = scrollParent.getBoundingClientRect();
      const lineRect = lineEl.getBoundingClientRect();
      const delta = lineRect.top - parentRect.top - parentRect.height / 2 + lineRect.height / 2;
      scrollParent.scrollTo({
        top: Math.max(0, scrollParent.scrollTop + delta),
        behavior: 'smooth',
      });
    }
  }, [activeIdx]);

  return (
    <div
      data-testid="library-lyrics-view"
      style={{
        borderRadius: 14,
        border: `2px solid ${theme.bordersAndOutlines}`,
        background: `linear-gradient(180deg, ${accentPlanes.highlight}44 0%, ${shellPlanes.midFace} 38%, ${shellPlanes.topFace} 100%)`,
        padding: '18px 24px 32px',
        minHeight: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Track Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          paddingBottom: 14,
          marginBottom: 18,
          borderBottom: `1.8px solid ${theme.innerBorderColor}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          {playback.artworkUrl && (
            <img
              src={playback.artworkUrl}
              alt=""
              style={{
                width: 48,
                height: 48,
                borderRadius: 9,
                objectFit: 'cover',
                border: `1.8px solid ${theme.bordersAndOutlines}`,
              }}
            />
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, color: textSecondary, letterSpacing: '0.04em' }}>
              {lyrics?.synced ? '♪ LIVE SYNCHRONIZED LYRICS' : '♪ LYRICS'}
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: textPrimary,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {playback.title || 'Nothing Playing'}
            </div>
            <div style={{ fontSize: 12.5, color: textSecondary }}>
              {playback.artist || 'Open Spotify to play'}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="close-lyrics-btn"
          onClick={onClose}
          style={{
            padding: '6px 12px',
            borderRadius: 9,
            border: `1.8px solid ${theme.bordersAndOutlines}`,
            background: btnPlanes.topFace,
            color: textPrimary,
            fontFamily: 'inherit',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ✕ Back to Library
        </button>
      </div>

      {/* Body States */}
      {loading ? (
        <div style={{ padding: '42px 0', textAlign: 'center', fontSize: 15, color: textSecondary }}>
          Searching for lyrics... ♪
        </div>
      ) : !playback.title || playback.title === 'Not Playing' ? (
        <div style={{ padding: '42px 0', textAlign: 'center', fontSize: 15, color: textSecondary }}>
          Play a song on Spotify to see live synchronized lyrics here ♥
        </div>
      ) : lyrics?.instrumental ? (
        <div style={{ padding: '42px 0', textAlign: 'center', fontSize: 16, color: textPrimary }}>
          ♫ Instrumental track — sit back and enjoy the melody ♥
        </div>
      ) : !lyrics || !lyrics.available || lyrics.lines.length === 0 ? (
        <div style={{ padding: '42px 0', textAlign: 'center', color: textSecondary }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: textPrimary, marginBottom: 6 }}>
            No lyrics available for this song yet
          </div>
          <div style={{ fontSize: 12.5 }}>
            Looks like we couldn't find lyrics for "{playback.title}" by {playback.artist}.
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            maxWidth: 680,
            margin: '0 auto',
            padding: '10px 4px 60px',
          }}
        >
          {lyrics.lines.map((line, idx) => {
            const isActive = lyrics.synced && idx === activeIdx;
            const isPast = lyrics.synced && activeIdx >= 0 && idx < activeIdx;
            return (
              <button
                key={`${line.timeMs}-${idx}`}
                ref={isActive ? activeLineRef : undefined}
                type="button"
                disabled={!lyrics.synced}
                title={lyrics.synced ? 'Click to jump to this lyric' : undefined}
                onClick={() => {
                  if (lyrics.synced) onSeekMs(line.timeMs);
                }}
                style={{
                  textAlign: 'left',
                  background: isActive ? `${theme.accentColor.primary}38` : 'transparent',
                  border: isActive
                    ? `1.8px solid ${theme.bordersAndOutlines}`
                    : '1.8px solid transparent',
                  borderRadius: 10,
                  padding: isActive ? '8px 14px' : '4px 14px',
                  fontFamily: "'Pixelify Sans', sans-serif",
                  fontSize: isActive ? 22 : 18.5,
                  fontWeight: isActive ? 700 : 600,
                  lineHeight: 1.4,
                  color: isActive ? textPrimary : textSecondary,
                  opacity: isActive ? 1 : isPast ? 0.52 : 0.84,
                  cursor: lyrics.synced ? 'pointer' : 'default',
                  transition: 'all 180ms ease',
                }}
              >
                {line.text}
              </button>
            );
          })}
          <div style={{ marginTop: 18, fontSize: 11, color: textSecondary, opacity: 0.72 }}>
            Lyrics synced via LRCLIB {lyrics.synced ? '• Click any line to seek' : ''}
          </div>
        </div>
      )}
    </div>
  );
};
