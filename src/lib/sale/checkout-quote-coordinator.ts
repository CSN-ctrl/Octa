/**
 * Per-item quote request sequencing so late RPC responses cannot overwrite newer quotes.
 * Scoped by wallet address + item key.
 */
export class CheckoutQuoteRequestCoordinator {
  private walletKey = "";
  private itemSeq = new Map<string, number>();

  resetForWallet(walletAddress: string): void {
    const key = walletAddress.toLowerCase();
    if (key !== this.walletKey) {
      this.walletKey = key;
      this.itemSeq.clear();
    }
  }

  /** Returns monotonic sequence id for this item + wallet. */
  beginItemQuote(itemKey: string, walletAddress: string): number {
    const wallet = walletAddress.toLowerCase();
    this.resetForWallet(wallet);
    const next = (this.itemSeq.get(itemKey) ?? 0) + 1;
    this.itemSeq.set(itemKey, next);
    return next;
  }

  isLatestItemQuote(itemKey: string, walletAddress: string, requestSeq: number): boolean {
    const wallet = walletAddress.toLowerCase();
    if (wallet !== this.walletKey) return false;
    return this.itemSeq.get(itemKey) === requestSeq;
  }
}

export function shouldDeferQuoteRefreshWhilePayInFlight(payInFlight: boolean): boolean {
  return payInFlight;
}

/** When true, do not flip visible quote UI to loading (pay uses a snapshotted amount). */
export function shouldSuppressQuoteLoadingUi(payInFlight: boolean): boolean {
  return payInFlight;
}