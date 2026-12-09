import React, { useRef, useState } from 'react';
import {
  clamp,
  deriveShadedPlanes,
  ensureContrastText,
  fillSpecToCss,
} from '../../shared/colorEngine';
import { formatTimestampMs } from '../../shared/turntableMath';
import {
  PlaybackState,
  RepeatMode,
  SpotifyCommand,
  ThemePalette,
} from '../../shared/types';
import { ProgressThumbGlyph } from '../components/ProgressThumbGlyph';

interface LibraryPlaybackBarProps {
  theme: ThemePalette;
  playback: PlaybackState;
  interpolatedPositionMs: number;
  isCurrentTrackLiked: boolean;
  hasMusicVideo: boolean;
  isVideoActive: boolean;
  isLyricsActive: boolean;
  hasLyrics: boolean;
  showRightPanel: boolean;
  onCommand: (cmd: SpotifyCommand) => void;
  onToggleLikeCurrent: () => void;
  onToggleLyrics: () => void;
  onToggleRightPanel: () => void;
  onToggleVideo: () => void;
  onOpenSpotifySettings: () => void;
}

/**
 * Full-width bottom playback bar matching Spotify Desktop's layout & Cupid Player's aesthetic,
 * sharing the active theme, custom progress handle symbol, live lyrics toggle, and Spotify state.
 */
export const LibraryPlaybackBar: React.FC<LibraryPlaybackBarProps> = ({
  theme,
  playback,
  interpolatedPositionMs,
  isCurrentTrackLiked,
  hasMusicVideo,
  isVideoActive,
  isLyricsActive,
  hasLyrics,
  showRightPanel,
  onCommand,
  onToggleLikeCurrent,
  onToggleLyrics,
  onToggleRightPanel,
  onToggleVideo,
  onOpenSpotifySettings,
}) => {
  const [connectOpen, setConnectOpen] = useState(false);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  const shellPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const btnPlanes = deriveShadedPlanes(
    theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );

  const textPrimary = ensureContrastText(theme.primaryText, shellPlanes.midFace);
  const textSecondary = ensureContrastText(theme.secondaryText, shellPlanes.midFace, 3.0);

  const durationMs = Math.max(0, playback.durationMs);
  const curMs = scrubMs !== null ? scrubMs : clamp(interpolatedPositionMs, 0, durationMs || 1);
  const ratio = durationMs > 0 ? clamp(curMs / durationMs, 0, 1) : 0;

  const calcSeekMs = (clientX: number) => {
    const el = barRef.current;
    if (!el || durationMs <= 0) return 0;
    const r = el.getBoundingClientRect();
    return Math.round(clamp((clientX - r.left) / Math.max(1, r.width), 0, 1) * durationMs);
  };

  const cycleRepeat = () => {
    const order: RepeatMode[] = ['off', 'context', 'track'];
    const next = order[(order.indexOf(playback.repeat) + 1) % order.length];
    onCommand({ type: 'setRepeat', repeat: next });
  };

  return (
    <div
      data-testid="library-playback-bar"
      style={{
        height: 76,
        padding: '8px 16px',
        borderTop: `2px solid ${theme.innerBorderColor}`,
        background: shellPlanes.midFace,
        display: 'grid',
        gridTemplateColumns: 'minmax(180px, 1fr) minmax(280px, 1.5fr) minmax(190px, 1fr)',
        alignItems: 'center',
        gap: 14,
        position: 'relative',
      }}
    >
      {/* LEFT: Current Track Art + Title + Artist + Like Button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            overflow: 'hidden',
            border: `2px solid ${theme.bordersAndOutlines}`,
            background: '#231926',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {playback.artworkUrl ? (
            <img
              src={playback.artworkUrl}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span style={{ fontSize: 18, color: theme.accentColor.primary }}>◉</span>
          )}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: textPrimary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {playback.title || 'Not Playing'}
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: textSecondary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {playback.artist || 'Open Spotify'}
          </div>
        </div>
        {playback.trackId && playback.hasLibraryScopes && (
          <button
            type="button"
            title={isCurrentTrackLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            onClick={onToggleLikeCurrent}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              color: isCurrentTrackLiked ? theme.accentColor.secondary : textSecondary,
              padding: 4,
            }}
          >
            {isCurrentTrackLiked ? '♥' : '♡'}
          </button>
        )}
      </div>

      {/* CENTER: Transport Controls + Interactive Progress Scrubber */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            title="Shuffle"
            onClick={() => onCommand({ type: 'setShuffle', shuffle: !playback.shuffle })}
            style={{
              background: playback.shuffle ? theme.accentColor.primary : 'transparent',
              color: textPrimary,
              border: playback.shuffle
                ? `1.5px solid ${theme.bordersAndOutlines}`
                : '1.5px solid transparent',
              borderRadius: 6,
              padding: '2px 6px',
              fontSize: 12,
              fontFamily: "'Silkscreen', monospace",
              cursor: 'pointer',
            }}
          >
            ⇄
          </button>
          <button
            type="button"
            title="Previous Track"
            onClick={() => onCommand({ type: 'previous' })}
            style={{
              background: 'transparent',
              border: 'none',
              color: textPrimary,
              fontSize: 15,
              cursor: 'pointer',
              padding: '2px 5px',
            }}
          >
            ⏮
          </button>
          <button
            type="button"
            title={playback.isPlaying ? 'Pause' : 'Play'}
            data-testid="library-play-pause-btn"
            onClick={() => onCommand({ type: 'togglePlayPause' })}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: accentPlanes.midFace,
              color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
              border: `2px solid ${theme.bordersAndOutlines}`,
              boxShadow: `inset 0 1.5px 0 ${accentPlanes.specular}, 0 2px 0 ${accentPlanes.sideShade}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            {playback.isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="3" y="2.2" width="3.8" height="11.6" rx="1.2" fill="currentColor" />
                <rect x="9.2" y="2.2" width="3.8" height="11.6" rx="1.2" fill="currentColor" />
              </svg>
            ) : (
              /* Optically centered Play triangle inside circular button (zero font baseline offset!) */
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <polygon
                  points="4.6,2.2 13.8,8 4.6,13.8"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
          <button
            type="button"
            title="Next Track"
            onClick={() => onCommand({ type: 'next' })}
            style={{
              background: 'transparent',
              border: 'none',
              color: textPrimary,
              fontSize: 15,
              cursor: 'pointer',
              padding: '2px 5px',
            }}
          >
            ⏭
          </button>
          <button
            type="button"
            title={`Repeat (${playback.repeat})`}
            onClick={cycleRepeat}
            style={{
              background: playback.repeat !== 'off' ? theme.accentColor.primary : 'transparent',
              color: textPrimary,
              border:
                playback.repeat !== 'off'
                  ? `1.5px solid ${theme.bordersAndOutlines}`
                  : '1.5px solid transparent',
              borderRadius: 6,
              padding: '2px 6px',
              fontSize: 11,
              fontFamily: "'Silkscreen', monospace",
              cursor: 'pointer',
            }}
          >
            {playback.repeat === 'track' ? '↻1' : '↻'}
          </button>
        </div>

        {/* Scrubber Row */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 10.5,
              fontFamily: "'Silkscreen', monospace",
              color: textSecondary,
              minWidth: 34,
              textAlign: 'right',
            }}
          >
            {formatTimestampMs(curMs)}
          </span>

          <div
            ref={barRef}
            onPointerDown={(e) => {
              if (durationMs <= 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setScrubMs(calcSeekMs(e.clientX));
            }}
            onPointerMove={(e) => {
              if (scrubMs !== null) setScrubMs(calcSeekMs(e.clientX));
            }}
            onPointerUp={(e) => {
              if (scrubMs === null) return;
              const ms = calcSeekMs(e.clientX);
              setScrubMs(null);
              onCommand({ type: 'seek', positionMs: ms });
            }}
            style={{
              position: 'relative',
              flex: 1,
              height: 18,
              display: 'flex',
              alignItems: 'center',
              cursor: durationMs > 0 ? 'pointer' : 'default',
            }}
          >
            <div
              style={{
                width: '100%',
                height: 6,
                borderRadius: 3,
                background: btnPlanes.sideShade,
                border: `1.4px solid ${theme.bordersAndOutlines}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${ratio * 100}%`,
                  height: '100%',
                  background: fillSpecToCss(theme.progressBar),
                }}
              />
            </div>
            <svg
              width="18"
              height="18"
              viewBox="-11 -11 22 22"
              style={{
                position: 'absolute',
                left: `calc(${ratio * 100}% - 9px)`,
                pointerEvents: 'none',
              }}
            >
              <ProgressThumbGlyph
                symbol={theme.progressThumbSymbol || 'star'}
                fillColor={theme.progressStarColor}
                outlineColor={theme.bordersAndOutlines}
                accentColor={theme.accentColor.primary}
                shadowColor={theme.shadowsAndGlow.shadowColor}
              />
            </svg>
          </div>

          <span
            style={{
              fontSize: 10.5,
              fontFamily: "'Silkscreen', monospace",
              color: textSecondary,
              minWidth: 34,
            }}
          >
            {formatTimestampMs(durationMs)}
          </span>
        </div>
      </div>

      {/* RIGHT: Queue/Now-Playing Toggle, Music Video Toggle, Spotify Connect, Volume */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 8,
          position: 'relative',
        }}
      >
        {/* Lyrics Toggle (Microphone — exact Spotify Desktop bottom-right placement!) */}
        <button
          type="button"
          data-testid="library-lyrics-toggle-btn"
          title={isLyricsActive ? 'Close Lyrics' : hasLyrics ? 'Show Synchronized Lyrics' : 'Lyrics'}
          onClick={onToggleLyrics}
          style={{
            background: isLyricsActive ? theme.accentColor.primary : btnPlanes.topFace,
            color: textPrimary,
            border: `1.5px solid ${theme.bordersAndOutlines}`,
            borderRadius: 6,
            padding: '3px 7px',
            fontSize: 11.5,
            cursor: 'pointer',
            opacity: hasLyrics || isLyricsActive ? 1 : 0.72,
          }}
        >
          🎤
        </button>

        {hasMusicVideo && (
          <button
            type="button"
            title={isVideoActive ? 'Show Album Art' : 'Watch Official Music Video (YouTube)'}
            onClick={onToggleVideo}
            style={{
              background: isVideoActive ? theme.accentColor.primary : btnPlanes.topFace,
              color: textPrimary,
              border: `1.5px solid ${theme.bordersAndOutlines}`,
              borderRadius: 6,
              padding: '3px 7px',
              fontSize: 10.5,
              fontFamily: "'Silkscreen', monospace",
              cursor: 'pointer',
            }}
          >
            MV
          </button>
        )}

        <button
          type="button"
          title="Toggle Now Playing & Queue Panel"
          onClick={onToggleRightPanel}
          style={{
            background: showRightPanel ? theme.accentColor.primary : btnPlanes.topFace,
            color: textPrimary,
            border: `1.5px solid ${theme.bordersAndOutlines}`,
            borderRadius: 6,
            padding: '3px 7px',
            fontSize: 11,
            cursor: 'pointer',
          }}
        >
          ☰
        </button>

        <button
          type="button"
          title="Spotify Connect Devices"
          onClick={() => {
            if (!playback.supportsSpotifyConnect) {
              onOpenSpotifySettings();
              return;
            }
            onCommand({ type: 'refreshDevices' });
            setConnectOpen((v) => !v);
          }}
          style={{
            background: playback.activeDevice ? theme.accentColor.primary : btnPlanes.topFace,
            color: textPrimary,
            border: `1.5px solid ${theme.bordersAndOutlines}`,
            borderRadius: 6,
            padding: '3px 7px',
            fontSize: 11,
            cursor: 'pointer',
          }}
        >
          ❏
        </button>

        {/* Compact Volume Control */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <button
            type="button"
            title={playback.volumePercent === 0 ? 'Unmute' : 'Mute'}
            onClick={() =>
              onCommand({ type: 'setVolume', volumePercent: playback.volumePercent === 0 ? 80 : 0 })
            }
            style={{
              background: 'transparent',
              border: 'none',
              color: textPrimary,
              cursor: 'pointer',
              fontSize: 13,
              padding: 0,
            }}
          >
            {playback.volumePercent === 0 ? '🔇' : '🔊'}
          </button>
          <div
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const pct = Math.round(clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1) * 100);
              onCommand({ type: 'setVolume', volumePercent: pct });
            }}
            style={{
              width: 70,
              height: 8,
              borderRadius: 4,
              background: btnPlanes.sideShade,
              border: `1.4px solid ${theme.bordersAndOutlines}`,
              overflow: 'hidden',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: `${clamp(playback.volumePercent, 0, 100)}%`,
                height: '100%',
                background: fillSpecToCss(theme.progressBar),
              }}
            />
          </div>
        </div>

        {/* Spotify Connect Device Selector Popover */}
        {connectOpen && playback.supportsSpotifyConnect && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              bottom: 54,
              width: 220,
              background: theme.widgetBackground.primary,
              border: `2px solid ${theme.bordersAndOutlines}`,
              borderRadius: 10,
              padding: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.32)',
              zIndex: 40,
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                fontFamily: "'Silkscreen', monospace",
                color: textSecondary,
                marginBottom: 6,
              }}
            >
              SPOTIFY CONNECT
            </div>
            {playback.devices.length === 0 ? (
              <div style={{ fontSize: 12, color: textPrimary }}>No active Spotify devices</div>
            ) : (
              playback.devices.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    onCommand({ type: 'transferDevice', deviceId: d.id });
                    setConnectOpen(false);
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '5px 8px',
                    marginBottom: 4,
                    borderRadius: 6,
                    border: `1.4px solid ${theme.bordersAndOutlines}`,
                    background: d.isActive ? theme.accentColor.primary : btnPlanes.topFace,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {d.isActive ? '● ' : ''}
                  {d.name} ({d.type})
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
