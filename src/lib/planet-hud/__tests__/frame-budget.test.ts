import { describe, expect, it } from "vitest";
import { DEFAULT_GRAPHICS_TIER } from "@/lib/planet-hud/graphics-tier";
import {
  FRAME_BUDGET_MAX_AVG_MS,
  FRAME_BUDGET_MIN_SAMPLES,
  FRAME_BUDGET_WARMUP_MS,
  shouldTriggerAutoDowngrade,
} from "@/lib/planet-hud/frame-budget";

describe("graphics tier defaults", () => {
  it("starts on medium", () => {
    expect(DEFAULT_GRAPHICS_TIER).toBe("medium");
  });
});

describe("shouldTriggerAutoDowngrade", () => {
  const slow = {
    manualTierLocked: false,
    userHasInteracted: true,
    mountElapsedMs: FRAME_BUDGET_WARMUP_MS + 100,
    avgFrameMs: FRAME_BUDGET_MAX_AVG_MS + 5,
    sampleCount: FRAME_BUDGET_MIN_SAMPLES,
  };

  it("does not trigger during the 10s warm-up window", () => {
    expect(
      shouldTriggerAutoDowngrade({
        ...slow,
        mountElapsedMs: FRAME_BUDGET_WARMUP_MS - 1,
      }),
    ).toBe(false);
  });

  it("does not trigger on a fresh load before user interaction", () => {
    expect(
      shouldTriggerAutoDowngrade({
        ...slow,
        userHasInteracted: false,
        mountElapsedMs: FRAME_BUDGET_WARMUP_MS + 5000,
      }),
    ).toBe(false);
  });

  it("does not trigger before enough samples", () => {
    expect(
      shouldTriggerAutoDowngrade({
        ...slow,
        sampleCount: FRAME_BUDGET_MIN_SAMPLES - 1,
      }),
    ).toBe(false);
  });

  it("triggers after warm-up and interaction when average frame time exceeds budget", () => {
    expect(shouldTriggerAutoDowngrade(slow)).toBe(true);
  });

  it("never triggers when manualTierLocked is true", () => {
    expect(
      shouldTriggerAutoDowngrade({
        ...slow,
        manualTierLocked: true,
      }),
    ).toBe(false);
  });
});