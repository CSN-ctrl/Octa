import { describe, expect, it } from "vitest";
import {
  surfaceBloomEnabledForTier,
  surfaceFloraCountsForTier,
} from "@/lib/world/surface-visual-quality";

describe("surface-visual-quality", () => {
  it("uses sparse accent flora counts per tier", () => {
    expect(surfaceFloraCountsForTier("low").grass).toBe(78);
    expect(surfaceFloraCountsForTier("medium").grass).toBe(118);
    expect(surfaceFloraCountsForTier("high").grass).toBe(48);
    expect(surfaceFloraCountsForTier("medium").fern).toBe(82);
  });

  it("enables bloom on medium and high only", () => {
    expect(surfaceBloomEnabledForTier("low")).toBe(false);
    expect(surfaceBloomEnabledForTier("medium")).toBe(true);
    expect(surfaceBloomEnabledForTier("high")).toBe(true);
  });
});