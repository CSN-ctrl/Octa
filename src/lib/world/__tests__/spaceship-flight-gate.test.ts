import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPACEFLIGHT_GATE,
  SPACEFLIGHT_LOCKED_BODY,
  SPACEFLIGHT_LOCKED_TITLE,
  shouldShowSpaceflightModal,
  spaceflightPromptForGate,
} from "@/lib/world/spaceship-flight-gate";

describe("spaceship-flight-gate", () => {
  it("blocks guest spaceflight with canonical modal copy", () => {
    const prompt = spaceflightPromptForGate(DEFAULT_SPACEFLIGHT_GATE);
    expect(prompt.kind).toBe("blocked");
    if (prompt.kind === "blocked") {
      expect(prompt.title).toBe(SPACEFLIGHT_LOCKED_TITLE);
      expect(prompt.body).toBe(SPACEFLIGHT_LOCKED_BODY);
    }
    expect(shouldShowSpaceflightModal(DEFAULT_SPACEFLIGHT_GATE, true)).toBe(true);
    expect(shouldShowSpaceflightModal(DEFAULT_SPACEFLIGHT_GATE, false)).toBe(false);
  });

  it("allows launch only when spaceship unlocked", () => {
    const unlocked = spaceflightPromptForGate({
      unlocked: true,
      hasSpaceship: true,
    });
    expect(unlocked.kind).toBe("allowed");
    expect(
      shouldShowSpaceflightModal({ unlocked: true, hasSpaceship: true }, true),
    ).toBe(false);
  });
});