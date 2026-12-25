import { describe, expect, it } from "vitest";
import {
  ORBIT_AZIMUTH_MAX,
  ORBIT_AZIMUTH_MIN,
  ORBIT_POLAR_MAX,
  ORBIT_POLAR_MIN,
  OVERVIEW_MAX_DISTANCE,
  allowsFullAzimuthOrbit,
  overviewOrbitMinDistance,
  plotOrbitMinDistance,
  polarOrbitSpanRadians,
  isTerrainClearanceSafe,
} from "@/lib/planet-hud/orbit-camera";

describe("orbit-camera constraints", () => {
  it("allows full 360° azimuth orbit", () => {
    expect(allowsFullAzimuthOrbit(ORBIT_AZIMUTH_MIN, ORBIT_AZIMUTH_MAX)).toBe(true);
  });

  it("exposes near-full polar range (pole singularities trimmed)", () => {
    const span = polarOrbitSpanRadians(ORBIT_POLAR_MIN, ORBIT_POLAR_MAX);
    expect(span).toBeGreaterThan(Math.PI - 0.2);
    expect(ORBIT_POLAR_MIN).toBeGreaterThan(0);
    expect(ORBIT_POLAR_MAX).toBeLessThan(Math.PI);
  });

  it("increases plot min distance for high-alpine surface radius", () => {
    const low = plotOrbitMinDistance(1.02);
    const alpine = plotOrbitMinDistance(1.07);
    expect(alpine).toBeGreaterThan(low);
  });

  it("keeps overview min distance outside the shell", () => {
    expect(overviewOrbitMinDistance(1.04)).toBeGreaterThanOrEqual(1.42);
    expect(OVERVIEW_MAX_DISTANCE).toBeGreaterThan(overviewOrbitMinDistance());
  });

  it("terrain clearance rejects cameras below safe min distance", () => {
    const r = 1.06;
    const min = plotOrbitMinDistance(r);
    expect(isTerrainClearanceSafe(min, r)).toBe(true);
    expect(isTerrainClearanceSafe(min * 0.5, r)).toBe(false);
  });
});