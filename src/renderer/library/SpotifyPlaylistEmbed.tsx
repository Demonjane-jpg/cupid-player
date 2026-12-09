import React from 'react';
import { deriveShadedPlanes, ensureContrastText } from '../../shared/colorEngine';
import { SpotifyTrackItem, ThemePalette } from '../../shared/types';

interface SpotifyPlaylistEmbedProps {
  playlistId: string;
  playlistName: string;
  theme: ThemePalette;
  isNight: boolean;
  embedEnabled: boolean;
  viewTab: 'embed' | 'queue';
  queueTracks: SpotifyTrackItem[];
  onChangeTab: (tab: 'embed' | 'queue') => void;
  onPlayPlaylist: () => void;
  renderQueueTrackTable: (tracks: SpotifyTrackItem[]) => React.ReactNode;
}

/**
 * Official Spotify Embed Tracklist + Cupid-Themed Live Queue Mirror for followed/non-owned
 * playlists whose REST tracklist is restricted by Spotify's 2026 Development Mode rules.
 */
export const SpotifyPlaylistEmbed: React.FC<SpotifyPlaylistEmbedProps> = ({
  playlistId,
  playlistName,
  theme,
  isNight,
  embedEnabled,
  viewTab,
  queueTracks,
  onChangeTab,
  onPlayPlaylist,
  renderQueueTrackTable,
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

  const effectiveTab = embedEnabled ? viewTab : 'queue';
  const embedSrc = `https://open.spotify.com/embed/playlist/${encodeURIComponent(
    playlistId
  )}?utm_source=generator&theme=${isNight ? 0 : 1}`;

  return (
    <div data-testid="spotify-restricted-playlist-view" style={{ marginTop: 10 }}>
      {/* Mode Switcher Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
          padding: '8px 10px',
          borderRadius: 10,
          border: `1.6px solid ${theme.bordersAndOutlines}`,
          background: shellPlanes.midFace,
          marginBottom: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {embedEnabled && (
            <button
              type="button"
              data-testid="tab-embed-tracklist"
              onClick={() => onChangeTab('embed')}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                border: `1.5px solid ${theme.bordersAndOutlines}`,
                background: effectiveTab === 'embed' ? accentPlanes.midFace : btnPlanes.topFace,
                color:
                  effectiveTab === 'embed'
                    ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                    : textPrimary,
                fontFamily: 'inherit',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ▤ Tracklist Preview (Spotify Embed)
            </button>
          )}
          <button
            type="button"
            data-testid="tab-live-queue-mirror"
            onClick={() => onChangeTab('queue')}
            style={{
              padding: '4px 10px',
              borderRadius: 8,
              border: `1.5px solid ${theme.bordersAndOutlines}`,
              background: effectiveTab === 'queue' ? accentPlanes.midFace : btnPlanes.topFace,
              color:
                effectiveTab === 'queue'
                  ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                  : textPrimary,
              fontFamily: 'inherit',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ☰ Live Queue Tracks ({queueTracks.length})
          </button>
        </div>

        <span style={{ fontSize: 11, color: textSecondary }}>
          Use <strong>▶ Play</strong> above for full Premium playback
        </span>
      </div>

      {effectiveTab === 'embed' && embedEnabled ? (
        <div
          data-testid="spotify-playlist-embed-frame"
          style={{
            borderRadius: 12,
            overflow: 'hidden',
            border: `2px solid ${theme.bordersAndOutlines}`,
            background: shellPlanes.midFace,
            boxShadow: `0 4px 0 ${shellPlanes.sideShade}`,
          }}
        >
          <iframe
            title={`${playlistName} — Spotify Tracklist`}
            src={embedSrc}
            width="100%"
            height="430"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            style={{ display: 'block', border: 'none' }}
          />
        </div>
      ) : queueTracks.length > 0 ? (
        <div>
          <div style={{ fontSize: 12, color: textSecondary, marginBottom: 6 }}>
            Showing your live Spotify playback queue — click any track to play, like with ♥, or add
            to your own playlists:
          </div>
          {renderQueueTrackTable(queueTracks)}
        </div>
      ) : (
        <div
          style={{
            padding: '24px 16px',
            borderRadius: 12,
            border: `1.8px solid ${theme.bordersAndOutlines}`,
            background: shellPlanes.midFace,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: textPrimary, marginBottom: 6 }}>
            Press ▶ Play to stream this playlist & populate Live Queue Tracks
          </div>
          <div style={{ fontSize: 12, color: textSecondary, marginBottom: 12 }}>
            Spotify restricts static tracklist APIs for non-owned playlists in Developer Mode, so
            playing it loads its live upcoming tracks right here!
          </div>
          <button
            type="button"
            onClick={onPlayPlaylist}
            style={{
              padding: '6px 14px',
              borderRadius: 10,
              border: `1.8px solid ${theme.bordersAndOutlines}`,
              background: accentPlanes.midFace,
              color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
              fontFamily: 'inherit',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ▶ Play "{playlistName}" Now
          </button>
        </div>
      )}
    </div>
  );
};
