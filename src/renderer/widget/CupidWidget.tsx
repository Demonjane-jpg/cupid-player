import React, { useState } from 'react';
import {
  AppConfig,
  PlaybackState,
  SpotifyCommand,
  WIDGET_ASPECT_RATIO,
  WIDGET_BASE_HEIGHT,
  WIDGET_BASE_WIDTH,
} from '../../shared/types';
import { SvgTextureDefs } from '../components/SvgTextureDefs';
import { JewelStyleDefs } from '../components/JewelStyleDefs';
import { useActiveTrackLyrics } from '../hooks/useActiveTrackLyrics';
import { useLiveClock } from '../hooks/useLiveClock';
import { getBridge } from '../hooks/useCupidAppState';
import { LiveAnimationState } from '../hooks/useWidgetAnimationEngine';
import { SCREEN_EQUIPPED_PLAYER_IDS } from '../../shared/roomCatalog';
import { RoomDiorama } from './RoomDiorama';
import { WidgetControlsOverlay } from './WidgetControlsOverlay';
import { ViewportCornerOrnaments, WidgetShell } from './WidgetShell';

interface CupidWidgetProps {
  config: AppConfig;
  playback: PlaybackState;
  animState: LiveAnimationState;
  onCommand: (cmd: SpotifyCommand) => void;
  onUpdateConfig: (updater: AppConfig | ((prev: AppConfig) => AppConfig)) => void;
  isPreview?: boolean;
  idPrefix?: string;
}

/**
 * Complete scalable Cupid Player widget component.
 * Used both as the main standalone desktop widget window AND as the real-time
 * interactive preview inside the Settings Studio!
 */
export const CupidWidget: React.FC<CupidWidgetProps> = ({
  config,
  playback,
  animState,
  onCommand,
  onUpdateConfig,
  isPreview = false,
  idPrefix = 'w',
}) => {
  const [hovered, setHovered] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const resizeRef = React.useRef<{
    startX: number;
    startWidth: number;
    startScreenX: number;
    anchorLeft: boolean;
  } | null>(null);

  const theme = config.activeTheme;
  const activePlayer = config.room?.musicPlayer ?? 'vintage-vinyl';
  const liveLyrics = useActiveTrackLyrics(
    playback,
    !isPreview && SCREEN_EQUIPPED_PLAYER_IDS.has(activePlayer)
  );
  const liveClock = useLiveClock(!isPreview);

  const handleOpenSettings = (tab = 'appearance') => {
    if (isPreview) return;
    void getBridge().openSettingsWindow(tab);
  };

  const handleWindowAction = (action: 'minimize' | 'toggleShowcase' | 'close') => {
    if (isPreview) return;
    void getBridge().windowAction(action);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPreview) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(rect.width - 178, Math.max(12, e.clientX - rect.left));
    const y = Math.min(rect.height - 235, Math.max(18, e.clientY - rect.top));
    setCtxMenu({ x, y });
  };

  // Custom aspect-locked corner resize handles (keeps OS borderless alpha window pristine!)
  const startCornerResize = (e: React.PointerEvent<HTMLDivElement>, anchorLeft: boolean) => {
    if (isPreview || config.desktop.lockPosition) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      startX: e.screenX,
      startWidth: window.innerWidth,
      startScreenX: window.screenX,
      anchorLeft,
    };
  };

  const moveCornerResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    e.stopPropagation();
    const dx = e.screenX - resizeRef.current.startX;
    const rawW = resizeRef.current.anchorLeft
      ? resizeRef.current.startWidth - dx
      : resizeRef.current.startWidth + dx;
    const width = Math.min(720, Math.max(234, Math.round(rawW)));
    const height = Math.round(width / WIDGET_ASPECT_RATIO);
    const x = resizeRef.current.anchorLeft
      ? resizeRef.current.startScreenX + (resizeRef.current.startWidth - width)
      : undefined;
    void getBridge().resizeWidget({ width, height, x });
  };

  const endCornerResize = () => {
    resizeRef.current = null;
  };

  return (
    <div
      className={`cupid-widget-root ${isPreview ? 'is-preview' : ''}`}
      data-testid={isPreview ? 'cupid-widget-preview' : 'cupid-widget-main'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
      }}
      onClick={() => {
        if (ctxMenu) setCtxMenu(null);
      }}
      onContextMenu={handleContextMenu}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        userSelect: 'none',
      }}
    >
      {/* Top Drag Strip for Native Compositor Window Dragging (Windows, X11, and Wayland xdg_toplevel_move!) */}
      {!isPreview && !config.desktop.lockPosition && (
        <div
          className="cupid-drag-region"
          style={{
            position: 'absolute',
            left: '6%',
            top: '2.5%',
            width: '56%',
            height: '8%',
            zIndex: 4,
            WebkitAppRegion: 'drag',
          } as React.CSSProperties}
        />
      )}

      <svg
        viewBox={`0 0 ${WIDGET_BASE_WIDTH} ${WIDGET_BASE_HEIGHT}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <SvgTextureDefs />
        <JewelStyleDefs theme={theme} idPrefix={idPrefix} />

        {/* 1. Outer Shell, Bow, Hearts & Inset Borders */}
        <WidgetShell theme={theme} idPrefix={idPrefix} />

        {/* 2. Isometric Room, Interactive Bookcase, Day/Night Window, Tulip Vase & Animated Turntable */}
        <RoomDiorama
          theme={theme}
          nightFactor={animState.nightFactor}
          kinematics={animState.kinematics}
          turntableSettings={config.turntable}
          room={config.room}
          artworkUrl={playback.artworkUrl}
          isPlaying={playback.isPlaying}
          volumePercent={playback.volumePercent}
          reducedEffects={config.performance.reducedEffects}
          bookcaseEnabled={config.library.bookcaseEnabled}
          bookcaseHoverEffects={config.library.bookcaseHoverEffects}
          dayNightMode={config.dayNight.mode}
          lyrics={liveLyrics}
          positionMs={animState.interpolatedPositionMs}
          durationMs={playback.durationMs}
          liveClock={liveClock}
          isPreview={isPreview}
          onVolumeChange={(v) => onCommand({ type: 'setVolume', volumePercent: v })}
          onOpenLibrary={() => {
            if (!isPreview) void getBridge().openMusicLibrary();
          }}
          onOpenRoomPicker={(section) => {
            if (!isPreview) void getBridge().openRoomPicker(section);
          }}
          onCycleDayNightMode={() => {
            if (isPreview) return;
            onUpdateConfig((prev) => ({
              ...prev,
              dayNight: {
                ...prev.dayNight,
                mode:
                  prev.dayNight.mode === 'day'
                    ? 'night'
                    : prev.dayNight.mode === 'night'
                      ? 'auto'
                      : 'day',
              },
            }));
          }}
          idPrefix={idPrefix}
        />

        {/* 3. Scalloped Heart Viewport Brackets Drawn Cleanly Over Room Edges */}
        <ViewportCornerOrnaments theme={theme} />

        {/* 4. Title Bar, Metadata, 3D Pillow Buttons & Star Scrubber */}
        <WidgetControlsOverlay
          theme={theme}
          playback={playback}
          interpolatedPositionMs={animState.interpolatedPositionMs}
          desktop={config.desktop}
          isWidgetHovered={hovered}
          onCommand={onCommand}
          onOpenSettings={handleOpenSettings}
          onWindowAction={handleWindowAction}
          isPreview={isPreview}
          idPrefix={idPrefix}
        />
      </svg>

      {/* Custom Aspect-Locked Bottom-Left & Bottom-Right Resize Grips */}
      {!isPreview && !config.desktop.lockPosition && (
        <>
          <div
            title="Drag to resize widget"
            onPointerDown={(e) => startCornerResize(e, false)}
            onPointerMove={moveCornerResize}
            onPointerUp={endCornerResize}
            onPointerCancel={endCornerResize}
            style={{
              position: 'absolute',
              right: 4,
              bottom: 6,
              width: 18,
              height: 18,
              cursor: 'nwse-resize',
              zIndex: 10,
            }}
          />
          <div
            title="Drag to resize widget"
            onPointerDown={(e) => startCornerResize(e, true)}
            onPointerMove={moveCornerResize}
            onPointerUp={endCornerResize}
            onPointerCancel={endCornerResize}
            style={{
              position: 'absolute',
              left: 4,
              bottom: 6,
              width: 18,
              height: 18,
              cursor: 'nesw-resize',
              zIndex: 10,
            }}
          />
        </>
      )}

      {/* Custom Pixel-Art Right-Click Context Menu */}
      {ctxMenu && !isPreview && (
        <div
          className="cupid-context-menu"
          data-testid="widget-context-menu"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: ctxMenu.x,
            top: ctxMenu.y,
            width: 170,
            background: theme.widgetBackground.primary,
            border: `2px solid ${theme.bordersAndOutlines}`,
            borderRadius: 10,
            boxShadow: `0 6px 18px rgba(0,0,0,0.28)`,
            padding: '6px',
            zIndex: 30,
            color: theme.primaryText,
            fontFamily: 'var(--cupid-font-family)',
            fontSize: 13,
          }}
        >
          {[
            {
              label: '▤ Open Music Library',
              action: () => void getBridge().openMusicLibrary(),
            },
            {
              label: '⚙ Settings Studio',
              action: () => handleOpenSettings('appearance'),
            },
            {
              label:
                config.dayNight.mode === 'night'
                  ? '☀ Switch to Day Mode'
                  : '☾ Switch to Night Mode',
              action: () =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  dayNight: {
                    ...prev.dayNight,
                    mode: prev.dayNight.mode === 'night' ? 'day' : 'night',
                  },
                })),
            },
            {
              label: `◷ Auto Time (${config.dayNight.mode === 'auto' ? 'ON' : 'OFF'})`,
              action: () =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  dayNight: {
                    ...prev.dayNight,
                    mode: prev.dayNight.mode === 'auto' ? 'night' : 'auto',
                  },
                })),
            },
            {
              label: `${config.desktop.lockPosition ? '✓ ' : ''}Lock Position`,
              action: () =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  desktop: { ...prev.desktop, lockPosition: !prev.desktop.lockPosition },
                })),
            },
            {
              label: `${config.desktop.alwaysOnTop ? '✓ ' : ''}Always on Top`,
              action: () =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  desktop: {
                    ...prev.desktop,
                    alwaysOnTop: !prev.desktop.alwaysOnTop,
                    desktopLayerMode: !prev.desktop.alwaysOnTop
                      ? false
                      : prev.desktop.desktopLayerMode,
                  },
                })),
            },
            {
              label: '↻ Reconnect Spotify',
              action: () => onCommand({ type: 'reconnect' }),
            },
            !playback.isSpotifyRunning
              ? {
                  label: '♪ Launch Spotify App',
                  action: () => void getBridge().launchSpotifyApp(),
                }
              : null,
            {
              label: '↺ Reset Reference Look',
              action: () => void getBridge().resetReferenceTheme(),
            },
          ]
            .filter(Boolean)
            .map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="cupid-ctx-item"
                onClick={() => {
                  item!.action();
                  setCtxMenu(null);
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: 6,
                  padding: '5px 8px',
                  color: theme.primaryText,
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                {item!.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
};
