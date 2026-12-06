import { describe, expect, it } from "vitest";
import { canEnablePay, isCheckoutConsentComplete } from "@/lib/sale/consent-gate";

describe("consent-gate", () => {
  it("requires all three consent checkboxes", () => {
    expect(
      isCheckoutConsentComplete({ waiverExpress: true, waiverAck: true, termsAccepted: true }),
    ).toBe(true);
    expect(
      isCheckoutConsentComplete({ waiverExpress: true, waiverAck: false, termsAccepted: true }),
    ).toBe(false);
  });

  it("keeps Pay disabled until consent is recorded on the server", () => {
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true, termsAccepted: true },
        consentId: null,
        selectedItemId: "felt-yurt",
        wrongNetwork: false,
        backingOk: true,
      }),
    ).toBe(false);
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true, termsAccepted: true },
        consentId: "c_123",
        selectedItemId: "felt-yurt",
        wrongNetwork: false,
        backingOk: true,
      }),
    ).toBe(true);
  });
});