import { describe, expect, it } from 'vitest';
import {
  deriveShadedPlanes,
  hexToRgb,
  hsvToRgb,
  interpolateScenery,
  mixHexColors,
  oklchToRgb,
  rgbToHex,
  rgbToHsv,
  rgbToOklch,
} from '../shared/colorEngine';
import {
  computeTargetNightFactor,
  stepDayNightTransition,
} from '../shared/dayNightMath';
import { CUPID_REFERENCE_THEME } from '../shared/referenceTheme';
import {
  createNamedCustomTheme,
  parseImportedThemeJson,
  resetToReferenceTheme,
  serializeThemeToJson,
} from '../shared/themeManager';
import {
  createInitialKinematics,
  formatTimestampMs,
  stepTurntableKinematics,
  TONEARM_OUTER_GROOVE_DEG,
  TONEARM_PARKED_DEG,
} from '../shared/turntableMath';

describe('Color & Shading Engine', () => {
  it('round-trips HEX <-> RGB <-> HSV and OKLCH accurately', () => {
    const samples = ['#F6D7CF', '#6B3B48', '#2B254C', '#FCE694', '#1E1822'];
    for (const hex of samples) {
      const rgb = hexToRgb(hex);
      expect(rgbToHex(rgb)).toBe(hex);

      const hsv = rgbToHsv(rgb);
      const backFromHsv = hsvToRgb(hsv);
      expect(Math.abs(backFromHsv.r - rgb.r)).toBeLessThanOrEqual(2);
      expect(Math.abs(backFromHsv.g - rgb.g)).toBeLessThanOrEqual(2);
      expect(Math.abs(backFromHsv.b - rgb.b)).toBeLessThanOrEqual(2);

      const oklch = rgbToOklch(rgb);
      const backFromOklch = oklchToRgb(oklch);
      expect(Math.abs(backFromOklch.r - rgb.r)).toBeLessThanOrEqual(2);
      expect(Math.abs(backFromOklch.g - rgb.g)).toBeLessThanOrEqual(2);
      expect(Math.abs(backFromOklch.b - rgb.b)).toBeLessThanOrEqual(2);
    }
  });

  it('preserves 3D depth & highlight contrast even on very dark or very bright custom colors', () => {
    const darkPlanes = deriveShadedPlanes('#101014');
    const darkLum = rgbToOklch(hexToRgb(darkPlanes.midFace)).l;
    const specLum = rgbToOklch(hexToRgb(darkPlanes.specular)).l;
    expect(specLum).toBeGreaterThan(darkLum + 0.15);

    const lightPlanes = deriveShadedPlanes('#FAF4F0');
    const lightLum = rgbToOklch(hexToRgb(lightPlanes.midFace)).l;
    const deepLum = rgbToOklch(hexToRgb(lightPlanes.deepShade)).l;
    expect(deepLum).toBeLessThan(lightLum - 0.12);
  });

  it('interpolates day and night scenery smoothly across t in [0, 1]', () => {
    const atDay = interpolateScenery(
      CUPID_REFERENCE_THEME.dayScenery,
      CUPID_REFERENCE_THEME.nightScenery,
      0
    );
    const atNight = interpolateScenery(
      CUPID_REFERENCE_THEME.dayScenery,
      CUPID_REFERENCE_THEME.nightScenery,
      1
    );
    const mid = interpolateScenery(
      CUPID_REFERENCE_THEME.dayScenery,
      CUPID_REFERENCE_THEME.nightScenery,
      0.5
    );
    expect(atDay.skyTop).toBe(CUPID_REFERENCE_THEME.dayScenery.skyTop);
    expect(atNight.skyTop).toBe(CUPID_REFERENCE_THEME.nightScenery.skyTop);
    expect(mid.skyTop).not.toBe(atDay.skyTop);
    expect(mid.skyTop).not.toBe(atNight.skyTop);
    expect(mixHexColors('#000000', '#FFFFFF', 0.5)).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('Day & Night Schedule and Reversible Transitions', () => {
  const baseSettings = {
    mode: 'auto' as const,
    sunriseTime: '06:30',
    sunsetTime: '18:30',
    reverseSchedule: false,
    swapAppearances: false,
    disableAutoTransitions: false,
    transitionSpeedSec: 2.0,
  };

  it('evaluates daytime vs nighttime accurately from local clock', () => {
    const noon = new Date(2026, 5, 15, 12, 0, 0);
    const midnight = new Date(2026, 5, 15, 23, 15, 0);

    expect(computeTargetNightFactor(baseSettings, noon).targetNightFactor).toBe(0);
    expect(computeTargetNightFactor(baseSettings, midnight).targetNightFactor).toBe(1);
  });

  it('supports reversible schedule and swapped day/night appearances', () => {
    const noon = new Date(2026, 5, 15, 12, 0, 0);
    expect(
      computeTargetNightFactor({ ...baseSettings, reverseSchedule: true }, noon).targetNightFactor
    ).toBe(1);
    expect(
      computeTargetNightFactor({ ...baseSettings, swapAppearances: true }, noon).targetNightFactor
    ).toBe(1);
    expect(
      computeTargetNightFactor(
        { ...baseSettings, reverseSchedule: true, swapAppearances: true },
        noon
      ).targetNightFactor
    ).toBe(0);
  });

  it('reverses smoothly mid-transition without snapping and honors disableAutoTransitions', () => {
    let t = 0;
    t = stepDayNightTransition(t, 1, 0.5, baseSettings, false);
    expect(t).toBeCloseTo(0.25, 2);
    t = stepDayNightTransition(t, 1, 0.5, baseSettings, false);
    expect(t).toBeCloseTo(0.5, 2);

    // Reverse direction mid-flight back toward Day (0)
    t = stepDayNightTransition(t, 0, 0.4, baseSettings, false);
    expect(t).toBeCloseTo(0.3, 2);

    // Instant snap when disableAutoTransitions = true on an automatic tick
    const snapped = stepDayNightTransition(
      0.3,
      1,
      0.016,
      { ...baseSettings, disableAutoTransitions: true },
      true
    );
    expect(snapped).toBe(1);
  });
});

describe('Turntable Physics & Tonearm Kinematics', () => {
  const settings = {
    rpm: 33.33,
    spinInertiaSec: 1.4,
    tonearmGrooveTracking: true,
    showAlbumArtOnVinyl: true,
    vinylLabelScale: 0.34,
  };

  it('accelerates smoothly when playing and swings tonearm onto outer groove', () => {
    let state = createInitialKinematics(false);
    expect(state.tonearmAngleDeg).toBe(TONEARM_PARKED_DEG);
    expect(state.angularVelocityDegPerSec).toBe(0);

    for (let i = 0; i < 60; i++) {
      state = stepTurntableKinematics(state, {
        isPlaying: true,
        songProgressRatio: 0.1,
        dtSec: 1 / 60,
        settings,
      });
    }

    expect(state.angularVelocityDegPerSec).toBeGreaterThan(185);
    expect(state.tonearmAngleDeg).toBeGreaterThan(TONEARM_OUTER_GROOVE_DEG - 1);
    expect(state.vinylAngleDeg).toBeGreaterThan(0);
  });

  it('coasts down gradually on pause and preserves resting vinyl angle', () => {
    let state = createInitialKinematics(true);
    state.vinylAngleDeg = 142.5;

    // 1st frame after pause: still spinning via inertia!
    const afterOneFrame = stepTurntableKinematics(state, {
      isPlaying: false,
      songProgressRatio: 0.5,
      dtSec: 1 / 60,
      settings,
    });
    expect(afterOneFrame.angularVelocityDegPerSec).toBeGreaterThan(150);
    expect(afterOneFrame.angularVelocityDegPerSec).toBeLessThan(200);

    // After 3 seconds: completely stopped at non-zero resting angle & tonearm parked
    let cur = afterOneFrame;
    for (let i = 0; i < 180; i++) {
      cur = stepTurntableKinematics(cur, {
        isPlaying: false,
        songProgressRatio: 0.5,
        dtSec: 1 / 60,
        settings,
      });
    }
    expect(cur.angularVelocityDegPerSec).toBe(0);
    expect(cur.vinylAngleDeg).not.toBe(0);
    expect(cur.tonearmAngleDeg).toBeCloseTo(TONEARM_PARKED_DEG, 1);
    expect(cur.isSettled).toBe(true);
  });

  it('formats timestamps cleanly', () => {
    expect(formatTimestampMs(111_000)).toBe('1:51');
    expect(formatTimestampMs(96_000)).toBe('1:36');
    expect(formatTimestampMs(5_000)).toBe('0:05');
  });
});

describe('Theme Manager & JSON Serialization', () => {
  it('creates named custom themes, exports/imports JSON, and resets to reference', () => {
    const custom = createNamedCustomTheme(CUPID_REFERENCE_THEME, 'Strawberry Milk');
    custom.widgetBackground.primary = '#FFE4EC';
    expect(custom.builtIn).toBe(false);
    expect(custom.name).toBe('Strawberry Milk');

    const json = serializeThemeToJson(custom);
    const reimported = parseImportedThemeJson(json);
    expect(reimported.name).toBe('Strawberry Milk');
    expect(reimported.widgetBackground.primary).toBe('#FFE4EC');

    const ref = resetToReferenceTheme();
    expect(ref.id).toBe('cupid-reference');
    expect(ref.widgetBackground.primary).toBe(CUPID_REFERENCE_THEME.widgetBackground.primary);
  });

  it('rejects malformed theme JSON safely', () => {
    expect(() => parseImportedThemeJson('{"invalid":true}')).toThrow();
  });
});
