import { describe, expect, it } from "vitest";
import { canEnablePay, isCheckoutConsentComplete } from "@/lib/sale/consent-gate";

describe("consent-gate", () => {
  it("requires both Art. 16(m) waiver boxes", () => {
    expect(isCheckoutConsentComplete({ waiverExpress: true, waiverAck: true })).toBe(true);
    expect(isCheckoutConsentComplete({ waiverExpress: true, waiverAck: false })).toBe(false);
  });

  it("keeps Pay disabled until consent is recorded and seller is ready", () => {
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true },
        consentId: null,
        selectedItemId: "felt_yurt",
        wrongNetwork: false,
        backingOk: true,
        sellerReady: true,
        buyerCountrySet: true,
      }),
    ).toBe(false);
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true },
        consentId: "c_123",
        selectedItemId: "felt_yurt",
        wrongNetwork: false,
        backingOk: true,
        sellerReady: false,
        buyerCountrySet: true,
      }),
    ).toBe(false);
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true },
        consentId: "c_123",
        selectedItemId: "felt_yurt",
        wrongNetwork: false,
        backingOk: true,
        sellerReady: true,
        buyerCountrySet: true,
      }),
    ).toBe(true);
  });

  it("blocks pay when wallet is not linked", () => {
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true },
        consentId: "c_123",
        selectedItemId: "felt_yurt",
        wrongNetwork: false,
        backingOk: true,
        sellerReady: true,
        buyerCountrySet: true,
        walletLinked: false,
      }),
    ).toBe(false);
  });

  it("blocks pay when wallet verification API is unavailable", () => {
    expect(
      canEnablePay({
        consentChecks: { waiverExpress: true, waiverAck: true },
        consentId: "c_123",
        selectedItemId: "felt_yurt",
        wrongNetwork: false,
        backingOk: true,
        sellerReady: true,
        buyerCountrySet: true,
        walletVerificationAvailable: false,
      }),
    ).toBe(false);
  });
});