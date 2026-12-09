import { clamp } from './colorEngine';
import { TurntableSettings } from './types';

export interface TurntableKinematics {
  /** Current vinyl rotation angle in degrees [0, 360) */
  vinylAngleDeg: number;
  /** Current angular velocity in degrees/second */
  angularVelocityDegPerSec: number;
  /** Current tonearm horizontal swing angle in degrees (0 = parked on rest, ~24..38 = over grooves) */
  tonearmAngleDeg: number;
  /** Vertical lift state (0 = lowered on groove/rest, 1 = lifted during cue travel) */
  tonearmLift: number;
  /** True when both platter and tonearm have completely settled at rest */
  isSettled: boolean;
}

export const TONEARM_PARKED_DEG = 0;
export const TONEARM_OUTER_GROOVE_DEG = 23;
export const TONEARM_INNER_GROOVE_DEG = 36.5;

export function createInitialKinematics(isPlaying = false): TurntableKinematics {
  if (isPlaying) {
    return {
      vinylAngleDeg: 0,
      angularVelocityDegPerSec: 200,
      tonearmAngleDeg: TONEARM_OUTER_GROOVE_DEG,
      tonearmLift: 0,
      isSettled: false,
    };
  }
  return {
    vinylAngleDeg: 0,
    angularVelocityDegPerSec: 0,
    tonearmAngleDeg: TONEARM_PARKED_DEG,
    tonearmLift: 0,
    isSettled: true,
  };
}

/**
 * Advances vinyl platter rotation and tonearm kinematics by `dtSec`.
 * - Smoothly accelerates to target RPM (`rpm * 6` deg/s, e.g. 33.33 RPM -> 200 deg/s) when playing.
 * - Smoothly coasts down via exponential friction damping when paused, preserving exact stop angle.
 * - Animates tonearm cue lift, swing onto outer groove, subtle groove progression across track duration,
 *   and return to tonearm rest when paused.
 */
export function stepTurntableKinematics(
  prev: TurntableKinematics,
  params: {
    isPlaying: boolean;
    songProgressRatio: number; // 0..1
    dtSec: number;
    settings: TurntableSettings;
  }
): TurntableKinematics {
  const dt = clamp(params.dtSec, 0, 0.1);
  const targetVel = params.isPlaying ? params.settings.rpm * 6 : 0;

  let vel = prev.angularVelocityDegPerSec;
  if (params.isPlaying) {
    // Smooth motor torque spin-up (~0.7s time constant)
    const accelRate = 4.6;
    vel += (targetVel - vel) * (1 - Math.exp(-accelRate * dt));
    if (Math.abs(targetVel - vel) < 0.25) vel = targetVel;
  } else {
    // Gradual coast-down governed by user's spinInertiaSec
    const tau = Math.max(0.08, params.settings.spinInertiaSec / 3.5);
    vel *= Math.exp(-dt / tau);
    if (vel < 0.35) vel = 0;
  }

  const nextVinylAngle = (prev.vinylAngleDeg + vel * dt) % 360;

  // Target tonearm angle
  const progress = clamp(params.songProgressRatio, 0, 1);
  const grooveDeg = params.settings.tonearmGrooveTracking
    ? TONEARM_OUTER_GROOVE_DEG + (TONEARM_INNER_GROOVE_DEG - TONEARM_OUTER_GROOVE_DEG) * progress
    : TONEARM_OUTER_GROOVE_DEG + 3;

  const targetArmDeg = params.isPlaying ? grooveDeg : TONEARM_PARKED_DEG;
  const armDelta = targetArmDeg - prev.tonearmAngleDeg;

  // Smooth spring-like critically damped approach for tonearm
  const armSpeed = Math.abs(armDelta) > 3 ? 6.5 : 3.2;
  let nextArmDeg = prev.tonearmAngleDeg + armDelta * (1 - Math.exp(-armSpeed * dt));
  if (Math.abs(targetArmDeg - nextArmDeg) < 0.04) {
    nextArmDeg = targetArmDeg;
  }

  // Cue lift rises while tonearm is swinging across the gap between rest and outer groove
  const isTravelling = Math.abs(targetArmDeg - nextArmDeg) > 1.2 && nextArmDeg < TONEARM_OUTER_GROOVE_DEG - 0.8;
  const targetLift = isTravelling ? 1 : 0;
  let nextLift = prev.tonearmLift + (targetLift - prev.tonearmLift) * (1 - Math.exp(-10 * dt));
  if (Math.abs(targetLift - nextLift) < 0.02) nextLift = targetLift;

  const isSettled =
    !params.isPlaying &&
    vel === 0 &&
    Math.abs(nextArmDeg - TONEARM_PARKED_DEG) < 0.05 &&
    nextLift === 0;

  return {
    vinylAngleDeg: nextVinylAngle,
    angularVelocityDegPerSec: vel,
    tonearmAngleDeg: nextArmDeg,
    tonearmLift: nextLift,
    isSettled,
  };
}

export function formatTimestampMs(ms: number, negativePrefix = false): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  return negativePrefix ? `-${formatted}` : formatted;
}
