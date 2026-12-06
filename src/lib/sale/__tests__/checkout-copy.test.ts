import { describe, expect, it } from "vitest";
import {
  CHECKOUT_BENEFIT_NOTE,
  CHECKOUT_COPY,
  CHECKOUT_TRANSFER_LINE,
  TERMS_VERSION,
} from "@/lib/sale/checkout-copy";
import { ELIGIBILITY_TASKS } from "@/lib/sale/eligibility-copy";

describe("checkout-copy", () => {
  it("exports docs bundle keys", () => {
    expect(TERMS_VERSION).toBe("wave1-terms-draft-2026-12-06b");
    expect(CHECKOUT_COPY.benefitNote).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(CHECKOUT_COPY.transferLine).toBe(CHECKOUT_TRANSFER_LINE);
    expect(CHECKOUT_COPY.preContract.benefitBody).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(CHECKOUT_COPY.confirmation.benefitLine).toBe(CHECKOUT_BENEFIT_NOTE);
    expect(Object.keys(ELIGIBILITY_TASKS)).toHaveLength(5);
  });
});