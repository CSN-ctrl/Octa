export type CheckoutConsentChecks = {
  waiverExpress: boolean;
  waiverAck: boolean;
};

export function isCheckoutConsentComplete(checks: CheckoutConsentChecks): boolean {
  return checks.waiverExpress && checks.waiverAck;
}

export function canEnablePay(opts: {
  consentChecks: CheckoutConsentChecks;
  consentId: string | null;
  selectedItemId: string | null;
  wrongNetwork: boolean;
  backingOk: boolean;
  sellerReady?: boolean;
  buyerCountrySet?: boolean;
  /** When false, wallet link API is missing — consent cannot be recorded. */
  walletVerificationAvailable?: boolean;
  /** Connected wallet must be linked before consent / pay. */
  walletLinked?: boolean;
  /** Fresh on-chain USDC quote required before Pay (no catalog fallback). */
  onChainQuoteReady?: boolean;
}): boolean {
  if (opts.walletVerificationAvailable === false) return false;
  if (opts.walletLinked === false) return false;
  if (opts.onChainQuoteReady === false) return false;
  if (opts.sellerReady === false) return false;
  if (opts.buyerCountrySet === false) return false;
  if (opts.wrongNetwork || !opts.selectedItemId || !opts.backingOk) return false;
  if (!isCheckoutConsentComplete(opts.consentChecks)) return false;
  return Boolean(opts.consentId);
}