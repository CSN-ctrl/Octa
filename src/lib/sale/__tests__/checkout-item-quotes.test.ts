import { describe, expect, it } from "vitest";
import {
  catalogRowPriceDisplay,
  itemQuoteNeedsRefresh,
  selectedQuoteFromMap,
} from "@/lib/sale/checkout-item-quotes";
import { CHECKOUT_QUOTE_MAX_AGE_MS, formatUsdc6 } from "@/lib/sale/checkout-usdc-quote";

describe("checkout-item-quotes", () => {
  const NOW = 1_700_000_000_000;

  it("shows quoted amount without estimate label when row quote is ready and fresh", () => {
    const row = catalogRowPriceDisplay({
      catalogPriceUsdc: "37000000",
      formatUsdc6,
      itemQuote: { status: "ready", amount: 37_800_000n, quotedAtMs: NOW },
      nowMs: NOW,
    });
    expect(row.priceUsdc6Formatted).toBe("37.8");
    expect(row.showCatalogEstimateLabel).toBe(false);
    expect(row.showQuoteRefreshingLabel).toBe(false);
  });

  it("shows catalog estimate label before a live quote exists", () => {
    const row = catalogRowPriceDisplay({
      catalogPriceUsdc: "37000000",
      formatUsdc6,
      itemQuote: undefined,
      nowMs: NOW,
    });
    expect(row.priceUsdc6Formatted).toBe("37");
    expect(row.showCatalogEstimateLabel).toBe(true);
    expect(row.showQuoteRefreshingLabel).toBe(false);
  });

  it("treats quotes older than 60s as non-live for catalog rows", () => {
    const row = catalogRowPriceDisplay({
      catalogPriceUsdc: "37000000",
      formatUsdc6,
      itemQuote: {
        status: "ready",
        amount: 37_800_000n,
        quotedAtMs: NOW - CHECKOUT_QUOTE_MAX_AGE_MS - 1,
      },
      nowMs: NOW,
    });
    expect(row.priceUsdc6Formatted).toBe("37");
    expect(row.showCatalogEstimateLabel).toBe(true);
    expect(row.showQuoteRefreshingLabel).toBe(true);
  });

  it("keeps refreshing after error or stale ready quotes", () => {
    expect(itemQuoteNeedsRefresh(undefined, NOW)).toBe(true);
    expect(itemQuoteNeedsRefresh({ status: "error", message: "x" }, NOW)).toBe(true);
    expect(
      itemQuoteNeedsRefresh(
        { status: "ready", amount: 1n, quotedAtMs: NOW - CHECKOUT_QUOTE_MAX_AGE_MS - 1 },
        NOW,
      ),
    ).toBe(true);
    expect(itemQuoteNeedsRefresh({ status: "loading" }, NOW)).toBe(false);
  });

  it("derives selected checkout quote from the item map", () => {
    const map = {
      plot: { status: "ready" as const, amount: 108_000_000n, quotedAtMs: NOW },
    };
    const q = selectedQuoteFromMap(map, "plot");
    expect(q.status).toBe("ready");
    if (q.status === "ready") expect(q.amount).toBe(108_000_000n);
  });
});