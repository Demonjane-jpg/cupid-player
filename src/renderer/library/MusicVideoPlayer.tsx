import React, { useEffect, useRef, useState } from 'react';
import { deriveShadedPlanes, ensureContrastText } from '../../shared/colorEngine';
import { MusicVideoMatch, ThemePalette } from '../../shared/types';

interface MusicVideoPlayerProps {
  theme: ThemePalette;
  match: MusicVideoMatch;
  startSec: number;
  spotifyIsPlaying: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onSwitchToArtwork: (resumeTimeSec: number) => void;
}

/**
 * Official YouTube IFrame Player embed (`youtube-nocookie.com`) with strict
 * zero-duplicate-audio enforcement:
 * - Starts at the preserved Spotify playback timestamp (`startSec`).
 * - Listens for YouTube IFrame API time updates so switching back to album art
 *   restores playback position cleanly.
 * - Immediately pauses the YouTube iframe if Spotify audio resumes externally.
 */
export const MusicVideoPlayer: React.FC<MusicVideoPlayerProps> = ({
  theme,
  match,
  startSec,
  spotifyIsPlaying,
  expanded,
  onToggleExpand,
  onSwitchToArtwork,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastVideoTimeRef = useRef<number>(Math.max(0, startSec));
  const [isFullscreen, setIsFullscreen] = useState(false);

  const planes = deriveShadedPlanes(theme.widgetBackground.primary, theme.shadowsAndGlow.shadowColor);
  const textCol = ensureContrastText(theme.primaryText, planes.topFace);

  const sendYtCommand = (func: string, args: unknown[] = []) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    } catch {
      // Ignore cross-origin postMessage startup race
    }
  };

  // Never play duplicate audio streams: pause YouTube immediately if Spotify starts playing!
  useEffect(() => {
    if (spotifyIsPlaying) {
      sendYtCommand('pauseVideo');
    }
  }, [spotifyIsPlaying]);

  // Listen to YouTube IFrame postMessage infoDelivery to track video position
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (typeof e.data !== 'string') return;
      try {
        const parsed = JSON.parse(e.data);
        if (parsed?.event === 'infoDelivery' && typeof parsed?.info?.currentTime === 'number') {
          lastVideoTimeRef.current = parsed.info.currentTime;
        }
      } catch {
        // Ignore unrelated postMessages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const embedSrc = `${match.embedUrl}&autoplay=1&start=${Math.max(0, Math.floor(startSec))}`;

  return (
    <div
      ref={containerRef}
      data-testid="music-video-stage"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: expanded ? '100%' : 'auto',
        background: '#120C14',
        borderRadius: 12,
        border: `2px solid ${theme.bordersAndOutlines}`,
        overflow: 'hidden',
      }}
    >
      {/* Attribution & Controls Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '5px 8px',
          background: planes.topFace,
          borderBottom: `1.5px solid ${theme.bordersAndOutlines}`,
          fontSize: 11,
          color: textCol,
        }}
      >
        <span
          title={match.title}
          style={{
            fontWeight: 700,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          ▶ Official YouTube Video
        </span>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Return to Side Panel' : 'Expand Video in Window'}
            data-testid="video-expand-btn"
            style={{
              background: theme.buttonsAndControls.primary,
              color: textCol,
              border: `1.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 10.5,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {expanded ? 'Shrink' : 'Expand'}
          </button>
          <button
            type="button"
            onClick={() => void handleFullscreen()}
            title="Toggle Fullscreen"
            style={{
              background: theme.buttonsAndControls.primary,
              color: textCol,
              border: `1.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 10.5,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? 'Exit FS' : '⛶'}
          </button>
          <button
            type="button"
            onClick={() => {
              sendYtCommand('pauseVideo');
              onSwitchToArtwork(lastVideoTimeRef.current);
            }}
            title="Switch back to Album Artwork & Spotify Audio"
            data-testid="video-to-artwork-btn"
            style={{
              background: theme.accentColor.primary,
              color: textCol,
              border: `1.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 10.5,
              fontWeight: 700,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            Artwork
          </button>
        </div>
      </div>

      {/* Official YouTube IFrame Embed */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          flex: expanded ? 1 : undefined,
          aspectRatio: expanded ? undefined : '16 / 10',
          background: '#000',
        }}
      >
        <iframe
          ref={iframeRef}
          src={embedSrc}
          title={match.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={() => {
            // Subscribe to YouTube IFrame API events so currentTime updates stream in
            try {
              iframeRef.current?.contentWindow?.postMessage(
                JSON.stringify({ event: 'listening', id: 1 }),
                '*'
              );
            } catch {}
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 'none',
          }}
        />
      </div>
    </div>
  );
};
