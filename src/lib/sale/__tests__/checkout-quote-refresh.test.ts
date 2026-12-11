import { describe, expect, it } from "vitest";
import { listItemKeysNeedingQuoteRefresh } from "@/lib/sale/checkout-quote-refresh";
import { CHECKOUT_QUOTE_MAX_AGE_MS } from "@/lib/sale/checkout-usdc-quote";

const NOW = 1_700_000_000_000;

describe("checkout-quote-refresh", () => {
  it("includes error and stale items so the 60s loop keeps retrying", () => {
    const map = {
      a: { status: "error" as const, message: "fail" },
      b: {
        status: "ready" as const,
        amount: 1n,
        quotedAtMs: NOW - CHECKOUT_QUOTE_MAX_AGE_MS - 5,
      },
      c: { status: "loading" as const },
      d: { status: "ready" as const, amount: 2n, quotedAtMs: NOW },
    };
    const keys = listItemKeysNeedingQuoteRefresh(["a", "b", "c", "d", "e"], map, NOW);
    expect(keys.sort()).toEqual(["a", "b", "e"]);
  });
});