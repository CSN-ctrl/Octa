import { describe, expect, it } from "vitest";
import {
  surfaceBloomEnabledForTier,
  surfaceFloraCountsForTier,
} from "@/lib/world/surface-visual-quality";

describe("surface-visual-quality", () => {
  it("uses sparse accent flora counts per tier", () => {
    expect(surfaceFloraCountsForTier("low").grass).toBe(95);
    expect(surfaceFloraCountsForTier("medium").grass).toBe(130);
    expect(surfaceFloraCountsForTier("high").grass).toBe(175);
    expect(surfaceFloraCountsForTier("medium").fern).toBe(55);
  });

  it("enables bloom on medium and high only", () => {
    expect(surfaceBloomEnabledForTier("low")).toBe(false);
    expect(surfaceBloomEnabledForTier("medium")).toBe(true);
    expect(surfaceBloomEnabledForTier("high")).toBe(true);
  });
});