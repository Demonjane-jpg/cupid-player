import React from 'react';
import { ShadedPlanes } from '../../../shared/colorEngine';
import { ClockFormat, PlayerScreenMode } from '../../../shared/roomCatalog';
import { TurntableKinematics } from '../../../shared/turntableMath';
import {
  MusicPlayerId,
  ThemePalette,
  TrackLyricsResult,
  TurntableSettings,
} from '../../../shared/types';
import { getActiveLyricSnippet, wrapLyricText } from '../../hooks/useActiveTrackLyrics';
import { LiveClockSnapshot } from '../../hooks/useLiveClock';

export interface KnobHandlers {
  knobHover: boolean;
  knobDragging: boolean;
  setKnobHover: (v: boolean) => void;
  onPointerDown: (e: React.PointerEvent<SVGGElement>) => void;
  onPointerMove: (e: React.PointerEvent<SVGGElement>) => void;
  onPointerUp: (e: React.PointerEvent<SVGGElement>) => void;
  onWheel: (e: React.WheelEvent<SVGGElement>) => void;
}

export interface PlayerArtContext {
  playerId: MusicPlayerId;
  theme: ThemePalette;
  envLightColor: string;
  envStrength: number;
  kinematics: TurntableKinematics;
  turntableSettings: TurntableSettings;
  artworkUrl: string | null;
  isPlaying: boolean;
  volumePercent: number;
  reducedEffects: boolean;
  idPrefix: string;
  knobHandlers?: KnobHandlers;
  // Live Lyrics & PC Clock context
  screenDisplayMode: PlayerScreenMode;
  clockFormat: ClockFormat;
  lyrics: TrackLyricsResult | null;
  positionMs: number;
  durationMs: number;
  liveClock: LiveClockSnapshot;
  // Shared precomputed style values
  outline: string;
  outlineOp: number;
  shadowHex: string;
  shadowOp: number;
  angle: number;
  rad: number;
  pulse: number;
  wooferScale: number;
  armAngle: number;
  armLift: number;
  plinthPlanes: ShadedPlanes;
  vinylPlanes: ShadedPlanes;
  armPlanes: ShadedPlanes;
  knobPlanes: ShadedPlanes;
  accentPlanes: ShadedPlanes;
  creamPlanes: ShadedPlanes;
  metalPlate: string;
  litAccent: string;
}

/**
 * Shared prismatic crystal-glass screen renderer for all screen-equipped players
 * (Retro TV, Retro Computer, Retro Arcade, iPod Classic, Cyberpunk HUD).
 *
 * Supports all 3 user-selectable screen modes:
 * - 'auto': Shows live synced lyrics when available, smoothly falling back to fitted album art.
 * - 'lyrics': Prefers live synced lyrics with soft tinted cover backdrop (graceful fallback if unavailable).
 * - 'artwork': Always renders crisp edge-to-edge fitted album cover art.
 */
export const PlayerGlassScreen: React.FC<{
  ctx: PlayerArtContext;
  clipId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
  showEq?: boolean;
}> = ({ ctx, clipId, x, y, w, h, rx, showEq = true }) => {
  const {
    theme,
    artworkUrl,
    isPlaying,
    reducedEffects,
    rad,
    accentPlanes,
    outline,
    outlineOp,
    screenDisplayMode,
    lyrics,
    positionMs,
    durationMs,
    litAccent,
  } = ctx;

  const coverSide = Math.max(w, h);
  const snippet = getActiveLyricSnippet(lyrics, positionMs, durationMs);
  const shouldShowLyrics =
    (screenDisplayMode === 'lyrics' && (snippet.hasLyrics || snippet.instrumental)) ||
    (screenDisplayMode === 'auto' && snippet.hasLyrics);

  // Adaptive typography based on screen width & height
  const isCompact = w < 56 || h < 38;
  const activeFontSize = isCompact ? 5.2 : w >= 72 ? 6.8 : 6.0;
  const subFontSize = activeFontSize * 0.78;
  const maxChars = Math.max(10, Math.floor((w - 8) / (activeFontSize * 0.56)));
  const activeLines = shouldShowLyrics
    ? wrapLyricText(snippet.current, maxChars, isCompact ? 2 : 3)
    : [];
  const nextLine =
    shouldShowLyrics && !isCompact && snippet.next
      ? wrapLyricText(snippet.next, Math.floor(maxChars * 1.1), 1)[0] ?? ''
      : '';

  return (
    <g data-testid={`player-screen-${ctx.playerId}`} data-screen-content={shouldShowLyrics ? 'lyrics' : 'artwork'}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={w} height={h} rx={rx} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {/* Starry Night Base Fallback */}
        <rect x={x} y={y} width={w} height={h} fill={theme.nightScenery.skyTop} />
        <rect
          x={x}
          y={y + h * 0.54}
          width={w}
          height={h * 0.46}
          fill={theme.nightScenery.skyBottom}
          opacity="0.72"
        />
        {!artworkUrl && !shouldShowLyrics && (
          <g>
            <circle
              cx={x + w * 0.74}
              cy={y + h * 0.27}
              r={Math.min(w, h) * 0.12}
              fill={theme.nightScenery.celestialPrimary}
            />
            <circle
              cx={x + w * 0.79}
              cy={y + h * 0.23}
              r={Math.min(w, h) * 0.1}
              fill={theme.nightScenery.skyTop}
            />
            <circle cx={x + w * 0.24} cy={y + h * 0.3} r="1.2" fill={theme.nightScenery.celestialSecondary} />
            <circle cx={x + w * 0.48} cy={y + h * 0.2} r="1" fill={theme.nightScenery.celestialSecondary} />
          </g>
        )}

        {/* Edge-to-Edge Fitted Album Cover Art (Full Opacity in Art Mode, Softly Dimmed Backdrop in Lyrics Mode) */}
        {artworkUrl && (
          <image
            href={artworkUrl}
            x={x + (w - coverSide) / 2}
            y={y + (h - coverSide) / 2}
            width={coverSide}
            height={coverSide}
            preserveAspectRatio="xMidYMid slice"
            opacity={shouldShowLyrics ? '0.28' : '0.94'}
          />
        )}

        {/* Live Synchronized Lyrics Layer (Fitted Cleanly Inside Screen Bounds!) */}
        {shouldShowLyrics && (
          <g data-testid="player-screen-lyrics">
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="#191124"
              opacity={artworkUrl ? '0.62' : '0.45'}
            />
            {activeLines.map((line, idx) => {
              const lineStep = activeFontSize * 1.28;
              const blockH = activeLines.length * lineStep;
              const baseY =
                y +
                (h - (showEq && isPlaying ? 9 : 0)) / 2 -
                blockH / 2 +
                activeFontSize * 0.92 +
                idx * lineStep -
                (nextLine ? subFontSize * 0.55 : 0);
              return (
                <text
                  key={idx}
                  x={x + w / 2}
                  y={baseY}
                  textAnchor="middle"
                  fontFamily="var(--cupid-font-family)"
                  fontSize={activeFontSize}
                  fontWeight="700"
                  fill="#FFF8F4"
                >
                  {line}
                </text>
              );
            })}
            {nextLine && (
              <text
                x={x + w / 2}
                y={y + h - (showEq && isPlaying ? 12 : 6)}
                textAnchor="middle"
                fontFamily="var(--cupid-font-family)"
                fontSize={subFontSize}
                fontWeight="500"
                fill={litAccent}
                opacity="0.72"
              >
                {nextLine}
              </text>
            )}
          </g>
        )}

        {/* Subtle Animated EQ Strip at Screen Bottom */}
        {showEq && isPlaying && !reducedEffects && (
          <g opacity={shouldShowLyrics ? '0.72' : '0.88'}>
            {[0, 1, 2, 3, 4].map((i) => {
              const maxH = shouldShowLyrics ? Math.min(8, h * 0.14) : h * 0.22;
              const bh = Math.max(
                2.5,
                Math.round((0.26 + 0.74 * Math.abs(Math.sin(rad * (2.1 + i * 0.4) + i))) * maxH)
              );
              const bw = (w - 14) / 5;
              return (
                <rect
                  key={i}
                  x={x + 7 + i * bw}
                  y={y + h - 2.5 - bh}
                  width={Math.max(3, bw - 3)}
                  height={bh}
                  rx="1"
                  fill={i % 2 === 0 ? theme.progressStarColor : accentPlanes.topFace}
                />
              );
            })}
          </g>
        )}

        {/* Prismatic Crystal Glass Reflections (Image 3 Aesthetic!) */}
        <path
          d={`M ${x + 2},${y + h * 0.36} L ${x + w * 0.38},${y + 2} L ${x + w * 0.54},${y + 2} L ${x + 2},${y + h * 0.52} Z`}
          fill="#FFFFFF"
          opacity="0.16"
        />
        <path
          d={`M ${x + w * 0.68},${y + 2} L ${x + w * 0.8},${y + 2} L ${x + w * 0.26},${y + h - 2} L ${x + w * 0.18},${y + h - 2} Z`}
          fill="#FFD6EC"
          opacity="0.09"
        />
      </g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill="none"
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.7"
      />
    </g>
  );
};
