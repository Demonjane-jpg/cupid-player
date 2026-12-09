# Cupid Player

**Cupid Player** is a standalone, hardware-accelerated animated Spotify desktop widget for **Windows 10/11** and **Linux (X11 & Wayland — KDE Plasma, GNOME, Hyprland)**.

Every visual element—the protruding pink pixel ribbon bow, bottom heart emblem, scalloped viewport flourishes, 3/4 isometric bedroom diorama, casement window with smooth reversible day/night sky, fluted tulip vase, translucent-lid turntable, spinning 33⅓ RPM vinyl with live center album artwork, pivoting tonearm, rotary volume knob, beveled pillow buttons, and yellow star scrubber—is rendered as an independent, customizable component with realistic multi-plane shading.

---

## Features

- **Real-Time Hybrid Spotify Controller**
  - **Zero-Config Native OS Media Integration**: Works out of the box with zero login whenever the local Spotify desktop app is open—powered by a native `.NET` WinRT **GSMTC + CoreAudio** sidecar on Windows and **MPRIS2 over Session D-Bus** on Linux.
  - **Official Spotify Web API (OAuth 2.0 PKCE)**: Optional secure browser sign-in (tokens encrypted in your OS keyring via Electron `safeStorage` — Windows DPAPI / Linux Secret Service & KWallet) unlocking **Spotify Connect** multi-device switching, cloud state sync, and remote playback control.
  - Full controls: Play/Pause, Previous/Next, Shuffle, Repeat (`off` / `context` / `track`), interactive **Star (`★`)** progress scrubber, rotary turntable **Volume Knob**, current & total/remaining timestamps, and automatic reconnection when Spotify closes or restarts.
- **Physics-Driven Animated Turntable**
  - Smooth motor spin-up (`33⅓` or `45` RPM) and realistic exponential friction coast-down when paused (preserving exact resting angle).
  - Live circular **Spotify album artwork** spinning in the center of the vinyl underneath stationary room-light reflections.
  - Natural tonearm cue lift, swing-in, subtle groove progression across track duration, and return to rest on pause.
  - Independent customization of plinth body, vinyl disc, center label ring, tonearm, rotary knob, deck micro-buttons, acrylic dust cover, and stylus/platter lighting.
- **Reversible Day & Night System**
  - Manual Day, Manual Night (original reference blueprint), and Automatic Local Time scheduling with custom Sunrise & Sunset times.
  - Reversible schedule, Swappable Day/Night appearances, configurable transition speed (`0s–10s`), mid-transition direction reversal without jumps, and option to disable automatic transitions.
- **Complete 12-Zone Colour Customization & Theme Studio**
  - Customize Main Widget Background, Record Player Body, Vinyl, Tonearm, Buttons, Primary/Secondary Text, Borders/Outlines, Accents, Progress Bar & Star, Environmental Lighting, Day & Night Scenery, and Shadows/Glow.
  - Visual 2D HSV picker, Hue slider, explicit R/G/B inputs, HEX input, Opacity, Solid/Linear/Radial Gradients, and procedural textures (*Pixel Stipple*, *Paper Grain*, *Woodgrain*, *Brushed*, *Vinyl Grooves*, *Marble*).
  - Save, name, import (`.json`), export (`.json`), and delete custom themes, or restore the exact original blueprint in one click via **Reset to Reference**.
- **True Desktop Widget Capabilities**
  - Frameless alpha-transparent window silhouette, aspect-locked corner resizing (`65%–200%`), drag-and-drop positioning, Position Lock, adjustable Opacity, Always-on-Top, Desktop-Layer Mode (wallpaper pinning on Windows & X11), Click-Through Mode (with `Ctrl+Shift+L` global recovery hotkey + System Tray toggle), Multi-Monitor support, Auto-Startup on login, System Tray menu, right-click pixel context menu, and optional auto-hide when Spotify is closed.

---

## Installation

### Windows 10 & Windows 11

Two standalone packages are generated in `release/`:

1. **Installer (`Cupid-Player-Setup-1.0.0-x64.exe`)**
   - Double-click the installer, choose your installation directory, and launch **Cupid Player** from the Desktop or Start Menu shortcut.
2. **Portable Executable (`Cupid-Player-Portable-1.0.0-x64.exe`)**
   - Zero installation required—place the `.exe` anywhere and run it directly.

### Linux (X11 & Wayland — KDE Plasma, GNOME, Hyprland)

Three Linux distribution packages are generated in `release/`:

1. **AppImage (`Cupid-Player-1.0.0-x86_64.AppImage`)** — Universal across Arch, Fedora, Ubuntu, openSUSE:
   ```bash
   chmod +x Cupid-Player-1.0.0-x86_64.AppImage
   ./Cupid-Player-1.0.0-x86_64.AppImage
   ```
2. **Debian / Ubuntu Package (`cupid-player_1.0.0_amd64.deb`)**:
   ```bash
   sudo apt install ./cupid-player_1.0.0_amd64.deb
   cupid-player
   ```
3. **Tarball (`cupid-player-1.0.0.tar.gz`)**: Extract and run `./cupid-player`.

#### Linux Desktop Environment Notes
- **KDE Plasma & X11 Desktops**: Full support for alpha transparency, StatusNotifierItem system tray, MPRIS2 D-Bus sync, and desktop-layer hints. If Wayland restricts global window coordinate persistence across restarts, enable **Wayland Positioning Compatibility (XWayland)** in **Settings → Desktop**.
- **GNOME**: Works out of the box with MPRIS2 D-Bus. Install the *AppIndicator and KStatusNotifierItem Support* GNOME Shell extension if you want system tray icons visible in the top bar.
- **Hyprland**: Native `hyprctl` pin/floating integration is built in, and **Settings → Desktop** provides a ready-to-copy `windowrulev2` snippet for `hyprland.conf`.

---

## Spotify Setup

### Mode A: Instant Zero-Config Local Sync (Default)
Simply open the **Spotify desktop app** on Windows or Linux and play any track. Cupid Player automatically detects Spotify via **Windows GSMTC / CoreAudio** or **Linux MPRIS2 D-Bus** and syncs song title, artist, album art, progress, and playback controls immediately.

### Mode B: Official Spotify Web API & Spotify Connect (Optional)
To control remote **Spotify Connect** speakers/phones or sync cloud state:
1. Click the **Gear (`⚙`)** icon on Cupid Player and open the **Spotify** tab.
2. Visit [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), click **Create App**, and add the Redirect URI shown in Cupid Player (`http://127.0.0.1:43821/callback`).
3. Paste your **Client ID** into **Settings → Spotify** and click **Connect Spotify Account**.
4. Authorize in your browser—your OAuth 2.0 PKCE tokens are encrypted locally via your OS keyring.

---

## Building from Source

### Prerequisites
- **Node.js** `>= 20` and `npm`
- **Windows Native Helper** (Windows builds): `.NET SDK >= 8.0 / 10.0` (`dotnet`)
- **Linux Packaging**: Linux host or WSL2 (`Ubuntu 22.04+`) with `dpkg`, `fakeroot`, and `fusermount`

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Run in development mode (hot-reload renderer + Electron + native helper)
npm run dev

# 3. Run automated unit & component tests (Vitest)
npm test

# 4. Build production bundles & run Electron end-to-end tests (Playwright)
npm run build
npm run test:e2e

# 5. Package Windows NSIS Installer + Portable .exe (outputs to release/)
npm run dist:win

# 6. Package Linux AppImage + .deb + .tar.gz (outputs to release/)
npm run dist:linux
```

---

## Project Architecture

```text
├── electron/
│   ├── main.ts                      # Frameless transparent windows, tray, shortcuts, IPC
│   ├── preload.ts                   # Context-isolated typed bridge
│   ├── platform/
│   │   ├── windowsNativeBridge.ts   # JSON-Lines client for .NET WinRT/CoreAudio helper
│   │   ├── linuxMprisBridge.ts      # Session D-Bus MPRIS2 event & command bridge
│   │   └── windowPlatformAdapter.ts # Win32 / X11 EWMH / Wayland / Hyprland window hints
│   ├── spotify/
│   │   ├── spotifyWebApiClient.ts   # OAuth 2.0 PKCE + Loopback + Spotify Connect client
│   │   └── spotifyOrchestrator.ts   # Hybrid Native + Web API state merger & auto-reconnect
│   └── storage/
│       ├── configStore.ts           # Zod-validated atomic JSON settings store
│       └── credentialVault.ts       # OS keyring (safeStorage) token encryption
├── native/
│   └── win-helper/                  # C# (.NET 10) WinRT GSMTC + CoreAudio + Win32 helper
├── src/
│   ├── shared/                      # Types, reference blueprint tokens, OKLCH color & physics math
│   ├── renderer/
│   │   ├── widget/                  # CupidWidget, WidgetShell, RoomDiorama, ControlsOverlay
│   │   ├── settings/                # CupidSettingsStudio & custom pixel sliders/pickers/toggles
│   │   └── hooks/                   # 60 FPS animation loop (auto-suspends at 0% CPU when idle)
│   └── test/                        # Vitest unit, physics, orchestrator, and UI tests
└── e2e/                             # Playwright Electron end-to-end & visual tests
```
