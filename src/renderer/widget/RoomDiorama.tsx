import React from 'react';
import {
  clamp,
  deriveShadedPlanes,
  interpolateScenery,
  mixHexColors,
} from '../../shared/colorEngine';
import { createDefaultRoomCustomization, ROOM_DECOR_CATALOG } from '../../shared/roomCatalog';
import { computeRoomDeskLayout } from '../../shared/roomLayoutSolver';
import { TurntableKinematics } from '../../shared/turntableMath';
import {
  RoomCustomization,
  ThemePalette,
  TrackLyricsResult,
  TurntableSettings,
} from '../../shared/types';
import { DynamicSvgFillDef } from '../components/SvgTextureDefs';
import { LiveClockSnapshot } from '../hooks/useLiveClock';
import { RoomDecorRenderer } from './decor/RoomDecorRenderer';
import { getAnimalLayoutMeta } from './decor/animalAssets';
import { getFigurineLayoutMeta } from './decor/figurineAssets';
import { getPlantLayoutMeta } from './decor/plantAssets';
import { getRoomDecorLayoutMeta } from './decor/roomDecorAssets';
import { BookcaseHoverTooltip, InteractiveBookcase } from './InteractiveBookcase';
import { MusicPlayerRenderer } from './players/MusicPlayerRenderer';

const PLANT_DECOR_IDS = new Set<string>(
  ROOM_DECOR_CATALOG.filter((item) => item.category === 'plants').map((item) => item.id)
);
const ANIMAL_DECOR_IDS = new Set<string>(
  ROOM_DECOR_CATALOG.filter((item) => item.category === 'animals').map((item) => item.id)
);
const FIGURINE_DECOR_IDS = new Set<string>(
  ROOM_DECOR_CATALOG.filter((item) => item.category === 'figurines').map((item) => item.id)
);

interface RoomDioramaProps {
  theme: ThemePalette;
  nightFactor: number; // 0 = Day, 1 = Night
  kinematics: TurntableKinematics;
  turntableSettings: TurntableSettings;
  room?: RoomCustomization;
  artworkUrl: string | null;
  isPlaying: boolean;
  volumePercent: number;
  reducedEffects: boolean;
  bookcaseEnabled?: boolean;
  bookcaseHoverEffects?: boolean;
  dayNightMode?: 'day' | 'night' | 'auto';
  lyrics?: TrackLyricsResult | null;
  positionMs?: number;
  durationMs?: number;
  liveClock?: LiveClockSnapshot;
  isPreview?: boolean;
  onVolumeChange?: (nextVol: number) => void;
  onOpenLibrary?: () => void;
  onOpenRoomPicker?: (section: 'players' | 'desk-decor' | 'windowsill-decor') => void;
  onCycleDayNightMode?: () => void;
  idPrefix?: string;
}

/**
 * Renders the complete 3/4 isometric cozy bedroom, interactive bookcase, clickable Day/Night
 * casement window, customizable windowsill & desk decor spots (84 animated items),
 * vertical volume control bar, and customizable animated music player (10 players).
 */
export const RoomDiorama: React.FC<RoomDioramaProps> = ({
  theme,
  nightFactor,
  kinematics,
  turntableSettings,
  room: roomProp,
  artworkUrl,
  isPlaying,
  volumePercent,
  reducedEffects,
  bookcaseEnabled = true,
  bookcaseHoverEffects = true,
  dayNightMode = 'night',
  lyrics = null,
  positionMs = 0,
  durationMs = 0,
  liveClock,
  isPreview = false,
  onVolumeChange,
  onOpenLibrary,
  onOpenRoomPicker,
  onCycleDayNightMode,
  idPrefix = 'w',
}) => {
  const room = roomProp ?? createDefaultRoomCustomization();
  const [windowHover, setWindowHover] = React.useState(false);
  const [bookcaseHover, setBookcaseHover] = React.useState(false);
  const [playerHover, setPlayerHover] = React.useState(false);
  const [decorHover, setDecorHover] = React.useState(false);
  const [sillHover, setSillHover] = React.useState(false);
  const [windowFlashLabel, setWindowFlashLabel] = React.useState<string | null>(null);
  const flashTimerRef = React.useRef<number | null>(null);

  const handleWindowClick = (e: React.MouseEvent<SVGGElement>) => {
    if (isPreview || !onCycleDayNightMode) return;
    e.stopPropagation();
    const nextMode =
      dayNightMode === 'day' ? 'night' : dayNightMode === 'night' ? 'auto' : 'day';
    const nextLabel =
      nextMode === 'day'
        ? '☀ Day Mode'
        : nextMode === 'night'
          ? '☾ Night Mode'
          : '◷ Auto (Current Time)';
    setWindowFlashLabel(nextLabel);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setWindowFlashLabel(null), 1900);
    onCycleDayNightMode();
  };

  const [knobHover, setKnobHover] = React.useState(false);
  const [knobDragging, setKnobDragging] = React.useState(false);
  const knobDragStartRef = React.useRef<{ startY: number; startVol: number } | null>(null);

  const [volBarHover, setVolBarHover] = React.useState(false);
  const [volBarDragging, setVolBarDragging] = React.useState(false);
  const volBarTrackRef = React.useRef<SVGRectElement | null>(null);
  const preMuteVolRef = React.useRef<number>(volumePercent > 0 ? volumePercent : 80);

  if (volumePercent > 0) {
    preMuteVolRef.current = volumePercent;
  }

  const calcVolFromClientY = (clientY: number): number => {
    const el = volBarTrackRef.current;
    if (!el) return volumePercent;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return volumePercent;
    const ratio = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    return Math.round(ratio * 100);
  };

  const handleVolBarPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    if (!onVolumeChange) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setVolBarDragging(true);
    onVolumeChange(calcVolFromClientY(e.clientY));
  };

  const handleVolBarPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!volBarDragging || !onVolumeChange) return;
    e.stopPropagation();
    onVolumeChange(calcVolFromClientY(e.clientY));
  };

  const handleVolBarPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!volBarDragging) return;
    e.stopPropagation();
    setVolBarDragging(false);
  };

  const handleVolBarWheel = (e: React.WheelEvent<SVGGElement>) => {
    if (!onVolumeChange) return;
    e.stopPropagation();
    const step = e.deltaY < 0 ? 5 : -5;
    onVolumeChange(clamp(volumePercent + step, 0, 100));
  };

  const t = clamp(nightFactor, 0, 1);
  const dayFactor = 1 - t;

  const scenery = interpolateScenery(theme.dayScenery, theme.nightScenery, t);
  const envLightColor = mixHexColors(theme.dayLightingColor, theme.nightLightingColor, t);
  const envStrength = clamp(theme.environmentalLighting.opacity * 0.55, 0.04, 0.35);

  const shadowHex = theme.shadowsAndGlow.shadowColor;
  const shadowOp = theme.shadowsAndGlow.shadowOpacity;
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.borderOpacity;

  const plinthPlanes = deriveShadedPlanes(
    theme.recordPlayerBody.primary,
    shadowHex,
    envLightColor,
    envStrength
  );

  const phaseRad = (kinematics.vinylAngleDeg * Math.PI) / 180;

  // Interactive rotary knob pointer handlers
  const handleKnobPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    if (!onVolumeChange) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setKnobDragging(true);
    knobDragStartRef.current = { startY: e.clientY, startVol: volumePercent };
  };

  const handleKnobPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!knobDragging || !knobDragStartRef.current || !onVolumeChange) return;
    e.stopPropagation();
    const dy = knobDragStartRef.current.startY - e.clientY;
    const nextVol = clamp(Math.round(knobDragStartRef.current.startVol + dy * 0.8), 0, 100);
    onVolumeChange(nextVol);
  };

  const handleKnobPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!knobDragging) return;
    e.stopPropagation();
    setKnobDragging(false);
    knobDragStartRef.current = null;
  };

  const handleKnobWheel = (e: React.WheelEvent<SVGGElement>) => {
    if (!onVolumeChange) return;
    e.stopPropagation();
    const step = e.deltaY < 0 ? 5 : -5;
    onVolumeChange(clamp(volumePercent + step, 0, 100));
  };

  const plinthGradId = `${idPrefix}-plinth-grad`;
  const vinylGradId = `${idPrefix}-vinyl-grad`;
  const armGradId = `${idPrefix}-arm-grad`;
  const knobGradId = `${idPrefix}-knob-grad`;
  const skyGradId = `${idPrefix}-sky-grad`;
  const envGradId = `${idPrefix}-env-grad`;
  const labelRadius = 54 * turntableSettings.vinylLabelScale;

  const deskMeta = PLANT_DECOR_IDS.has(room.deskDecor)
    ? getPlantLayoutMeta(room.deskDecor)
    : ANIMAL_DECOR_IDS.has(room.deskDecor)
      ? getAnimalLayoutMeta(room.deskDecor)
      : FIGURINE_DECOR_IDS.has(room.deskDecor)
        ? getFigurineLayoutMeta(room.deskDecor)
        : room.deskDecor !== 'none'
          ? getRoomDecorLayoutMeta(room.deskDecor)
          : null;
  const deskLayout = computeRoomDeskLayout(
    room.musicPlayer,
    room.deskDecor,
    deskMeta
      ? {
          decorScale: deskMeta.deskScale,
          decorOffsetX: deskMeta.deskOffsetX,
          decorOffsetY: deskMeta.deskOffsetY,
        }
      : undefined
  );

  return (
    <g>
      <defs>
        <clipPath id={`${idPrefix}-room-clip`}>
          <rect x="28" y="66" width="304" height="308" rx="4" />
        </clipPath>
        <clipPath id={`${idPrefix}-window-left-pane`}>
          <polygon points="184,66 238,66 238,165 184,161" />
        </clipPath>
        <clipPath id={`${idPrefix}-window-right-pane`}>
          <polygon points="246,66 306,66 306,170 246,166" />
        </clipPath>
        <clipPath id={`${idPrefix}-vinyl-art-clip`}>
          <circle cx="0" cy="0" r={labelRadius - 2.2} />
        </clipPath>

        <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={scenery.skyTop} />
          <stop offset="100%" stopColor={scenery.skyBottom} />
        </linearGradient>

        <DynamicSvgFillDef id={plinthGradId} spec={theme.recordPlayerBody} />
        <DynamicSvgFillDef id={vinylGradId} spec={theme.vinylRecord} />
        <DynamicSvgFillDef id={armGradId} spec={theme.tonearm} />
        <DynamicSvgFillDef id={knobGradId} spec={theme.turntableParts.knobs} />
        <DynamicSvgFillDef id={envGradId} spec={theme.environmentalLighting} />
      </defs>

      <g clipPath={`url(#${idPrefix}-room-clip)`}>
        {/* ============================================================
            1. ISOMETRIC BEDROOM WALLS & WAINSCOT MOLDING
           ============================================================ */}
        <polygon points="94,66 332,66 332,250 94,230" fill={scenery.wallBack} />
        <polygon points="28,66 94,66 94,230 28,274" fill={scenery.wallLeft} />
        <rect
          x="28"
          y="66"
          width="304"
          height="212"
          fill="url(#tex-pixel-stipple)"
          opacity="0.24"
          pointerEvents="none"
        />
        <line
          x1="94"
          y1="66"
          x2="94"
          y2="230"
          stroke={outline}
          strokeOpacity={outlineOp * 0.72}
          strokeWidth="1.6"
        />
        <polygon
          points="94,174 332,193 332,202 94,183"
          fill={scenery.wallTrim}
          stroke={outline}
          strokeOpacity={outlineOp * 0.65}
          strokeWidth="1.3"
        />
        <polygon
          points="28,214 94,174 94,183 28,223"
          fill={mixHexColors(scenery.wallTrim, '#FFFFFF', 0.08)}
          stroke={outline}
          strokeOpacity={outlineOp * 0.6}
          strokeWidth="1.3"
        />

        {/* ============================================================
            1B. INTERACTIVE DECORATIVE BOOKCASE (Left Wall Behind Player)
           ============================================================ */}
        {bookcaseEnabled && (
          <InteractiveBookcase
            theme={theme}
            scenery={scenery}
            envLightColor={envLightColor}
            envStrength={envStrength}
            hoverEffects={bookcaseHoverEffects && !reducedEffects}
            interactive={!isPreview}
            reducedEffects={reducedEffects}
            idPrefix={idPrefix}
            renderInlineTooltip={false}
            onHoverChange={setBookcaseHover}
            onOpenLibrary={onOpenLibrary}
          />
        )}

        {/* ============================================================
            2. TWO-PANE CASEMENT WINDOW & DAY/NIGHT SKY SCENERY
           ============================================================ */}
        <g
          data-testid="clickable-sky-window"
          role={!isPreview ? 'button' : undefined}
          aria-label={!isPreview ? 'Cycle Day, Night, and Auto Time' : undefined}
          style={{ cursor: !isPreview && onCycleDayNightMode ? 'pointer' : 'default' }}
          onPointerEnter={() => !isPreview && setWindowHover(true)}
          onPointerLeave={() => setWindowHover(false)}
          onClick={handleWindowClick}
        >
          <polygon
            points="174,66 316,66 316,181 174,170"
            fill={scenery.windowFrame}
            stroke={windowHover ? theme.progressStarColor : outline}
            strokeOpacity={windowHover ? 0.95 : outlineOp}
            strokeWidth={windowHover ? 2.4 : 1.9}
          />
          <polygon
            points="181,66 309,66 309,173 181,163"
            fill={mixHexColors(scenery.windowFrame, shadowHex, 0.22)}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.5"
          />

          {['left', 'right'].map((pane) => (
            <g key={pane} clipPath={`url(#${idPrefix}-window-${pane}-pane)`}>
              <rect x="180" y="64" width="130" height="112" fill={`url(#${skyGradId})`} />
              <rect
                x="180"
                y="64"
                width="130"
                height="112"
                fill="url(#tex-pixel-stipple)"
                opacity="0.18"
              />
              {dayFactor > 0.01 && (
                <g opacity={dayFactor} transform={`translate(0, ${(1 - dayFactor) * 28})`}>
                  <circle cx="283" cy="93" r="15" fill={scenery.celestialPrimary} opacity="0.28" />
                  <circle
                    cx="283"
                    cy="93"
                    r="10"
                    fill={scenery.celestialPrimary}
                    stroke={outline}
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  <g fill={scenery.celestialSecondary} opacity="0.92">
                    <path d="M 190,126 h 28 v -5 h -5 v -5 h -12 v 4 h -6 v 2 h -5 z" />
                    <path d="M 214,96 h 22 v -4 h -5 v -4 h -9 v 4 h -8 z" opacity="0.8" />
                    <path d="M 252,136 h 34 v -5 h -6 v -6 h -14 v 4 h -8 v 3 h -6 z" />
                  </g>
                </g>
              )}
              {t > 0.01 && (
                <g opacity={t} transform={`translate(0, ${(1 - t) * -24})`}>
                  <circle cx="284" cy="91" r="14.5" fill={scenery.celestialPrimary} opacity="0.14" />
                  <path
                    d="M 281,79 A 11,11 0 1,1 272,94 A 8.6,8.6 0 1,0 281,79 Z"
                    transform="rotate(28 283 90)"
                    fill={scenery.celestialPrimary}
                  />
                  <g fill={scenery.celestialSecondary}>
                    <path d="M 197,85 l 1.5,3.5 l 3.5,1.5 l -3.5,1.5 l -1.5,3.5 l -1.5,-3.5 l -3.5,-1.5 l 3.5,-1.5 z" />
                    <path d="M 227,124 l 1.3,3.2 l 3.2,1.3 l -3.2,1.3 l -1.3,3.2 l -1.3,-3.2 l -3.2,-1.3 l 3.2,-1.3 z" />
                    <path d="M 263,115 l 1.4,3.4 l 3.4,1.4 l -3.4,1.4 l -1.4,3.4 l -1.4,-3.4 l -3.4,-1.4 l 3.4,-1.4 z" />
                    <path d="M 294,132 l 1.2,2.8 l 2.8,1.2 l -2.8,1.2 l -1.2,2.8 l -1.2,-2.8 l -2.8,-1.2 l 2.8,-1.2 z" />
                    <rect x="216" y="79" width="2" height="2" opacity="0.85" />
                    <rect x="202" y="138" width="2" height="2" opacity="0.75" />
                    <rect x="231" y="98" width="2" height="2" opacity="0.7" />
                    <rect x="256" y="83" width="2.2" height="2.2" opacity="0.9" />
                    <rect x="276" y="143" width="2" height="2" opacity="0.8" />
                    <rect x="297" y="111" width="2" height="2" opacity="0.75" />
                  </g>
                </g>
              )}
              <polygon points="186,66 200,66 184,116 184,92" fill="#FFD3EA" opacity="0.11" />
              <polygon points="200,66 209,66 184,132 184,116" fill="#C8ECFF" opacity="0.1" />
              <polygon points="250,66 266,66 246,124 246,98" fill="#FFFFFF" opacity="0.11" />
              <polygon points="266,66 276,66 246,142 246,124" fill="#FFD3EA" opacity="0.09" />
            </g>
          ))}

          <polygon
            points="184,66 238,66 238,165 184,161"
            fill="none"
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.6"
          />
          <polygon
            points="246,66 306,66 306,170 246,166"
            fill="none"
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.6"
          />
          <polygon
            points="169,169 320,181 320,189 169,177"
            fill={mixHexColors(scenery.windowFrame, '#FFFFFF', 0.12)}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />

          {!isPreview && (windowHover || windowFlashLabel) && (
            <g transform="translate(182, 72)" pointerEvents="none" data-testid="sky-window-badge">
              <rect x="0" y="1.5" width="126" height="18" rx="5" fill={shadowHex} opacity="0.34" />
              <rect
                x="0"
                y="0"
                width="126"
                height="18"
                rx="5"
                fill={theme.widgetBackground.primary}
                fillOpacity="0.95"
                stroke={outline}
                strokeWidth="1.4"
              />
              <text
                x="63"
                y="12.2"
                textAnchor="middle"
                fontFamily="var(--cupid-font-family)"
                fontSize="10"
                fontWeight="600"
                fill={theme.primaryText}
              >
                {windowFlashLabel ??
                  (dayNightMode === 'day'
                    ? '☀ Day (Click → Night)'
                    : dayNightMode === 'night'
                      ? '☾ Night (Click → Auto)'
                      : '◷ Auto (Click → Day)')}
              </text>
            </g>
          )}
        </g>

        {/* ============================================================
            2B. OPTIONAL WINDOWSILL DECOR SPOT (2nd Cozy Companion / Plant!)
           ============================================================ */}
        {room.windowsillDecor !== 'none' && (
          <g
            data-testid="room-windowsill-hotspot"
            role={!isPreview ? 'button' : undefined}
            aria-label={!isPreview ? 'Customize Windowsill Decor' : undefined}
            style={{ cursor: !isPreview && onOpenRoomPicker ? 'pointer' : 'default' }}
            onPointerEnter={() => !isPreview && setSillHover(true)}
            onPointerLeave={() => setSillHover(false)}
            onClick={(e) => {
              if (isPreview || !onOpenRoomPicker) return;
              e.stopPropagation();
              onOpenRoomPicker('windowsill-decor');
            }}
          >
            <g
              transform={
                room.windowsillDecor === 'window-curtains'
                  ? 'translate(244, 137)'
                  : room.windowsillDecor === 'star-garland' || room.windowsillDecor === 'fairy-lights'
                    ? 'translate(214, 137)'
                    : PLANT_DECOR_IDS.has(room.windowsillDecor)
                      ? `translate(246, 174) scale(${getPlantLayoutMeta(room.windowsillDecor).sillScale})`
                      : ANIMAL_DECOR_IDS.has(room.windowsillDecor)
                        ? `translate(246, 174) scale(${getAnimalLayoutMeta(room.windowsillDecor).sillScale})`
                        : FIGURINE_DECOR_IDS.has(room.windowsillDecor)
                          ? `translate(246, 174) scale(${getFigurineLayoutMeta(room.windowsillDecor).sillScale})`
                          : getRoomDecorLayoutMeta(room.windowsillDecor)
                            ? `translate(246, 174) scale(${getRoomDecorLayoutMeta(room.windowsillDecor)!.sillScale})`
                            : 'translate(246, 174) scale(0.7)'
              }
              pointerEvents={
                room.windowsillDecor === 'window-curtains' ||
                room.windowsillDecor === 'star-garland' ||
                room.windowsillDecor === 'fairy-lights'
                  ? 'none'
                  : undefined
              }
            >
              <RoomDecorRenderer
                decorId={room.windowsillDecor}
                room={room}
                theme={theme}
                scenery={scenery}
                envLightColor={envLightColor}
                envStrength={envStrength}
                phase={phaseRad}
                isPlaying={isPlaying}
                reducedEffects={reducedEffects}
                idPrefix={`${idPrefix}-sill`}
                renderContext="windowsill"
              />
            </g>
            {!isPreview && sillHover && (
              <g transform="translate(200, 122)" pointerEvents="none">
                <rect
                  x="0"
                  y="0"
                  width="92"
                  height="16"
                  rx="5"
                  fill={theme.widgetBackground.primary}
                  fillOpacity="0.95"
                  stroke={outline}
                  strokeWidth="1.3"
                />
                <text
                  x="46"
                  y="11"
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="var(--cupid-font-family)"
                  fontWeight="700"
                  fill={theme.primaryText}
                >
                  Change Sill ✿
                </text>
              </g>
            )}
          </g>
        )}

        {/* ============================================================
            3. WOODEN TABLETOP SURFACE & LIGHTING CASTS
           ============================================================ */}
        <polygon
          points="94,230 332,250 332,374 28,374 28,274"
          fill={scenery.tabletop}
          stroke={outline}
          strokeOpacity={outlineOp * 0.85}
          strokeWidth="1.7"
        />
        <polygon
          points="94,230 332,250 332,374 28,374 28,274"
          fill="url(#tex-woodgrain)"
          opacity="0.55"
        />
        <polygon
          points="94,230 332,250 332,374 28,374 28,274"
          fill="url(#tex-pixel-stipple)"
          opacity="0.22"
        />
        {dayFactor > 0.04 && !reducedEffects && (
          <polygon
            points="184,161 306,170 264,374 96,356"
            fill={theme.dayLightingColor}
            opacity={dayFactor * 0.16}
          />
        )}
        {t > 0.04 && !reducedEffects && (
          <polygon
            points="184,161 306,170 278,340 132,318"
            fill={theme.nightLightingColor}
            opacity={t * 0.1}
          />
        )}

        {/* ============================================================
            3B. FLAT BEDROOM FLOOR RUG LAYER (Renders UNDERNEATH Music Player!)
           ============================================================ */}
        {deskLayout.isFloorRug && room.deskDecor !== 'none' && (
          <g
            transform={`translate(${deskLayout.decorX.toFixed(2)}, ${deskLayout.decorY.toFixed(2)})`}
            pointerEvents="none"
          >
            <RoomDecorRenderer
              decorId={room.deskDecor}
              room={room}
              theme={theme}
              scenery={scenery}
              envLightColor={envLightColor}
              envStrength={envStrength}
              phase={phaseRad}
              isPlaying={isPlaying}
              reducedEffects={reducedEffects}
              idPrefix={`${idPrefix}-rug-floor`}
              renderContext="desk"
              showContactShadow={false}
            />
          </g>
        )}

        {/* ============================================================
            4. CLICKABLE MAIN DESK DECOR & COMPANION SPOT (91 Animated Items!)
           ============================================================ */}
        <g
          data-testid="room-decor-hotspot"
          role={!isPreview ? 'button' : undefined}
          aria-label={!isPreview ? 'Customize Room Plant or Companion' : undefined}
          style={{ cursor: !isPreview && onOpenRoomPicker ? 'pointer' : 'default' }}
          onPointerEnter={() => !isPreview && setDecorHover(true)}
          onPointerLeave={() => setDecorHover(false)}
          onClick={(e) => {
            if (isPreview || !onOpenRoomPicker) return;
            e.stopPropagation();
            onOpenRoomPicker('desk-decor');
          }}
        >
          {/* Dynamic non-overlapping hit area derived from computeRoomDeskLayout */}
          <rect
            x={deskLayout.decorHitbox.x}
            y={deskLayout.decorHitbox.y}
            width={deskLayout.decorHitbox.width}
            height={deskLayout.decorHitbox.height}
            rx="10"
            fill="transparent"
          />
          {!deskLayout.isFloorRug && (
            <g
              transform={
                deskMeta
                  ? `translate(${deskLayout.decorX.toFixed(2)}, ${deskLayout.decorY.toFixed(2)}) scale(${deskLayout.decorScale.toFixed(4)})`
                  : `translate(${deskLayout.decorX.toFixed(2)}, ${deskLayout.decorY.toFixed(2)})`
              }
              pointerEvents="none"
            >
              <RoomDecorRenderer
                decorId={room.deskDecor}
                room={room}
                theme={theme}
                scenery={scenery}
                envLightColor={envLightColor}
                envStrength={envStrength}
                phase={phaseRad}
                isPlaying={isPlaying}
                reducedEffects={reducedEffects}
                idPrefix={`${idPrefix}-desk`}
                renderContext="desk"
              />
            </g>
          )}
        </g>
        {!isPreview && decorHover && (
          <g
            transform={`translate(${Math.min(232, Math.max(94, deskLayout.decorX - 48)).toFixed(1)}, ${
              deskLayout.isSuspendedDecor
                ? deskLayout.decorX < 180
                  ? 70
                  : 124
                : deskMeta
                  ? 172
                  : 184
            })`}
            pointerEvents="none"
            data-testid="decor-hover-badge"
          >
            <rect x="0" y="1.5" width="96" height="17" rx="5" fill={shadowHex} opacity="0.32" />
            <rect
              x="0"
              y="0"
              width="96"
              height="17"
              rx="5"
              fill={theme.widgetBackground.primary}
              fillOpacity="0.96"
              stroke={theme.progressStarColor}
              strokeWidth="1.5"
            />
            <text
              x="48"
              y="11.8"
              textAnchor="middle"
              fontFamily="var(--cupid-font-family)"
              fontSize="9.5"
              fontWeight="700"
              fill={theme.primaryText}
            >
              Change Decor ✿
            </text>
          </g>
        )}

        {/* ============================================================
            5. CLICKABLE ANIMATED MUSIC PLAYER SPOT (20 Animated Players!)
           ============================================================ */}
        <g
          data-testid="room-player-hotspot"
          role={!isPreview ? 'button' : undefined}
          aria-label={!isPreview ? 'Customize Music Player' : undefined}
          style={{ cursor: !isPreview && onOpenRoomPicker ? 'pointer' : 'default' }}
          onPointerEnter={() => !isPreview && setPlayerHover(true)}
          onPointerLeave={() => setPlayerHover(false)}
          onClick={(e) => {
            if (isPreview || !onOpenRoomPicker) return;
            e.stopPropagation();
            onOpenRoomPicker('players');
          }}
        >
          {/* Dynamic non-overlapping hit envelope derived from computeRoomDeskLayout */}
          <rect
            x={deskLayout.playerHitbox.x}
            y={deskLayout.playerHitbox.y}
            width={deskLayout.playerHitbox.width}
            height={deskLayout.playerHitbox.height}
            rx="14"
            fill="transparent"
          />
          <g transform={deskLayout.playerTransform || undefined}>
            <MusicPlayerRenderer
              playerId={room.musicPlayer}
              theme={theme}
              envLightColor={envLightColor}
              envStrength={envStrength}
              kinematics={kinematics}
              turntableSettings={turntableSettings}
              artworkUrl={artworkUrl}
              isPlaying={isPlaying}
              volumePercent={volumePercent}
              reducedEffects={reducedEffects}
              idPrefix={idPrefix}
              screenDisplayMode={room.screenDisplayMode}
              clockFormat={room.clockFormat}
              lyrics={lyrics}
              positionMs={positionMs}
              durationMs={durationMs}
              liveClock={liveClock}
              knobHandlers={
                !isPreview && onVolumeChange
                  ? {
                      knobHover,
                      knobDragging,
                      setKnobHover,
                      onPointerDown: handleKnobPointerDown,
                      onPointerMove: handleKnobPointerMove,
                      onPointerUp: handleKnobPointerUp,
                      onWheel: handleKnobWheel,
                    }
                  : undefined
              }
            />
          </g>
        </g>
        {!isPreview && playerHover && !knobHover && !knobDragging && (
          <g
            transform={`translate(${
              deskLayout.isSuspendedDecor && deskLayout.decorX < 180
                ? '196'
                : Math.max(68, Math.min(176, (deskLayout.playerLeft + deskLayout.playerRight) / 2 - 56)).toFixed(1)
            }, ${deskLayout.isSuspendedDecor && deskLayout.decorX < 180 ? '164' : '148'})`}
            pointerEvents="none"
            data-testid="player-hover-badge"
          >
            <rect x="0" y="1.5" width="112" height="17" rx="5" fill={shadowHex} opacity="0.34" />
            <rect
              x="0"
              y="0"
              width="112"
              height="17"
              rx="5"
              fill={theme.widgetBackground.primary}
              fillOpacity="0.96"
              stroke={theme.progressStarColor}
              strokeWidth="1.5"
            />
            <text
              x="56"
              y="11.8"
              textAnchor="middle"
              fontFamily="var(--cupid-font-family)"
              fontSize="9.5"
              fontWeight="700"
              fill={theme.primaryText}
            >
              Change Player ♪
            </text>
          </g>
        )}

        {/* ============================================================
            6. VERTICAL PIXEL-ART SOUND CONTROL BAR (Left Side of Player)
           ============================================================ */}
        <g
          data-testid="vertical-volume-bar"
          onPointerEnter={() => setVolBarHover(true)}
          onPointerLeave={() => setVolBarHover(false)}
          onWheel={handleVolBarWheel}
        >
          <rect
            x="40"
            y="204"
            width="22"
            height="126"
            rx="9"
            fill={shadowHex}
            opacity={shadowOp * 0.42}
          />
          <rect
            x="39"
            y="201"
            width="22"
            height="126"
            rx="9"
            fill={theme.widgetBackground.primary}
            fillOpacity="0.92"
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.8"
          />
          <path
            d="M 44,203.5 L 56,203.5"
            stroke={plinthPlanes.specular}
            strokeOpacity="0.8"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <g
            style={{ cursor: onVolumeChange ? 'ns-resize' : 'default' }}
            onPointerDown={handleVolBarPointerDown}
            onPointerMove={handleVolBarPointerMove}
            onPointerUp={handleVolBarPointerUp}
            onPointerCancel={handleVolBarPointerUp}
          >
            <rect
              ref={volBarTrackRef}
              x="40"
              y="213"
              width="20"
              height="84"
              fill="transparent"
            />
            <rect
              x="46.5"
              y="213"
              width="7"
              height="84"
              rx="3.5"
              fill={plinthPlanes.sideShade}
              fillOpacity="0.72"
              stroke={outline}
              strokeOpacity={outlineOp * 0.9}
              strokeWidth="1.4"
            />
            {volumePercent > 0 && (
              <rect
                x="46.5"
                y={213 + 84 * (1 - clamp(volumePercent, 0, 100) / 100)}
                width="7"
                height={Math.max(4, 84 * (clamp(volumePercent, 0, 100) / 100))}
                rx="3.5"
                fill={theme.progressBar.primary}
                stroke={outline}
                strokeOpacity={outlineOp * 0.9}
                strokeWidth="1.3"
              />
            )}
            <g
              transform={`translate(50, ${(
                213 +
                84 * (1 - clamp(volumePercent, 0, 100) / 100)
              ).toFixed(1)})`}
            >
              <circle
                cx="0"
                cy="0"
                r="5.6"
                fill={theme.progressStarColor}
                stroke={outline}
                strokeOpacity={outlineOp}
                strokeWidth="1.6"
              />
              <circle cx="-1.5" cy="-1.5" r="1.4" fill="#FFFFFF" opacity="0.8" />
            </g>
          </g>

          <g
            transform="translate(50, 313)"
            role="button"
            aria-label={volumePercent === 0 ? 'Unmute Spotify' : 'Mute Spotify'}
            data-testid="vertical-volume-mute-btn"
            style={{ cursor: onVolumeChange ? 'pointer' : 'default' }}
            onClick={(e) => {
              if (!onVolumeChange) return;
              e.stopPropagation();
              if (volumePercent === 0) {
                onVolumeChange(preMuteVolRef.current > 0 ? preMuteVolRef.current : 80);
              } else {
                onVolumeChange(0);
              }
            }}
          >
            <rect x="-9" y="-9" width="18" height="18" fill="transparent" />
            <path
              d="M -5.5,-2.2 L -3,-2.2 L 0.5,-5.2 L 0.5,5.2 L -3,2.2 L -5.5,2.2 Z"
              fill={theme.primaryText}
              stroke={outline}
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            {volumePercent > 0 ? (
              <g stroke={theme.primaryText} strokeWidth="1.4" fill="none" strokeLinecap="round">
                <path d="M 2.6,-2.2 A 3,3 0 0,1 2.6,2.2" />
                {volumePercent > 45 && <path d="M 4.6,-4 A 5.2,5.2 0 0,1 4.6,4" />}
              </g>
            ) : (
              <g
                stroke={theme.accentColor.secondary || '#D94B64'}
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <line x1="2.5" y1="-2.5" x2="6.2" y2="2.5" />
                <line x1="6.2" y1="-2.5" x2="2.5" y2="2.5" />
              </g>
            )}
          </g>

          {(volBarHover || volBarDragging) && (
            <g transform="translate(33, 181)" pointerEvents="none">
              <rect
                x="0"
                y="0"
                width="36"
                height="16"
                rx="4"
                fill={theme.widgetBackground.primary}
                stroke={outline}
                strokeWidth="1.5"
              />
              <text
                x="18"
                y="11.5"
                textAnchor="middle"
                fontSize="9"
                fontFamily="'Silkscreen', monospace"
                fill={theme.primaryText}
              >
                {`${volumePercent}%`}
              </text>
            </g>
          )}
        </g>

        {/* Lifted Top-Layer Bookcase Hover Tooltip (Never occluded by wall art or props!) */}
        {bookcaseEnabled && !isPreview && bookcaseHoverEffects && !reducedEffects && bookcaseHover && (
          <BookcaseHoverTooltip theme={theme} outline={outline} shadowHex={shadowHex} />
        )}

        {/* Global Environmental Lighting Overlay Across Diorama */}
        {!reducedEffects && theme.environmentalLighting.opacity > 0.02 && (
          <rect
            x="28"
            y="66"
            width="304"
            height="308"
            fill={`url(#${envGradId})`}
            opacity={theme.environmentalLighting.opacity * 0.45}
            style={{ mixBlendMode: 'soft-light' }}
            pointerEvents="none"
          />
        )}
      </g>
    </g>
  );
};
