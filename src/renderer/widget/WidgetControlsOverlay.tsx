import React from 'react';
import { clamp, deriveShadedPlanes } from '../../shared/colorEngine';
import { resolveCupidFont } from '../../shared/fonts';
import { formatTimestampMs } from '../../shared/turntableMath';
import {
  DesktopSettings,
  PlaybackState,
  RepeatMode,
  SpotifyCommand,
  ThemePalette,
} from '../../shared/types';
import { ProgressThumbGlyph } from '../components/ProgressThumbGlyph';
import { DynamicSvgFillDef, resolveSvgFillUrl } from '../components/SvgTextureDefs';

interface LowerDeckProps {
  theme: ThemePalette;
  playback: PlaybackState;
  interpolatedPositionMs: number;
  desktop: DesktopSettings;
  isWidgetHovered: boolean;
  onCommand: (cmd: SpotifyCommand) => void;
  idPrefix?: string;
}

/**
 * Renders the Title Bar (`cupid player`, gear `⚙`, `[_][□][×]`),
 * Lower Now-Playing metadata row, 3D beveled pillow transport buttons (`|◄◄`, `||/▶`, `►►|`),
 * pixel-art Secondary Control Strip (Shuffle, Repeat, Volume, Spotify Connect),
 * and interactive Star (`★`) progress scrubber bar.
 */
export const WidgetControlsOverlay: React.FC<LowerDeckProps & {
  onOpenSettings: (tab?: string) => void;
  onWindowAction: (action: 'minimize' | 'toggleShowcase' | 'close') => void;
  isPreview?: boolean;
}> = ({
  theme,
  playback,
  interpolatedPositionMs,
  desktop,
  isWidgetHovered,
  onCommand,
  onOpenSettings,
  onWindowAction,
  isPreview = false,
  idPrefix = 'w',
}) => {
  const [connectMenuOpen, setConnectMenuOpen] = React.useState(false);
  const [scrubDragMs, setScrubDragMs] = React.useState<number | null>(null);
  const scrubberTrackRef = React.useRef<SVGRectElement | null>(null);

  const btnPlanes = deriveShadedPlanes(
    theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.borderOpacity;

  const btnGradId = `${idPrefix}-btn-grad`;
  const progGradId = `${idPrefix}-prog-grad`;

  const durationMs = Math.max(0, playback.durationMs);
  const effectivePosMs =
    scrubDragMs !== null ? scrubDragMs : clamp(interpolatedPositionMs, 0, durationMs || 1);
  const progressRatio = durationMs > 0 ? clamp(effectivePosMs / durationMs, 0, 1) : 0;

  // Progress bar logical X span: 38..322 (width = 284)
  const barX = 38;
  const barWidth = 284;
  const starCenterX = barX + barWidth * progressRatio;

  const calcMsFromClientX = (clientX: number): number => {
    const el = scrubberTrackRef.current;
    if (!el || durationMs <= 0) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    return Math.round(ratio * durationMs);
  };

  const handleScrubPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    if (isPreview || durationMs <= 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubDragMs(calcMsFromClientX(e.clientX));
  };

  const handleScrubPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (scrubDragMs === null) return;
    e.stopPropagation();
    setScrubDragMs(calcMsFromClientX(e.clientX));
  };

  const handleScrubPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (scrubDragMs === null) return;
    e.stopPropagation();
    const targetMs = calcMsFromClientX(e.clientX);
    setScrubDragMs(null);
    onCommand({ type: 'seek', positionMs: targetMs });
  };

  const cycleRepeat = () => {
    const order: RepeatMode[] = ['off', 'context', 'track'];
    const next = order[(order.indexOf(playback.repeat) + 1) % order.length];
    onCommand({ type: 'setRepeat', repeat: next });
  };

  const showSecondaryBar =
    desktop.secondaryControlsMode === 'always' ||
    (desktop.secondaryControlsMode === 'hover' && (isWidgetHovered || connectMenuOpen));

  const rightTimestamp = desktop.showRemainingTime
    ? formatTimestampMs(Math.max(0, durationMs - effectivePosMs), false)
    : formatTimestampMs(durationMs, false);

  const activeFont = resolveCupidFont(theme.fontFamily);
  const titleLen = (playback.title || '').length;
  const titleFontSize = Math.round((titleLen > 16 ? 20.5 : 24) * activeFont.sizeScale * 10) / 10;
  const titleNeedsMarquee = titleLen > 23;

  return (
    <g>
      <defs>
        <DynamicSvgFillDef id={btnGradId} spec={theme.buttonsAndControls} />
        <DynamicSvgFillDef id={progGradId} spec={theme.progressBar} />
        <clipPath id={`${idPrefix}-art-thumb-clip`}>
          <rect x="44" y="403" width="58" height="58" rx="8" />
        </clipPath>
        <clipPath id={`${idPrefix}-title-text-clip`}>
          <rect x="114" y="420" width="206" height="29" />
        </clipPath>
      </defs>

      {/* ============================================================
          1. TITLE BAR (`cupid player` + Gear `⚙` + `[_][□][×]`)
         ============================================================ */}
      {/* Title Text — crisp 400-weight pixel stroke matching reference blueprint */}
      <text
        x="33"
        y="50"
        fontFamily={activeFont.cssFamily}
        fontSize={Math.round(20.5 * activeFont.sizeScale * 10) / 10}
        fontWeight="400"
        letterSpacing="0.4"
        fill={theme.primaryText}
        fillOpacity={theme.primaryTextOpacity}
        style={{ userSelect: 'none' }}
      >
        cupid player
      </text>

      {/* Settings Gear Icon (`⚙`) — mathematically symmetric 8-tooth cog with dead-center hole */}
      <g transform="translate(236, 44)">
        <g
          className="cupid-interactive-icon"
          role="button"
          aria-label="Open Settings"
          data-testid="open-settings-btn"
          onClick={(e) => {
            e.stopPropagation();
            onOpenSettings('appearance');
          }}
          style={{ cursor: 'pointer' }}
        >
          <rect x="-11" y="-11" width="22" height="22" fill="transparent" />
          {/* 8 symmetric teeth radiating cleanly around (0, 0) */}
          <g fill={theme.primaryText} fillOpacity={theme.primaryTextOpacity}>
            {[0, 45, 90, 135].map((deg) => (
              <rect
                key={deg}
                x="-1.8"
                y="-8.8"
                width="3.6"
                height="17.6"
                rx="0.9"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="6.2" />
          </g>
          {/* Dead-center inner gear cutout */}
          <circle cx="0" cy="0" r="2.75" fill={theme.widgetBackground.primary} />
        </g>
      </g>

      {/* Window Buttons: Minimize `[_]`, Showcase `[□]`, Close `[×]` */}
      {[
        {
          key: 'minimize' as const,
          x: 254,
          label: 'Minimize Widget',
          glyph: (
            <line
              x1="6"
              y1="14.5"
              x2="16"
              y2="14.5"
              stroke={theme.primaryText}
              strokeWidth="1.9"
              strokeLinecap="square"
            />
          ),
        },
        {
          key: 'toggleShowcase' as const,
          x: 280,
          label: 'Toggle Showcase Scale',
          glyph: (
            <rect
              x="6"
              y="5"
              width="10"
              height="10"
              fill="none"
              stroke={theme.primaryText}
              strokeWidth="1.7"
            />
          ),
        },
        {
          key: 'close' as const,
          x: 306,
          label: 'Close Widget',
          glyph: (
            <g stroke={theme.primaryText} strokeWidth="1.8" strokeLinecap="round">
              <line x1="6.5" y1="5.5" x2="15.5" y2="14.5" />
              <line x1="15.5" y1="5.5" x2="6.5" y2="14.5" />
            </g>
          ),
        },
      ].map((b) => (
        <g key={b.key} transform={`translate(${b.x}, 34)`}>
          <g
            className="cupid-win-btn"
            role="button"
            aria-label={b.label}
            onClick={(e) => {
              e.stopPropagation();
              onWindowAction(b.key);
            }}
            style={{ cursor: 'pointer' }}
          >
            {/* 3D Bevel Shadow */}
            <rect
              x="0"
              y="1.5"
              width="22"
              height="20"
              rx="3"
              fill={btnPlanes.sideShade}
            />
            <rect
              x="0"
              y="0"
              width="22"
              height="20"
              rx="3"
              fill={resolveSvgFillUrl(btnGradId, theme.buttonsAndControls)}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.6"
            />
            <line x1="2" y1="2" x2="20" y2="2" stroke={btnPlanes.specular} strokeWidth="1.3" />
            {b.glyph}
          </g>
        </g>
      ))}

      {/* ============================================================
          2. SECONDARY PIXEL CONTROL STRIP (Shuffle, Repeat, Volume, Spotify Connect)
         ============================================================ */}
      {showSecondaryBar && (
        <g
          transform="translate(38, 342)"
          className="cupid-secondary-strip"
          onClick={(e) => e.stopPropagation()}
        >
          <rect
            x="0"
            y="0"
            width="284"
            height="26"
            rx="7"
            fill={theme.widgetBackground.primary}
            fillOpacity="0.93"
            stroke={outline}
            strokeWidth="1.5"
          />
          {/* Shuffle Button */}
          <g
            transform="translate(10, 4)"
            role="button"
            aria-label="Toggle Shuffle"
            data-testid="shuffle-btn"
            style={{ cursor: 'pointer' }}
            onClick={() => onCommand({ type: 'setShuffle', shuffle: !playback.shuffle })}
          >
            <rect
              x="0"
              y="0"
              width="34"
              height="18"
              rx="4"
              fill={playback.shuffle ? theme.accentColor.primary : btnPlanes.topFace}
              stroke={outline}
              strokeWidth="1.2"
            />
            <text
              x="17"
              y="12.5"
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="'Silkscreen', monospace"
              fill={theme.primaryText}
            >
              SHUF
            </text>
          </g>

          {/* Repeat Button */}
          <g
            transform="translate(50, 4)"
            role="button"
            aria-label="Cycle Repeat Mode"
            data-testid="repeat-btn"
            style={{ cursor: 'pointer' }}
            onClick={cycleRepeat}
          >
            <rect
              x="0"
              y="0"
              width="38"
              height="18"
              rx="4"
              fill={playback.repeat !== 'off' ? theme.accentColor.primary : btnPlanes.topFace}
              stroke={outline}
              strokeWidth="1.2"
            />
            <text
              x="19"
              y="12.5"
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="'Silkscreen', monospace"
              fill={theme.primaryText}
            >
              {playback.repeat === 'track' ? 'RPT1' : playback.repeat === 'context' ? 'RPT' : 'OFF'}
            </text>
          </g>

          {/* Compact Volume Bar */}
          <g transform="translate(98, 5)">
            <text
              x="0"
              y="11.5"
              fontSize="8.5"
              fontFamily="'Silkscreen', monospace"
              fill={theme.secondaryText}
            >
              VOL
            </text>
            <g
              transform="translate(26, 4)"
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
                onCommand({ type: 'setVolume', volumePercent: Math.round(ratio * 100) });
              }}
            >
              <rect
                x="0"
                y="0"
                width="74"
                height="8"
                rx="4"
                fill={btnPlanes.sideShade}
                stroke={outline}
                strokeWidth="1.2"
              />
              <rect
                x="0"
                y="0"
                width={Math.max(6, (74 * clamp(playback.volumePercent, 0, 100)) / 100)}
                height="8"
                rx="4"
                fill={theme.progressBar.primary}
                stroke={outline}
                strokeWidth="1.1"
              />
            </g>
          </g>

          {/* Spotify Connect Button */}
          <g
            transform="translate(208, 4)"
            role="button"
            aria-label="Spotify Connect Devices"
            data-testid="connect-btn"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              if (!playback.supportsSpotifyConnect) {
                onOpenSettings('spotify');
                return;
              }
              onCommand({ type: 'refreshDevices' });
              setConnectMenuOpen((v) => !v);
            }}
          >
            <rect
              x="0"
              y="0"
              width="68"
              height="18"
              rx="4"
              fill={playback.activeDevice ? theme.accentColor.primary : btnPlanes.topFace}
              stroke={outline}
              strokeWidth="1.2"
            />
            <text
              x="34"
              y="12.5"
              textAnchor="middle"
              fontSize="8"
              fontFamily="'Silkscreen', monospace"
              fill={theme.primaryText}
            >
              {playback.supportsSpotifyConnect ? 'CONNECT' : 'LINK API'}
            </text>
          </g>

          {/* Spotify Connect Device Popover */}
          {connectMenuOpen && playback.supportsSpotifyConnect && (
            <g transform="translate(132, -88)">
              <rect
                x="0"
                y="0"
                width="152"
                height="82"
                rx="6"
                fill={theme.widgetBackground.primary}
                stroke={outline}
                strokeWidth="1.7"
              />
              <text
                x="8"
                y="14"
                fontSize="8.5"
                fontFamily="'Silkscreen', monospace"
                fill={theme.secondaryText}
              >
                SPOTIFY CONNECT
              </text>
              {playback.devices.length === 0 ? (
                <text
                  x="8"
                  y="38"
                  fontSize="9"
                  fontFamily="'Pixelify Sans', sans-serif"
                  fill={theme.primaryText}
                >
                  No active devices found
                </text>
              ) : (
                playback.devices.slice(0, 3).map((dev, i) => (
                  <g
                    key={dev.id}
                    transform={`translate(6, ${20 + i * 19})`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onCommand({ type: 'transferDevice', deviceId: dev.id });
                      setConnectMenuOpen(false);
                    }}
                  >
                    <rect
                      x="0"
                      y="0"
                      width="140"
                      height="16"
                      rx="3"
                      fill={dev.isActive ? theme.accentColor.primary : btnPlanes.topFace}
                      stroke={outline}
                      strokeWidth="1"
                    />
                    <text
                      x="6"
                      y="11.5"
                      fontSize="9.5"
                      fontFamily="'Pixelify Sans', sans-serif"
                      fill={theme.primaryText}
                    >
                      {`${dev.isActive ? '● ' : ''}${dev.name.slice(0, 18)}`}
                    </text>
                  </g>
                ))
              )}
            </g>
          )}
        </g>
      )}

      {/* ============================================================
          3. TRACK METADATA ROW (Album Art Thumbnail + "now playing.." + Title + Artist)
         ============================================================ */}
      {/* Rounded Square Album Artwork Frame */}
      <rect
        x="43"
        y="402"
        width="60"
        height="60"
        rx="9"
        fill={btnPlanes.deepShade}
        opacity="0.45"
      />
      <g clipPath={`url(#${idPrefix}-art-thumb-clip)`}>
        {playback.artworkUrl ? (
          <image
            href={playback.artworkUrl}
            x="44"
            y="403"
            width="58"
            height="58"
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          /* Cozy Pixel-Art Fallback Cover When Waiting for Track */
          <g>
            <rect x="44" y="403" width="58" height="58" fill="#2A1C28" />
            <circle cx="73" cy="432" r="20" fill="#462C3E" stroke={theme.accentColor.primary} strokeWidth="1.5" />
            <circle cx="73" cy="432" r="7" fill={theme.accentColor.primary} />
            <circle cx="73" cy="432" r="2" fill="#2A1C28" />
          </g>
        )}
      </g>
      <rect
        x="44"
        y="403"
        width="58"
        height="58"
        rx="8"
        fill="none"
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="2"
      />

      {/* Status Header ("now playing..") */}
      <text
        x="114"
        y="416"
        fontFamily={activeFont.cssFamily}
        fontSize={Math.round(12.5 * activeFont.sizeScale * 10) / 10}
        fill={theme.secondaryText}
        fillOpacity={theme.secondaryTextOpacity}
      >
        {playback.isPlaying
          ? 'now playing..'
          : playback.isSpotifyRunning
            ? 'paused..'
            : 'waiting for spotify..'}
      </text>

      {/* Live Song Title (Smooth CSS Marquee if Long) */}
      <g clipPath={`url(#${idPrefix}-title-text-clip)`}>
        <text
          x="114"
          y="442"
          fontFamily={activeFont.cssFamily}
          fontSize={titleFontSize}
          fontWeight="400"
          fill={theme.primaryText}
          fillOpacity={theme.primaryTextOpacity}
          className={titleNeedsMarquee ? 'cupid-marquee-svg' : undefined}
          data-testid="track-title"
        >
          {playback.title || 'Lovers Rock'}
        </text>
      </g>

      {/* Artist Line ("by ...") */}
      <text
        x="114"
        y="461"
        fontFamily={activeFont.cssFamily}
        fontSize={Math.round(14 * activeFont.sizeScale * 10) / 10}
        fill={theme.secondaryText}
        fillOpacity={theme.secondaryTextOpacity}
        data-testid="track-artist"
      >
        {playback.artist
          ? playback.artist.toLowerCase().startsWith('by ')
            ? playback.artist
            : `by ${playback.artist}`
          : 'by Spotify'}
      </text>

      {/* ============================================================
          4. THREE BEVELED 3D PIXEL PILLOW TRANSPORT BUTTONS
         ============================================================ */}
      {[
        {
          id: 'prev',
          x: 68,
          label: 'Previous Track',
          testId: 'prev-btn',
          onClick: () => onCommand({ type: 'previous' }),
          icon: (
            <g fill={theme.primaryText} fillOpacity={theme.primaryTextOpacity}>
              <rect x="20" y="13" width="2.6" height="14" rx="0.8" />
              <polygon points="31,13 22.5,20 31,27" />
              <polygon points="40,13 31.5,20 40,27" />
            </g>
          ),
        },
        {
          id: 'playPause',
          x: 150,
          label: playback.isPlaying ? 'Pause' : 'Play',
          testId: 'play-pause-btn',
          onClick: () => onCommand({ type: 'togglePlayPause' }),
          icon: playback.isPlaying ? (
            <g fill={theme.primaryText} fillOpacity={theme.primaryTextOpacity}>
              <rect x="24" y="12.5" width="4.2" height="15" rx="1" />
              <rect x="31.8" y="12.5" width="4.2" height="15" rx="1" />
            </g>
          ) : (
            <polygon
              points="25,12 38,20 25,28"
              fill={theme.primaryText}
              fillOpacity={theme.primaryTextOpacity}
            />
          ),
        },
        {
          id: 'next',
          x: 232,
          label: 'Next Track',
          testId: 'next-btn',
          onClick: () => onCommand({ type: 'next' }),
          icon: (
            <g fill={theme.primaryText} fillOpacity={theme.primaryTextOpacity}>
              <polygon points="20,13 28.5,20 20,27" />
              <polygon points="29,13 37.5,20 29,27" />
              <rect x="37.5" y="13" width="2.6" height="14" rx="0.8" />
            </g>
          ),
        },
      ].map((btn) => (
        <g key={btn.id} transform={`translate(${btn.x}, 480)`}>
          {/* Inner interactive group keeps CSS :active translateY(2px) strictly relative to (0,0) */}
          <g
            className="cupid-pillow-btn"
            role="button"
            aria-label={btn.label}
            data-testid={btn.testId}
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              btn.onClick();
            }}
          >
            {/* Soft Outer Drop Shadow */}
            <rect
              x="0"
              y="4"
              width="60"
              height="40"
              rx="11"
              fill={theme.shadowsAndGlow.shadowColor}
              opacity={theme.shadowsAndGlow.shadowOpacity * 0.45}
            />
            {/* 3D Bottom Bevel Thickness Lip */}
            <rect
              x="0"
              y="2.5"
              width="60"
              height="40"
              rx="11"
              fill={btnPlanes.sideShade}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.8"
            />
            {/* Main Pillow Cap Face */}
            <rect
              x="0"
              y="0"
              width="60"
              height="39"
              rx="11"
              fill={resolveSvgFillUrl(btnGradId, theme.buttonsAndControls)}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.8"
            />
            {/* Top Inner Specular Highlight */}
            <path
              d="M 9,3 L 51,3"
              stroke={btnPlanes.specular}
              strokeOpacity="0.88"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {btn.icon}
          </g>
        </g>
      ))}

      {/* ============================================================
          5. INTERACTIVE PLAYBACK PROGRESS BAR + 5-POINT YELLOW STAR (`★`) + TIMESTAMPS
         ============================================================ */}
      <g
        onPointerDown={handleScrubPointerDown}
        onPointerMove={handleScrubPointerMove}
        onPointerUp={handleScrubPointerUp}
        onPointerCancel={handleScrubPointerUp}
        style={{ cursor: durationMs > 0 ? 'pointer' : 'default' }}
        data-testid="progress-scrubber"
      >
        {/* Invisible Generous Hit Area for Effortless Scrubbing */}
        <rect
          ref={scrubberTrackRef}
          x={barX}
          y="540"
          width={barWidth}
          height="22"
          fill="transparent"
        />

        {/* Recessed Track Background */}
        <rect
          x={barX}
          y="548"
          width={barWidth}
          height="6.5"
          rx="3.25"
          fill={btnPlanes.sideShade}
          fillOpacity="0.65"
          stroke={outline}
          strokeOpacity={outlineOp * 0.85}
          strokeWidth="1.5"
        />

        {/* Active Filled Progress Segment */}
        {progressRatio > 0.005 && (
          <rect
            x={barX}
            y="548"
            width={Math.max(6, barWidth * progressRatio)}
            height="6.5"
            rx="3.25"
            fill={resolveSvgFillUrl(progGradId, theme.progressBar)}
            stroke={outline}
            strokeOpacity={outlineOp * 0.9}
            strokeWidth="1.4"
          />
        )}

        {/* Custom Pixel-Art Progress Handle Symbol (Star, Heart, Moon, Sparkle, Flower, Note, Bow, Vinyl, Cat, Cherry) */}
        <g transform={`translate(${starCenterX.toFixed(2)}, 551.2)`}>
          <ProgressThumbGlyph
            symbol={theme.progressThumbSymbol || 'star'}
            fillColor={theme.progressStarColor}
            outlineColor={outline}
            outlineOpacity={outlineOp}
            accentColor={theme.accentColor.primary}
            shadowColor={theme.shadowsAndGlow.shadowColor}
          />
        </g>
      </g>

      {/* Current Time & Total Song Duration Timestamps */}
      <text
        x="38"
        y="574"
        fontFamily="'Pixelify Sans', 'Silkscreen', monospace"
        fontSize="12"
        fill={theme.secondaryText}
        fillOpacity={theme.secondaryTextOpacity}
        data-testid="current-time"
      >
        {formatTimestampMs(effectivePosMs, false)}
      </text>
      <text
        x="322"
        y="574"
        textAnchor="end"
        fontFamily="'Pixelify Sans', 'Silkscreen', monospace"
        fontSize="12"
        fill={theme.secondaryText}
        fillOpacity={theme.secondaryTextOpacity}
        data-testid="total-duration"
      >
        {rightTimestamp}
      </text>
    </g>
  );
};
