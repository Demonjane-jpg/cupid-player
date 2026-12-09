import React from 'react';
import {
  deriveShadedPlanes,
  ensureContrastText,
  mixHexColors,
} from '../../shared/colorEngine';
import {
  LibrarySettings,
  MusicVideoLookupResult,
  PlaybackState,
  SpotifyArtistDetail,
  SpotifyQueueState,
  SpotifyTrackItem,
  ThemePalette,
  TrackLyricsResult,
} from '../../shared/types';
import { findActiveLyricIndex } from './LyricsCanvasView';
import { MusicVideoPlayer } from './MusicVideoPlayer';

interface NowPlayingSidePanelProps {
  theme: ThemePalette;
  playback: PlaybackState;
  positionMs: number;
  librarySettings: LibrarySettings;
  artistDetail: SpotifyArtistDetail | null;
  queueState: SpotifyQueueState;
  lyrics: TrackLyricsResult | null;
  lyricsLoading: boolean;
  videoLookup: MusicVideoLookupResult | null;
  isVideoActive: boolean;
  videoStartSec: number;
  isCurrentTrackLiked: boolean;
  onActivateVideo: () => void;
  onSwitchToArtwork: (resumeSec: number) => void;
  onExpandVideoTheater: () => void;
  onOpenFullLyrics: () => void;
  onToggleLikeCurrent: () => void;
  onPlayQueueTrack: (track: SpotifyTrackItem) => void;
  onOpenSearch: () => void;
  onOpenArtist: (artistId: string) => void;
}

/**
 * Right-side Now-Playing panel matching the attached pastel Spotify reference:
 * - Track artwork OR inline Official YouTube Music Video embed
 * - Ask-before-playing / Switch-to-Video banner when available
 * - Artist info card (photo, followers, genres)
 * - Live Queue card (with "Your queue is empty / Search for something new" matching reference!)
 */
export const NowPlayingSidePanel: React.FC<NowPlayingSidePanelProps> = ({
  theme,
  playback,
  positionMs,
  librarySettings,
  artistDetail,
  queueState,
  lyrics,
  lyricsLoading,
  videoLookup,
  isVideoActive,
  videoStartSec,
  isCurrentTrackLiked,
  onActivateVideo,
  onSwitchToArtwork,
  onExpandVideoTheater,
  onOpenFullLyrics,
  onToggleLikeCurrent,
  onPlayQueueTrack,
  onOpenSearch,
  onOpenArtist,
}) => {
  const panelPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const panelBg = mixHexColors(theme.widgetBackground.primary, theme.accentColor.primary, 0.24);
  const cardBg = panelPlanes.topFace;
  const textPrimary = ensureContrastText(theme.primaryText, panelBg);
  const textSecondary = ensureContrastText(theme.secondaryText, panelBg, 3.0);

  const activeLyricIdx = findActiveLyricIndex(lyrics, positionMs);
  const previewStart = Math.max(0, activeLyricIdx >= 0 ? activeLyricIdx : 0);
  const previewLines = lyrics?.available ? lyrics.lines.slice(previewStart, previewStart + 4) : [];

  const canShowVideoPrompt =
    librarySettings.musicVideoEnabled &&
    librarySettings.musicVideoPreference !== 'audio-only' &&
    videoLookup?.available &&
    videoLookup.match &&
    !isVideoActive;

  return (
    <div
      className="cupid-scroll-pane"
      data-testid="library-now-playing-panel"
      style={{
        width: 248,
        flexShrink: 0,
        borderLeft: `2px solid ${theme.innerBorderColor}`,
        background: panelBg,
        padding: '12px 12px 16px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Header Label */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 13.5,
          fontWeight: 700,
          color: textPrimary,
        }}
      >
        <span
          style={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {playback.album || playback.artist || 'Now Playing'}
        </span>
        {isVideoActive && (
          <span
            style={{
              fontSize: 9.5,
              fontFamily: "'Silkscreen', monospace",
              padding: '2px 5px',
              borderRadius: 5,
              background: theme.accentColor.primary,
              border: `1.3px solid ${theme.bordersAndOutlines}`,
            }}
          >
            VIDEO
          </span>
        )}
      </div>

      {/* Artwork OR Official YouTube Music Video Stage */}
      {isVideoActive && videoLookup?.match ? (
        <MusicVideoPlayer
          theme={theme}
          match={videoLookup.match}
          startSec={videoStartSec}
          spotifyIsPlaying={playback.isPlaying}
          expanded={false}
          onToggleExpand={onExpandVideoTheater}
          onSwitchToArtwork={onSwitchToArtwork}
        />
      ) : (
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            borderRadius: 12,
            overflow: 'hidden',
            border: `2px solid ${theme.bordersAndOutlines}`,
            background: '#221726',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {playback.artworkUrl ? (
            <img
              src={playback.artworkUrl}
              alt={playback.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{ textAlign: 'center', color: theme.accentColor.primary }}>
              <div style={{ fontSize: 44 }}>◉</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>No Track Active</div>
            </div>
          )}
        </div>
      )}

      {/* Optional "Switch to Official Music Video (YouTube)" Prompt (Ask Before Playing) */}
      {canShowVideoPrompt && (
        <button
          type="button"
          data-testid="switch-to-video-btn"
          onClick={onActivateVideo}
          style={{
            width: '100%',
            padding: '7px 10px',
            borderRadius: 9,
            border: `2px solid ${theme.bordersAndOutlines}`,
            background: theme.accentColor.primary,
            color: ensureContrastText(theme.primaryText, theme.accentColor.primary),
            fontFamily: 'inherit',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ▶ Watch Official Video (YouTube)
        </button>
      )}

      {/* Track Title + Artist + Like Button */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: textPrimary,
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {playback.title || 'Waiting for Spotify'}
          </div>
          <button
            type="button"
            disabled={!playback.artistId}
            onClick={() => playback.artistId && onOpenArtist(playback.artistId)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              marginTop: 3,
              fontFamily: 'inherit',
              fontSize: 12.5,
              color: textSecondary,
              cursor: playback.artistId ? 'pointer' : 'default',
              textAlign: 'left',
            }}
          >
            {playback.artist || 'Play music in Spotify'}
          </button>
        </div>

        {playback.trackId && playback.hasLibraryScopes && (
          <button
            type="button"
            onClick={onToggleLikeCurrent}
            title={isCurrentTrackLiked ? 'Saved in Liked Songs' : 'Add to Liked Songs'}
            style={{
              background: cardBg,
              border: `1.6px solid ${theme.bordersAndOutlines}`,
              borderRadius: '50%',
              width: 28,
              height: 28,
              flexShrink: 0,
              cursor: 'pointer',
              color: isCurrentTrackLiked ? theme.accentColor.secondary : textPrimary,
              fontSize: 14,
            }}
          >
            {isCurrentTrackLiked ? '♥' : '+'}
          </button>
        )}
      </div>

      {/* Live Lyrics Preview Card — Fixed 148px Height so Queue & Artist Cards NEVER Jump! */}
      {Boolean(playback.title && playback.title !== 'Not Playing') && (
        <div
          data-testid="side-lyrics-preview-card"
          onClick={onOpenFullLyrics}
          style={{
            height: 148,
            flexShrink: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            background: `linear-gradient(180deg, ${theme.accentColor.primary}38 0%, ${cardBg} 100%)`,
            border: `1.8px solid ${theme.bordersAndOutlines}`,
            borderRadius: 11,
            padding: '10px 11px',
            cursor: 'pointer',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: textPrimary }}>
              Lyrics preview
            </span>
            <span
              style={{
                fontSize: 10.5,
                padding: '2px 7px',
                borderRadius: 10,
                border: `1.3px solid ${theme.bordersAndOutlines}`,
                background: panelPlanes.specular,
                color: textPrimary,
                fontWeight: 600,
              }}
            >
              Show lyrics ⤢
            </span>
          </div>
          {lyricsLoading ? (
            <div style={{ fontSize: 12, color: textSecondary, marginTop: 12 }}>
              Syncing lyrics... ♪
            </div>
          ) : lyrics?.instrumental ? (
            <div style={{ fontSize: 12, color: textSecondary, marginTop: 12 }}>
              ♫ Instrumental track
            </div>
          ) : !lyrics || !lyrics.available || previewLines.length === 0 ? (
            <div style={{ fontSize: 12, color: textSecondary, marginTop: 12 }}>
              No synced lyrics found for this song yet.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                overflow: 'hidden',
                flex: 1,
              }}
            >
              {previewLines.slice(0, 4).map((ln, idx) => (
                <div
                  key={`${ln.timeMs}-${idx}`}
                  style={{
                    fontSize: idx === 0 && lyrics?.synced ? 13 : 11.8,
                    fontWeight: idx === 0 && lyrics?.synced ? 700 : 600,
                    color: idx === 0 && lyrics?.synced ? textPrimary : textSecondary,
                    opacity: idx === 0 ? 1 : idx === 1 ? 0.85 : 0.58,
                    lineHeight: 1.28,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {ln.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Queue Card (Faithful to Reference Screenshot's "Your queue is empty" Card!) */}
      <div
        style={{
          background: cardBg,
          border: `1.8px solid ${theme.bordersAndOutlines}`,
          borderRadius: 11,
          padding: 10,
        }}
      >
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            color: textPrimary,
            marginBottom: 8,
          }}
        >
          Up Next Queue
        </div>

        {queueState.queue.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '6px 4px' }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: textPrimary, marginBottom: 8 }}>
              Your queue is empty
            </div>
            <button
              type="button"
              onClick={onOpenSearch}
              style={{
                padding: '5px 12px',
                borderRadius: 16,
                border: `1.6px solid ${theme.bordersAndOutlines}`,
                background: panelPlanes.specular,
                color: textPrimary,
                fontFamily: 'inherit',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Search for something new
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {queueState.queue.slice(0, 6).map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => onPlayQueueTrack(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 5px',
                  borderRadius: 7,
                  border: 'none',
                  background: 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: textPrimary,
                  fontFamily: 'inherit',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 5,
                    overflow: 'hidden',
                    border: `1.3px solid ${theme.bordersAndOutlines}`,
                    flexShrink: 0,
                    background: '#221726',
                  }}
                >
                  {item.artworkUrl && (
                    <img
                      src={item.artworkUrl}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: textSecondary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Artist Info Card (When Web API Artist Details Available) */}
      {artistDetail && (
        <div
          style={{
            background: cardBg,
            border: `1.8px solid ${theme.bordersAndOutlines}`,
            borderRadius: 11,
            padding: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: textPrimary, marginBottom: 6 }}>
            About the Artist
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {artistDetail.artworkUrl && (
              <img
                src={artistDetail.artworkUrl}
                alt={artistDetail.name}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                }}
              />
            )}
            <div style={{ minWidth: 0 }}>
              <button
                type="button"
                onClick={() => onOpenArtist(artistDetail.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {artistDetail.name}
              </button>
              <div style={{ fontSize: 11, color: textSecondary }}>
                {artistDetail.followers.toLocaleString()} followers
              </div>
            </div>
          </div>
          {artistDetail.genres.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 7 }}>
              {artistDetail.genres.slice(0, 3).map((g) => (
                <span
                  key={g}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 6,
                    background: panelPlanes.midFace,
                    border: `1px solid ${theme.innerBorderColor}`,
                    color: textPrimary,
                  }}
                >
                  {g}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
