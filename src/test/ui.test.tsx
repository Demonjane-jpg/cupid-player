import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  createDefaultAppConfig,
  createInitialPlaybackState,
} from '../shared/referenceTheme';
import { createInitialKinematics } from '../shared/turntableMath';
import { CupidSettingsStudio } from '../renderer/settings/CupidSettingsStudio';
import { CupidWidget } from '../renderer/widget/CupidWidget';

describe('CupidWidget & CupidSettingsStudio UI Components', () => {
  it('renders live song title, artist, timestamps, and dispatches Spotify transport commands', () => {
    const cfg = createDefaultAppConfig();
    const pb = {
      ...createInitialPlaybackState(),
      isConnected: true,
      isSpotifyRunning: true,
      connectionStatus: 'connected' as const,
      title: 'Lovers Rock',
      artist: 'TV Girl',
      isPlaying: true,
      positionMs: 111_000,
      durationMs: 213_000,
    };

    const onCommand = vi.fn();
    const onUpdateConfig = vi.fn();

    render(
      <CupidWidget
        config={cfg}
        playback={pb}
        animState={{
          kinematics: createInitialKinematics(true),
          nightFactor: 1,
          interpolatedPositionMs: 111_000,
          measuredFps: 60,
        }}
        onCommand={onCommand}
        onUpdateConfig={onUpdateConfig}
      />
    );

    expect(screen.getByTestId('track-title')).toHaveTextContent('Lovers Rock');
    expect(screen.getByTestId('track-artist')).toHaveTextContent('by TV Girl');
    expect(screen.getByTestId('current-time')).toHaveTextContent('1:51');
    expect(screen.getByTestId('total-duration')).toHaveTextContent('3:33');

    fireEvent.click(screen.getByTestId('play-pause-btn'));
    expect(onCommand).toHaveBeenCalledWith({ type: 'togglePlayPause' });

    fireEvent.click(screen.getByTestId('next-btn'));
    expect(onCommand).toHaveBeenCalledWith({ type: 'next' });

    fireEvent.click(screen.getByTestId('prev-btn'));
    expect(onCommand).toHaveBeenCalledWith({ type: 'previous' });
  });

  it('renders all 6 Settings Studio categories and updates theme & day/night settings live', () => {
    const cfg = createDefaultAppConfig();
    const pb = createInitialPlaybackState();
    const onUpdate = vi.fn();

    render(
      <CupidSettingsStudio
        config={cfg}
        playback={pb}
        diagnostics={null}
        animState={{
          kinematics: createInitialKinematics(false),
          nightFactor: 1,
          interpolatedPositionMs: 0,
          measuredFps: 60,
        }}
        onUpdateConfig={onUpdate}
        onCommand={vi.fn()}
        onRefreshDiagnostics={async () => ({
          memoryRssMb: 55,
          cpuPercent: 0.2,
          isWidgetVisible: true,
          displays: [],
          platform: {
            platform: 'win32',
            sessionType: 'win32',
            desktopEnvironment: 'Windows',
            canDesktopLayer: true,
            canClickThrough: true,
            canGlobalPosition: true,
            canSystemTray: true,
            secureStorageAvailable: true,
            notes: [],
          },
        })}
      />
    );

    // Live widget preview is rendered inside Settings Studio
    expect(screen.getByTestId('cupid-widget-preview')).toBeInTheDocument();

    // Navigate through all 6 required tabs
    for (const tabId of [
      'appearance',
      'record-player',
      'day-night',
      'spotify',
      'desktop',
      'performance',
    ]) {
      expect(screen.getByTestId(`tab-${tabId}`)).toBeInTheDocument();
      fireEvent.click(screen.getByTestId(`tab-${tabId}`));
    }

    // Switch to Day/Night and click Manual Day
    fireEvent.click(screen.getByTestId('tab-day-night'));
    fireEvent.click(screen.getByTestId('daynight-mode-day'));
    expect(onUpdate).toHaveBeenCalled();
  });
});
