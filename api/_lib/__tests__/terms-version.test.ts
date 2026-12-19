import { describe, expect, it, vi } from "vitest";
import { plotJsonError } from "../plot-http";

describe("terms version mismatch responses", () => {
  it("includes currentTermsVersion on 409 terms_version_mismatch", () => {
    const json = vi.fn();
    const res = { status: vi.fn(() => ({ json })) } as never;

    plotJsonError(
      res,
      409,
      "terms_version_mismatch",
      "termsVersion is not the current activation terms",
      { currentTermsVersion: "sarakt-activation-2026-06-w1" },
    );

    expect(res.status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: "terms_version_mismatch",
      message: "termsVersion is not the current activation terms",
      currentTermsVersion: "sarakt-activation-2026-06-w1",
    });
  });
});