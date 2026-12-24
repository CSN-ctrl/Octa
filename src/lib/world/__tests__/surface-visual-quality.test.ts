import { describe, expect, it } from "vitest";
import {
  surfaceBloomEnabledForTier,
  surfaceFloraCountsForTier,
} from "@/lib/world/surface-visual-quality";

describe("surface-visual-quality", () => {
  it("matches cinematic preset instance counts", () => {
    expect(surfaceFloraCountsForTier("low").grass).toBe(1400);
    expect(surfaceFloraCountsForTier("medium").grass).toBe(3600);
    expect(surfaceFloraCountsForTier("high").grass).toBe(6500);
    expect(surfaceFloraCountsForTier("medium").fern).toBe(520);
  });

  it("enables bloom on medium and high only", () => {
    expect(surfaceBloomEnabledForTier("low")).toBe(false);
    expect(surfaceBloomEnabledForTier("medium")).toBe(true);
    expect(surfaceBloomEnabledForTier("high")).toBe(true);
  });
});