import React from 'react';
import { deriveShadedPlanes, mixHexColors } from '../../../shared/colorEngine';
import { ClockFormat, PlayerScreenMode } from '../../../shared/roomCatalog';
import { TurntableKinematics } from '../../../shared/turntableMath';
import {
  MusicPlayerId,
  ThemePalette,
  TrackLyricsResult,
  TurntableSettings,
} from '../../../shared/types';
import { LiveClockSnapshot, readSystemClock } from '../../hooks/useLiveClock';
import { KnobHandlers, PlayerArtContext } from './playerShared';
import { renderPortableAndAudioGroup } from './PortableAndAudioPlayers';
import { renderScreenAndCabinetGroup } from './ScreenAndCabinetPlayers';
import { renderTurntableGroup } from './TurntablePlayers';

export interface MusicPlayerRenderProps {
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
  screenDisplayMode?: PlayerScreenMode;
  clockFormat?: ClockFormat;
  lyrics?: TrackLyricsResult | null;
  positionMs?: number;
  durationMs?: number;
  liveClock?: LiveClockSnapshot;
  /** Optional interactive rotary knob handlers (for turntable & retro knobs) */
  knobHandlers?: KnobHandlers;
}

/**
 * Unified Jewel-Toned 3D Isometric SVG Coordinator for all 19 Music Players.
 * Passes theme-harmonized shaded planes, live LRCLIB lyrics, fitted cover art,
 * and live PC system clock state to all three high-craft player art modules.
 */
export const MusicPlayerRenderer: React.FC<MusicPlayerRenderProps> = ({
  playerId,
  theme,
  envLightColor,
  envStrength,
  kinematics,
  turntableSettings,
  artworkUrl,
  isPlaying,
  volumePercent,
  reducedEffects,
  idPrefix,
  screenDisplayMode = 'auto',
  clockFormat = '12h',
  lyrics = null,
  positionMs = 0,
  durationMs = 0,
  liveClock,
  knobHandlers,
}) => {
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.outlineOpacity ?? 0.96;
  const shadowHex = theme.shadowsAndGlow.shadowColor;
  const shadowOp = theme.shadowsAndGlow.shadowOpacity;

  const angle = kinematics.vinylAngleDeg ?? 0;
  const rad = (angle * Math.PI) / 180;
  const pulse = isPlaying && !reducedEffects ? 0.5 + 0.5 * Math.sin(rad * 2.2) : 0;
  const wooferScale = isPlaying && !reducedEffects ? 1 + Math.sin(rad * 2.8) * 0.05 : 1;
  const armAngle = kinematics.tonearmAngleDeg ?? 0;
  const armLift = kinematics.tonearmLift ?? 0;

  const plinthPlanes = deriveShadedPlanes(
    theme.recordPlayerBody.primary,
    shadowHex,
    envLightColor,
    envStrength
  );
  const vinylPlanes = deriveShadedPlanes(
    theme.vinylRecord.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.25
  );
  const armPlanes = deriveShadedPlanes(
    theme.tonearm.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.45
  );
  const knobPlanes = deriveShadedPlanes(
    theme.turntableParts.knobs.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.4
  );
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.4
  );
  const creamPlanes = deriveShadedPlanes(
    mixHexColors(theme.widgetBackground.primary, '#F4E8DC', 0.45),
    shadowHex,
    envLightColor,
    envStrength * 0.35
  );
  const metalPlate = mixHexColors(
    theme.turntableParts.knobs.primary,
    theme.widgetBackground.primary,
    0.58
  );
  const litAccent = theme.turntableParts.lighting.primary;

  const ctx: PlayerArtContext = {
    playerId,
    theme,
    envLightColor,
    envStrength,
    kinematics,
    turntableSettings,
    artworkUrl,
    isPlaying,
    volumePercent,
    reducedEffects,
    idPrefix,
    knobHandlers,
    screenDisplayMode,
    clockFormat,
    lyrics,
    positionMs,
    durationMs,
    liveClock: liveClock ?? readSystemClock(),
    outline,
    outlineOp,
    shadowHex,
    shadowOp,
    angle,
    rad,
    pulse,
    wooferScale,
    armAngle,
    armLift,
    plinthPlanes,
    vinylPlanes,
    armPlanes,
    knobPlanes,
    accentPlanes,
    creamPlanes,
    metalPlate,
    litAccent,
  };

  const content =
    renderTurntableGroup(ctx) ??
    renderPortableAndAudioGroup(ctx) ??
    renderScreenAndCabinetGroup(ctx);

  return <g data-testid={`player-${playerId}`}>{content}</g>;
};
