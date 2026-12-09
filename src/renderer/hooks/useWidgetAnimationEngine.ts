import { useEffect, useRef, useState } from 'react';
import {
  computeTargetNightFactor,
  stepDayNightTransition,
} from '../../shared/dayNightMath';
import {
  createInitialKinematics,
  stepTurntableKinematics,
  TurntableKinematics,
} from '../../shared/turntableMath';
import {
  DayNightSettings,
  PerformanceSettings,
  PlaybackState,
  TurntableSettings,
} from '../../shared/types';

export interface LiveAnimationState {
  kinematics: TurntableKinematics;
  /** 0 = Full Day appearance, 1 = Full Night appearance */
  nightFactor: number;
  /** Smoothly interpolated playback position in ms */
  interpolatedPositionMs: number;
  /** Measured animation loop FPS */
  measuredFps: number;
}

/**
 * Unified 60 FPS / 30 FPS animation controller that drives:
 * 1. Vinyl rotation & exponential coast-down inertia
 * 2. Tonearm lift, swing, and groove tracking
 * 3. Smooth, reversible Day <-> Night scenery & lighting interpolation
 * 4. Smooth local playback clock interpolation between Spotify sync events
 *
 * Automatically suspends `requestAnimationFrame` when the widget is hidden or
 * when playback is paused AND all animations (vinyl, tonearm, day/night) have settled!
 */
export function useWidgetAnimationEngine(params: {
  playback: PlaybackState;
  dayNight: DayNightSettings;
  turntable: TurntableSettings;
  performance: PerformanceSettings;
  isVisible: boolean;
  previewOverrideNightFactor?: number | null;
}): LiveAnimationState {
  const { playback, dayNight, turntable, performance, isVisible, previewOverrideNightFactor } =
    params;

  const [targetNight, setTargetNight] = useState<{
    target: 0 | 1;
    isAutoTick: boolean;
  }>(() => ({
    target: computeTargetNightFactor(dayNight).targetNightFactor,
    isAutoTick: false,
  }));

  const prevModeRef = useRef(dayNight.mode);

  // Evaluate manual changes immediately + re-check local clock every 15s for Auto sunrise/sunset
  useEffect(() => {
    const manualSwitch = prevModeRef.current !== dayNight.mode;
    prevModeRef.current = dayNight.mode;
    const next = computeTargetNightFactor(dayNight);
    setTargetNight((prev) =>
      prev.target === next.targetNightFactor
        ? prev
        : { target: next.targetNightFactor, isAutoTick: !manualSwitch && dayNight.mode === 'auto' }
    );

    if (dayNight.mode !== 'auto') return;
    const timer = setInterval(() => {
      const check = computeTargetNightFactor(dayNight);
      setTargetNight((prev) =>
        prev.target === check.targetNightFactor
          ? prev
          : { target: check.targetNightFactor, isAutoTick: true }
      );
    }, 15_000);
    return () => clearInterval(timer);
  }, [
    dayNight.mode,
    dayNight.sunriseTime,
    dayNight.sunsetTime,
    dayNight.reverseSchedule,
    dayNight.swapAppearances,
  ]);

  const [animState, setAnimState] = useState<LiveAnimationState>(() => ({
    kinematics: createInitialKinematics(playback.isPlaying),
    nightFactor: computeTargetNightFactor(dayNight).targetNightFactor,
    interpolatedPositionMs: playback.positionMs,
    measuredFps: performance.targetFps,
  }));

  const stateRef = useRef(animState);
  stateRef.current = animState;

  const latestRef = useRef({
    playback,
    dayNight,
    turntable,
    performance,
    targetNight,
    previewOverrideNightFactor,
  });
  latestRef.current = {
    playback,
    dayNight,
    turntable,
    performance,
    targetNight,
    previewOverrideNightFactor,
  };

  // Snap position immediately when track or explicit seek updates playback.positionMs while paused
  useEffect(() => {
    if (!playback.isPlaying) {
      setAnimState((prev) => ({
        ...prev,
        interpolatedPositionMs: playback.positionMs,
      }));
    }
  }, [playback.positionMs, playback.trackId, playback.isPlaying]);

  const shouldPauseLoop = performance.pauseWhenHidden && !isVisible;
  const isCompletelyIdle =
    !playback.isPlaying &&
    animState.kinematics.isSettled &&
    previewOverrideNightFactor == null &&
    Math.abs(animState.nightFactor - targetNight.target) < 0.0005;

  useEffect(() => {
    if (shouldPauseLoop || isCompletelyIdle) {
      return;
    }

    let rafId = 0;
    let lastTime = globalThis.performance.now();
    let frameCount = 0;
    let fpsWindowStart = lastTime;
    const minFrameIntervalMs = performance.targetFps === 30 ? 1000 / 31 : 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const elapsedMs = now - lastTime;
      if (minFrameIntervalMs > 0 && elapsedMs < minFrameIntervalMs) {
        return;
      }
      lastTime = now;
      const dtSec = Math.min(0.1, elapsedMs / 1000);

      frameCount++;
      let measuredFps = stateRef.current.measuredFps;
      if (now - fpsWindowStart >= 1000) {
        measuredFps = Math.min(60, Math.round((frameCount * 1000) / (now - fpsWindowStart)));
        frameCount = 0;
        fpsWindowStart = now;
      }

      const cur = latestRef.current;
      const pb = cur.playback;

      // Smoothly interpolate playback position
      let posMs = pb.positionMs;
      if (pb.isPlaying && pb.durationMs > 0) {
        const sinceSync = Math.max(0, Date.now() - pb.lastUpdatedEpochMs);
        posMs = Math.min(pb.durationMs, pb.positionMs + sinceSync);
      }
      const progressRatio = pb.durationMs > 0 ? posMs / pb.durationMs : 0;

      const nextKinematics = stepTurntableKinematics(stateRef.current.kinematics, {
        isPlaying: pb.isPlaying,
        songProgressRatio: progressRatio,
        dtSec,
        settings: cur.turntable,
      });

      const nextNightFactor =
        typeof cur.previewOverrideNightFactor === 'number'
          ? cur.previewOverrideNightFactor
          : stepDayNightTransition(
              stateRef.current.nightFactor,
              cur.targetNight.target,
              dtSec,
              cur.dayNight,
              cur.targetNight.isAutoTick
            );

      setAnimState({
        kinematics: nextKinematics,
        nightFactor: nextNightFactor,
        interpolatedPositionMs: posMs,
        measuredFps,
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    shouldPauseLoop,
    isCompletelyIdle,
    playback.isPlaying,
    targetNight.target,
    performance.targetFps,
    previewOverrideNightFactor,
  ]);

  return animState;
}
