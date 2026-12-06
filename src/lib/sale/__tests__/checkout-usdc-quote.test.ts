import { describe, expect, it } from "vitest";
import {
  canUseCheckoutQuoteForPay,
  checkoutChargeAmountFromQuote,
  checkoutQuoteBlockedPayReason,
  formatUsdc6,
  isCheckoutQuoteFresh,
  type CheckoutUsdcQuote,
} from "@/lib/sale/checkout-usdc-quote";
import { canEnablePay } from "@/lib/sale/consent-gate";

const ITEM_KEY = "building.felt_yurt";
const AMOUNT = 37_800_000n;
const NOW = 1_700_000_000_000;

function readyQuote(quotedAtMs = NOW): CheckoutUsdcQuote {
  return { status: "ready", itemKey: ITEM_KEY, amount: AMOUNT, quotedAtMs };
}

const basePayOpts = {
  consentChecks: { waiverExpress: true, waiverAck: true },
  consentId: "c_1",
  selectedItemId: ITEM_KEY,
  wrongNetwork: false,
  backingOk: true,
  sellerReady: true,
  buyerCountrySet: true,
  walletLinked: true,
  walletVerificationAvailable: true,
};

describe("checkout-usdc-quote", () => {
  it("uses one bigint for display, approve, and charge helpers", () => {
    const quote = readyQuote();
    const charge = checkoutChargeAmountFromQuote(quote, ITEM_KEY, NOW);
    expect(charge).toBe(AMOUNT);
    expect(formatUsdc6(charge!)).toBe(formatUsdc6(AMOUNT));
    expect(formatUsdc6(AMOUNT)).toBe("37.8");
  });

  it("blocks pay when quote failed (no catalog fallback)", () => {
    const quote: CheckoutUsdcQuote = {
      status: "error",
      itemKey: ITEM_KEY,
      message: "quote failed",
    };
    expect(checkoutChargeAmountFromQuote(quote, ITEM_KEY, NOW)).toBeNull();
    expect(
      canEnablePay({ ...basePayOpts, onChainQuoteReady: false }),
    ).toBe(false);
    expect(
      checkoutQuoteBlockedPayReason({
        walletReadyForQuote: true,
        quote,
        itemKey: ITEM_KEY,
        nowMs: NOW,
      }),
    ).toBe("quote failed");
  });

  it("blocks pay while loading or when quote is stale", () => {
    const loading: CheckoutUsdcQuote = { status: "loading", itemKey: ITEM_KEY };
    expect(canUseCheckoutQuoteForPay(loading, ITEM_KEY, NOW)).toBe(false);
    expect(
      canEnablePay({ ...basePayOpts, onChainQuoteReady: false }),
    ).toBe(false);

    const stale = readyQuote(NOW - 61_000);
    expect(stale.status).toBe("ready");
    if (stale.status !== "ready") throw new Error("expected ready quote");
    expect(isCheckoutQuoteFresh(stale.quotedAtMs, NOW)).toBe(false);
    expect(canUseCheckoutQuoteForPay(stale, ITEM_KEY, NOW)).toBe(false);
    expect(checkoutChargeAmountFromQuote(stale, ITEM_KEY, NOW)).toBeNull();
  });

  it("enables pay only with fresh ready quote", () => {
    expect(canUseCheckoutQuoteForPay(readyQuote(), ITEM_KEY, NOW)).toBe(true);
    expect(
      canEnablePay({ ...basePayOpts, onChainQuoteReady: true }),
    ).toBe(true);
  });
});