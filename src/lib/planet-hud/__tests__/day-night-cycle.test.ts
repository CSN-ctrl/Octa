import { describe, expect, it } from "vitest";
import {
  CYCLE_HOURS,
  DAY_NIGHT_PRESETS,
  FLORA_EMISSIVE_DAY,
  FLORA_EMISSIVE_NIGHT,
  advanceCyclePhase,
  cosmicBackdropColor,
  cyclePhaseToHour,
  floraEmissiveIntensity,
  hourToCyclePhase,
  nightBlend,
  phaseLabel,
  snapshotDayNight,
  sunDirectionFromPhase,
  sunDotHeroFacing,
  sunElevationRadians,
} from "@/lib/planet-hud/day-night-cycle";

describe("day-night-cycle", () => {
  it("maps 24h clock to normalized phase", () => {
    expect(hourToCyclePhase(0)).toBeCloseTo(0);
    expect(hourToCyclePhase(12)).toBeCloseTo(0.5);
    expect(cyclePhaseToHour(0.5)).toBeCloseTo(12);
    expect(CYCLE_HOURS).toBe(24);
  });

  it("peaks sun elevation at solar noon and dips at midnight", () => {
    const noon = sunElevationRadians(0.5);
    const midnight = sunElevationRadians(0);
    expect(noon).toBeGreaterThan(0.7);
    expect(midnight).toBeLessThan(-0.7);
  });

  it("returns unit-length sun direction", () => {
    for (const phase of [0, 0.25, 0.5, 0.75]) {
      const [x, y, z] = sunDirectionFromPhase(phase);
      const len = Math.hypot(x, y, z);
      expect(len).toBeCloseTo(1, 5);
    }
  });

  it("ramps crimson flora emissive from 0 day to vivid night (≥1.08)", () => {
    const day = floraEmissiveIntensity(DAY_NIGHT_PRESETS.day / 24);
    const night = floraEmissiveIntensity(DAY_NIGHT_PRESETS.night / 24);
    expect(day).toBeCloseTo(FLORA_EMISSIVE_DAY, 2);
    expect(night).toBeGreaterThanOrEqual(FLORA_EMISSIVE_NIGHT);
    expect(night).toBeLessThanOrEqual(1.26);
  });

  it("lights hero-facing hemisphere on Day preset (sun · hero > 0)", () => {
    const dayDot = sunDotHeroFacing(hourToCyclePhase(DAY_NIGHT_PRESETS.day));
    const nightDot = sunDotHeroFacing(hourToCyclePhase(DAY_NIGHT_PRESETS.night));
    const duskDot = sunDotHeroFacing(hourToCyclePhase(DAY_NIGHT_PRESETS.dusk));
    expect(dayDot).toBeGreaterThan(0.35);
    expect(nightDot).toBeLessThan(0);
    expect(duskDot).toBeGreaterThan(-0.15);
    expect(duskDot).toBeLessThan(0.45);
  });

  it("uses deep cosmic violet-navy backdrop colors per phase", () => {
    expect(cosmicBackdropColor(hourToCyclePhase(DAY_NIGHT_PRESETS.day))).toBe("#12102a");
    expect(cosmicBackdropColor(hourToCyclePhase(DAY_NIGHT_PRESETS.dusk))).toBe("#161233");
    expect(cosmicBackdropColor(hourToCyclePhase(DAY_NIGHT_PRESETS.night))).toBe("#09080c");
  });

  it("labels dawn, day, dusk, and night phases", () => {
    expect(phaseLabel(hourToCyclePhase(6))).toBe("dawn");
    expect(phaseLabel(hourToCyclePhase(13))).toBe("day");
    expect(phaseLabel(hourToCyclePhase(19))).toBe("dusk");
    expect(phaseLabel(hourToCyclePhase(2))).toBe("night");
  });

  it("smoothly blends night factor across dusk", () => {
    const dusk = nightBlend(hourToCyclePhase(19));
    const day = nightBlend(hourToCyclePhase(13));
    expect(dusk).toBeGreaterThan(0.2);
    expect(dusk).toBeLessThan(0.95);
    expect(day).toBeLessThan(0.15);
  });

  it("advances normalized phase for auto cycle", () => {
    const next = advanceCyclePhase(0, 60, 120);
    expect(next).toBeCloseTo(0.5);
  });

  it("snapshot exposes HUD-friendly fields", () => {
    const snap = snapshotDayNight(hourToCyclePhase(1));
    expect(snap.phaseLabel).toBe("night");
    expect(snap.floraEmissive).toBeGreaterThan(0.8);
    expect(snap.starfield).toBeGreaterThan(0.5);
    expect(snap.backdropColor).toBe("#09080c");
  });
});