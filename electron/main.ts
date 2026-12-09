import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  shell,
  Tray,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CUPID_REFERENCE_THEME } from '../src/shared/referenceTheme';
import {
  parseImportedFoldersJson,
  serializeFoldersToJson,
} from '../src/shared/folderOrganizer';
import { parseImportedThemeJson, serializeThemeToJson } from '../src/shared/themeManager';
import {
  AppConfig,
  DisplayInfo,
  LibraryPlayPayload,
  LibraryWindowState,
  PlaybackState,
  PlaylistFolder,
  RuntimeDiagnostics,
  SpotifyCommand,
  ThemePalette,
  WIDGET_ASPECT_RATIO,
  WIDGET_BASE_HEIGHT,
  WIDGET_BASE_WIDTH,
} from '../src/shared/types';
import { LyricsService } from './media/lyricsService';
import { MusicVideoService } from './media/musicVideoService';
import { LinuxMprisBridge } from './platform/linuxMprisBridge';
import { WindowPlatformAdapter } from './platform/windowPlatformAdapter';
import { WindowsNativeBridge } from './platform/windowsNativeBridge';
import { SpotifyOrchestrator } from './spotify/spotifyOrchestrator';
import { SpotifySoloistClient } from './spotify/spotifySoloistClient';
import { SpotifyWebApiClient } from './spotify/spotifyWebApiClient';
import { ConfigStore } from './storage/configStore';
import { CredentialVault } from './storage/credentialVault';

const isTestMode = process.env.CUPID_TEST_MODE === '1';

// Configure Linux Wayland / X11 Ozone flags before app ready
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
  try {
    const preCfgPath = path.join(app.getPath('userData'), 'cupid-config.json');
    if (fs.existsSync(preCfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(preCfgPath, 'utf8'));
      if (parsed?.desktop?.waylandCompatibilityX11) {
        app.commandLine.appendSwitch('ozone-platform', 'x11');
      } else {
        app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
      }
    } else {
      app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
    }
  } catch {
    app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
  }
}

let widgetWindow: BrowserWindow | null = null;
let libraryWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let roomPickerWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let registeredClickThroughShortcut: string | null = null;
let saveBoundsDebounce: NodeJS.Timeout | null = null;
let saveLibraryBoundsDebounce: NodeJS.Timeout | null = null;
let preLibraryCompactBounds: { x: number; y: number; width: number; height: number } | null = null;
let preLibraryMaximizedBounds: { x: number; y: number; width: number; height: number } | null = null;
let isSyncingDockMove = false;
let isAnimatingWidgetBounds = false;

let libraryWindowState: LibraryWindowState = {
  widgetViewMode: 'room',
  companionOpen: false,
  isDocked: false,
  isCollapsed: false,
  dockSide: 'left',
};

let configStore: ConfigStore;
let vault: CredentialVault;
let winBridge: WindowsNativeBridge | null = null;
let linuxBridge: LinuxMprisBridge | null = null;
let platformAdapter: WindowPlatformAdapter;
let webApiClient: SpotifyWebApiClient;
let soloistClient: SpotifySoloistClient;
let musicVideoService: MusicVideoService;
let lyricsService: LyricsService;
let orchestrator: SpotifyOrchestrator;

function getResourcesBaseDir(): string {
  return app.isPackaged ? process.resourcesPath : path.join(app.getAppPath(), 'resources');
}

function getPreloadPath(): string {
  return path.join(__dirname, 'preload.js');
}

function getRendererUrl(hash: string): string {
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    return `${devUrl}#${hash}`;
  }
  const indexHtml = path.join(app.getAppPath(), 'dist', 'index.html');
  return `${pathToFileURL(indexHtml).toString()}#${hash}`;
}

function getDisplaysInfo(): DisplayInfo[] {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((d, idx) => ({
    id: d.id,
    label: d.label || `Display ${idx + 1} (${d.bounds.width}×${d.bounds.height})`,
    bounds: d.bounds,
    workArea: d.workArea,
    scaleFactor: d.scaleFactor,
    isPrimary: d.id === primaryId,
  }));
}

function clampRectToWorkArea(
  rect: { x: number; y: number; width: number; height: number },
  referencePoint?: { x: number; y: number }
): { x: number; y: number; width: number; height: number } {
  const disp = referencePoint
    ? screen.getDisplayNearestPoint(referencePoint)
    : screen.getDisplayMatching(rect);
  const wa = disp.workArea;
  const width = Math.min(rect.width, wa.width - 16);
  const height = Math.min(rect.height, wa.height - 16);
  const x = Math.min(wa.x + wa.width - width - 8, Math.max(wa.x + 8, Math.round(rect.x)));
  const y = Math.min(wa.y + wa.height - height - 8, Math.max(wa.y + 8, Math.round(rect.y)));
  return { x, y, width: Math.round(width), height: Math.round(height) };
}

function clampBoundsToVisibleDisplay(bounds: {
  x?: number;
  y?: number;
  width: number;
  height: number;
}): { x: number; y: number; width: number; height: number } {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay().workArea;

  const width = Math.max(230, Math.round(bounds.width));
  const height = Math.max(396, Math.round(width / WIDGET_ASPECT_RATIO));

  if (typeof bounds.x !== 'number' || typeof bounds.y !== 'number') {
    return {
      x: Math.round(primary.x + primary.width - width - 48),
      y: Math.round(primary.y + Math.max(32, (primary.height - height) / 2)),
      width,
      height,
    };
  }

  const centerX = bounds.x + width / 2;
  const centerY = bounds.y + height / 2;
  const onAnyDisplay = displays.some(
    (d) =>
      centerX >= d.bounds.x &&
      centerX <= d.bounds.x + d.bounds.width &&
      centerY >= d.bounds.y &&
      centerY <= d.bounds.y + d.bounds.height
  );

  if (!onAnyDisplay) {
    return {
      x: Math.round(primary.x + (primary.width - width) / 2),
      y: Math.round(primary.y + (primary.height - height) / 2),
      width,
      height,
    };
  }

  return { x: Math.round(bounds.x), y: Math.round(bounds.y), width, height };
}

function allActiveWindows(): BrowserWindow[] {
  return [widgetWindow, libraryWindow, settingsWindow, roomPickerWindow].filter(
    (w): w is BrowserWindow => Boolean(w && !w.isDestroyed())
  );
}

function broadcastConfig(cfg: AppConfig): void {
  for (const win of allActiveWindows()) {
    win.webContents.send('cupid:configUpdated', cfg);
  }
  rebuildTrayMenu();
}

function broadcastPlayback(state: PlaybackState): void {
  for (const win of allActiveWindows()) {
    win.webContents.send('cupid:playbackUpdated', state);
  }
  rebuildTrayMenu();
}

function broadcastLibraryWindowState(): void {
  for (const win of allActiveWindows()) {
    win.webContents.send('cupid:libraryWindowStateChanged', libraryWindowState);
  }
  rebuildTrayMenu();
}

function notifyWidgetVisibility(visible: boolean): void {
  orchestrator?.setWidgetHidden(!visible);
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.webContents.send('cupid:widgetVisibility', visible);
  }
}

/**
 * Performs a single crisp atomic bounds update (zero OS SetWindowPos jitter)
 * while the renderer plays a silky 60 FPS GPU CSS entrance animation.
 */
async function runSmoothWindowViewSwap(
  win: BrowserWindow,
  targetBounds: { x: number; y: number; width: number; height: number },
  animate: boolean,
  onSwapState: () => void
): Promise<void> {
  if (win.isDestroyed()) return;
  isAnimatingWidgetBounds = true;
  try {
    if (animate) {
      await win.webContents
        .executeJavaScript(
          'document.body.style.transition="opacity 90ms ease";document.body.style.opacity="0";',
          true
        )
        .catch(() => {});
      await new Promise((r) => setTimeout(r, 95));
    }

    if (win.isDestroyed()) return;
    // Resize window FIRST while hidden so incoming React layout never flashes at the wrong size!
    win.setBounds(targetBounds, false);
    onSwapState();

    // Give Chromium 2 frames (~36ms) to lay out the new view at exact target dimensions
    await new Promise((r) => setTimeout(r, animate ? 40 : 16));

    if (!win.isDestroyed()) {
      await win.webContents
        .executeJavaScript(
          animate
            ? 'document.body.style.transition="opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)";document.body.style.opacity="1";'
            : 'document.body.style.transition="none";document.body.style.opacity="1";',
          true
        )
        .catch(() => {});
    }
  } finally {
    setTimeout(() => {
      isAnimatingWidgetBounds = false;
    }, 80);
  }
}

async function applyDesktopSettingsToWidget(cfg: AppConfig): Promise<void> {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;

  if (process.platform !== 'win32') {
    widgetWindow.setOpacity(cfg.desktop.opacity);
  }
  widgetWindow.setMovable(!cfg.desktop.lockPosition);

  if (cfg.desktop.clickThroughMode && libraryWindowState.widgetViewMode === 'room') {
    widgetWindow.setIgnoreMouseEvents(true, { forward: true });
  } else {
    widgetWindow.setIgnoreMouseEvents(false);
  }

  await platformAdapter.applyWindowLayering(widgetWindow, {
    alwaysOnTop: cfg.desktop.alwaysOnTop,
    desktopLayerMode: cfg.desktop.desktopLayerMode,
  });

  if (libraryWindow && !libraryWindow.isDestroyed()) {
    const shouldFloatOnTop =
      libraryWindowState.isDocked && cfg.desktop.alwaysOnTop
        ? true
        : cfg.library.floatingAlwaysOnTop;
    libraryWindow.setAlwaysOnTop(shouldFloatOnTop, 'floating');
    platformAdapter.stripWindowsCaptionBar(libraryWindow);
  }

  platformAdapter.setAutoStartup(cfg.desktop.autoStartup);
  registerClickThroughShortcut(cfg.desktop.clickThroughShortcut);

  if (cfg.desktop.systemTrayEnabled) {
    ensureSystemTray();
  } else if (tray) {
    tray.destroy();
    tray = null;
  }

  const pb = orchestrator.getState();
  if (cfg.desktop.hideWhenSpotifyClosed && !pb.isSpotifyRunning) {
    if (widgetWindow.isVisible()) {
      widgetWindow.hide();
      notifyWidgetVisibility(false);
    }
  }
}

function registerClickThroughShortcut(accelerator: string): void {
  if (isTestMode) return;
  try {
    if (registeredClickThroughShortcut && registeredClickThroughShortcut !== accelerator) {
      globalShortcut.unregister(registeredClickThroughShortcut);
      registeredClickThroughShortcut = null;
    }
    if (!accelerator || registeredClickThroughShortcut === accelerator) return;

    const ok = globalShortcut.register(accelerator, () => {
      const current = configStore.get();
      const next: AppConfig = {
        ...current,
        desktop: {
          ...current.desktop,
          clickThroughMode: !current.desktop.clickThroughMode,
        },
      };
      const saved = configStore.update(next);
      void applyDesktopSettingsToWidget(saved);
      broadcastConfig(saved);
    });
    if (ok) {
      registeredClickThroughShortcut = accelerator;
    }
  } catch {
    // Ignore invalid shortcut syntax
  }
}

function computeDockedBounds(
  widgetBounds: { x: number; y: number; width: number; height: number },
  dockSide: 'left' | 'right',
  dockWidth: number
): { bounds: { x: number; y: number; width: number; height: number }; effectiveSide: 'left' | 'right' } {
  const disp = screen.getDisplayMatching(widgetBounds).workArea;
  const gap = 8;
  const height = Math.max(600, Math.min(disp.height - 24, Math.max(widgetBounds.height, 640)));
  const width = Math.min(dockWidth, disp.width - widgetBounds.width - 28);

  let effectiveSide: 'left' | 'right' = dockSide;
  const leftX = widgetBounds.x - width - gap;
  const rightX = widgetBounds.x + widgetBounds.width + gap;

  if (dockSide === 'left' && leftX < disp.x + 4 && rightX + width <= disp.x + disp.width - 4) {
    effectiveSide = 'right';
  } else if (dockSide === 'right' && rightX + width > disp.x + disp.width - 4 && leftX >= disp.x + 4) {
    effectiveSide = 'left';
  }

  const x = effectiveSide === 'left' ? leftX : rightX;
  const y = Math.min(
    disp.y + disp.height - height - 8,
    Math.max(disp.y + 8, widgetBounds.y)
  );

  return {
    effectiveSide,
    bounds: clampRectToWorkArea({ x, y, width: Math.max(560, width), height }, { x: widgetBounds.x, y: widgetBounds.y }),
  };
}

function syncDockedLibraryToWidget(): void {
  if (
    !widgetWindow ||
    widgetWindow.isDestroyed() ||
    !libraryWindow ||
    libraryWindow.isDestroyed() ||
    !libraryWindowState.isDocked ||
    libraryWindowState.isCollapsed
  ) {
    return;
  }
  const cfg = configStore.get();
  if (!cfg.library.dockSnapEnabled) return;

  isSyncingDockMove = true;
  try {
    const wb = widgetWindow.getBounds();
    const { bounds, effectiveSide } = computeDockedBounds(
      wb,
      cfg.library.dockSide,
      cfg.library.dockWidth
    );
    libraryWindow.setBounds(bounds);
    if (libraryWindowState.dockSide !== effectiveSide) {
      libraryWindowState = { ...libraryWindowState, dockSide: effectiveSide };
      broadcastLibraryWindowState();
    }
  } finally {
    setTimeout(() => {
      isSyncingDockMove = false;
    }, 40);
  }
}

function createOrShowCompanionLibraryWindow(docked: boolean): BrowserWindow {
  const cfg = configStore.get();
  const iconPath = path.join(
    getResourcesBaseDir(),
    'icons',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  let initialBounds: { x: number; y: number; width: number; height: number };
  let effectiveSide = cfg.library.dockSide;

  if (docked && widgetWindow && !widgetWindow.isDestroyed()) {
    const res = computeDockedBounds(
      widgetWindow.getBounds(),
      cfg.library.dockSide,
      cfg.library.dockWidth
    );
    initialBounds = res.bounds;
    effectiveSide = res.effectiveSide;
  } else {
    const fb = cfg.library.floatingBounds;
    const primary = screen.getPrimaryDisplay().workArea;
    initialBounds = clampRectToWorkArea({
      x:
        cfg.library.rememberWindowBounds && typeof fb.x === 'number'
          ? fb.x
          : Math.round(primary.x + (primary.width - fb.width) / 2),
      y:
        cfg.library.rememberWindowBounds && typeof fb.y === 'number'
          ? fb.y
          : Math.round(primary.y + (primary.height - fb.height) / 2),
      width: fb.width,
      height: fb.height,
    });
  }

  if (libraryWindow && !libraryWindow.isDestroyed()) {
    libraryWindow.setBounds(initialBounds);
    libraryWindow.show();
    libraryWindow.focus();
    platformAdapter.stripWindowsCaptionBar(libraryWindow);
    libraryWindowState = {
      widgetViewMode: 'room',
      companionOpen: true,
      isDocked: docked,
      isCollapsed: false,
      dockSide: effectiveSide,
    };
    broadcastLibraryWindowState();
    return libraryWindow;
  }

  const win = new BrowserWindow({
    x: initialBounds.x,
    y: initialBounds.y,
    width: initialBounds.width,
    height: initialBounds.height,
    minWidth: 560,
    minHeight: 500,
    frame: false,
    transparent: true,
    roundedCorners: false,
    autoHideMenuBar: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    fullscreenable: true,
    backgroundColor: '#00000000',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    title: 'cupid player — music library',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.setMenu(null);
  void win.loadURL(getRendererUrl('library'));

  win.once('ready-to-show', () => {
    platformAdapter.stripWindowsCaptionBar(win);
    win.setSkipTaskbar(true);
    const curCfg = configStore.get();
    const onTop =
      docked && curCfg.desktop.alwaysOnTop ? true : curCfg.library.floatingAlwaysOnTop;
    win.setAlwaysOnTop(onTop, 'floating');
    win.show();
    win.focus();
    setTimeout(() => {
      if (!win.isDestroyed()) {
        platformAdapter.stripWindowsCaptionBar(win);
        win.setSkipTaskbar(true);
      }
    }, 220);
  });

  win.on('moved', () => {
    if (isSyncingDockMove || win.isDestroyed() || win.isMinimized()) return;
    const curCfg = configStore.get();
    const lb = win.getBounds();

    // Detect drag-detach or magnetic re-snap when in Docked mode
    if (curCfg.library.displayMode === 'docked' && widgetWindow && !widgetWindow.isDestroyed()) {
      const wb = widgetWindow.getBounds();
      const leftAnchorX = wb.x - lb.width - 8;
      const rightAnchorX = wb.x + wb.width + 8;
      const distLeft = Math.hypot(lb.x - leftAnchorX, lb.y - wb.y);
      const distRight = Math.hypot(lb.x - rightAnchorX, lb.y - wb.y);

      if (libraryWindowState.isDocked && Math.min(distLeft, distRight) > 46) {
        libraryWindowState = { ...libraryWindowState, isDocked: false };
        broadcastLibraryWindowState();
      } else if (
        !libraryWindowState.isDocked &&
        curCfg.library.dockSnapEnabled &&
        Math.min(distLeft, distRight) < 34
      ) {
        const snapSide = distLeft <= distRight ? 'left' : 'right';
        libraryWindowState = { ...libraryWindowState, isDocked: true, dockSide: snapSide };
        syncDockedLibraryToWidget();
        broadcastLibraryWindowState();
      }
    }

    if (saveLibraryBoundsDebounce) clearTimeout(saveLibraryBoundsDebounce);
    saveLibraryBoundsDebounce = setTimeout(() => {
      if (win.isDestroyed()) return;
      const b = win.getBounds();
      const c = configStore.get();
      if (!c.library.rememberWindowBounds) return;
      configStore.update({
        ...c,
        library: {
          ...c.library,
          dockWidth: libraryWindowState.isDocked
            ? Math.min(980, Math.max(560, b.width))
            : c.library.dockWidth,
          floatingBounds: {
            ...c.library.floatingBounds,
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
          },
        },
      });
    }, 260);
  });

  win.on('closed', () => {
    libraryWindow = null;
    libraryWindowState = {
      ...libraryWindowState,
      companionOpen: false,
      isDocked: false,
      isCollapsed: false,
    };
    broadcastLibraryWindowState();
  });

  libraryWindow = win;
  libraryWindowState = {
    widgetViewMode: 'room',
    companionOpen: true,
    isDocked: docked,
    isCollapsed: false,
    dockSide: effectiveSide,
  };
  broadcastLibraryWindowState();
  return win;
}

async function openMusicLibrary(): Promise<LibraryWindowState> {
  const cfg = configStore.get();
  const mode = cfg.library.displayMode;

  if (mode === 'integrated') {
    if (libraryWindow && !libraryWindow.isDestroyed()) {
      libraryWindow.close();
      libraryWindow = null;
    }
    if (!widgetWindow || widgetWindow.isDestroyed()) {
      return libraryWindowState;
    }

    if (libraryWindowState.widgetViewMode === 'integrated-library') {
      widgetWindow.show();
      widgetWindow.focus();
      return libraryWindowState;
    }

    const curCompact = widgetWindow.getBounds();
    preLibraryCompactBounds = curCompact;

    const targetW = cfg.library.integratedSize.width;
    const targetH = cfg.library.integratedSize.height;
    const targetRect = clampRectToWorkArea(
      {
        x: curCompact.x + curCompact.width - targetW,
        y: curCompact.y + Math.round((curCompact.height - targetH) / 2),
        width: targetW,
        height: targetH,
      },
      { x: curCompact.x + curCompact.width / 2, y: curCompact.y + curCompact.height / 2 }
    );

    // Ensure click-through is temporarily suspended while browsing the library
    closeRoomPicker();
    widgetWindow.setIgnoreMouseEvents(false);
    await runSmoothWindowViewSwap(
      widgetWindow,
      targetRect,
      cfg.library.enableTransitionAnimations,
      () => {
        libraryWindowState = {
          widgetViewMode: 'integrated-library',
          companionOpen: false,
          isDocked: false,
          isCollapsed: false,
          dockSide: cfg.library.dockSide,
        };
        broadcastLibraryWindowState();
      }
    );
    widgetWindow.focus();
    return libraryWindowState;
  }

  if (mode === 'floating') {
    if (libraryWindowState.widgetViewMode === 'integrated-library') {
      await closeMusicLibrary();
    }
    createOrShowCompanionLibraryWindow(false);
    return libraryWindowState;
  }

  // Docked Side Panel Mode
  if (libraryWindowState.widgetViewMode === 'integrated-library') {
    await closeMusicLibrary();
  }
  if (libraryWindow && !libraryWindow.isDestroyed() && libraryWindowState.companionOpen) {
    // Clicking bookcase toggles collapse/expand cleanly in Docked Mode
    return toggleDockedCollapse();
  }
  createOrShowCompanionLibraryWindow(true);
  return libraryWindowState;
}

async function closeMusicLibrary(): Promise<LibraryWindowState> {
  const cfg = configStore.get();

  if (libraryWindowState.widgetViewMode === 'integrated-library') {
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      const expanded = widgetWindow.getBounds();
      if (cfg.library.rememberWindowBounds) {
        configStore.update({
          ...cfg,
          library: {
            ...cfg.library,
            integratedSize: {
              width: Math.min(1600, Math.max(780, expanded.width)),
              height: Math.min(1100, Math.max(540, expanded.height)),
            },
          },
        });
      }

      const restoreTarget =
        preLibraryCompactBounds ??
        clampBoundsToVisibleDisplay({
          ...cfg.desktop.windowBounds,
          width: Math.round(WIDGET_BASE_WIDTH * cfg.desktop.widgetScale),
          height: Math.round(WIDGET_BASE_HEIGHT * cfg.desktop.widgetScale),
        });

      await runSmoothWindowViewSwap(
        widgetWindow,
        restoreTarget,
        cfg.library.enableTransitionAnimations,
        () => {
          libraryWindowState = {
            ...libraryWindowState,
            widgetViewMode: 'room',
          };
          broadcastLibraryWindowState();
        }
      );
      preLibraryCompactBounds = null;
      await applyDesktopSettingsToWidget(configStore.get());
    } else {
      libraryWindowState = { ...libraryWindowState, widgetViewMode: 'room' };
      broadcastLibraryWindowState();
    }
    return libraryWindowState;
  }

  if (libraryWindow && !libraryWindow.isDestroyed()) {
    libraryWindow.close();
    libraryWindow = null;
  }
  libraryWindowState = {
    ...libraryWindowState,
    companionOpen: false,
    isDocked: false,
    isCollapsed: false,
  };
  broadcastLibraryWindowState();
  return libraryWindowState;
}

function toggleDockedCollapse(): LibraryWindowState {
  if (!libraryWindow || libraryWindow.isDestroyed()) {
    createOrShowCompanionLibraryWindow(true);
    return libraryWindowState;
  }
  if (libraryWindowState.isCollapsed) {
    libraryWindowState = { ...libraryWindowState, isCollapsed: false };
    if (libraryWindowState.isDocked) syncDockedLibraryToWidget();
    libraryWindow.show();
    libraryWindow.focus();
  } else {
    libraryWindowState = { ...libraryWindowState, isCollapsed: true };
    libraryWindow.hide();
  }
  broadcastLibraryWindowState();
  return libraryWindowState;
}

function createWidgetWindow(): BrowserWindow {
  const cfg = configStore.get();
  const targetWidth = Math.round(WIDGET_BASE_WIDTH * cfg.desktop.widgetScale);
  const targetHeight = Math.round(WIDGET_BASE_HEIGHT * cfg.desktop.widgetScale);
  const clamped = clampBoundsToVisibleDisplay({
    ...cfg.desktop.windowBounds,
    width: targetWidth,
    height: targetHeight,
  });

  const iconPath = path.join(
    getResourcesBaseDir(),
    'icons',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  const win = new BrowserWindow({
    x: clamped.x,
    y: clamped.y,
    width: clamped.width,
    height: clamped.height,
    minWidth: 234,
    minHeight: 403,
    frame: false,
    transparent: true,
    roundedCorners: false,
    autoHideMenuBar: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: true,
    backgroundColor: '#00000000',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    title: 'cupid player',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: cfg.performance.pauseWhenHidden,
    },
  });

  win.setMenu(null);
  if (process.platform === 'darwin') {
    win.setAspectRatio(WIDGET_ASPECT_RATIO);
  }
  const url = getRendererUrl('widget');
  void win.loadURL(url);

  win.once('ready-to-show', () => {
    platformAdapter.stripWindowsCaptionBar(win);
    win.show();
    win.focus();
    win.moveTop();
    void applyDesktopSettingsToWidget(configStore.get());
    setTimeout(() => platformAdapter.stripWindowsCaptionBar(win), 250);
  });

  win.on('show', () => {
    platformAdapter.stripWindowsCaptionBar(win);
    notifyWidgetVisibility(true);
  });

  const persistCurrentBounds = () => {
    if (!win || win.isDestroyed() || win.isMinimized() || isAnimatingWidgetBounds) return;

    // Follow along if a Docked Side Panel or Room Customizer Drawer is attached!
    if (libraryWindowState.isDocked && !libraryWindowState.isCollapsed) {
      syncDockedLibraryToWidget();
    }
    syncRoomPickerToWidget();

    // Do NOT overwrite compact widget bounds while in Integrated Library mode!
    if (libraryWindowState.widgetViewMode === 'integrated-library') {
      if (saveBoundsDebounce) clearTimeout(saveBoundsDebounce);
      saveBoundsDebounce = setTimeout(() => {
        if (!win || win.isDestroyed()) return;
        const b = win.getBounds();
        const cur = configStore.get();
        if (!cur.library.rememberWindowBounds) return;
        configStore.update({
          ...cur,
          library: {
            ...cur.library,
            integratedSize: {
              width: Math.min(1600, Math.max(780, b.width)),
              height: Math.min(1100, Math.max(540, b.height)),
            },
          },
        });
      }, 280);
      return;
    }

    if (saveBoundsDebounce) clearTimeout(saveBoundsDebounce);
    saveBoundsDebounce = setTimeout(() => {
      if (!win || win.isDestroyed() || libraryWindowState.widgetViewMode !== 'room') return;
      const b = win.getBounds();
      const disp = screen.getDisplayMatching(b);
      const current = configStore.get();
      const scale = Number((b.width / WIDGET_BASE_WIDTH).toFixed(3));
      const updated = configStore.update({
        ...current,
        desktop: {
          ...current.desktop,
          widgetScale: Math.min(2.0, Math.max(0.65, scale)),
          windowBounds: {
            ...current.desktop.windowBounds,
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
            displayId: disp.id,
          },
        },
      });
      broadcastConfig(updated);
    }, 260);
  };

  win.on('moved', persistCurrentBounds);
  win.on('resized', persistCurrentBounds);
  win.on('minimize', () => notifyWidgetVisibility(false));
  win.on('restore', () => notifyWidgetVisibility(true));
  win.on('hide', () => notifyWidgetVisibility(false));

  win.on('close', (e) => {
    closeAllSecondaryWindows();
    if (!isQuitting && configStore.get().desktop.systemTrayEnabled && tray) {
      e.preventDefault();
      win.hide();
      notifyWidgetVisibility(false);
    }
  });

  win.on('closed', () => {
    closeAllSecondaryWindows();
    widgetWindow = null;
    if (!isQuitting) {
      isQuitting = true;
      app.quit();
    }
  });

  return win;
}

function syncRoomPickerToWidget(): void {
  if (!roomPickerWindow || roomPickerWindow.isDestroyed() || !widgetWindow || widgetWindow.isDestroyed()) {
    return;
  }
  const wb = widgetWindow.getBounds();
  const disp = screen.getDisplayMatching(wb).workArea;
  const drawerW = 416;
  const drawerH = Math.min(600, Math.max(500, wb.height - 10));
  const gap = 6;
  // Auto-dock to the right if space fits, otherwise cleanly flip to the left!
  const fitsRight = wb.x + wb.width + gap + drawerW <= disp.x + disp.width - 8;
  const x = fitsRight
    ? wb.x + wb.width + gap
    : Math.max(disp.x + 8, wb.x - gap - drawerW);
  const y = Math.min(
    disp.y + disp.height - drawerH - 8,
    Math.max(disp.y + 8, wb.y + Math.round((wb.height - drawerH) / 2))
  );
  roomPickerWindow.setBounds({ x, y, width: drawerW, height: drawerH }, false);
}

function closeRoomPicker(): void {
  if (roomPickerWindow && !roomPickerWindow.isDestroyed()) {
    roomPickerWindow.close();
    roomPickerWindow = null;
  }
}

/**
 * Closes every secondary window (Room Customizer / Decor drawer, Settings Studio,
 * and companion Floating/Docked Music Library) whenever the main Cupid Player
 * widget is closed or hidden so no orphaned sub-windows ever remain open.
 */
function closeAllSecondaryWindows(): void {
  closeRoomPicker();
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.close();
    settingsWindow = null;
  }
  if (libraryWindow && !libraryWindow.isDestroyed()) {
    libraryWindow.close();
    libraryWindow = null;
  }
  if (libraryWindowState.companionOpen) {
    libraryWindowState = {
      ...libraryWindowState,
      companionOpen: false,
      isCollapsed: false,
    };
    broadcastLibraryWindowState();
  }
}

function openOrFocusRoomPicker(section: 'players' | 'desk-decor' | 'windowsill-decor'): void {
  if (roomPickerWindow && !roomPickerWindow.isDestroyed()) {
    syncRoomPickerToWidget();
    roomPickerWindow.show();
    roomPickerWindow.focus();
    roomPickerWindow.webContents.send('cupid:navigateRoomPicker', section);
    return;
  }

  const wb =
    widgetWindow && !widgetWindow.isDestroyed()
      ? widgetWindow.getBounds()
      : { x: 200, y: 120, width: WIDGET_BASE_WIDTH, height: WIDGET_BASE_HEIGHT };
  const disp = screen.getDisplayMatching(wb).workArea;
  const drawerW = 416;
  const drawerH = Math.min(600, Math.max(500, wb.height - 10));
  const gap = 6;
  const fitsRight = wb.x + wb.width + gap + drawerW <= disp.x + disp.width - 8;
  const x = fitsRight ? wb.x + wb.width + gap : Math.max(disp.x + 8, wb.x - gap - drawerW);
  const y = Math.min(
    disp.y + disp.height - drawerH - 8,
    Math.max(disp.y + 8, wb.y + Math.round((wb.height - drawerH) / 2))
  );

  const iconPath = path.join(
    getResourcesBaseDir(),
    'icons',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );
  const cfg = configStore.get();

  roomPickerWindow = new BrowserWindow({
    x,
    y,
    width: drawerW,
    height: drawerH,
    frame: false,
    transparent: true,
    roundedCorners: false,
    autoHideMenuBar: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: cfg.desktop.alwaysOnTop,
    backgroundColor: '#00000000',
    title: 'cupid player — room customizer',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  roomPickerWindow.setMenu(null);
  void roomPickerWindow.loadURL(getRendererUrl(`room-picker:${section}`));
  roomPickerWindow.once('ready-to-show', () => {
    roomPickerWindow?.setSkipTaskbar(true);
    roomPickerWindow?.show();
    roomPickerWindow?.focus();
  });
  roomPickerWindow.on('closed', () => {
    roomPickerWindow = null;
  });
}

function openOrFocusSettingsWindow(initialTab?: string): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore();
    settingsWindow.show();
    settingsWindow.focus();
    if (initialTab) {
      settingsWindow.webContents.send('cupid:navigateSettingsTab', initialTab);
    }
    return;
  }

  const iconPath = path.join(
    getResourcesBaseDir(),
    'icons',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  const primary = screen.getPrimaryDisplay().workArea;
  const width = Math.min(980, Math.max(820, primary.width - 120));
  const height = Math.min(720, Math.max(620, primary.height - 100));

  settingsWindow = new BrowserWindow({
    width,
    height,
    minWidth: 780,
    minHeight: 560,
    frame: false,
    transparent: true,
    roundedCorners: false,
    autoHideMenuBar: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    title: 'cupid player — settings',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  settingsWindow.setMenu(null);
  void settingsWindow.loadURL(getRendererUrl('settings'));

  settingsWindow.once('ready-to-show', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      platformAdapter.stripWindowsCaptionBar(settingsWindow);
      settingsWindow.show();
      setTimeout(() => {
        if (settingsWindow && !settingsWindow.isDestroyed()) {
          platformAdapter.stripWindowsCaptionBar(settingsWindow);
        }
      }, 250);
    }
  });

  settingsWindow.webContents.once('did-finish-load', () => {
    if (initialTab && settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.webContents.send('cupid:navigateSettingsTab', initialTab);
    }
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function ensureSystemTray(): void {
  if (tray || isTestMode) return;
  try {
    const trayIconPath = path.join(getResourcesBaseDir(), 'icons', 'tray.png');
    if (!fs.existsSync(trayIconPath)) return;
    const img = nativeImage.createFromPath(trayIconPath);
    tray = new Tray(img);
    tray.setToolTip('Cupid Player — Spotify Widget');
    tray.on('double-click', () => {
      if (!widgetWindow || widgetWindow.isDestroyed()) {
        widgetWindow = createWidgetWindow();
      } else if (widgetWindow.isVisible()) {
        widgetWindow.focus();
      } else {
        widgetWindow.show();
      }
    });
    rebuildTrayMenu();
  } catch {
    tray = null;
  }
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  const cfg = configStore.get();
  const pb = orchestrator.getState();

  const trackLabel = pb.title
    ? `♪ ${pb.title.slice(0, 32)}${pb.artist ? ` — ${pb.artist.slice(0, 24)}` : ''}`
    : 'Cupid Player';

  const libraryOpen =
    libraryWindowState.widgetViewMode === 'integrated-library' || libraryWindowState.companionOpen;

  const menu = Menu.buildFromTemplate([
    { label: trackLabel, enabled: false },
    { type: 'separator' },
    {
      label: pb.isPlaying ? 'Pause' : 'Play',
      click: () => void orchestrator.executeCommand({ type: 'togglePlayPause' }),
    },
    {
      label: 'Next Track',
      click: () => void orchestrator.executeCommand({ type: 'next' }),
    },
    {
      label: 'Previous Track',
      click: () => void orchestrator.executeCommand({ type: 'previous' }),
    },
    { type: 'separator' },
    {
      label: libraryOpen ? 'Close Music Library' : 'Open Music Library',
      click: () => {
        if (libraryOpen) void closeMusicLibrary();
        else void openMusicLibrary();
      },
    },
    {
      label: widgetWindow?.isVisible() ? 'Hide Widget' : 'Show Widget',
      click: () => {
        if (!widgetWindow || widgetWindow.isDestroyed()) {
          widgetWindow = createWidgetWindow();
          return;
        }
        if (widgetWindow.isVisible()) {
          closeAllSecondaryWindows();
          widgetWindow.hide();
        } else {
          widgetWindow.show();
        }
      },
    },
    {
      label: 'Day / Night Mode',
      submenu: [
        {
          label: 'Day Mode',
          type: 'radio',
          checked: cfg.dayNight.mode === 'day',
          click: () => updateConfigAndApply({ ...cfg, dayNight: { ...cfg.dayNight, mode: 'day' } }),
        },
        {
          label: 'Night Mode (Reference)',
          type: 'radio',
          checked: cfg.dayNight.mode === 'night',
          click: () =>
            updateConfigAndApply({ ...cfg, dayNight: { ...cfg.dayNight, mode: 'night' } }),
        },
        {
          label: 'Auto (Local Time)',
          type: 'radio',
          checked: cfg.dayNight.mode === 'auto',
          click: () =>
            updateConfigAndApply({ ...cfg, dayNight: { ...cfg.dayNight, mode: 'auto' } }),
        },
      ],
    },
    {
      label: 'Lock Position',
      type: 'checkbox',
      checked: cfg.desktop.lockPosition,
      click: () =>
        updateConfigAndApply({
          ...cfg,
          desktop: { ...cfg.desktop, lockPosition: !cfg.desktop.lockPosition },
        }),
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: cfg.desktop.alwaysOnTop,
      click: () =>
        updateConfigAndApply({
          ...cfg,
          desktop: {
            ...cfg.desktop,
            alwaysOnTop: !cfg.desktop.alwaysOnTop,
            desktopLayerMode: !cfg.desktop.alwaysOnTop ? false : cfg.desktop.desktopLayerMode,
          },
        }),
    },
    {
      label: 'Click-Through Mode',
      type: 'checkbox',
      checked: cfg.desktop.clickThroughMode,
      click: () =>
        updateConfigAndApply({
          ...cfg,
          desktop: { ...cfg.desktop, clickThroughMode: !cfg.desktop.clickThroughMode },
        }),
    },
    { type: 'separator' },
    {
      label: 'Settings Studio...',
      click: () => openOrFocusSettingsWindow('appearance'),
    },
    {
      label: 'Reset Widget Position & Size',
      click: () => resetWidgetPositionAndSize(),
    },
    { type: 'separator' },
    {
      label: 'Quit Cupid Player',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
}

function updateConfigAndApply(nextConfig: AppConfig): AppConfig {
  const prevCfg = configStore.get();
  const prevScale = prevCfg.desktop.widgetScale;
  const saved = configStore.update(nextConfig);

  if (
    widgetWindow &&
    !widgetWindow.isDestroyed() &&
    libraryWindowState.widgetViewMode === 'room' &&
    Math.abs(saved.desktop.widgetScale - prevScale) > 0.005
  ) {
    const curBounds = widgetWindow.getBounds();
    const newW = Math.round(WIDGET_BASE_WIDTH * saved.desktop.widgetScale);
    const newH = Math.round(WIDGET_BASE_HEIGHT * saved.desktop.widgetScale);
    widgetWindow.setBounds({
      x: curBounds.x,
      y: curBounds.y,
      width: newW,
      height: newH,
    });
  }

  // React smoothly if displayMode, dockSide, or dockWidth changed while library is open
  const libraryCurrentlyOpen =
    libraryWindowState.widgetViewMode === 'integrated-library' || libraryWindowState.companionOpen;
  if (libraryCurrentlyOpen && prevCfg.library.displayMode !== saved.library.displayMode) {
    void (async () => {
      await closeMusicLibrary();
      await openMusicLibrary();
    })();
  } else if (
    libraryWindowState.isDocked &&
    (prevCfg.library.dockSide !== saved.library.dockSide ||
      prevCfg.library.dockWidth !== saved.library.dockWidth)
  ) {
    syncDockedLibraryToWidget();
  }

  orchestrator.updateSettings(saved.spotify, saved.performance);
  soloistClient?.configure(saved.spotify.soloistEnabled, saved.spotify.soloistWsUrl);
  void applyDesktopSettingsToWidget(saved);
  broadcastConfig(saved);
  return saved;
}

function resetWidgetPositionAndSize(): void {
  const cfg = configStore.get();
  const primary = screen.getPrimaryDisplay().workArea;
  const width = WIDGET_BASE_WIDTH;
  const height = WIDGET_BASE_HEIGHT;
  const x = Math.round(primary.x + primary.width - width - 48);
  const y = Math.round(primary.y + Math.max(32, (primary.height - height) / 2));

  if (libraryWindowState.widgetViewMode === 'integrated-library') {
    libraryWindowState = { ...libraryWindowState, widgetViewMode: 'room' };
    preLibraryCompactBounds = null;
    broadcastLibraryWindowState();
  }

  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.setBounds({ x, y, width, height });
    widgetWindow.show();
  }

  updateConfigAndApply({
    ...cfg,
    desktop: {
      ...cfg.desktop,
      widgetScale: 1.0,
      lockPosition: false,
      clickThroughMode: false,
      windowBounds: {
        x,
        y,
        width,
        height,
        isShowcaseMaximized: false,
      },
    },
  });
}

function computeDiagnostics(): RuntimeDiagnostics {
  const mem = process.memoryUsage();
  return {
    memoryRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    cpuPercent: Math.round(process.getCPUUsage().percentCPUUsage * 10) / 10,
    platform: platformAdapter.detectCapabilities(),
    displays: getDisplaysInfo(),
    isWidgetVisible: Boolean(
      widgetWindow && !widgetWindow.isDestroyed() && widgetWindow.isVisible()
    ),
  };
}

function getEffectiveClientId(): string {
  return configStore.get().spotify.clientId || process.env.SPOTIFY_CLIENT_ID || '';
}

function registerIpcHandlers(): void {
  ipcMain.handle('cupid:getInitialState', () => ({
    config: configStore.get(),
    playback: orchestrator.getState(),
    diagnostics: computeDiagnostics(),
    libraryWindowState,
    hasYoutubeApiKey: vault.hasYoutubeApiKey(),
  }));

  ipcMain.handle('cupid:updateConfig', (_e, nextConfig: AppConfig) => {
    return updateConfigAndApply(nextConfig);
  });

  ipcMain.handle('cupid:resetReferenceTheme', () => {
    const cur = configStore.get();
    return updateConfigAndApply({
      ...cur,
      activeThemeId: CUPID_REFERENCE_THEME.id,
      activeTheme: structuredClone(CUPID_REFERENCE_THEME),
    });
  });

  ipcMain.handle('cupid:spotifyCommand', async (_e, cmd: SpotifyCommand) => {
    await orchestrator.executeCommand(cmd);
  });

  ipcMain.handle(
    'cupid:connectSpotifyWebApi',
    async (_e, clientId: string, redirectPort: number) => {
      try {
        await webApiClient.authenticateWithPkce(clientId, redirectPort);
        const cur = configStore.get();
        const saved = configStore.update({
          ...cur,
          spotify: { ...cur.spotify, clientId: clientId.trim(), redirectPort },
        });
        orchestrator.updateSettings(saved.spotify, saved.performance);
        await orchestrator.pollWebApiOnce(true);
        broadcastConfig(saved);
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'Spotify authentication failed.' };
      }
    }
  );

  ipcMain.handle('cupid:disconnectSpotifyWebApi', async () => {
    webApiClient.disconnect();
    await orchestrator.pollWebApiOnce(false);
  });

  ipcMain.handle('cupid:launchSpotifyApp', async () => {
    await orchestrator.launchSpotifyDesktop();
  });

  ipcMain.handle('cupid:openSettingsWindow', (_e, initialTab?: string) => {
    openOrFocusSettingsWindow(initialTab);
  });

  ipcMain.handle('cupid:closeSettingsWindow', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.close();
    }
  });

  ipcMain.handle(
    'cupid:windowAction',
    (_e, action: 'minimize' | 'toggleShowcase' | 'close' | 'resetPosition') => {
      if (!widgetWindow || widgetWindow.isDestroyed()) return;
      const cfg = configStore.get();

      if (action === 'minimize') {
        if (cfg.desktop.systemTrayEnabled && tray) {
          widgetWindow.hide();
        } else {
          widgetWindow.setMinimizable(true);
          widgetWindow.minimize();
          widgetWindow.setMinimizable(false);
        }
        return;
      }

      if (action === 'resetPosition') {
        resetWidgetPositionAndSize();
        return;
      }

      if (action === 'toggleShowcase') {
        const curBounds = widgetWindow.getBounds();
        const disp = screen.getDisplayMatching(curBounds).workArea;
        if (
          cfg.desktop.windowBounds.isShowcaseMaximized &&
          cfg.desktop.windowBounds.preShowcaseBounds
        ) {
          const prev = cfg.desktop.windowBounds.preShowcaseBounds;
          widgetWindow.setBounds(prev);
          updateConfigAndApply({
            ...cfg,
            desktop: {
              ...cfg.desktop,
              widgetScale: Number((prev.width / WIDGET_BASE_WIDTH).toFixed(3)),
              windowBounds: {
                ...prev,
                isShowcaseMaximized: false,
                preShowcaseBounds: undefined,
              },
            },
          });
        } else {
          const showcaseScale = Math.min(1.5, (disp.height - 60) / WIDGET_BASE_HEIGHT);
          const newW = Math.round(WIDGET_BASE_WIDTH * showcaseScale);
          const newH = Math.round(WIDGET_BASE_HEIGHT * showcaseScale);
          const newX = Math.round(disp.x + (disp.width - newW) / 2);
          const newY = Math.round(disp.y + (disp.height - newH) / 2);
          widgetWindow.setBounds({ x: newX, y: newY, width: newW, height: newH });
          updateConfigAndApply({
            ...cfg,
            desktop: {
              ...cfg.desktop,
              widgetScale: Number(showcaseScale.toFixed(3)),
              windowBounds: {
                x: newX,
                y: newY,
                width: newW,
                height: newH,
                isShowcaseMaximized: true,
                preShowcaseBounds: curBounds,
              },
            },
          });
        }
        return;
      }

      if (action === 'close') {
        closeAllSecondaryWindows();
        if (cfg.desktop.systemTrayEnabled && tray) {
          widgetWindow.hide();
        } else {
          isQuitting = true;
          app.quit();
        }
      }
    }
  );

  ipcMain.handle(
    'cupid:resizeWidget',
    (_e, params: { width: number; height: number; x?: number; y?: number }) => {
      if (!widgetWindow || widgetWindow.isDestroyed()) return;
      const cfg = configStore.get();
      if (cfg.desktop.lockPosition || libraryWindowState.widgetViewMode !== 'room') return;

      const clampedWidth = Math.min(720, Math.max(234, Math.round(params.width)));
      const lockedHeight = Math.round(clampedWidth / WIDGET_ASPECT_RATIO);
      const cur = widgetWindow.getBounds();

      widgetWindow.setBounds({
        x: typeof params.x === 'number' ? Math.round(params.x) : cur.x,
        y: typeof params.y === 'number' ? Math.round(params.y) : cur.y,
        width: clampedWidth,
        height: lockedHeight,
      });
    }
  );

  ipcMain.handle('cupid:moveToDisplay', (_e, displayId: number) => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    const target = screen.getAllDisplays().find((d) => d.id === displayId);
    if (!target) return;
    const cur = widgetWindow.getBounds();
    const x = Math.round(target.workArea.x + (target.workArea.width - cur.width) / 2);
    const y = Math.round(target.workArea.y + (target.workArea.height - cur.height) / 2);
    widgetWindow.setBounds({ x, y, width: cur.width, height: cur.height });
  });

  // ============================================================================
  // LIBRARY WINDOW & DISPLAY MODE HANDLERS
  // ============================================================================

  ipcMain.handle('cupid:openMusicLibrary', () => openMusicLibrary());
  ipcMain.handle('cupid:closeMusicLibrary', () => closeMusicLibrary());
  ipcMain.handle(
    'cupid:openRoomPicker',
    (_e, section: 'players' | 'desk-decor' | 'windowsill-decor') => {
      openOrFocusRoomPicker(section);
    }
  );
  ipcMain.handle('cupid:closeRoomPicker', () => {
    closeRoomPicker();
  });
  ipcMain.handle('cupid:pickCustomFrameImage', async () => {
    const parentWin = roomPickerWindow ?? settingsWindow ?? widgetWindow ?? undefined;
    const res = await dialog.showOpenDialog(parentWin!, {
      title: 'Choose Photo for Picture Frame',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
    });
    if (res.canceled || res.filePaths.length === 0) {
      return {};
    }
    try {
      const img = nativeImage.createFromPath(res.filePaths[0]);
      if (img.isEmpty()) {
        return { error: 'Could not read image file.' };
      }
      const resized = img.resize({ width: 220, quality: 'good' });
      return { dataUrl: resized.toDataURL() };
    } catch (err: any) {
      return { error: err?.message || 'Failed to load photo.' };
    }
  });
  ipcMain.handle('cupid:toggleDockedCollapse', () => toggleDockedCollapse());

  ipcMain.handle('cupid:detachDockedLibrary', () => {
    if (libraryWindow && !libraryWindow.isDestroyed()) {
      const b = libraryWindow.getBounds();
      libraryWindowState = { ...libraryWindowState, isDocked: false, isCollapsed: false };
      libraryWindow.setBounds({ x: b.x + 24, y: b.y + 18, width: b.width, height: b.height });
      broadcastLibraryWindowState();
    }
    return libraryWindowState;
  });

  ipcMain.handle('cupid:redockLibrary', () => {
    if (libraryWindow && !libraryWindow.isDestroyed()) {
      libraryWindowState = {
        ...libraryWindowState,
        isDocked: true,
        isCollapsed: false,
      };
      syncDockedLibraryToWidget();
      libraryWindow.show();
      broadcastLibraryWindowState();
    }
    return libraryWindowState;
  });

  ipcMain.handle(
    'cupid:libraryWindowAction',
    async (
      _e,
      action: 'minimize' | 'toggleMaximize' | 'close',
      source: 'integrated' | 'companion'
    ) => {
      const targetWin = source === 'integrated' ? widgetWindow : libraryWindow;
      if (!targetWin || targetWin.isDestroyed()) return;

      if (action === 'close') {
        await closeMusicLibrary();
        return;
      }

      if (action === 'minimize') {
        targetWin.setMinimizable(true);
        targetWin.minimize();
        targetWin.setMinimizable(false);
        return;
      }

      if (action === 'toggleMaximize') {
        const cur = targetWin.getBounds();
        const wa = screen.getDisplayMatching(cur).workArea;
        if (preLibraryMaximizedBounds) {
          targetWin.setBounds(preLibraryMaximizedBounds);
          preLibraryMaximizedBounds = null;
        } else {
          preLibraryMaximizedBounds = cur;
          targetWin.setBounds({
            x: wa.x + 16,
            y: wa.y + 16,
            width: wa.width - 32,
            height: wa.height - 32,
          });
        }
        platformAdapter.stripWindowsCaptionBar(targetWin);
      }
    }
  );

  ipcMain.handle(
    'cupid:resizeLibraryWindow',
    (
      _e,
      params: {
        width: number;
        height: number;
        x?: number;
        y?: number;
        source: 'integrated' | 'companion';
      }
    ) => {
      const targetWin = params.source === 'integrated' ? widgetWindow : libraryWindow;
      if (!targetWin || targetWin.isDestroyed()) return;
      const cur = targetWin.getBounds();
      const width = Math.min(1600, Math.max(560, Math.round(params.width)));
      const height = Math.min(1100, Math.max(500, Math.round(params.height)));

      targetWin.setBounds({
        x: typeof params.x === 'number' ? Math.round(params.x) : cur.x,
        y: typeof params.y === 'number' ? Math.round(params.y) : cur.y,
        width,
        height,
      });

      if (params.source === 'companion' && libraryWindowState.isDocked) {
        const cfg = configStore.get();
        configStore.update({
          ...cfg,
          library: { ...cfg.library, dockWidth: Math.min(980, Math.max(560, width)) },
        });
      }
    }
  );

  // ============================================================================
  // REAL SPOTIFY LIBRARY & PLAYLIST CRUD HANDLERS
  // ============================================================================

  ipcMain.handle('cupid:libraryGetHome', () =>
    webApiClient.getHomeFeed(getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetPlaylists', () =>
    webApiClient.getUserPlaylists(getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetPlaylist', (_e, playlistId: string) =>
    webApiClient.getPlaylistDetail(playlistId, getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetLikedSongs', () =>
    webApiClient.getLikedSongs(getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetSavedAlbums', () =>
    webApiClient.getSavedAlbums(getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetAlbum', (_e, albumId: string) =>
    webApiClient.getAlbumDetail(albumId, getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetFollowedArtists', () =>
    webApiClient.getFollowedArtists(getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetArtist', (_e, artistId: string) =>
    webApiClient.getArtistDetail(artistId, getEffectiveClientId())
  );
  ipcMain.handle('cupid:librarySearch', (_e, query: string) =>
    webApiClient.searchCatalog(query, getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryGetQueue', async () => {
    const soloistQueue = soloistClient?.getQueue();
    if (soloistQueue && (soloistQueue.queue.length > 0 || soloistQueue.currentlyPlaying)) {
      return { data: soloistQueue };
    }
    return webApiClient.getQueue(getEffectiveClientId());
  });
  ipcMain.handle('cupid:libraryPlay', async (_e, payload: LibraryPlayPayload) => {
    const res = await webApiClient.playContextOrTrack(payload, getEffectiveClientId());
    if (res.ok) {
      setTimeout(() => void orchestrator.pollWebApiOnce(false), 350);
    }
    return res;
  });
  ipcMain.handle('cupid:libraryToggleLike', (_e, trackId: string, save: boolean) =>
    webApiClient.toggleLikeTrack(trackId, save, getEffectiveClientId())
  );
  ipcMain.handle('cupid:libraryAddToQueue', (_e, uri: string) =>
    webApiClient.addToQueue(uri, getEffectiveClientId())
  );
  ipcMain.handle(
    'cupid:libraryCreatePlaylist',
    (_e, params: { name: string; description?: string; isPublic?: boolean }) =>
      webApiClient.createPlaylist(params, getEffectiveClientId())
  );
  ipcMain.handle(
    'cupid:libraryUpdatePlaylist',
    (_e, params: { playlistId: string; name: string; description?: string }) =>
      webApiClient.updatePlaylist(params, getEffectiveClientId())
  );
  ipcMain.handle(
    'cupid:libraryAddTracksToPlaylist',
    (_e, params: { playlistId: string; uris: string[] }) =>
      webApiClient.addTracksToPlaylist(params.playlistId, params.uris, getEffectiveClientId())
  );
  ipcMain.handle(
    'cupid:libraryRemoveTrackFromPlaylist',
    (_e, params: { playlistId: string; uri: string }) =>
      webApiClient.removeTrackFromPlaylist(params.playlistId, params.uri, getEffectiveClientId())
  );

  // ============================================================================
  // OFFICIAL YOUTUBE MUSIC VIDEO HANDLERS
  // ============================================================================

  ipcMain.handle(
    'cupid:findMusicVideo',
    (_e, params: { trackId: string; title: string; artist: string }) => {
      const cfg = configStore.get();
      return musicVideoService.lookupOfficialVideo({
        ...params,
        enabled: cfg.library.musicVideoEnabled && cfg.library.musicVideoPreference !== 'audio-only',
      });
    }
  );

  ipcMain.handle('cupid:setYoutubeApiKey', (_e, apiKey: string) => {
    const hasKey = vault.saveYoutubeApiKey(apiKey);
    musicVideoService.clearCache();
    return { hasKey };
  });

  ipcMain.handle(
    'cupid:getTrackLyrics',
    (
      _e,
      params: {
        trackId: string;
        title: string;
        artist: string;
        album?: string;
        durationMs?: number;
      }
    ) => lyricsService.lookupLyrics(params)
  );

  // ============================================================================
  // THEME IMPORT/EXPORT, CLIPBOARD, DIAGNOSTICS & TEST HOOKS
  // ============================================================================

  ipcMain.handle('cupid:exportThemeFile', async (_e, theme: ThemePalette) => {
    const parentWin = settingsWindow ?? widgetWindow ?? undefined;
    const slug = theme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const res = await dialog.showSaveDialog(parentWin!, {
      title: 'Export Cupid Player Theme',
      defaultPath: `${slug || 'cupid-theme'}.cupid-theme.json`,
      filters: [{ name: 'Cupid Theme JSON', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) {
      return { saved: false };
    }
    try {
      fs.writeFileSync(res.filePath, serializeThemeToJson(theme), 'utf8');
      return { saved: true, filePath: res.filePath };
    } catch (err: any) {
      return { saved: false, error: err?.message || 'Could not write theme file.' };
    }
  });

  ipcMain.handle('cupid:importThemeFile', async () => {
    const parentWin = settingsWindow ?? widgetWindow ?? undefined;
    const res = await dialog.showOpenDialog(parentWin!, {
      title: 'Import Cupid Player Theme',
      properties: ['openFile'],
      filters: [{ name: 'Cupid Theme JSON', extensions: ['json'] }],
    });
    if (res.canceled || res.filePaths.length === 0) {
      return {};
    }
    try {
      const raw = fs.readFileSync(res.filePaths[0], 'utf8');
      const theme = parseImportedThemeJson(raw);
      return { theme };
    } catch (err: any) {
      return { error: err?.message || 'Invalid theme JSON format.' };
    }
  });

  ipcMain.handle('cupid:exportFoldersFile', async (_e, folders: PlaylistFolder[]) => {
    const parentWin = settingsWindow ?? widgetWindow ?? undefined;
    const res = await dialog.showSaveDialog(parentWin!, {
      title: 'Export Cupid Playlist Folders',
      defaultPath: 'cupid-playlist-folders.json',
      filters: [{ name: 'Cupid Folders JSON', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) {
      return { saved: false };
    }
    try {
      fs.writeFileSync(res.filePath, serializeFoldersToJson(folders), 'utf8');
      return { saved: true, filePath: res.filePath };
    } catch (err: any) {
      return { saved: false, error: err?.message || 'Could not write folders file.' };
    }
  });

  ipcMain.handle('cupid:importFoldersFile', async () => {
    const parentWin = settingsWindow ?? widgetWindow ?? undefined;
    const res = await dialog.showOpenDialog(parentWin!, {
      title: 'Import Cupid Playlist Folders',
      properties: ['openFile'],
      filters: [{ name: 'Cupid Folders JSON', extensions: ['json'] }],
    });
    if (res.canceled || res.filePaths.length === 0) {
      return {};
    }
    try {
      const raw = fs.readFileSync(res.filePaths[0], 'utf8');
      const folders = parseImportedFoldersJson(raw);
      return { folders };
    } catch (err: any) {
      return { error: err?.message || 'Invalid playlist folders JSON format.' };
    }
  });

  ipcMain.handle('cupid:getSoloistStatus', () =>
    soloistClient
      ? soloistClient.getStatus()
      : {
          enabled: false,
          connected: false,
          wsUrl: 'ws://127.0.0.1:8765',
          queueCount: 0,
          lastError: null,
        }
  );

  ipcMain.handle('cupid:copyClipboard', (_e, text: string) => {
    clipboard.writeText(text);
  });

  ipcMain.handle('cupid:openExternalUrl', async (_e, rawUrl: string) => {
    if (
      typeof rawUrl === 'string' &&
      (rawUrl.startsWith('https://') || rawUrl.startsWith('spotify:'))
    ) {
      await shell.openExternal(rawUrl);
    }
  });

  ipcMain.handle('cupid:getDiagnostics', () => computeDiagnostics());

  ipcMain.handle('cupid:injectTestPlayback', (_e, partial: Partial<PlaybackState>) => {
    return orchestrator.injectMockStateForTesting(partial);
  });
}

if (process.platform === 'win32') {
  app.setAppUserModelId('com.cupidplayer.app');
}

// Single instance lock (disabled in isolated E2E runs)
const gotLock = isTestMode ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      if (!widgetWindow.isVisible()) widgetWindow.show();
      if (widgetWindow.isMinimized()) widgetWindow.restore();
      widgetWindow.focus();
    }
  });

  app.whenReady().then(() => {
    const customUserData = process.env.CUPID_USER_DATA_DIR;
    configStore = new ConfigStore(customUserData);
    vault = new CredentialVault(customUserData);

    const cfg = configStore.get();
    const resDir = getResourcesBaseDir();

    if (process.platform === 'win32' && !isTestMode) {
      winBridge = new WindowsNativeBridge(resDir);
    } else if (process.platform === 'linux' && !isTestMode) {
      linuxBridge = new LinuxMprisBridge();
    }

    platformAdapter = new WindowPlatformAdapter(winBridge);
    webApiClient = new SpotifyWebApiClient(vault);
    soloistClient = new SpotifySoloistClient();
    soloistClient.configure(cfg.spotify.soloistEnabled, cfg.spotify.soloistWsUrl);
    musicVideoService = new MusicVideoService(vault);
    lyricsService = new LyricsService();
    orchestrator = new SpotifyOrchestrator(
      winBridge,
      linuxBridge,
      webApiClient,
      cfg.spotify,
      cfg.performance
    );

    orchestrator.on('state', (state: PlaybackState) => {
      broadcastPlayback(state);
    });

    orchestrator.on('spotifyRunningChanged', (running: boolean) => {
      const curCfg = configStore.get();
      if (!curCfg.desktop.hideWhenSpotifyClosed || !widgetWindow || widgetWindow.isDestroyed()) {
        return;
      }
      if (!running && widgetWindow.isVisible()) {
        widgetWindow.hide();
        notifyWidgetVisibility(false);
      } else if (running && !widgetWindow.isVisible()) {
        widgetWindow.showInactive();
        notifyWidgetVisibility(true);
      }
    });

    registerIpcHandlers();
    orchestrator.start();
    widgetWindow = createWidgetWindow();
    if (cfg.desktop.systemTrayEnabled) {
      ensureSystemTray();
    }

    screen.on('display-removed', () => {
      if (!widgetWindow || widgetWindow.isDestroyed()) return;
      if (libraryWindowState.widgetViewMode === 'room') {
        const clamped = clampBoundsToVisibleDisplay(widgetWindow.getBounds());
        widgetWindow.setBounds(clamped);
      }
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    closeAllSecondaryWindows();
    globalShortcut.unregisterAll();
    soloistClient?.disconnect();
    orchestrator?.dispose();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
