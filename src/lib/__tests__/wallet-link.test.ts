import { describe, expect, it } from "vitest";
import {
  WALLET_LINK_CHALLENGE_PATH,
  WALLET_LINK_VERIFY_PATH,
  isWalletLinkNonceExpiredError,
  walletLinkErrorMessage,
} from "@/lib/wallet-link";
import { OnboardingApiError } from "@/lib/onboarding-api-request";

describe("wallet-link", () => {
  it("exports API paths shared with PR #30", () => {
    expect(WALLET_LINK_CHALLENGE_PATH).toBe("/api/wallet/challenge");
    expect(WALLET_LINK_VERIFY_PATH).toBe("/api/wallet/verify");
  });

  it("maps known wallet-link error codes", () => {
    expect(
      walletLinkErrorMessage(
        new OnboardingApiError("x", 400, { error: "invalid_signature" }),
      ),
    ).toMatch(/signature/i);
    expect(
      walletLinkErrorMessage(
        new OnboardingApiError("x", 409, { error: "address_linked_to_other_user" }),
      ),
    ).toMatch(/different Sarakt account/i);
    expect(
      walletLinkErrorMessage(
        new OnboardingApiError("x", 410, { error: "nonce_expired_or_used" }),
      ),
    ).toMatch(/fresh message/i);
  });

  it("detects nonce expiry for retry", () => {
    expect(
      isWalletLinkNonceExpiredError(
        new OnboardingApiError("x", 410, { error: "nonce_expired_or_used" }),
      ),
    ).toBe(true);
    expect(
      isWalletLinkNonceExpiredError(new OnboardingApiError("x", 400, { error: "invalid_signature" })),
    ).toBe(false);
  });
});