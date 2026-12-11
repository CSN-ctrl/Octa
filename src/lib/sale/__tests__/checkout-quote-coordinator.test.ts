import { describe, expect, it } from "vitest";
import {
  CheckoutQuoteRequestCoordinator,
  shouldDeferQuoteRefreshWhilePayInFlight,
  shouldSuppressQuoteLoadingUi,
} from "@/lib/sale/checkout-quote-coordinator";

describe("checkout-quote-coordinator", () => {
  it("ignores late quote responses when a newer request exists for the same item", () => {
    const c = new CheckoutQuoteRequestCoordinator();
    const wallet = "0xabc";
    const first = c.beginItemQuote("plot", wallet);
    const second = c.beginItemQuote("plot", wallet);
    expect(c.isLatestItemQuote("plot", wallet, second)).toBe(true);
    expect(c.isLatestItemQuote("plot", wallet, first)).toBe(false);
  });

  it("ignores responses after wallet changes", () => {
    const c = new CheckoutQuoteRequestCoordinator();
    const seq = c.beginItemQuote("plot", "0x1");
    c.beginItemQuote("plot", "0x2");
    expect(c.isLatestItemQuote("plot", "0x1", seq)).toBe(false);
  });

  it("defers refresh and loading UI while pay is in flight", () => {
    expect(shouldDeferQuoteRefreshWhilePayInFlight(true)).toBe(true);
    expect(shouldDeferQuoteRefreshWhilePayInFlight(false)).toBe(false);
    expect(shouldSuppressQuoteLoadingUi(true)).toBe(true);
    expect(shouldSuppressQuoteLoadingUi(false)).toBe(false);
  });
});