import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { resolveCupidFont } from '../shared/fonts';
import { getBridge, useCupidAppState } from './hooks/useCupidAppState';
import { useWidgetAnimationEngine } from './hooks/useWidgetAnimationEngine';
import { CupidLibraryView } from './library/CupidLibraryView';
import { libraryCache } from './library/libraryCache';
import { CupidSettingsStudio } from './settings/CupidSettingsStudio';
import './styles.css';
import { CupidWidget } from './widget/CupidWidget';
import { RoomCustomizerDrawer, RoomPickerSection } from './widget/RoomCustomizerDrawer';

function detectRoute(): 'widget' | 'settings' | 'library' | 'room-picker' {
  const h = window.location.hash;
  if (h.includes('settings')) return 'settings';
  if (h.includes('library')) return 'library';
  if (h.includes('room-picker')) return 'room-picker';
  return 'widget';
}

function detectRoomPickerSection(): RoomPickerSection {
  const h = window.location.hash;
  if (h.includes('windowsill-decor')) return 'windowsill-decor';
  if (h.includes('desk-decor')) return 'desk-decor';
  return 'players';
}

export const RootApp: React.FC = () => {
  const [route, setRoute] = useState<'widget' | 'settings' | 'library' | 'room-picker'>(detectRoute);

  useEffect(() => {
    const onHash = () => setRoute(detectRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const {
    config,
    playback,
    diagnostics,
    libraryWindowState,
    hasYoutubeApiKey,
    setHasYoutubeApiKey,
    isWidgetVisible,
    updateConfig,
    sendCommand,
    refreshDiagnostics,
  } = useCupidAppState();

  const animState = useWidgetAnimationEngine({
    playback,
    dayNight: config.dayNight,
    turntable: config.turntable,
    performance: config.performance,
    isVisible: route === 'widget' ? isWidgetVisible : true,
  });

  // Apply the user's selected Cupid Player font globally across all views & windows
  useEffect(() => {
    const resolved = resolveCupidFont(config.activeTheme.fontFamily);
    document.documentElement.style.setProperty('--cupid-font-family', resolved.cssFamily);
  }, [config.activeTheme.fontFamily]);

  // Pre-warm Spotify library cache in the background while viewing the Room widget so
  // clicking the bookcase opens your entire library INSTANTLY with zero loading delay!
  useEffect(() => {
    if (
      route !== 'widget' ||
      !playback.isWebApiAuthenticated ||
      !playback.hasLibraryScopes ||
      Date.now() - libraryCache.lastWarmedAt < 45_000
    ) {
      return;
    }
    libraryCache.lastWarmedAt = Date.now();
    const api = getBridge();
    void Promise.all([
      api.libraryGetHome(),
      api.libraryGetPlaylists(),
      api.libraryGetSavedAlbums(),
      api.libraryGetFollowedArtists(),
      api.libraryGetQueue(),
    ]).then(([homeRes, plRes, albRes, artRes, qRes]) => {
      if (homeRes.data) libraryCache.homeFeed = homeRes.data;
      if (plRes.data && plRes.data.length > 0) libraryCache.playlists = plRes.data;
      else if (homeRes.data?.playlists) libraryCache.playlists = homeRes.data.playlists;
      if (albRes.data) libraryCache.savedAlbums = albRes.data;
      if (artRes.data) libraryCache.followedArtists = artRes.data;
      if (qRes.data) libraryCache.queueState = qRes.data;
    });
  }, [route, playback.isWebApiAuthenticated, playback.hasLibraryScopes]);

  if (route === 'settings') {
    return (
      <CupidSettingsStudio
        config={config}
        playback={playback}
        diagnostics={diagnostics}
        animState={animState}
        hasYoutubeApiKey={hasYoutubeApiKey}
        onYoutubeApiKeyUpdated={setHasYoutubeApiKey}
        onUpdateConfig={updateConfig}
        onCommand={sendCommand}
        onRefreshDiagnostics={refreshDiagnostics}
      />
    );
  }

  if (route === 'room-picker') {
    return (
      <RoomCustomizerDrawer
        config={config}
        playback={playback}
        animState={animState}
        initialSection={detectRoomPickerSection()}
        onUpdateConfig={updateConfig}
      />
    );
  }

  if (route === 'library') {
    return (
      <CupidLibraryView
        config={config}
        playback={playback}
        animState={animState}
        libraryWindowState={libraryWindowState}
        source="companion"
        onCommand={sendCommand}
        onUpdateConfig={updateConfig}
      />
    );
  }

  // Main Widget Window: transforms seamlessly into Integrated Library when bookcase is clicked!
  if (libraryWindowState.widgetViewMode === 'integrated-library') {
    return (
      <CupidLibraryView
        key="integrated-library-view"
        config={config}
        playback={playback}
        animState={animState}
        libraryWindowState={libraryWindowState}
        source="integrated"
        onCommand={sendCommand}
        onUpdateConfig={updateConfig}
      />
    );
  }

  return (
    <div
      key="room-widget-view"
      className={config.library.enableTransitionAnimations ? 'cupid-view-enter' : undefined}
      style={{
        width: '100vw',
        height: '100vh',
        padding: '2px 4px 4px',
        opacity: config.desktop.opacity,
      }}
    >
      <CupidWidget
        config={config}
        playback={playback}
        animState={animState}
        onCommand={sendCommand}
        onUpdateConfig={updateConfig}
      />
    </div>
  );
};

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <RootApp />
    </React.StrictMode>
  );
}
