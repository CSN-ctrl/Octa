import type { ItemQuoteEntry } from "@/lib/sale/checkout-item-quotes";

/**
 * Per-item quote request sequencing so late RPC responses cannot overwrite newer quotes.
 * `walletSessionGeneration` increments on every wallet switch and never resets, so
 * A → B → A rejects quotes from an earlier visit to A.
 */
export type QuoteRequestToken = {
  wallet: string;
  walletSessionGeneration: number;
  itemKey: string;
  requestSeq: number;
};

export class CheckoutQuoteRequestCoordinator {
  private activeWallet = "";
  /** Monotonic across wallet switches; never decremented or cleared. */
  private walletSessionGeneration = 0;
  private itemSeq = new Map<string, number>();

  beginItemQuote(itemKey: string, walletAddress: string): QuoteRequestToken {
    const wallet = walletAddress.toLowerCase();
    if (wallet !== this.activeWallet) {
      this.activeWallet = wallet;
      this.walletSessionGeneration += 1;
      this.itemSeq.clear();
    }
    const requestSeq = (this.itemSeq.get(itemKey) ?? 0) + 1;
    this.itemSeq.set(itemKey, requestSeq);
    return {
      wallet,
      walletSessionGeneration: this.walletSessionGeneration,
      itemKey,
      requestSeq,
    };
  }

  isLatestItemQuote(token: QuoteRequestToken): boolean {
    if (token.wallet !== this.activeWallet) return false;
    if (token.walletSessionGeneration !== this.walletSessionGeneration) return false;
    return this.itemSeq.get(token.itemKey) === token.requestSeq;
  }
}

export function applyItemQuoteEntryIfLatest(
  coordinator: CheckoutQuoteRequestCoordinator,
  token: QuoteRequestToken,
  entry: ItemQuoteEntry,
  apply: (itemKey: string, entry: ItemQuoteEntry) => void,
): boolean {
  if (!coordinator.isLatestItemQuote(token)) return false;
  apply(token.itemKey, entry);
  return true;
}

export function shouldDeferQuoteRefreshWhilePayInFlight(payInFlight: boolean): boolean {
  return payInFlight;
}

/** When true, do not flip visible quote UI to loading (pay uses a snapshotted amount). */
export function shouldSuppressQuoteLoadingUi(payInFlight: boolean): boolean {
  return payInFlight;
}