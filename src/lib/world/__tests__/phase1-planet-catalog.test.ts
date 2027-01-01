import { describe, expect, it } from "vitest";
import {
  PHASE1_PLANETS,
  PHASE1_SARAKT_PRIME_PLOT_CAP,
  ZYTHERA_PHASE1_LOCK_COPY,
  activePhase1Planets,
  getPhase1Planet,
} from "@/lib/world/phase1-planet-catalog";

describe("phase1-planet-catalog", () => {
  it("lists Sarakt Prime active with 10,000 plots Phase 1 copy", () => {
    const prime = getPhase1Planet("sarakt-prime");
    expect(prime?.locked).toBe(false);
    expect(prime?.phaseLabel).toContain("10,000");
    expect(PHASE1_SARAKT_PRIME_PLOT_CAP).toBe(10_000);
    expect(activePhase1Planets()).toHaveLength(1);
    expect(activePhase1Planets()[0]?.id).toBe("sarakt-prime");
  });

  it("locks Zythera with exact Phase 1 unlock copy", () => {
    const z = getPhase1Planet("zythera");
    expect(z?.locked).toBe(true);
    expect(z?.lockReason).toBe(ZYTHERA_PHASE1_LOCK_COPY);
    expect(ZYTHERA_PHASE1_LOCK_COPY).toBe(
      "Unlocks after Phase 1 — 10,000 Sarakt Prime plots",
    );
    expect(PHASE1_PLANETS).toHaveLength(2);
  });
});