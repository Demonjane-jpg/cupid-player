import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { SpotifyOrchestrator } from '../../electron/spotify/spotifyOrchestrator';

class MockNativeBridge extends EventEmitter {
  public lastCommand: any = null;
  public start() {}
  public queryNow() {}
  public sendCommand(cmd: any) {
    this.lastCommand = cmd;
  }
  public dispose() {}
}

describe('SpotifyOrchestrator Hybrid Engine', () => {
  it('syncs native OS media track changes, emits running transitions, and routes transport commands', async () => {
    const mockWin = new MockNativeBridge();
    const mockWeb = {
      isAuthenticated: () => false,
      hasLibraryScopes: () => false,
      getCachedUserProduct: () => 'unknown',
      fetchPlaybackState: vi.fn(async () => null),
      fetchDevices: vi.fn(async () => []),
    } as any;

    const orch = new SpotifyOrchestrator(
      mockWin as any,
      null,
      mockWeb,
      {
        providerMode: 'hybrid',
        clientId: '',
        redirectPort: 43821,
        autoReconnect: true,
      },
      {
        targetFps: 60,
        pauseWhenHidden: true,
        reducedEffects: false,
        webApiPollIntervalMs: 2500,
      }
    );

    const runningChanges: boolean[] = [];
    orch.on('spotifyRunningChanged', (r) => runningChanges.push(r));

    mockWin.emit('state', {
      isSpotifyRunning: true,
      hasSession: true,
      title: 'Lovers Rock',
      artist: 'TV Girl',
      album: 'French Exit',
      artworkUrl: 'data:image/png;base64,AAA',
      isPlaying: true,
      positionMs: 111_000,
      durationMs: 213_000,
      shuffle: true,
      repeat: 'context',
      volumePercent: 76,
    });

    const st = orch.getState();
    expect(st.isConnected).toBe(true);
    expect(st.isSpotifyRunning).toBe(true);
    expect(st.title).toBe('Lovers Rock');
    expect(st.artist).toBe('TV Girl');
    expect(st.volumePercent).toBe(76);
    expect(runningChanges).toEqual([true]);

    await orch.executeCommand({ type: 'next' });
    expect(mockWin.lastCommand).toEqual({ type: 'next' });

    // Simulate Spotify closing
    mockWin.emit('state', {
      isSpotifyRunning: false,
      hasSession: false,
      title: '',
      artist: '',
      album: '',
      artworkUrl: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      shuffle: false,
      repeat: 'off',
      volumePercent: 76,
    });

    expect(orch.getState().isSpotifyRunning).toBe(false);
    expect(orch.getState().connectionStatus).toBe('waiting_for_spotify');
    expect(runningChanges).toEqual([true, false]);

    orch.dispose();
  });
});
