import React, { useEffect, useMemo, useState } from 'react';
import {
  deriveShadedPlanes,
  ensureContrastText,
  interpolateScenery,
  mixHexColors,
} from '../../shared/colorEngine';
import { resolveCupidFont } from '../../shared/fonts';
import {
  ClockFormat,
  createDefaultRoomCustomization,
  MUSIC_PLAYER_CATALOG,
  PlayerScreenMode,
  PRIDE_FLAG_PRESETS,
  ROOM_DECOR_CATALOG,
  SCREEN_EQUIPPED_PLAYER_IDS,
} from '../../shared/roomCatalog';
import {
  AppConfig,
  DecorCategory,
  MusicPlayerId,
  PlaybackState,
  PrideFlagPreset,
  RoomDecorSlotValue,
} from '../../shared/types';
import { getBridge } from '../hooks/useCupidAppState';
import { useActiveTrackLyrics } from '../hooks/useActiveTrackLyrics';
import { useLiveClock } from '../hooks/useLiveClock';
import { LiveAnimationState } from '../hooks/useWidgetAnimationEngine';
import { RoomDecorRenderer } from './decor/RoomDecorRenderer';
import { MusicPlayerRenderer } from './players/MusicPlayerRenderer';

export type RoomPickerSection = 'players' | 'desk-decor' | 'windowsill-decor';

interface RoomCustomizerDrawerProps {
  config: AppConfig;
  playback: PlaybackState;
  animState: LiveAnimationState;
  initialSection?: RoomPickerSection;
  onUpdateConfig: (updater: AppConfig | ((prev: AppConfig) => AppConfig)) => void;
  onClose?: () => void;
}

/**
 * Pop-out Room Customizer styled directly after the user's cozy Cupid Player catalog sheets:
 * Night-bedroom illustrated banner with scalloped bow plaque, heart-cornered cream cards with
 * twinkling sparkles & rounded bottom label pills, and 1-click auto-set for all 19 Music Players
 * and 91 Decor & Companion items!
 */
export const RoomCustomizerDrawer: React.FC<RoomCustomizerDrawerProps> = ({
  config,
  playback,
  animState,
  initialSection = 'players',
  onUpdateConfig,
  onClose,
}) => {
  const [tab, setTab] = useState<'players' | 'decor'>(
    initialSection === 'players' ? 'players' : 'decor'
  );
  const [decorSlot, setDecorSlot] = useState<'desk' | 'windowsill'>(
    initialSection === 'windowsill-decor' ? 'windowsill' : 'desk'
  );
  const [category, setCategory] = useState<'all' | DecorCategory>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const off = getBridge().onRoomPickerNavigate?.((section) => {
      if (section === 'players') {
        setTab('players');
      } else {
        setTab('decor');
        setDecorSlot(section === 'windowsill-decor' ? 'windowsill' : 'desk');
      }
    });
    return off;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onClose) onClose();
        else void getBridge().closeRoomPicker();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const theme = config.activeTheme;
  const room = config.room ?? createDefaultRoomCustomization();
  const activeFont = resolveCupidFont(theme.fontFamily);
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
  const textPrimary = ensureContrastText(theme.primaryText, shellPlanes.topFace);
  const textSecondary = ensureContrastText(theme.secondaryText, shellPlanes.topFace, 3.0);
  const cardSurface = mixHexColors(shellPlanes.topFace, shellPlanes.specular, 0.45);
  const pillSurface = mixHexColors(shellPlanes.midFace, btnPlanes.topFace, 0.55);
  const pillText = ensureContrastText(theme.primaryText, pillSurface);
  const activePillBg = shellPlanes.specular;
  const activePillText = ensureContrastText(theme.primaryText, activePillBg);
  const outline = theme.bordersAndOutlines;

  const nightFactor = animState.nightFactor;
  const scenery = interpolateScenery(theme.dayScenery, theme.nightScenery, nightFactor);
  const envLightColor = mixHexColors(theme.dayLightingColor, theme.nightLightingColor, nightFactor);
  const phase = (animState.kinematics.vinylAngleDeg * Math.PI) / 180;

  const currentSlotDecor: RoomDecorSlotValue =
    decorSlot === 'desk' ? room.deskDecor : room.windowsillDecor;

  const filteredDecor = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ROOM_DECOR_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, search]);

  const bannerMeta = useMemo(() => {
    if (tab === 'players') {
      return { title: 'Music Player Styles', subtitle: 'choose your sound setup' };
    }
    if (category === 'plants') {
      return { title: 'Plants', subtitle: 'choose your room greenery' };
    }
    if (category === 'animals') {
      return { title: 'Animal Companions', subtitle: 'choose your cozy companion' };
    }
    if (category === 'figurines') {
      return { title: 'Figurines', subtitle: 'collectibles and character decor' };
    }
    if (category === 'decor') {
      return { title: 'Room Decor', subtitle: 'finishing touches for your space' };
    }
    return { title: 'Decor & Companions', subtitle: 'personalize your cozy bedroom' };
  }, [tab, category]);

  const selectPlayer = (playerId: MusicPlayerId) => {
    onUpdateConfig((prev) => ({
      ...prev,
      room: { ...(prev.room ?? createDefaultRoomCustomization()), musicPlayer: playerId },
    }));
  };

  const setScreenDisplayMode = (screenDisplayMode: PlayerScreenMode) => {
    onUpdateConfig((prev) => ({
      ...prev,
      room: { ...(prev.room ?? createDefaultRoomCustomization()), screenDisplayMode },
    }));
  };

  const setClockFormat = (clockFormat: ClockFormat) => {
    onUpdateConfig((prev) => ({
      ...prev,
      room: { ...(prev.room ?? createDefaultRoomCustomization()), clockFormat },
    }));
  };

  const liveLyrics = useActiveTrackLyrics(
    playback,
    tab === 'players' && SCREEN_EQUIPPED_PLAYER_IDS.has(room.musicPlayer)
  );
  const liveClock = useLiveClock(tab === 'players');

  const selectDecor = (decorId: RoomDecorSlotValue) => {
    onUpdateConfig((prev) => {
      const curRoom = prev.room ?? createDefaultRoomCustomization();
      return {
        ...prev,
        room:
          decorSlot === 'desk'
            ? { ...curRoom, deskDecor: decorId }
            : { ...curRoom, windowsillDecor: decorId },
      };
    });
  };

  const patchPrideFlag = (preset: PrideFlagPreset, customStripes?: string[]) => {
    onUpdateConfig((prev) => {
      const curRoom = prev.room ?? createDefaultRoomCustomization();
      return {
        ...prev,
        room: {
          ...curRoom,
          prideFlagConfig: {
            preset,
            customStripes: customStripes ?? curRoom.prideFlagConfig.customStripes,
          },
        },
      };
    });
  };

  const handlePickPhoto = async () => {
    const res = await getBridge().pickCustomFrameImage();
    if (res.dataUrl) {
      onUpdateConfig((prev) => {
        const curRoom = prev.room ?? createDefaultRoomCustomization();
        return {
          ...prev,
          room: {
            ...curRoom,
            pictureFrameConfig: {
              ...curRoom.pictureFrameConfig,
              imageDataUrl: res.dataUrl!,
            },
          },
        };
      });
    }
  };

  return (
    <div
      data-testid="room-customizer-drawer"
      className="cupid-view-enter"
      style={{
        width: '100vw',
        height: '100vh',
        padding: '13px 8px 8px',
        boxSizing: 'border-box',
        fontFamily: activeFont.cssFamily,
        color: textPrimary,
        userSelect: 'none',
        position: 'relative',
      }}
    >
      {/* Signature Top-Center Pixel Ribbon Bow Perched on Frame Rim */}
      <svg
        width="68"
        height="26"
        viewBox="-34 -13 68 26"
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M -3,2 L -10,11 L -6,10 L -4,13 L 0,4 Z"
          fill={accentPlanes.sideShade}
          stroke={outline}
          strokeWidth="1.5"
        />
        <path
          d="M 3,2 L 10,11 L 6,10 L 4,13 L 0,4 Z"
          fill={accentPlanes.sideShade}
          stroke={outline}
          strokeWidth="1.5"
        />
        <path
          d="M -2,-1 C -7,-9 -17,-10 -19,-4 C -20,2 -15,7 -9,5 C -5,4 -2,1 -2,-1 Z"
          fill={theme.accentColor.primary}
          stroke={outline}
          strokeWidth="1.7"
        />
        <path
          d="M 2,-1 C 7,-9 17,-10 19,-4 C 20,2 15,7 9,5 C 5,4 2,1 2,-1 Z"
          fill={theme.accentColor.primary}
          stroke={outline}
          strokeWidth="1.7"
        />
        <rect
          x="-4.5"
          y="-4.5"
          width="9"
          height="8.5"
          rx="3"
          fill={accentPlanes.topFace}
          stroke={outline}
          strokeWidth="1.7"
        />
      </svg>

      {/* Main Cream-Pastel Double-Bordered Catalog Window */}
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 16,
          background: `linear-gradient(180deg, ${mixHexColors(
            theme.widgetBackground.primary,
            '#FFF3E6',
            0.32
          )} 0%, ${theme.widgetBackground.secondary || theme.widgetBackground.primary} 100%)`,
          border: `2.6px solid ${outline}`,
          boxShadow: `inset 0 2px 0 ${shellPlanes.specular}, 0 8px 24px rgba(0,0,0,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 5,
            border: `1.4px solid ${theme.innerBorderColor}`,
            borderRadius: 12,
            pointerEvents: 'none',
            zIndex: 4,
          }}
        />

        {/* Top Title Strip (`cupid player` + `[×]`) */}
        <div
          style={
            {
              padding: '7px 12px 5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1.5px solid ${theme.innerBorderColor}`,
              WebkitAppRegion: 'drag',
              zIndex: 5,
            } as React.CSSProperties
          }
        >
          <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.3 }}>cupid player</span>
          <button
            type="button"
            data-testid="close-room-picker-btn"
            title="Close Panel (Esc)"
            onClick={() => (onClose ? onClose() : void getBridge().closeRoomPicker())}
            style={
              {
                width: 23,
                height: 21,
                borderRadius: 5,
                border: `1.6px solid ${outline}`,
                background: btnPlanes.topFace,
                color: textPrimary,
                fontWeight: 700,
                cursor: 'pointer',
                WebkitAppRegion: 'no-drag',
              } as React.CSSProperties
            }
          >
            ×
          </button>
        </div>

        {/* Cozy Night-Room Illustrated Header Banner + Scalloped Ribbon Plaque (Matching Reference Sheets!) */}
        <div
          style={{
            margin: '0 8px',
            borderLeft: `1.6px solid ${outline}`,
            borderRight: `1.6px solid ${outline}`,
            borderBottom: `1.8px solid ${outline}`,
            background: `linear-gradient(180deg, ${scenery.wallBack} 0%, ${scenery.wallLeft} 100%)`,
            position: 'relative',
            padding: '12px 12px 10px',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* Decorative Left Mini-Bookshelf & Right Starry Window Silhouettes */}
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 380 78"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.85 }}
          >
            {/* Left Bookshelf Silhouette */}
            <rect x="8" y="10" width="54" height="64" rx="3" fill={scenery.wallTrim} stroke={outline} strokeWidth="1.5" />
            <line x1="12" y1="32" x2="58" y2="32" stroke={outline} strokeWidth="1.4" />
            <line x1="12" y1="54" x2="58" y2="54" stroke={outline} strokeWidth="1.4" />
            <rect x="16" y="16" width="6" height="15" fill={accentPlanes.topFace} stroke={outline} strokeWidth="1" />
            <rect x="24" y="18" width="6" height="13" fill="#FCE694" stroke={outline} strokeWidth="1" />
            <rect x="33" y="15" width="7" height="16" fill={shellPlanes.topFace} stroke={outline} strokeWidth="1" />
            {/* Right Starry Window Silhouette */}
            <rect x="306" y="4" width="66" height="58" rx="2" fill={scenery.skyTop} stroke={scenery.windowFrame} strokeWidth="3" />
            <line x1="339" y1="4" x2="339" y2="62" stroke={scenery.windowFrame} strokeWidth="2.5" />
            <path d="M 353,16 A 8,8 0 1,1 346,27 A 6,6 0 1,0 353,16 Z" fill={scenery.celestialPrimary} />
            <circle cx="320" cy="20" r="1.6" fill="#FFF7CC" />
            <circle cx="328" cy="38" r="1.4" fill="#FFF7CC" />
            <circle cx="356" cy="42" r="1.5" fill="#FFF7CC" />
          </svg>

          {/* Center Scalloped Cream Plaque With Ribbon Bow */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              margin: '0 auto',
              maxWidth: 248,
              padding: '6px 14px 7px',
              borderRadius: 16,
              background: cardSurface,
              border: `2px solid ${outline}`,
              boxShadow: `inset 0 0 0 2px ${theme.innerBorderColor}, 0 3px 0 rgba(0,0,0,0.18)`,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.15 }}>
              Cupid Player — {bannerMeta.title}
            </div>
            <div style={{ fontSize: 10.5, color: textSecondary, marginTop: 2 }}>
              ✦ {bannerMeta.subtitle} ✦
            </div>
          </div>
        </div>

        {/* Main Section Switcher: Music Players (20) vs Decor & Pets (93) */}
        <div style={{ padding: '7px 10px 5px', display: 'flex', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            data-testid="drawer-tab-players"
            onClick={() => setTab('players')}
            style={{
              flex: 1,
              padding: '4.5px 8px',
              borderRadius: 11,
              border: `1.8px solid ${outline}`,
              background: tab === 'players' ? accentPlanes.midFace : pillSurface,
              color:
                tab === 'players'
                  ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                  : textPrimary,
              fontFamily: 'inherit',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ♪ Music Players ({MUSIC_PLAYER_CATALOG.length})
          </button>
          <button
            type="button"
            data-testid="drawer-tab-decor"
            onClick={() => setTab('decor')}
            style={{
              flex: 1,
              padding: '4.5px 8px',
              borderRadius: 11,
              border: `1.8px solid ${outline}`,
              background: tab === 'decor' ? accentPlanes.midFace : pillSurface,
              color:
                tab === 'decor'
                  ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                  : textPrimary,
              fontFamily: 'inherit',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✿ Decor & Pets ({ROOM_DECOR_CATALOG.length})
          </button>
        </div>

        {/* Music Player Screen Display Mode (Auto / Live Lyrics / Cover Art) & PC Clock Format */}
        {tab === 'players' && (
          <div
            data-testid="player-screen-mode-bar"
            style={{
              padding: '0 10px 6px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10.2, color: textSecondary, fontWeight: 700 }}>Screen:</span>
              {(
                [
                  ['auto', 'Auto (Lyrics → Art)'],
                  ['lyrics', '♪ Lyrics'],
                  ['artwork', '✦ Cover Art'],
                ] as const
              ).map(([modeId, lbl]) => {
                const active = (room.screenDisplayMode ?? 'auto') === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    data-testid={`screen-mode-${modeId}`}
                    onClick={() => setScreenDisplayMode(modeId)}
                    style={{
                      padding: '2px 7px',
                      borderRadius: 8,
                      border: `1.3px solid ${active ? outline : theme.innerBorderColor}`,
                      background: active ? accentPlanes.midFace : pillSurface,
                      color: active
                        ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                        : pillText,
                      fontFamily: 'inherit',
                      fontSize: 10.2,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {lbl}
                  </button>
                );
              })}
              <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                {(['12h', '24h'] as const).map((fmt) => {
                  const active = (room.clockFormat ?? '12h') === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      data-testid={`clock-format-${fmt}`}
                      title="Alarm clock PC time format"
                      onClick={() => setClockFormat(fmt)}
                      style={{
                        padding: '2px 5.5px',
                        borderRadius: 7,
                        border: `1.2px solid ${active ? outline : theme.innerBorderColor}`,
                        background: active ? accentPlanes.topFace : pillSurface,
                        color: active
                          ? ensureContrastText(theme.primaryText, accentPlanes.topFace)
                          : pillText,
                        fontFamily: 'inherit',
                        fontSize: 9.6,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </span>
            </div>
          </div>
        )}

        {/* Decor Slot + Category Filter + Search Bar */}
        {tab === 'decor' && (
          <div
            style={{
              padding: '0 10px 6px',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, color: textSecondary }}>Spot:</span>
              {(
                [
                  ['desk', 'Desk Right'],
                  ['windowsill', 'Windowsill'],
                ] as const
              ).map(([slotId, lbl]) => (
                <button
                  key={slotId}
                  type="button"
                  data-testid={`decor-slot-${slotId}`}
                  onClick={() => setDecorSlot(slotId)}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 8,
                    border: `1.4px solid ${outline}`,
                    background: decorSlot === slotId ? accentPlanes.topFace : cardSurface,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 10.8,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                data-testid="decor-clear-slot-btn"
                onClick={() => selectDecor('none')}
                style={{
                  marginLeft: 'auto',
                  padding: '2px 8px',
                  borderRadius: 8,
                  border: `1.3px solid ${theme.innerBorderColor}`,
                  background: currentSlotDecor === 'none' ? accentPlanes.topFace : 'transparent',
                  color: textSecondary,
                  fontFamily: 'inherit',
                  fontSize: 10.2,
                  cursor: 'pointer',
                }}
              >
                Empty
              </button>
            </div>

            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', `All (${ROOM_DECOR_CATALOG.length})`],
                  ['plants', '🌿 Plants'],
                  ['animals', '🐾 Animals'],
                  ['figurines', '🧸 Figurines'],
                  ['decor', '🕯 Room Decor'],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  data-testid={`decor-cat-${cat}`}
                  onClick={() => setCategory(cat)}
                  style={{
                    padding: '2.5px 7px',
                    borderRadius: 10,
                    border: `1.4px solid ${outline}`,
                    background: category === cat ? accentPlanes.midFace : cardSurface,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 10.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <input
              type="text"
              data-testid="decor-search-input"
              placeholder="Search plants, cats, lamps, curtains, rugs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '4px 9px',
                borderRadius: 9,
                border: `1.5px solid ${outline}`,
                background: cardSurface,
                color: textPrimary,
                fontFamily: 'inherit',
                fontSize: 11.2,
              }}
            />
          </div>
        )}

        {/* Contextual Inline Sub-Customizers (Pride Flags / Photo Frame) */}
        {tab === 'decor' && currentSlotDecor === 'custom-pride-flag' && (
          <div
            data-testid="pride-flag-subcustomizer"
            style={{
              margin: '0 10px 6px',
              padding: '7px 9px',
              borderRadius: 10,
              border: `1.5px solid ${outline}`,
              background: pillSurface,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              fontSize: 10.5,
              flexShrink: 0,
            }}
          >
            <div style={{ fontWeight: 700 }}>🏳️‍🌈 Choose Pride Flag</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(Object.keys(PRIDE_FLAG_PRESETS) as Array<Exclude<PrideFlagPreset, 'custom'>>).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    data-testid={`pride-preset-${key}`}
                    onClick={() => patchPrideFlag(key)}
                    style={{
                      padding: '2px 6px',
                      borderRadius: 6,
                      border: `1.2px solid ${outline}`,
                      background:
                        room.prideFlagConfig.preset === key ? accentPlanes.midFace : cardSurface,
                      color: textPrimary,
                      fontFamily: 'inherit',
                      fontSize: 10,
                      cursor: 'pointer',
                    }}
                  >
                    {PRIDE_FLAG_PRESETS[key].label}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {tab === 'decor' && currentSlotDecor === 'personalized-frame' && (
          <div
            data-testid="picture-frame-subcustomizer"
            style={{
              margin: '0 10px 6px',
              padding: '7px 9px',
              borderRadius: 10,
              border: `1.5px solid ${outline}`,
              background: pillSurface,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              flexWrap: 'wrap',
              fontSize: 10.5,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', gap: 4 }}>
              {(['pastel', 'wood', 'gold', 'heart'] as const).map((fs) => (
                <button
                  key={fs}
                  type="button"
                  onClick={() =>
                    onUpdateConfig((prev) => {
                      const curRoom = prev.room ?? createDefaultRoomCustomization();
                      return {
                        ...prev,
                        room: {
                          ...curRoom,
                          pictureFrameConfig: { ...curRoom.pictureFrameConfig, frameStyle: fs },
                        },
                      };
                    })
                  }
                  style={{
                    padding: '2px 6px',
                    borderRadius: 6,
                    border: `1.2px solid ${outline}`,
                    background:
                      room.pictureFrameConfig.frameStyle === fs
                        ? accentPlanes.midFace
                        : cardSurface,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 10,
                    cursor: 'pointer',
                  }}
                >
                  {fs}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="upload-frame-photo-btn"
              onClick={() => void handlePickPhoto()}
              style={{
                padding: '3px 8px',
                borderRadius: 7,
                border: `1.4px solid ${outline}`,
                background: accentPlanes.midFace,
                color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                fontFamily: 'inherit',
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🖼 Choose Photo...
            </button>
          </div>
        )}

        {/* Scrollable Heart-Cornered Reference Card Grid */}
        <div
          className="cupid-scroll-pane"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '4px 10px 10px',
          }}
        >
          {tab === 'players' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 7,
              }}
            >
              {MUSIC_PLAYER_CATALOG.map((item) => {
                const isActive = room.musicPlayer === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`pick-player-${item.id}`}
                    title={`${item.name} — ${item.tagline}`}
                    onClick={() => selectPlayer(item.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                      padding: '7px 5px 6px',
                      borderRadius: 11,
                      border: `${isActive ? 2.2 : 1.5}px solid ${
                        isActive ? outline : theme.innerBorderColor
                      }`,
                      background: isActive ? accentPlanes.topFace : cardSurface,
                      color: textPrimary,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      textAlign: 'center',
                      position: 'relative',
                      minHeight: 116,
                    }}
                  >
                    {/* Tiny Top-Left & Top-Right Corner Hearts Matching Reference Cards! */}
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: 5,
                        fontSize: 9,
                        color: isActive ? outline : theme.innerBorderColor,
                      }}
                    >
                      {isActive ? '♥' : '♡'}
                    </span>
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        right: 5,
                        fontSize: 9,
                        color: isActive ? outline : theme.innerBorderColor,
                      }}
                    >
                      {isActive ? '♥' : '♡'}
                    </span>

                    <div
                      style={{
                        width: 82,
                        height: 70,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: 2,
                      }}
                    >
                      <svg
                        viewBox="84 174 178 172"
                        width="84"
                        height="72"
                        style={{ display: 'block', overflow: 'visible' }}
                      >
                        <MusicPlayerRenderer
                          playerId={item.id}
                          theme={theme}
                          envLightColor={envLightColor}
                          envStrength={0.18}
                          kinematics={animState.kinematics}
                          turntableSettings={config.turntable}
                          artworkUrl={playback.artworkUrl}
                          isPlaying={isActive && playback.isPlaying}
                          volumePercent={playback.volumePercent}
                          reducedEffects={!isActive || config.performance.reducedEffects}
                          idPrefix={`drw-pl-${item.id}`}
                          screenDisplayMode={room.screenDisplayMode}
                          clockFormat={room.clockFormat}
                          lyrics={isActive ? liveLyrics : null}
                          positionMs={animState.interpolatedPositionMs}
                          durationMs={playback.durationMs}
                          liveClock={liveClock}
                        />
                      </svg>
                    </div>

                    {/* Rounded Bottom Label Pill Matching Reference Cards */}
                    <div
                      style={{
                        width: '100%',
                        padding: '3px 4px',
                        borderRadius: 7,
                        background: isActive ? activePillBg : pillSurface,
                        color: isActive ? activePillText : pillText,
                        border: `1.2px solid ${isActive ? outline : theme.innerBorderColor}`,
                        fontSize: 9.6,
                        fontWeight: 700,
                        lineHeight: 1.15,
                      }}
                    >
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 7,
              }}
            >
              {filteredDecor.map((item) => {
                const isActive = currentSlotDecor === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`pick-decor-${item.id}`}
                    onClick={() => selectDecor(item.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                      padding: '7px 5px 6px',
                      borderRadius: 11,
                      border: `${isActive ? 2.2 : 1.5}px solid ${
                        isActive ? outline : theme.innerBorderColor
                      }`,
                      background: isActive ? accentPlanes.topFace : cardSurface,
                      color: textPrimary,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      textAlign: 'center',
                      position: 'relative',
                      minHeight: 112,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: 5,
                        fontSize: 9,
                        color: isActive ? outline : theme.innerBorderColor,
                      }}
                    >
                      {isActive ? '♥' : '♡'}
                    </span>
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        right: 5,
                        fontSize: 9,
                        color: isActive ? outline : theme.innerBorderColor,
                      }}
                    >
                      {isActive ? '♥' : '♡'}
                    </span>

                    <div
                      style={{
                        width:
                          item.category === 'plants' ||
                          item.category === 'animals' ||
                          item.category === 'figurines'
                            ? 84
                            : 76,
                        height:
                          item.category === 'plants' ||
                          item.category === 'animals' ||
                          item.category === 'figurines'
                            ? 76
                            : 70,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: 1,
                      }}
                    >
                      <svg
                        viewBox="-42 -74 84 88"
                        width="82"
                        height="76"
                        style={{ display: 'block', overflow: 'visible' }}
                      >
                        <RoomDecorRenderer
                          decorId={item.id}
                          room={room}
                          theme={theme}
                          scenery={scenery}
                          envLightColor={envLightColor}
                          envStrength={0.16}
                          phase={phase}
                          isPlaying={isActive && playback.isPlaying}
                          reducedEffects={!isActive || config.performance.reducedEffects}
                          idPrefix={`drw-${item.id}`}
                          showContactShadow={false}
                          renderContext="card"
                        />
                      </svg>
                    </div>

                    <div
                      style={{
                        width: '100%',
                        padding: '3px 4px',
                        borderRadius: 7,
                        background: isActive ? activePillBg : pillSurface,
                        color: isActive ? activePillText : pillText,
                        border: `1.2px solid ${isActive ? outline : theme.innerBorderColor}`,
                        fontSize: 9.6,
                        fontWeight: 700,
                        lineHeight: 1.15,
                      }}
                    >
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Ribbon & Heart Flourish Footer (Matching Reference Sheets!) */}
        <div
          style={{
            padding: '4px 14px 6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderTop: `1.2px dashed ${theme.innerBorderColor}`,
            fontSize: 10.5,
            color: textSecondary,
            flexShrink: 0,
          }}
        >
          <span>✦</span>
          <span style={{ color: theme.accentColor.secondary || outline }}>♥</span>
          <span>Click any item to set it live in your room</span>
          <span style={{ color: theme.accentColor.secondary || outline }}>♥</span>
          <span>✦</span>
        </div>
      </div>
    </div>
  );
};
