import { describe, expect, it } from "vitest";
import { CHECKOUT_COPY } from "@/lib/sale/checkout-copy";
import {
  WAVE1_CHECKOUT_CONFIRMATION_RENDERED_IN_APP,
  assertNoUnfilledPurchaseTokens,
  fillWave1PurchaseLine,
} from "@/lib/sale/checkout-confirmation-fill";

describe("checkout-confirmation-fill", () => {
  it("is not rendered in Wave 1 checkout app", () => {
    expect(WAVE1_CHECKOUT_CONFIRMATION_RENDERED_IN_APP).toBe(false);
  });

  it("fills purchaseLine templates with no leftover tokens", () => {
    const fields = {
      itemName: "Felt Yurt collectible",
      priceFormatted: "37.8",
      walletAddress: "0x1234567890123456789012345678901234567890",
      purchasedAt: new Date("2026-12-06T17:00:00+02:00"),
    };
    for (const template of [
      CHECKOUT_COPY.confirmation.purchaseLine,
      CHECKOUT_COPY.confirmationEmail.purchaseLine,
    ]) {
      const filled = fillWave1PurchaseLine(template, fields);
      expect(() => assertNoUnfilledPurchaseTokens(filled)).not.toThrow();
      expect(filled).toContain("37.8 USDC on Base");
      expect(filled).toContain("Felt Yurt collectible");
      expect(filled).not.toContain("{price}");
      expect(filled).not.toContain("[item]");
      expect(filled).not.toContain("[wallet]");
      expect(filled).not.toContain("[date]");
    }
  });
});