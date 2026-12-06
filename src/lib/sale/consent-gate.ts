export type CheckoutConsentChecks = {
  waiverExpress: boolean;
  waiverAck: boolean;
  termsAccepted: boolean;
};

export function isCheckoutConsentComplete(checks: CheckoutConsentChecks): boolean {
  return checks.waiverExpress && checks.waiverAck && checks.termsAccepted;
}

export function canEnablePay(opts: {
  consentChecks: CheckoutConsentChecks;
  consentId: string | null;
  selectedItemId: string | null;
  wrongNetwork: boolean;
  backingOk: boolean;
}): boolean {
  if (opts.wrongNetwork || !opts.selectedItemId || !opts.backingOk) return false;
  if (!isCheckoutConsentComplete(opts.consentChecks)) return false;
  return Boolean(opts.consentId);
}