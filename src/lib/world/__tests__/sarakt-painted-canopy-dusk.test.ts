import { describe, expect, it } from "vitest";
import {
  DAY_NIGHT_PRESETS,
  duskHorizonStrength,
  hourToCyclePhase,
  nightBlend,
} from "@/lib/planet-hud/day-night-cycle";
import { canopyNightShaderBlend } from "@/lib/world/sarakt-painted-canopy-shaders";

describe("canopy dusk preset (production HUD)", () => {
  it("19h dusk preset has strong dusk horizon but attenuated canopy night uniform", () => {
    const phase = hourToCyclePhase(DAY_NIGHT_PRESETS.dusk);
    expect(duskHorizonStrength(phase)).toBeGreaterThan(0.85);
    expect(nightBlend(phase)).toBeGreaterThan(0.65);
    expect(canopyNightShaderBlend(phase)).toBeLessThan(0.12);
  });
});