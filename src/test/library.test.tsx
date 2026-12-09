import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { parseLrcTimestampedLyrics } from '../../electron/media/lyricsService';
import { scoreOfficialMusicVideoCandidate } from '../../electron/media/musicVideoService';
import { parseSoloistQueuePayload } from '../../electron/spotify/spotifySoloistClient';
import { contrastRatio, ensureContrastText } from '../shared/colorEngine';
import {
  parseImportedFoldersJson,
  serializeFoldersToJson,
  suggestSmartFolders,
} from '../shared/folderOrganizer';
import {
  BUILTIN_PRESET_THEMES,
  createDefaultAppConfig,
  createInitialPlaybackState,
} from '../shared/referenceTheme';
import { createInitialKinematics } from '../shared/turntableMath';
import { AppConfigSchema, SpotifyPlaylistSummary, SpotifyTrackItem } from '../shared/types';
import { CupidLibraryView } from '../renderer/library/CupidLibraryView';
import { SpotifyPlaylistEmbed } from '../renderer/library/SpotifyPlaylistEmbed';
import { CupidWidget } from '../renderer/widget/CupidWidget';

describe('Interactive Bookcase, Library Settings & Music Video Logic', () => {
  it('maintains readable contrast across all 12 built-in themes', () => {
    for (const t of BUILTIN_PRESET_THEMES) {
      const resolved = ensureContrastText(t.primaryText, t.widgetBackground.primary);
      expect(contrastRatio(resolved, t.widgetBackground.primary)).toBeGreaterThanOrEqual(4.2);
    }
    // Extreme custom low-contrast pair automatically snaps to readable contrast
    const badCombo = ensureContrastText('#EEEEEE', '#F5F5F5');
    expect(contrastRatio(badCombo, '#F5F5F5')).toBeGreaterThanOrEqual(4.2);
  });

  it('persists and validates all library and music video settings via AppConfigSchema', () => {
    const cfg = createDefaultAppConfig();
    cfg.library.displayMode = 'docked';
    cfg.library.dockSide = 'right';
    cfg.library.dockWidth = 820;
    cfg.library.musicVideoPreference = 'video-when-available';
    cfg.library.bookcaseHoverEffects = false;

    const parsed = AppConfigSchema.parse(cfg);
    expect(parsed.desktop.alwaysOnTop).toBe(false);
    expect(parsed.library.decorations.botanicalStyle).toBe('leafy-vines');
    expect(parsed.library.displayMode).toBe('docked');
    expect(parsed.library.dockSide).toBe('right');
    expect(parsed.library.dockWidth).toBe(820);
    expect(parsed.library.musicVideoPreference).toBe('video-when-available');
    expect(parsed.library.bookcaseHoverEffects).toBe(false);
  });

  it('scores official music videos above covers, karaoke, and sped-up uploads', () => {
    const officialScore = scoreOfficialMusicVideoCandidate(
      { title: 'Lorde - Green Light (Official Music Video)', channelTitle: 'LordeVEVO' },
      'Green Light',
      'Lorde'
    );
    const coverScore = scoreOfficialMusicVideoCandidate(
      { title: 'Green Light acoustic cover karaoke', channelTitle: 'RandomCovers' },
      'Green Light',
      'Lorde'
    );
    const spedUpScore = scoreOfficialMusicVideoCandidate(
      { title: 'Green Light (sped up + reverb)', channelTitle: 'NightcoreBeats' },
      'Green Light',
      'Lorde'
    );

    expect(officialScore).toBeGreaterThan(80);
    expect(officialScore).toBeGreaterThan(coverScore + 60);
    expect(officialScore).toBeGreaterThan(spedUpScore + 50);
  });

  it('renders interactive bookcase in room, shows tooltip on hover, and honors disable toggle', () => {
    const cfg = createDefaultAppConfig();
    const pb = createInitialPlaybackState();

    const { rerender } = render(
      <CupidWidget
        config={cfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={vi.fn()}
      />
    );

    const bookcase = screen.getByTestId('interactive-bookcase');
    expect(bookcase).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-pothos-planter')).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-crescent-moon')).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-crystal-orb')).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-heart-journal')).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-left-heart')).toBeInTheDocument();
    expect(screen.getByTestId('bookcase-upper-books').querySelectorAll('[data-book-id]').length).toBe(9);

    fireEvent.pointerEnter(bookcase);
    expect(screen.getByTestId('bookcase-tooltip')).toHaveTextContent('Open Music Library');

    // Dynamically adapts its rendered SVG colors when custom theme/scenery colors change
    const beforeHtml = bookcase.innerHTML;
    const customCfg = structuredClone(cfg);
    customCfg.activeTheme.accentColor.primary = '#4CC9F0';
    customCfg.activeTheme.nightScenery.windowFrame = '#2B59C3';
    customCfg.activeTheme.nightScenery.tabletop = '#1E3A8A';
    customCfg.activeTheme.nightScenery.celestialPrimary = '#72EFDD';
    customCfg.activeTheme.nightScenery.tulipLeaves = '#52B788';
    rerender(
      <CupidWidget
        config={customCfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={vi.fn()}
      />
    );
    expect(screen.getByTestId('interactive-bookcase').innerHTML).not.toBe(beforeHtml);

    // Disabling bookcase hides it cleanly
    rerender(
      <CupidWidget
        config={{ ...cfg, library: { ...cfg.library, bookcaseEnabled: false } }}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={vi.fn()}
      />
    );
    expect(screen.queryByTestId('interactive-bookcase')).not.toBeInTheDocument();
  });

  it('renders CupidLibraryView with sidebar, now-playing panel, playback bar, and Settings Gear', () => {
    const cfg = createDefaultAppConfig();
    const pb = {
      ...createInitialPlaybackState(),
      isConnected: true,
      isSpotifyRunning: true,
      title: 'Lovers Rock',
      artist: 'TV Girl',
      isPlaying: true,
      positionMs: 71_000,
      durationMs: 265_000,
    };
    const onCommand = vi.fn();

    render(
      <CupidLibraryView
        config={cfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(true),
          nightFactor: 1,
          interpolatedPositionMs: 71_000,
          measuredFps: 60,
        }}
        libraryWindowState={{
          widgetViewMode: 'integrated-library',
          companionOpen: false,
          isDocked: false,
          isCollapsed: false,
          dockSide: 'left',
        }}
        source="integrated"
        onCommand={onCommand}
      />
    );

    expect(screen.getByTestId('cupid-library-view')).toBeInTheDocument();
    expect(screen.getByTestId('library-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('library-now-playing-panel')).toBeInTheDocument();
    expect(screen.getByTestId('library-playback-bar')).toBeInTheDocument();
    expect(screen.getByTestId('library-settings-gear-btn')).toBeInTheDocument();
    expect(screen.getByTestId('return-to-room-btn')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('library-play-pause-btn'));
    expect(onCommand).toHaveBeenCalledWith({ type: 'togglePlayPause' });

    // Cute wrapping vines, lace, sparkles, and pixel kitty sticker render by default
    expect(screen.getByTestId('library-vine-left')).toBeInTheDocument();
    expect(screen.getByTestId('library-vine-right')).toBeInTheDocument();
    expect(screen.getByTestId('library-lace-decor')).toBeInTheDocument();
    expect(screen.getByTestId('library-sparkles-decor')).toBeInTheDocument();
    expect(screen.getByTestId('library-sticker-kitty')).toBeInTheDocument();

    // Resizable sidebar drag handle & live Lyrics toggle render cleanly
    expect(screen.getByTestId('sidebar-resize-handle')).toBeInTheDocument();
    const lyricsBtn = screen.getByTestId('library-lyrics-toggle-btn');
    expect(lyricsBtn).toBeInTheDocument();
    fireEvent.click(lyricsBtn);
    expect(screen.getByTestId('library-lyrics-view')).toBeInTheDocument();
  });

  it('parses LRC synchronized lyrics timestamps cleanly in sorted order', () => {
    const parsed = parseLrcTimestampedLyrics(
      "[00:12.50] Isn't it strange?\n[00:16.25] It's so sentimental\n[00:05.00] Intro line"
    );
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toEqual({ timeMs: 5000, text: 'Intro line' });
    expect(parsed[1]).toEqual({ timeMs: 12500, text: "Isn't it strange?" });
    expect(parsed[2]).toEqual({ timeMs: 16250, text: "It's so sentimental" });
  });

  it('cycles bedroom sky window clicks cleanly through Day -> Night -> Auto -> Day', () => {
    const cfg = createDefaultAppConfig();
    cfg.dayNight.mode = 'day';
    const pb = createInitialPlaybackState();

    const modesSeen: string[] = [];
    let currentCfg = cfg;
    const onUpdateConfig = vi.fn((updater: (p: typeof cfg) => typeof cfg) => {
      currentCfg = updater(currentCfg);
      modesSeen.push(currentCfg.dayNight.mode);
    });

    const { rerender } = render(
      <CupidWidget
        config={currentCfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 0,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={onUpdateConfig}
      />
    );

    const skyWindow = screen.getByTestId('clickable-sky-window');
    // 1. Day -> Night
    fireEvent.click(skyWindow);
    rerender(
      <CupidWidget
        config={currentCfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={onUpdateConfig}
      />
    );
    // 2. Night -> Auto
    fireEvent.click(screen.getByTestId('clickable-sky-window'));
    rerender(
      <CupidWidget
        config={currentCfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onCommand={vi.fn()}
        onUpdateConfig={onUpdateConfig}
      />
    );
    // 3. Auto -> Day
    fireEvent.click(screen.getByTestId('clickable-sky-window'));

    expect(modesSeen).toEqual(['night', 'auto', 'day']);
  });

  it('auto-groups playlists into mood-based smart folders and round-trips JSON export/import', () => {
    const samplePlaylists: SpotifyPlaylistSummary[] = [
      {
        id: 'p1',
        name: 'Dark academia to sleep to',
        description: '',
        ownerName: 'glh kin',
        ownerId: 'u1',
        trackCount: 40,
        artworkUrl: '',
        isPublic: true,
        uri: 'spotify:playlist:p1',
      },
      {
        id: 'p2',
        name: 'sad indie songs to fall out of love',
        description: '',
        ownerName: 'user',
        ownerId: 'u2',
        trackCount: 25,
        artworkUrl: '',
        isPublic: true,
        uri: 'spotify:playlist:p2',
      },
      {
        id: 'p3',
        name: 'Rock Revolution',
        description: '',
        ownerName: 'user',
        ownerId: 'u2',
        trackCount: 100,
        artworkUrl: '',
        isPublic: true,
        uri: 'spotify:playlist:p3',
      },
      {
        id: 'p4',
        name: 'Daily Mix 1',
        description: '',
        ownerName: 'Spotify',
        ownerId: 'spotify',
        trackCount: 50,
        artworkUrl: '',
        isPublic: true,
        uri: 'spotify:playlist:p4',
      },
      {
        id: 'p5',
        name: 'Soul',
        description: '',
        ownerName: 'user',
        ownerId: 'u2',
        trackCount: 250,
        artworkUrl: '',
        isPublic: false,
        uri: 'spotify:playlist:p5',
      },
    ];

    const folders = suggestSmartFolders(samplePlaylists);
    const byName = new Map(folders.map((f) => [f.name, f.playlistIds]));
    expect(byName.get('Sleep & Cozy')).toEqual(['p1']);
    expect(byName.get('Sad & Emotional')).toEqual(['p2']);
    expect(byName.get('Angry & Rock')).toEqual(['p3']);
    expect(byName.get('Spotify Mixes')).toEqual(['p4']);
    expect(byName.get('Misc & Favorites')).toEqual(['p5']);

    // Every playlist placed exactly once
    const allAssigned = folders.flatMap((f) => f.playlistIds);
    expect(new Set(allAssigned).size).toBe(samplePlaylists.length);

    // Export / Import JSON round-trip
    const json = serializeFoldersToJson(folders);
    const parsed = parseImportedFoldersJson(json);
    expect(parsed).toHaveLength(folders.length);
    expect(parsed[0].name).toBe(folders[0].name);
    expect(parsed[0].playlistIds).toEqual(folders[0].playlistIds);
  });

  it('parses Spotify Soloist local WebSocket queue payloads cleanly', () => {
    const payload = {
      currentTrack: {
        id: 'track0',
        name: 'Coming Home',
        artists: [{ name: 'Dogpark', id: 'art0' }],
        album: { name: 'Single', images: [{ url: 'https://img/0.jpg' }] },
        duration_ms: 201000,
      },
      queue: Array.from({ length: 85 }, (_, i) => ({
        id: `q${i + 1}`,
        name: `Queued Track ${i + 1}`,
        artist: 'Artist A',
        durationMs: 180000,
      })),
    };
    const parsed = parseSoloistQueuePayload(payload);
    expect(parsed).not.toBeNull();
    expect(parsed?.currentlyPlaying?.name).toBe('Coming Home');
    expect(parsed?.queue).toHaveLength(80);
    expect(parsed?.queue[0].uri).toBe('spotify:track:q1');
  });

  it('renders SpotifyPlaylistEmbed with official embed iframe and Live Queue Mirror toggle', () => {
    const cfg = createDefaultAppConfig();
    const onChangeTab = vi.fn();
    const onPlayPlaylist = vi.fn();
    const sampleQueue: SpotifyTrackItem[] = [
      {
        id: 't1',
        uri: 'spotify:track:t1',
        name: 'Nocturne in E-flat',
        artists: [{ id: 'a1', name: 'Chopin' }],
        albumId: 'al1',
        albumName: 'Nocturnes',
        artworkUrl: '',
        durationMs: 245000,
        explicit: false,
      },
    ];

    const { rerender } = render(
      <SpotifyPlaylistEmbed
        playlistId="37i9dQZF1DX4sWSpwq3LiO"
        playlistName="Dark academia to sleep to"
        theme={cfg.activeTheme}
        isNight={true}
        embedEnabled={true}
        viewTab="embed"
        queueTracks={sampleQueue}
        onChangeTab={onChangeTab}
        onPlayPlaylist={onPlayPlaylist}
        renderQueueTrackTable={(tracks) => (
          <div data-testid="mock-queue-table">{tracks.map((t) => t.name).join(',')}</div>
        )}
      />
    );

    const frame = screen.getByTitle('Dark academia to sleep to — Spotify Tracklist');
    expect(frame).toHaveAttribute(
      'src',
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0'
    );

    fireEvent.click(screen.getByTestId('tab-live-queue-mirror'));
    expect(onChangeTab).toHaveBeenCalledWith('queue');

    rerender(
      <SpotifyPlaylistEmbed
        playlistId="37i9dQZF1DX4sWSpwq3LiO"
        playlistName="Dark academia to sleep to"
        theme={cfg.activeTheme}
        isNight={true}
        embedEnabled={true}
        viewTab="queue"
        queueTracks={sampleQueue}
        onChangeTab={onChangeTab}
        onPlayPlaylist={onPlayPlaylist}
        renderQueueTrackTable={(tracks) => (
          <div data-testid="mock-queue-table">{tracks.map((t) => t.name).join(',')}</div>
        )}
      />
    );

    expect(screen.getByTestId('mock-queue-table')).toHaveTextContent('Nocturne in E-flat');
  });
});
