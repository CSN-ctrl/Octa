import { describe, expect, it } from "vitest";
import { DAY_NIGHT_PRESETS, hourToCyclePhase, floraEmissiveIntensity } from "@/lib/planet-hud/day-night-cycle";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import {
  alienFirePalette,
  floraCrimsonEmissiveHex,
  isBannedEarthFireColor,
} from "@/lib/world/canonical-alien-fire";

describe("canonical-alien-fire", () => {
  it("shifts fire purple by day to crimson-red at night", () => {
    const day = alienFirePalette(hourToCyclePhase(DAY_NIGHT_PRESETS.day));
    const night = alienFirePalette(hourToCyclePhase(DAY_NIGHT_PRESETS.night));
    expect(day.core.toLowerCase()).toMatch(/8a46d8|7f|9b/);
    expect(night.core.toLowerCase()).toMatch(/e62c1a|e0163d|ff/);
    expect(day.core).not.toBe(night.core);
  });

  it("never uses orange or yellow hues in fire palette", () => {
    for (const hour of [6, 13, 19, 2]) {
      const pal = alienFirePalette(hourToCyclePhase(hour));
      for (const hex of [pal.core, pal.mid, pal.highlight, pal.pointLight]) {
        expect(isBannedEarthFireColor(hex)).toBe(false);
      }
    }
  });

  it("ramps flora emissive hex toward crimson at night", () => {
    const dayHex = floraCrimsonEmissiveHex(hourToCyclePhase(DAY_NIGHT_PRESETS.day));
    const nightHex = floraCrimsonEmissiveHex(hourToCyclePhase(DAY_NIGHT_PRESETS.night));
    expect(dayHex.toLowerCase()).toContain("7f");
    expect(nightHex.toLowerCase()).toMatch(/ff|e0|d9/);
    expect(floraEmissiveIntensity(hourToCyclePhase(DAY_NIGHT_PRESETS.night))).toBeGreaterThan(
      0.8,
    );
    expect(surfaceFloraEmissiveIntensity(hourToCyclePhase(DAY_NIGHT_PRESETS.night))).toBeGreaterThan(
      1.14,
    );
    expect(surfaceFloraEmissiveIntensity(hourToCyclePhase(DAY_NIGHT_PRESETS.night))).toBeLessThan(
      1.36,
    );
  });
});