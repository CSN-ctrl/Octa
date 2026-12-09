import { describe, expect, it, vi } from "vitest";
import { pickSuggestedTokenId } from "../sale-suggested-token-id";

describe("pickSuggestedTokenId", () => {
  it("returns lowest-range unminted land id as decimal string", () => {
    const minted = new Set([1, 2, 4]);
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0);
    const id = pickSuggestedTokenId("land_plot", 1, 10, minted);
    randomSpy.mockRestore();
    expect(id).toBe("3");
  });

  it("returns null when range is sold out in index", () => {
    const minted = new Set([1, 2, 3]);
    const id = pickSuggestedTokenId("permit_charter", 1, 3, minted);
    expect(id).toBeNull();
  });
});