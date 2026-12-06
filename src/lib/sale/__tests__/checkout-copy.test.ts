import { describe, expect, it } from "vitest";
import {
  CHECKOUT_BENEFIT_NOTE,
  CHECKOUT_COPY,
  CHECKOUT_TRANSFER_LINE,
  TERMS_VERSION,
  collectCopyStringsWithPrice,
  fillPriceTemplate,
  payButtonLabel,
} from "@/lib/sale/checkout-copy";
import { ELIGIBILITY_TASKS } from "@/lib/sale/eligibility-copy";

const SAMPLE_PRICE = "108";

describe("checkout-copy", () => {
  it("exports docs bundle keys", () => {
    expect(TERMS_VERSION).toBe("wave1-terms-draft-2026-12-06b");
    expect(CHECKOUT_COPY.benefitNote).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(CHECKOUT_COPY.transferLine).toBe(CHECKOUT_TRANSFER_LINE);
    expect(CHECKOUT_COPY.preContract.benefitBody).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(CHECKOUT_COPY.confirmation.benefitLine).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(Object.keys(ELIGIBILITY_TASKS)).toHaveLength(5);
  });

  it("interpolates every {price} template and leaves no [price]", () => {
    const templates = collectCopyStringsWithPrice(CHECKOUT_COPY);
    expect(templates.length).toBeGreaterThan(0);
    for (const template of templates) {
      const filled = fillPriceTemplate(template, SAMPLE_PRICE);
      expect(filled).not.toContain("{price}");
      expect(filled).not.toContain("[price]");
      expect(filled).toContain(SAMPLE_PRICE);
    }

    for (const enabled of [true, false]) {
      const label = payButtonLabel(SAMPLE_PRICE, enabled);
      expect(label).not.toContain("{price}");
      expect(label).not.toContain("[price]");
      expect(label).toBe(`Pay ${SAMPLE_PRICE} USDC`);
    }
  });
});