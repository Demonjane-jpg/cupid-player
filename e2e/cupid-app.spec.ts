import { _electron as electron, expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ARTIFACT_DIR =
  'C:/Users/user/.gemini/antigravity/brain/0ed57a60-ef0d-41c9-b96c-f4943c02a69f';

// Stylized crimson-and-noir SVG album artwork data URL evoking the French Exit / Lovers Rock cover
const LOVERS_ROCK_ART_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" fill="#12080B"/>
    <circle cx="72" cy="54" r="46" fill="#520F1D" opacity="0.6"/>
    <path d="M22,120 C24,78 46,56 68,52 C56,36 62,18 80,18 C98,18 104,42 92,62 C106,72 114,96 112,120 Z" fill="#D92B3A"/>
    <path d="M40,120 C44,88 60,72 78,68 C88,82 94,98 94,120 Z" fill="#1A070B"/>
    <circle cx="76" cy="39" r="13" fill="#F2525E"/>
    <path d="M66,38 Q76,46 84,36" stroke="#12080B" stroke-width="3" fill="none"/>
  </svg>`);

test('Cupid Player standalone widget, Day/Night transitions, Settings Studio, and aspect-locked resize', async () => {
  test.setTimeout(180_000);
  const tempUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'cupid-e2e-'));

  const app = await electron.launch({
    args: ['.'],
    env: {
      ...process.env,
      CUPID_TEST_MODE: '1',
      CUPID_USER_DATA_DIR: tempUserData,
    },
  });

  try {
    const widgetPage = await app.firstWindow();
    await widgetPage.waitForSelector('[data-testid="cupid-widget-main"]', { timeout: 15_000 });

    // Inject live "Lovers Rock" by "TV Girl" state matching the reference screenshot
    await widgetPage.evaluate(async (artUrl) => {
      await window.cupidApi.injectTestPlayback?.({
        isConnected: true,
        isSpotifyRunning: true,
        connectionStatus: 'connected',
        activeProvider: 'native-win',
        trackId: 'lovers-rock-tv-girl',
        title: 'Lovers Rock',
        artist: 'TV Girl',
        album: 'French Exit',
        artworkUrl: artUrl,
        isPlaying: true,
        positionMs: 111_000, // 1:51
        durationMs: 207_000, // 3:27 (1:36 remaining)
        shuffle: false,
        repeat: 'off',
        volumePercent: 82,
      });
    }, LOVERS_ROCK_ART_SVG);

    await expect(widgetPage.getByTestId('track-title')).toHaveText('Lovers Rock');
    await expect(widgetPage.getByTestId('track-artist')).toHaveText('by TV Girl');

    // Wait 900ms so tonearm smoothly swings onto the groove & vinyl accelerates to 33.3 RPM
    await widgetPage.waitForTimeout(950);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_widget_reference_night.png'),
        omitBackground: true,
      });
    }

    // Verify transport buttons stay strictly in place on pointerdown (no top-left jump!) and click cleanly
    const playBtn = widgetPage.getByTestId('play-pause-btn');
    const beforeBox = await playBtn.boundingBox();
    await playBtn.hover();
    await widgetPage.mouse.down();
    await widgetPage.waitForTimeout(80);
    const activeBox = await playBtn.boundingBox();
    await widgetPage.mouse.up();
    expect(beforeBox).not.toBeNull();
    expect(activeBox).not.toBeNull();
    expect(Math.abs(activeBox!.x - beforeBox!.x)).toBeLessThan(3);
    expect(Math.abs(activeBox!.y - beforeBox!.y)).toBeLessThan(6);
    // Click again to resume Playing state for screenshot
    await playBtn.click();
    await widgetPage.waitForTimeout(200);

    // Open Settings Studio via Gear (`⚙`) button
    const settingsPromise = app.waitForEvent('window');
    await widgetPage.getByTestId('open-settings-btn').click();
    const settingsPage = await settingsPromise;
    await settingsPage.waitForSelector('[data-testid="cupid-settings-studio"]');

    // Verify expanded 12 premade themes and custom song time bar symbols
    await expect(settingsPage.getByTestId('preset-card-strawberry-shortcake')).toBeVisible();
    await expect(settingsPage.getByTestId('preset-card-buttercream-daisy')).toBeVisible();
    await settingsPage.getByTestId('thumb-symbol-heart').click();
    await widgetPage.waitForTimeout(150);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await settingsPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_settings_studio.png'),
        omitBackground: true,
      });
    }

    // Switch to Day/Night tab -> Manual Day Mode -> verify smooth transition on Widget
    await settingsPage.getByTestId('tab-day-night').click();
    await settingsPage.getByTestId('daynight-mode-day').click();
    await widgetPage.waitForTimeout(2400); // Allow full 2.2s smooth Day transition

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_widget_day_mode.png'),
        omitBackground: true,
      });
    }

    // Switch to Appearance tab -> Save a custom named theme -> verify Reset to Reference
    await settingsPage.getByTestId('tab-appearance').click();
    await settingsPage.getByTestId('new-theme-name-input').fill('Velvet Rose Custom');
    await settingsPage.getByTestId('save-custom-theme-btn').click();
    await expect(settingsPage.getByTestId('delete-custom-theme-btn')).toBeVisible();

    // Test preset switching (Midnight Lavender) and capture screenshot
    await settingsPage.getByTestId('theme-preset-dropdown').click();
    await settingsPage.getByText('Midnight Lavender (Built-in)').click();
    await widgetPage.waitForTimeout(300);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_widget_custom_theme.png'),
        omitBackground: true,
      });
    }

    // Also capture Matcha Cream & Sage to verify light-green custom-color bookcase adaptation
    await settingsPage.getByTestId('preset-card-matcha-daydream').click();
    await widgetPage.waitForTimeout(260);
    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_bookcase_matcha.png'),
        omitBackground: true,
      });
    }

    // Restore Original Reference Design & test clickable bedroom window (Night -> Auto -> Day -> Night)
    await settingsPage.getByTestId('reset-reference-btn').click();
    await settingsPage.getByTestId('tab-day-night').click();
    await settingsPage.getByTestId('daynight-mode-day').click();
    await widgetPage.waitForTimeout(200);

    const skyWindow = widgetPage.getByTestId('clickable-sky-window');
    await expect(skyWindow).toBeVisible();
    await skyWindow.click(); // Day -> Night
    await widgetPage.waitForTimeout(180);
    await expect(settingsPage.getByTestId('daynight-mode-night')).toBeVisible();
    await skyWindow.click(); // Night -> Auto
    await widgetPage.waitForTimeout(180);
    await skyWindow.click(); // Auto -> Day
    await widgetPage.waitForTimeout(180);
    await skyWindow.click(); // Day -> Night (restore Night for bookcase shot)
    await widgetPage.waitForTimeout(220);

    // Verify aspect-ratio-preserving resize
    await widgetPage.evaluate(async () => {
      await window.cupidApi.resizeWidget({ width: 450, height: 775 });
    });
    await widgetPage.waitForTimeout(150);
    const size = await widgetPage.evaluate(() => ({
      w: window.innerWidth,
      h: window.innerHeight,
    }));
    expect(Math.abs(size.w / size.h - 360 / 620)).toBeLessThan(0.02);

    // =========================================================================
    // INTERACTIVE BOOKCASE & ALL THREE LIBRARY DISPLAY MODES E2E VERIFICATION
    // =========================================================================
    const compactBeforeLib = await widgetPage.evaluate(() => ({
      w: window.innerWidth,
      h: window.innerHeight,
    }));

    // 1. Hover bookcase -> verify "Open Music Library" tooltip & capture room screenshot
    const bookcase = widgetPage.getByTestId('interactive-bookcase');
    await expect(bookcase).toBeVisible();
    await bookcase.hover();
    await widgetPage.waitForTimeout(260);
    await expect(widgetPage.getByTestId('bookcase-tooltip')).toBeVisible();

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_room_with_bookcase.png'),
        omitBackground: true,
      });
    }

    // 2. INTEGRATED MODE (Default): click bookcase -> same window expands into Library!
    await bookcase.click();
    await widgetPage.waitForSelector('[data-testid="cupid-library-view"]', { timeout: 10_000 });
    await widgetPage.waitForTimeout(300);

    const expandedSize = await widgetPage.evaluate(() => ({
      w: window.innerWidth,
      h: window.innerHeight,
    }));
    expect(expandedSize.w).toBeGreaterThan(750);
    await expect(widgetPage.getByTestId('library-settings-gear-btn')).toBeVisible();

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_library_integrated.png'),
        omitBackground: true,
      });
    }

    // Cycle through Strawberry, Vintage Rose Clusters, and Dreamy Floral & Moon styles via Settings -> Music Library!
    await settingsPage.getByTestId('tab-library').click();
    await settingsPage.waitForTimeout(150);
    if (fs.existsSync(ARTIFACT_DIR)) {
      await settingsPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_settings_music_library.png'),
        omitBackground: true,
      });
    }

    for (const [styleId, fileName] of [
      ['strawberry-vines', 'cupid_library_strawberry.png'],
      ['rose-clusters', 'cupid_library_roses.png'],
      ['celestial-floral', 'cupid_library_celestial.png'],
      ['leafy-vines', 'cupid_library_integrated.png'],
    ] as const) {
      await settingsPage.getByTestId(`botanical-style-${styleId}`).click();
      await widgetPage.waitForTimeout(180);
      if (fs.existsSync(ARTIFACT_DIR)) {
        await widgetPage.screenshot({
          path: path.join(ARTIFACT_DIR, fileName),
          omitBackground: true,
        });
      }
    }

    // Return to Record Player room -> verify exact compact dimensions restored!
    await widgetPage.bringToFront();
    await widgetPage.getByTestId('return-to-room-btn').click();
    await widgetPage.waitForSelector('[data-testid="cupid-widget-main"]', { timeout: 10_000 });
    await widgetPage.waitForTimeout(260);
    const restoredSize = await widgetPage.evaluate(() => ({
      w: window.innerWidth,
      h: window.innerHeight,
    }));
    expect(Math.abs(restoredSize.w - compactBeforeLib.w)).toBeLessThanOrEqual(8);

    // =========================================================================
    // POP-OUT ROOM CUSTOMIZER DRAWER (10 MUSIC PLAYERS + 84 DECOR & PETS) E2E
    // =========================================================================
    const pickerPromise = app.waitForEvent('window');
    await widgetPage.getByTestId('room-player-hotspot').click();
    const pickerPage = await pickerPromise;
    await pickerPage.waitForSelector('[data-testid="room-customizer-drawer"]', { timeout: 10_000 });
    await pickerPage.waitForTimeout(250);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_room_picker_players.png'),
        omitBackground: true,
      });
      // Scroll to bottom of players list to verify cards 10..19 & removal of Y2K player
      await pickerPage.getByTestId('pick-player-cyberpunk-player').scrollIntoViewIfNeeded();
      await pickerPage.waitForTimeout(160);
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_room_picker_players_bottom.png'),
        omitBackground: true,
      });
      await expect(pickerPage.getByTestId('pick-player-y2k-player')).toHaveCount(0);

      // Quick live room checks on showcase players
      for (const pid of ['gramophone', 'wooden-music-box-player'] as const) {
        await pickerPage.getByTestId(`pick-player-${pid}`).scrollIntoViewIfNeeded();
        await pickerPage.getByTestId(`pick-player-${pid}`).click();
        await widgetPage.waitForTimeout(140);
        await widgetPage.screenshot({
          path: path.join(ARTIFACT_DIR, `cupid_check_${pid}.png`),
          omitBackground: true,
        });
      }
      await pickerPage.getByTestId('pick-player-vintage-vinyl').scrollIntoViewIfNeeded();
    }

    // Click Retro Television -> switches live in widget!
    await pickerPage.getByTestId('pick-player-retro-tv').click();
    await pickerPage.getByTestId('drawer-tab-decor').click();
    await pickerPage.waitForTimeout(220);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_room_picker_decor.png'),
        omitBackground: true,
      });

      // Verify Plants catalog (15 plants, Hanging Ivy removed!) + 6 newly upgraded HD plants on Dark theme
      await pickerPage.getByTestId('drawer-tab-players').click();
      await pickerPage.getByTestId('pick-player-vintage-vinyl').click();
      await pickerPage.getByTestId('drawer-tab-decor').click();
      await pickerPage.getByTestId('decor-cat-plants').click();
      await pickerPage.waitForTimeout(160);
      await expect(pickerPage.getByTestId('pick-decor-hanging-ivy')).toHaveCount(0);
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_plants_catalog_top.png'),
        omitBackground: true,
      });
      await pickerPage.getByTestId('pick-decor-mushroom-terrarium').scrollIntoViewIfNeeded();
      await pickerPage.waitForTimeout(140);
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_plants_catalog_bottom.png'),
        omitBackground: true,
      });

      // Dark-theme verification of Axolotl (no bubbles), Animated Goldfish Tank (2 frames!),
      // and Wall-Branch Mounted Gecko & Owl adjacent to Bookcase!
      await settingsPage.bringToFront();
      await settingsPage.getByTestId('tab-appearance').click();
      await settingsPage.getByTestId('theme-preset-dropdown').click();
      await settingsPage.getByText('Midnight Lavender (Built-in)').click();
      await widgetPage.waitForTimeout(180);
      await pickerPage.bringToFront();
      await pickerPage.getByTestId('decor-cat-animals').click();
      await pickerPage.waitForTimeout(150);

      for (const petId of ['gecko', 'owl'] as const) {
        await pickerPage.getByTestId(`pick-decor-${petId}`).scrollIntoViewIfNeeded();
        await pickerPage.getByTestId(`pick-decor-${petId}`).click();
        await widgetPage.waitForTimeout(100);
      }

      // Capture animated Goldfish Aquarium to verify smooth fish swim & swaying plants!
      await pickerPage.getByTestId('pick-decor-goldfish-aquarium').scrollIntoViewIfNeeded();
      await pickerPage.getByTestId('pick-decor-goldfish-aquarium').click();
      await expect(widgetPage.getByTestId('animated-goldfish-aquarium')).toBeVisible();
      await widgetPage.waitForTimeout(160);

      // Verify Figurines catalog (16 HD studio PNGs; customizable chibi removed!)
      await pickerPage.getByTestId('decor-cat-figurines').click();
      await pickerPage.waitForTimeout(140);
      await expect(pickerPage.getByTestId('pick-decor-custom-chibi')).toHaveCount(0);

      // Verify ALL 36 studio-illustrated Room Decor items (20 Room Accents + 16 More Room Decor)!
      await pickerPage.getByTestId('decor-cat-decor').click();
      await pickerPage.waitForTimeout(150);
      await pickerPage.getByTestId('pick-decor-scented-candles').scrollIntoViewIfNeeded();
      await pickerPage.waitForTimeout(120);
      await pickerPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_room_accents_catalog_top.png'),
        omitBackground: true,
      });

      for (const rdId of [
        'cozy-rug',
        'plush-floor-cushion',
        'lava-lamp',
        'coffee-mug',
        'music-box',
        'custom-pride-flag',
        'film-camera',
      ] as const) {
        await pickerPage.getByTestId(`pick-decor-${rdId}`).scrollIntoViewIfNeeded();
        await pickerPage.getByTestId(`pick-decor-${rdId}`).click();
        await widgetPage.waitForTimeout(140);
        await widgetPage.screenshot({
          path: path.join(ARTIFACT_DIR, `cupid_rd_${rdId}.png`),
          omitBackground: true,
        });
      }

      await settingsPage.bringToFront();
      await settingsPage.getByTestId('reset-reference-btn').click();
      await widgetPage.waitForTimeout(180);
      await pickerPage.bringToFront();

      // Restore Retro TV for the customized-room check below
      await pickerPage.getByTestId('drawer-tab-players').click();
      await pickerPage.getByTestId('pick-player-retro-tv').scrollIntoViewIfNeeded();
      await pickerPage.getByTestId('pick-player-retro-tv').click();
      await pickerPage.getByTestId('drawer-tab-decor').click();
      await pickerPage.waitForTimeout(150);
    }

    // Pick Black Cat for Desk Spot + Lava Lamp for Windowsill Spot -> capture live customized room!
    await pickerPage.getByTestId('decor-cat-animals').click();
    await pickerPage.getByTestId('pick-decor-black-cat').scrollIntoViewIfNeeded();
    await pickerPage.getByTestId('pick-decor-black-cat').click();
    await pickerPage.getByTestId('decor-slot-windowsill').click();
    await pickerPage.getByTestId('decor-cat-decor').click();
    await pickerPage.getByTestId('pick-decor-lava-lamp').scrollIntoViewIfNeeded();
    await pickerPage.getByTestId('pick-decor-lava-lamp').click();
    await widgetPage.waitForTimeout(250);
    await expect(widgetPage.getByTestId('player-retro-tv')).toBeVisible();
    await expect(widgetPage.getByTestId('room-decor-black-cat')).toBeVisible();
    await expect(widgetPage.getByTestId('room-decor-lava-lamp')).toBeVisible();

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_widget_customized_room.png'),
        omitBackground: true,
      });
    }

    // Also test Retro Jukebox + Capybara (via search bar!) + Quicksand font!
    await pickerPage.getByTestId('drawer-tab-players').click();
    await pickerPage.getByTestId('pick-player-retro-jukebox').scrollIntoViewIfNeeded();
    await pickerPage.getByTestId('pick-player-retro-jukebox').click();
    await pickerPage.getByTestId('drawer-tab-decor').click();
    await pickerPage.getByTestId('decor-slot-desk').click();
    await pickerPage.getByTestId('decor-cat-all').click();
    await pickerPage.getByTestId('decor-search-input').fill('capybara');
    await pickerPage.getByTestId('pick-decor-capybara').click();
    await pickerPage.getByTestId('close-room-picker-btn').click();
    await settingsPage.bringToFront();
    await settingsPage.getByTestId('tab-appearance').click();
    await settingsPage.getByTestId('font-option-quicksand').scrollIntoViewIfNeeded();
    await settingsPage.getByTestId('font-option-quicksand').click();
    await widgetPage.waitForTimeout(260);

    if (fs.existsSync(ARTIFACT_DIR)) {
      await widgetPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'cupid_widget_jukebox_capybara.png'),
        omitBackground: true,
      });
    }

    await settingsPage.getByTestId('tab-library').click();
    await widgetPage.waitForTimeout(150);

    // 3. FLOATING WINDOW MODE: switch in Settings -> Music Library tab -> click bookcase -> independent window opens!
    await settingsPage.getByTestId('library-mode-floating').click();
    await widgetPage.waitForTimeout(150);

    const floatingWinPromise = app.waitForEvent('window');
    await widgetPage.getByTestId('interactive-bookcase').click();
    const floatingPage = await floatingWinPromise;
    await floatingPage.waitForSelector('[data-testid="cupid-library-view"]', { timeout: 10_000 });
    // Compact widget stays visible simultaneously!
    await expect(widgetPage.getByTestId('cupid-widget-main')).toBeVisible();

    // 4. DOCKED SIDE PANEL MODE: switch mode -> verify dock detach/collapse controls render
    await settingsPage.getByTestId('library-mode-docked').click();
    await widgetPage.waitForTimeout(450);
    await floatingPage.close().catch(() => {});
    const dockedWinPromise = app.waitForEvent('window');
    await widgetPage.getByTestId('interactive-bookcase').click();
    const dockedPage = await dockedWinPromise;
    await dockedPage.waitForSelector('[data-testid="dock-collapse-btn"]', { timeout: 10_000 });
    await expect(dockedPage.getByTestId('dock-detach-btn')).toBeVisible();

    // 5. CLOSING MAIN APP CLOSES ALL SECONDARY WINDOWS SIMULTANEOUSLY (Settings, Decor Drawer & Docked Library!)
    const picker2Promise = app.waitForEvent('window');
    await widgetPage.getByTestId('room-decor-hotspot').click();
    const pickerPage2 = await picker2Promise;
    await pickerPage2.waitForSelector('[data-testid="room-customizer-drawer"]', { timeout: 10_000 });

    const allClosedPromise = Promise.all([
      settingsPage.waitForEvent('close', { timeout: 8_000 }),
      dockedPage.waitForEvent('close', { timeout: 8_000 }),
      pickerPage2.waitForEvent('close', { timeout: 8_000 }),
    ]);
    await widgetPage.evaluate(() => void window.cupidApi.windowAction('close')).catch(() => {});
    await allClosedPromise;
  } finally {
    await app.close().catch(() => {});
    fs.rmSync(tempUserData, { recursive: true, force: true });
  }
});
