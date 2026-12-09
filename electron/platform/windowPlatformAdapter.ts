import { app, BrowserWindow, safeStorage } from 'electron';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { PlatformCapabilities } from '../../src/shared/types';
import { WindowsNativeBridge } from './windowsNativeBridge';

const execFileAsync = promisify(execFile);

export class WindowPlatformAdapter {
  private winBridge: WindowsNativeBridge | null;

  constructor(winBridge: WindowsNativeBridge | null) {
    this.winBridge = winBridge;
  }

  public detectCapabilities(): PlatformCapabilities {
    const platform = process.platform as 'win32' | 'linux' | 'darwin';
    const secureStorageAvailable = safeStorage.isEncryptionAvailable();

    if (platform === 'win32') {
      return {
        platform: 'win32',
        sessionType: 'win32',
        desktopEnvironment: `Windows (${os.release()})`,
        canDesktopLayer: true,
        canClickThrough: true,
        canGlobalPosition: true,
        canSystemTray: true,
        secureStorageAvailable,
        notes: [
          'Native WinRT GSMTC & CoreAudio per-session volume active.',
          'Win32 HWND_BOTTOM desktop-layer & DWM alpha transparency active.',
        ],
      };
    }

    if (platform === 'linux') {
      const rawSession = (process.env.XDG_SESSION_TYPE || '').toLowerCase();
      const isWaylandEnv = Boolean(process.env.WAYLAND_DISPLAY) || rawSession === 'wayland';
      const sessionType: 'x11' | 'wayland' | 'unknown' = isWaylandEnv
        ? 'wayland'
        : process.env.DISPLAY
          ? 'x11'
          : 'unknown';

      const de =
        process.env.XDG_CURRENT_DESKTOP ||
        process.env.DESKTOP_SESSION ||
        (process.env.HYPRLAND_INSTANCE_SIGNATURE ? 'Hyprland' : 'Linux Desktop');

      const isHyprland =
        Boolean(process.env.HYPRLAND_INSTANCE_SIGNATURE) ||
        de.toLowerCase().includes('hyprland');
      const isKde = de.toLowerCase().includes('kde') || de.toLowerCase().includes('plasma');
      const isGnome = de.toLowerCase().includes('gnome');

      const notes: string[] = ['MPRIS2 D-Bus real-time Spotify bridge enabled.'];
      let hyprlandRuleSnippet: string | undefined;

      if (sessionType === 'x11') {
        notes.push('X11 EWMH window hints active (Desktop-Layer, Sticky, Always-on-Top, Click-Through).');
      } else if (isHyprland) {
        notes.push('Hyprland Wayland detected — native hyprctl floating/pin dispatchers available.');
        hyprlandRuleSnippet = [
          'windowrulev2 = float, class:^(cupid-player)$',
          'windowrulev2 = pin, class:^(cupid-player)$',
          'windowrulev2 = noborder, class:^(cupid-player)$',
          'windowrulev2 = noshadow, class:^(cupid-player)$',
        ].join('\n');
      } else if (isKde) {
        notes.push(
          'KDE Plasma Wayland detected — enable XWayland Positioning Compatibility in Desktop settings if global coordinate restore is restricted.'
        );
      } else if (isGnome) {
        notes.push(
          'GNOME Wayland detected — install AppIndicator extension for system tray icons if hidden by default GNOME Shell.'
        );
      }

      return {
        platform: 'linux',
        sessionType,
        desktopEnvironment: de,
        canDesktopLayer: sessionType === 'x11' || isHyprland,
        canClickThrough: true,
        canGlobalPosition: sessionType === 'x11' || isHyprland,
        canSystemTray: true,
        secureStorageAvailable,
        notes,
        hyprlandRuleSnippet,
      };
    }

    return {
      platform,
      sessionType: 'unknown',
      desktopEnvironment: os.type(),
      canDesktopLayer: false,
      canClickThrough: true,
      canGlobalPosition: true,
      canSystemTray: true,
      secureStorageAvailable,
      notes: [],
    };
  }

  private wasDesktopLayerActive = false;

  public stripWindowsCaptionBar(_win: BrowserWindow): void {
    // Electron 39+ handles frameless transparent windows cleanly on Windows 11 via
    // `frame: false, transparent: true, roundedCorners: false, hasShadow: false`.
    // Avoid disabling DWM non-client rendering, which triggers Windows' classic blue fallback bar.
  }

  public async applyWindowLayering(
    win: BrowserWindow,
    opts: { alwaysOnTop: boolean; desktopLayerMode: boolean }
  ): Promise<void> {
    if (win.isDestroyed()) return;

    if (opts.desktopLayerMode) {
      win.setAlwaysOnTop(false);
      win.setSkipTaskbar(true);
    } else {
      if (this.wasDesktopLayerActive) {
        win.setSkipTaskbar(false);
      }
      win.setAlwaysOnTop(opts.alwaysOnTop, 'floating');
    }

    if (process.platform === 'win32' && this.winBridge) {
      if (opts.desktopLayerMode || this.wasDesktopLayerActive) {
        const buf = win.getNativeWindowHandle();
        const hwnd = buf.length >= 8 ? buf.readBigInt64LE(0) : BigInt(buf.readUInt32LE(0));
        this.winBridge.setDesktopLayer(hwnd, opts.desktopLayerMode);
        this.wasDesktopLayerActive = opts.desktopLayerMode;
      }
      if (!opts.desktopLayerMode && opts.alwaysOnTop) {
        win.setAlwaysOnTop(true, 'floating');
      }
      return;
    }

    if (process.platform === 'linux') {
      const caps = this.detectCapabilities();
      if (caps.sessionType === 'x11') {
        const buf = win.getNativeWindowHandle();
        if (buf.length >= 4) {
          const xid = buf.readUInt32LE(0);
          const stateVal = opts.desktopLayerMode
            ? '_NET_WM_STATE_BELOW,_NET_WM_STATE_STICKY,_NET_WM_STATE_SKIP_TASKBAR'
            : opts.alwaysOnTop
              ? '_NET_WM_STATE_ABOVE,_NET_WM_STATE_STICKY'
              : '_NET_WM_STATE_STICKY';
          try {
            await execFileAsync('xprop', [
              '-id',
              String(xid),
              '-f',
              '_NET_WM_STATE',
              '32a',
              '-set',
              '_NET_WM_STATE',
              stateVal,
            ]);
          } catch {
            // xprop optional on minimal X11 installations
          }
        }
      } else if (process.env.HYPRLAND_INSTANCE_SIGNATURE) {
        try {
          if (opts.alwaysOnTop && !opts.desktopLayerMode) {
            await execFileAsync('hyprctl', [
              'keyword',
              'windowrulev2',
              'pin,class:^(cupid-player)$',
            ]);
          }
        } catch {
          // Ignore hyprctl errors
        }
      }
    }
  }

  public setAutoStartup(enabled: boolean): void {
    if (process.platform === 'win32' || process.platform === 'darwin') {
      if (app.isPackaged) {
        app.setLoginItemSettings({
          openAtLogin: enabled,
          path: process.execPath,
        });
      }
      return;
    }

    if (process.platform === 'linux') {
      const autostartDir = path.join(os.homedir(), '.config', 'autostart');
      const desktopFile = path.join(autostartDir, 'cupid-player.desktop');
      try {
        if (enabled) {
          fs.mkdirSync(autostartDir, { recursive: true });
          const execTarget = process.env.APPIMAGE || process.execPath;
          const content = [
            '[Desktop Entry]',
            'Type=Application',
            'Version=1.0',
            'Name=Cupid Player',
            'Comment=Animated pixel-art Spotify desktop widget',
            `Exec="${execTarget}"`,
            'Icon=cupid-player',
            'Terminal=false',
            'Categories=AudioVideo;Player;',
            'StartupNotify=false',
            'X-GNOME-Autostart-enabled=true',
          ].join('\n');
          fs.writeFileSync(desktopFile, content + '\n', 'utf8');
        } else if (fs.existsSync(desktopFile)) {
          fs.unlinkSync(desktopFile);
        }
      } catch {
        // Ignore read-only filesystem edge cases
      }
    }
  }
}
