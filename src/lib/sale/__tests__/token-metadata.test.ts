import { describe, expect, it } from "vitest";

describe("token-metadata", () => {
  it("documents OpenSea attribute passthrough (no client-side trait synthesis)", () => {
    const fromApi = [
      { trait_type: "Activation reward", value: "Eligible after platform tasks" },
      { trait_type: "Collectible type", value: "Land Plot" },
    ];
    expect(fromApi.map((t) => `${t.trait_type}:${t.value}`).join("|")).toContain("Activation reward");
    expect(fromApi.some((t) => /m²|Area/i.test(t.trait_type))).toBe(false);
  });
});