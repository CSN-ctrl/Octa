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
    expect(c.isLatestItemQuote(second)).toBe(true);
    expect(c.isLatestItemQuote(first)).toBe(false);
  });

  it("ignores responses after wallet changes", () => {
    const c = new CheckoutQuoteRequestCoordinator();
    const onWallet1 = c.beginItemQuote("plot", "0x1");
    c.beginItemQuote("plot", "0x2");
    expect(c.isLatestItemQuote(onWallet1)).toBe(false);
  });

  it("drops late quotes after A → B → A (session generation never resets)", () => {
    const c = new CheckoutQuoteRequestCoordinator();
    const walletA = "0xaaa";
    const walletB = "0xbbb";
    const lateFromFirstAVisit = c.beginItemQuote("plot", walletA);
    c.beginItemQuote("plot", walletB);
    const latestOnSecondAVisit = c.beginItemQuote("plot", walletA);
    expect(c.isLatestItemQuote(lateFromFirstAVisit)).toBe(false);
    expect(c.isLatestItemQuote(latestOnSecondAVisit)).toBe(true);
    expect(lateFromFirstAVisit.walletSessionGeneration).toBeLessThan(
      latestOnSecondAVisit.walletSessionGeneration,
    );
  });

  it("defers refresh and loading UI while pay is in flight", () => {
    expect(shouldDeferQuoteRefreshWhilePayInFlight(true)).toBe(true);
    expect(shouldDeferQuoteRefreshWhilePayInFlight(false)).toBe(false);
    expect(shouldSuppressQuoteLoadingUi(true)).toBe(true);
    expect(shouldSuppressQuoteLoadingUi(false)).toBe(false);
  });
});