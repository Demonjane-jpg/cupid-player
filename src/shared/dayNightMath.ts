import { DayNightSettings } from './types';

export function parseTimeToMinutes(hhmm: string, fallbackMinutes: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return fallbackMinutes;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return fallbackMinutes;
  return h * 60 + min;
}

/**
 * Evaluates whether the logical schedule state is currently "night" (true) or "day" (false),
 * and then applies `swapAppearances` to return the target visual appearance factor:
 * `0` = Day appearance, `1` = Night appearance.
 */
export function computeTargetNightFactor(
  settings: DayNightSettings,
  now: Date = new Date()
): { isLogicalNight: boolean; targetNightFactor: 0 | 1 } {
  let isLogicalNight: boolean;

  if (settings.mode === 'day') {
    isLogicalNight = false;
  } else if (settings.mode === 'night') {
    isLogicalNight = true;
  } else {
    // Auto mode based on local clock
    const currentMin = now.getHours() * 60 + now.getMinutes();
    const sunriseMin = parseTimeToMinutes(settings.sunriseTime, 6 * 60 + 30);
    const sunsetMin = parseTimeToMinutes(settings.sunsetTime, 18 * 60 + 30);

    let isDaytime: boolean;
    if (sunriseMin === sunsetMin) {
      isDaytime = true;
    } else if (sunriseMin < sunsetMin) {
      isDaytime = currentMin >= sunriseMin && currentMin < sunsetMin;
    } else {
      // Overnight daytime window (e.g. sunrise 20:00, sunset 06:00)
      isDaytime = currentMin >= sunriseMin || currentMin < sunsetMin;
    }

    isLogicalNight = !isDaytime;
    if (settings.reverseSchedule) {
      isLogicalNight = !isLogicalNight;
    }
  }

  const useNightAppearance = settings.swapAppearances ? !isLogicalNight : isLogicalNight;
  return {
    isLogicalNight,
    targetNightFactor: useNightAppearance ? 1 : 0,
  };
}

/**
 * Steps a continuous `currentFactor` in `[0, 1]` smoothly toward `targetFactor` (`0` or `1`)
 * so reversing direction mid-transition continues seamlessly from the exact current position.
 */
export function stepDayNightTransition(
  currentFactor: number,
  targetFactor: 0 | 1,
  deltaSec: number,
  settings: DayNightSettings,
  isAutomaticChange = false
): number {
  if (settings.transitionSpeedSec <= 0.01 || (isAutomaticChange && settings.disableAutoTransitions)) {
    return targetFactor;
  }
  if (Math.abs(currentFactor - targetFactor) < 0.0005) {
    return targetFactor;
  }
  const rate = 1 / Math.max(0.05, settings.transitionSpeedSec);
  const maxStep = rate * Math.max(0, deltaSec);
  if (targetFactor > currentFactor) {
    return Math.min(targetFactor, currentFactor + maxStep);
  }
  return Math.max(targetFactor, currentFactor - maxStep);
}
