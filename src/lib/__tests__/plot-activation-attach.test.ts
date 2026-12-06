import { describe, expect, it } from "vitest";
import {
  ATTACH_PLOT_NOT_HELD_NOTE,
  isAttachPlotSelectable,
} from "@/lib/plot-activation-attach";

describe("plot-activation-attach", () => {
  const base = {
    plotId: 42,
    tokenId: 42,
    wallet: "0xabc",
    activatedAt: "2026-01-01T00:00:00.000Z",
  };

  it("allows selectable plots when ownership is verified or omitted", () => {
    expect(isAttachPlotSelectable({ ...base, ownershipVerified: true })).toBe(true);
    expect(isAttachPlotSelectable({ ...base })).toBe(true);
  });

  it("blocks plots when ownership is not verified", () => {
    expect(isAttachPlotSelectable({ ...base, ownershipVerified: false })).toBe(false);
  });

  it("exports holder note copy", () => {
    expect(ATTACH_PLOT_NOT_HELD_NOTE).toBe("not currently held by this wallet");
  });
});