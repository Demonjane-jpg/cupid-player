import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CUPID_FONT_OPTIONS, resolveCupidFont } from '../shared/fonts';
import {
  createDefaultAppConfig,
  createInitialPlaybackState,
} from '../shared/referenceTheme';
import {
  MUSIC_PLAYER_CATALOG,
  PRIDE_FLAG_PRESETS,
  ROOM_DECOR_CATALOG,
} from '../shared/roomCatalog';
import {
  computeRoomDeskLayout,
  ROOM_MIN_GAP,
  ROOM_SAFE_LEFT,
  ROOM_SAFE_RIGHT,
} from '../shared/roomLayoutSolver';
import { createInitialKinematics } from '../shared/turntableMath';
import { AppConfigSchema } from '../shared/types';
import { ThemedFolderIcon } from '../renderer/components/ThemedFolderIcon';
import { getActiveLyricSnippet } from '../renderer/hooks/useActiveTrackLyrics';
import { RoomDecorRenderer } from '../renderer/widget/decor/RoomDecorRenderer';
import { ANIMAL_LAYOUT_META, getAnimalLayoutMeta } from '../renderer/widget/decor/animalAssets';
import {
  FIGURINE_LAYOUT_META,
  getFigurineLayoutMeta,
  ILLUSTRATED_FIGURINE_IDS,
} from '../renderer/widget/decor/figurineAssets';
import { getPlantLayoutMeta, PLANT_LAYOUT_META } from '../renderer/widget/decor/plantAssets';
import {
  getRoomDecorLayoutMeta,
  ILLUSTRATED_ROOM_DECOR_IDS,
  ROOM_DECOR_LAYOUT_META,
} from '../renderer/widget/decor/roomDecorAssets';
import { MusicPlayerRenderer } from '../renderer/widget/players/MusicPlayerRenderer';
import { RoomCustomizerDrawer } from '../renderer/widget/RoomCustomizerDrawer';

describe('Room Customizer — 19 Music Players, 91 Decor/Companions, 12 Fonts & Themed Folders', () => {
  it('contains all 19 music players, 91 decor items (15+24+16+36), and 12 offline fonts', () => {
    expect(MUSIC_PLAYER_CATALOG).toHaveLength(19);
    expect(MUSIC_PLAYER_CATALOG.some((p) => (p.id as string) === 'y2k-player')).toBe(false);
    expect(ROOM_DECOR_CATALOG).toHaveLength(91);
    expect(ROOM_DECOR_CATALOG.some((d) => (d.id as string) === 'hanging-ivy')).toBe(false);
    expect(ROOM_DECOR_CATALOG.some((d) => (d.id as string) === 'custom-chibi')).toBe(false);
    expect(ROOM_DECOR_CATALOG.filter((d) => d.category === 'plants')).toHaveLength(15);
    expect(ROOM_DECOR_CATALOG.filter((d) => d.category === 'animals')).toHaveLength(24);
    expect(ROOM_DECOR_CATALOG.filter((d) => d.category === 'figurines')).toHaveLength(16);
    expect(ROOM_DECOR_CATALOG.filter((d) => d.category === 'decor')).toHaveLength(36);
    expect(CUPID_FONT_OPTIONS).toHaveLength(12);
    expect(Object.keys(PRIDE_FLAG_PRESETS).length).toBeGreaterThanOrEqual(10);

    // Every font resolves a valid CSS stack and optical scale
    for (const f of CUPID_FONT_OPTIONS) {
      const resolved = resolveCupidFont(f.id);
      expect(resolved.cssFamily.length).toBeGreaterThan(3);
      expect(resolved.sizeScale).toBeGreaterThan(0.5);
    }

    // ThemedFolderIcon renders cleanly using active theme colors
    const cfg = createDefaultAppConfig();
    render(<ThemedFolderIcon theme={cfg.activeTheme} open plus />);
    expect(screen.getByTestId('themed-folder-icon')).toBeInTheDocument();
  });

  it('validates custom room & font config through AppConfigSchema', () => {
    const cfg = createDefaultAppConfig();
    cfg.activeTheme.fontFamily = 'quicksand';
    cfg.room.musicPlayer = 'retro-jukebox';
    cfg.room.deskDecor = 'capybara';
    cfg.room.windowsillDecor = 'custom-pride-flag';
    cfg.room.prideFlagConfig.preset = 'trans';

    const parsed = AppConfigSchema.parse(cfg);
    expect(parsed.activeTheme.fontFamily).toBe('quicksand');
    expect(parsed.room.musicPlayer).toBe('retro-jukebox');
    expect(parsed.room.deskDecor).toBe('capybara');
    expect(parsed.room.windowsillDecor).toBe('custom-pride-flag');
    expect(parsed.room.prideFlagConfig.preset).toBe('trans');
    expect(parsed.room.screenDisplayMode).toBe('auto');
    expect(parsed.room.clockFormat).toBe('12h');
  });

  it('displays live synced lyrics or cover art on screen players and real PC local time on alarm clock', () => {
    const cfg = createDefaultAppConfig();
    const kinematics = { ...createInitialKinematics(true), vinylAngleDeg: 90 };
    const sampleLyrics = {
      available: true,
      synced: true,
      instrumental: false,
      lines: [
        { timeMs: 1000, text: 'Are you sick of me?' },
        { timeMs: 10000, text: 'Would you like to be?' },
        { timeMs: 20000, text: 'Im trying to tell you something' },
      ],
      plainText: '',
      source: 'lrclib' as const,
      trackKey: 'lovers-rock',
    };

    const snippet = getActiveLyricSnippet(sampleLyrics, 12500, 200000);
    expect(snippet.hasLyrics).toBe(true);
    expect(snippet.current).toBe('Would you like to be?');

    // 1. Auto mode with synced lyrics -> renders live lyrics fitted on Retro TV screen
    const { unmount: u1 } = render(
      <svg viewBox="80 150 190 200">
        <MusicPlayerRenderer
          playerId="retro-tv"
          theme={cfg.activeTheme}
          envLightColor="#B79CED"
          envStrength={0.18}
          kinematics={kinematics}
          turntableSettings={cfg.turntable}
          artworkUrl="https://example.com/cover.jpg"
          isPlaying={true}
          volumePercent={75}
          reducedEffects={false}
          idPrefix="lyr-tv"
          screenDisplayMode="auto"
          lyrics={sampleLyrics}
          positionMs={12500}
          durationMs={200000}
        />
      </svg>
    );
    expect(screen.getByTestId('player-screen-retro-tv')).toHaveAttribute('data-screen-content', 'lyrics');
    expect(screen.getByTestId('player-screen-lyrics')).toBeInTheDocument();
    u1();

    // 2. Artwork mode -> always shows fitted album cover art even when lyrics exist
    const { unmount: u2 } = render(
      <svg viewBox="80 150 190 200">
        <MusicPlayerRenderer
          playerId="retro-tv"
          theme={cfg.activeTheme}
          envLightColor="#B79CED"
          envStrength={0.18}
          kinematics={kinematics}
          turntableSettings={cfg.turntable}
          artworkUrl="https://example.com/cover.jpg"
          isPlaying={true}
          volumePercent={75}
          reducedEffects={false}
          idPrefix="art-tv"
          screenDisplayMode="artwork"
          lyrics={sampleLyrics}
          positionMs={12500}
          durationMs={200000}
        />
      </svg>
    );
    expect(screen.getByTestId('player-screen-retro-tv')).toHaveAttribute('data-screen-content', 'artwork');
    u2();

    // 3. Retro Alarm Clock displays exact passed PC local time in 12h AM/PM
    const { unmount: u3 } = render(
      <svg viewBox="80 150 190 200">
        <MusicPlayerRenderer
          playerId="retro-alarm-clock"
          theme={cfg.activeTheme}
          envLightColor="#B79CED"
          envStrength={0.18}
          kinematics={kinematics}
          turntableSettings={cfg.turntable}
          artworkUrl={null}
          isPlaying={false}
          volumePercent={75}
          reducedEffects={false}
          idPrefix="clk-test"
          clockFormat="12h"
          liveClock={{ hours24: 20, hours12: 8, minutes: 18, seconds: 4, ampm: 'PM' }}
        />
      </svg>
    );
    expect(screen.getByTestId('alarm-clock-time').textContent).toBe('0818');
    expect(screen.getByTestId('alarm-clock-ampm').textContent).toBe('PM');
    u3();
  });

  it('renders all 19 animated vector music players cleanly with non-empty SVG geometry', () => {
    const cfg = createDefaultAppConfig();
    const kinematics = { ...createInitialKinematics(true), vinylAngleDeg: 145 };

    for (const player of MUSIC_PLAYER_CATALOG) {
      const { unmount } = render(
        <svg viewBox="80 150 190 200">
          <MusicPlayerRenderer
            playerId={player.id}
            theme={cfg.activeTheme}
            envLightColor="#B79CED"
            envStrength={0.18}
            kinematics={kinematics}
            turntableSettings={cfg.turntable}
            artworkUrl="https://example.com/cover.jpg"
            isPlaying={true}
            volumePercent={75}
            reducedEffects={false}
            idPrefix={`t-${player.id}`}
          />
        </svg>
      );
      const el = screen.getByTestId(`player-${player.id}`);
      expect(el).toBeInTheDocument();
      expect(el.querySelectorAll('rect, circle, ellipse, path, polygon, line').length).toBeGreaterThan(3);
      unmount();
    }
  });

  it('renders all 91 animated decor & companion items cleanly (including all 15 plants, 24 animals & 16 figurines)', () => {
    const cfg = createDefaultAppConfig();
    const plantItems = ROOM_DECOR_CATALOG.filter((d) => d.category === 'plants');
    const animalItems = ROOM_DECOR_CATALOG.filter((d) => d.category === 'animals');
    const figurineItems = ROOM_DECOR_CATALOG.filter((d) => d.category === 'figurines');
    expect(Object.keys(PLANT_LAYOUT_META)).toHaveLength(15);
    expect(Object.keys(ANIMAL_LAYOUT_META)).toHaveLength(24);
    expect(Object.keys(FIGURINE_LAYOUT_META)).toHaveLength(16);
    expect(ILLUSTRATED_FIGURINE_IDS.size).toBe(16);
    expect(Object.keys(ROOM_DECOR_LAYOUT_META)).toHaveLength(36);
    expect(ILLUSTRATED_ROOM_DECOR_IDS.size).toBe(35);
    expect(getRoomDecorLayoutMeta('window-curtains')?.mountZone).toBe('window-frame');
    expect(getRoomDecorLayoutMeta('star-garland')?.mountZone).toBe('upper-drape');
    expect(getRoomDecorLayoutMeta('fairy-lights')?.mountZone).toBe('upper-drape');
    expect(getRoomDecorLayoutMeta('framed-artwork')?.mountZone).toBe('left-wall-mount');
    expect(getRoomDecorLayoutMeta('wall-shelf-display')?.mountZone).toBe('left-wall-mount');
    expect(getRoomDecorLayoutMeta('dreamcatcher')?.mountZone).toBe('left-wall-mount');
    expect(getAnimalLayoutMeta('bat').wallBranchMounted).toBe('right');
    expect(getAnimalLayoutMeta('gecko').wallBranchMounted).toBe('left');
    expect(getAnimalLayoutMeta('owl').wallBranchMounted).toBe('left');
    expect(getAnimalLayoutMeta('axolotl').ambientOverlay).toBeUndefined();

    for (const plant of plantItems) {
      const meta = getPlantLayoutMeta(plant.id);
      expect(meta.src.length).toBeGreaterThan(4);
      expect(meta.deskScale).toBeGreaterThanOrEqual(1.0);
    }

    for (const animal of animalItems) {
      const meta = getAnimalLayoutMeta(animal.id);
      expect(meta.src.length).toBeGreaterThan(4);
      expect(meta.deskScale).toBeGreaterThanOrEqual(0.95);
    }

    for (const fig of figurineItems) {
      const meta = getFigurineLayoutMeta(fig.id);
      expect(meta.deskScale).toBeGreaterThanOrEqual(1.0);
      expect(meta.src.length).toBeGreaterThan(4);
    }

    for (const item of ROOM_DECOR_CATALOG) {
      const { unmount } = render(
        <svg viewBox="-42 -74 84 92">
          <RoomDecorRenderer
            decorId={item.id}
            room={cfg.room}
            theme={cfg.activeTheme}
            scenery={cfg.activeTheme.nightScenery}
            envLightColor="#B79CED"
            envStrength={0.18}
            phase={1.8}
            isPlaying={true}
            reducedEffects={false}
            idPrefix={`t-${item.id}`}
            renderContext="desk"
          />
        </svg>
      );
      const el = screen.getByTestId(`room-decor-${item.id}`);
      expect(el).toBeInTheDocument();
      const isIllustratedPng =
        item.category === 'plants' ||
        item.category === 'animals' ||
        item.category === 'figurines' ||
        ILLUSTRATED_ROOM_DECOR_IDS.has(item.id);
      if (isIllustratedPng) {
        expect(el.querySelector('image')?.getAttribute('href')).toBeTruthy();
      } else {
        expect(
          el.querySelectorAll('rect, circle, ellipse, path, polygon, line, image').length
        ).toBeGreaterThan(2);
      }
      unmount();
    }
  });

  it('auto-sets music players and decor items on click and reveals pride/frame sub-customizers', () => {
    let cfg = createDefaultAppConfig();
    const pb = { ...createInitialPlaybackState(), isPlaying: true };
    const anim = {
      kinematics: createInitialKinematics(true),
      nightFactor: 1,
      interpolatedPositionMs: 12000,
      measuredFps: 60,
    };
    const onUpdateConfig = vi.fn((updater: typeof cfg | ((p: typeof cfg) => typeof cfg)) => {
      cfg = typeof updater === 'function' ? updater(cfg) : updater;
    });

    const { rerender } = render(
      <RoomCustomizerDrawer
        config={cfg}
        playback={pb}
        animState={anim}
        initialSection="players"
        onUpdateConfig={onUpdateConfig}
      />
    );

    // Clicking Retro Boombox immediately sets musicPlayer = 'retro-boombox'
    fireEvent.click(screen.getByTestId('pick-player-retro-boombox'));
    expect(cfg.room.musicPlayer).toBe('retro-boombox');

    // Switch to Decor tab, search for Pride Flag, click it, and pick Trans preset
    fireEvent.click(screen.getByTestId('drawer-tab-decor'));
    fireEvent.change(screen.getByTestId('decor-search-input'), { target: { value: 'pride' } });
    fireEvent.click(screen.getByTestId('pick-decor-custom-pride-flag'));
    expect(cfg.room.deskDecor).toBe('custom-pride-flag');

    rerender(
      <RoomCustomizerDrawer
        config={cfg}
        playback={pb}
        animState={anim}
        initialSection="desk-decor"
        onUpdateConfig={onUpdateConfig}
      />
    );
    expect(screen.getByTestId('pride-flag-subcustomizer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pride-preset-trans'));
    expect(cfg.room.prideFlagConfig.preset).toBe('trans');
  });

  it('guarantees zero overlap between all 19 music players and all 91 decor items (1,729 combinations)', () => {
    let checked = 0;
    for (const player of MUSIC_PLAYER_CATALOG) {
      for (const decor of ROOM_DECOR_CATALOG) {
        const meta =
          decor.category === 'plants'
            ? getPlantLayoutMeta(decor.id)
            : decor.category === 'animals'
              ? getAnimalLayoutMeta(decor.id)
              : decor.category === 'figurines'
                ? getFigurineLayoutMeta(decor.id)
                : getRoomDecorLayoutMeta(decor.id);
        const layout = computeRoomDeskLayout(
          player.id,
          decor.id,
          meta
            ? {
                decorScale: meta.deskScale,
                decorOffsetX: meta.deskOffsetX,
                decorOffsetY: meta.deskOffsetY,
              }
            : undefined
        );
        // Never overlap vertical volume bar (x = 39..61)
        expect(layout.playerLeft).toBeGreaterThanOrEqual(ROOM_SAFE_LEFT - 0.1);
        // Never clip right room border (x = 332)
        expect(layout.decorRight).toBeLessThanOrEqual(ROOM_SAFE_RIGHT + 0.1);
        // Never overlap player & tabletop decor (strict >= 10px breathing gap!)
        if (!layout.isSuspendedDecor) {
          expect(layout.decorLeft - layout.playerRight).toBeGreaterThanOrEqual(ROOM_MIN_GAP - 0.1);
        }
        // 2D hitboxes never overlap (separated either horizontally or vertically)
        const hSep =
          layout.playerHitbox.x + layout.playerHitbox.width <= layout.decorHitbox.x + 0.1 ||
          layout.decorHitbox.x + layout.decorHitbox.width <= layout.playerHitbox.x + 0.1;
        const vSep =
          layout.playerHitbox.y + layout.playerHitbox.height <= layout.decorHitbox.y + 0.1 ||
          layout.decorHitbox.y + layout.decorHitbox.height <= layout.playerHitbox.y + 0.1;
        expect(hSep || vSep).toBe(true);
        checked++;
      }
    }
    expect(checked).toBe(19 * 91);
  });
});
