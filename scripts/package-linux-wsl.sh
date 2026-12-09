#!/usr/bin/env bash
set -euo pipefail

PROJECT_WIN_DIR="$1"
UNPACKED_SRC="${PROJECT_WIN_DIR}/release/linux-unpacked"
ICONS_SRC="${PROJECT_WIN_DIR}/resources/icons"
RELEASE_OUT="${PROJECT_WIN_DIR}/release"
VERSION="1.0.0"

if [ ! -d "$UNPACKED_SRC" ]; then
  echo "[linux-pkg] Error: release/linux-unpacked not found."
  exit 1
fi

WORK="/tmp/cupid-player-linux-pkg"
rm -rf "$WORK"
mkdir -p "$WORK"

echo "[linux-pkg] Staging Linux x64 binaries in ext4 workspace..."
cp -r "$UNPACKED_SRC" "$WORK/app"
chmod +x "$WORK/app/cupid-player"
if [ -f "$WORK/app/chrome-sandbox" ]; then
  chmod 4755 "$WORK/app/chrome-sandbox" || chmod 755 "$WORK/app/chrome-sandbox"
fi

# ==============================================================================
# 1. Build Linux .tar.gz Archive (with proper POSIX executable bits)
# ==============================================================================
echo "[linux-pkg] Creating cupid-player-${VERSION}-linux-x64.tar.gz..."
mkdir -p "$WORK/tarstage/cupid-player-${VERSION}"
cp -a "$WORK/app/." "$WORK/tarstage/cupid-player-${VERSION}/"
tar -C "$WORK/tarstage" -czf "${RELEASE_OUT}/cupid-player-${VERSION}-linux-x64.tar.gz" "cupid-player-${VERSION}"

# ==============================================================================
# 2. Build Debian / Ubuntu Package (cupid-player_1.0.0_amd64.deb)
# ==============================================================================
echo "[linux-pkg] Building cupid-player_${VERSION}_amd64.deb via fakeroot dpkg-deb..."
DEB_ROOT="$WORK/debstage"
mkdir -p "$DEB_ROOT/DEBIAN"
mkdir -p "$DEB_ROOT/opt/cupid-player"
mkdir -p "$DEB_ROOT/usr/bin"
mkdir -p "$DEB_ROOT/usr/share/applications"

cp -a "$WORK/app/." "$DEB_ROOT/opt/cupid-player/"
ln -s "/opt/cupid-player/cupid-player" "$DEB_ROOT/usr/bin/cupid-player"

for sz in 16 24 32 48 64 128 256 512; do
  ICON_DIR="$DEB_ROOT/usr/share/icons/hicolor/${sz}x${sz}/apps"
  mkdir -p "$ICON_DIR"
  cp "${ICONS_SRC}/${sz}x${sz}.png" "${ICON_DIR}/cupid-player.png"
done

cat > "$DEB_ROOT/usr/share/applications/cupid-player.desktop" << 'EOF'
[Desktop Entry]
Name=Cupid Player
Comment=Standalone animated pixel-art Spotify desktop widget
Exec=/opt/cupid-player/cupid-player %U
Terminal=false
Type=Application
Icon=cupid-player
StartupWMClass=cupid-player
Categories=AudioVideo;Player;Utility;
Keywords=spotify;music;widget;player;vinyl;turntable;
EOF
chmod 644 "$DEB_ROOT/usr/share/applications/cupid-player.desktop"

INSTALLED_KB=$(du -sk "$DEB_ROOT/opt" "$DEB_ROOT/usr" | awk '{s+=$1} END {print s}')

cat > "$DEB_ROOT/DEBIAN/control" << EOF
Package: cupid-player
Version: ${VERSION}
Section: sound
Priority: optional
Architecture: amd64
Installed-Size: ${INSTALLED_KB}
Depends: libgtk-3-0, libnotify4, libnss3, libxss1, libxtst6, xdg-utils, libatspi2.0-0, libsecret-1-0, libglib2.0-bin
Maintainer: Cupid Player <support@cupidplayer.local>
Description: Cozy pixel-art animated Spotify desktop widget
 Standalone animated turntable Spotify desktop widget for Linux (X11 and Wayland,
 compatible with KDE Plasma, GNOME, and Hyprland) with MPRIS2 D-Bus and Spotify Web API support.
EOF
chmod 755 "$DEB_ROOT/DEBIAN"
chmod 644 "$DEB_ROOT/DEBIAN/control"

fakeroot dpkg-deb -Zxz --build "$DEB_ROOT" "${RELEASE_OUT}/cupid-player_${VERSION}_amd64.deb"

# ==============================================================================
# 3. Build Type-2 Linux AppImage (Cupid-Player-1.0.0-x86_64.AppImage)
# ==============================================================================
echo "[linux-pkg] Building Cupid-Player-${VERSION}-x86_64.AppImage..."
APPDIR="$WORK/CupidPlayer.AppDir"
mkdir -p "$APPDIR/usr/bin"
mkdir -p "$APPDIR/usr/share/applications"

cp -a "$WORK/app/." "$APPDIR/usr/bin/"
cp "${ICONS_SRC}/512x512.png" "$APPDIR/cupid-player.png"
ln -s "cupid-player.png" "$APPDIR/.DirIcon"

for sz in 16 24 32 48 64 128 256 512; do
  ICON_DIR="$APPDIR/usr/share/icons/hicolor/${sz}x${sz}/apps"
  mkdir -p "$ICON_DIR"
  cp "${ICONS_SRC}/${sz}x${sz}.png" "${ICON_DIR}/cupid-player.png"
done

cat > "$APPDIR/cupid-player.desktop" << 'EOF'
[Desktop Entry]
Name=Cupid Player
Comment=Standalone animated pixel-art Spotify desktop widget
Exec=cupid-player %U
Terminal=false
Type=Application
Icon=cupid-player
StartupWMClass=cupid-player
Categories=AudioVideo;Player;
X-AppImage-Version=1.0.0
EOF
cp "$APPDIR/cupid-player.desktop" "$APPDIR/usr/share/applications/cupid-player.desktop"

cat > "$APPDIR/AppRun" << 'EOF'
#!/usr/bin/env bash
HERE="$(dirname "$(readlink -f "${0}")")"
export PATH="${HERE}/usr/bin:${PATH}"
export LD_LIBRARY_PATH="${HERE}/usr/lib:${LD_LIBRARY_PATH:-}"
exec "${HERE}/usr/bin/cupid-player" --no-sandbox "$@"
EOF
chmod 755 "$APPDIR/AppRun"

RUNTIME_BIN="$WORK/runtime-x86_64"
curl -fsSL -o "$RUNTIME_BIN" "https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64"
chmod +x "$RUNTIME_BIN"

SQUASHFS_IMG="$WORK/appdir.squashfs"
mksquashfs "$APPDIR" "$SQUASHFS_IMG" -root-owned -noappend -comp zstd >/dev/null

APPIMAGE_OUT="$WORK/Cupid-Player-${VERSION}-x86_64.AppImage"
cat "$RUNTIME_BIN" "$SQUASHFS_IMG" > "$APPIMAGE_OUT"
chmod +x "$APPIMAGE_OUT"
cp "$APPIMAGE_OUT" "${RELEASE_OUT}/Cupid-Player-${VERSION}-x86_64.AppImage"

echo "[linux-pkg] Verifying built Linux packages:"
file "${RELEASE_OUT}/Cupid-Player-${VERSION}-x86_64.AppImage"
dpkg-deb --info "${RELEASE_OUT}/cupid-player_${VERSION}_amd64.deb" | head -n 16

rm -rf "$WORK"
echo "[linux-pkg] All Linux packages built successfully!"
