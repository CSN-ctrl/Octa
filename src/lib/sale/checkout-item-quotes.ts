import { isCheckoutQuoteFresh, type CheckoutUsdcQuote } from "@/lib/sale/checkout-usdc-quote";

export type ItemQuoteEntry =
  | { status: "loading" }
  | { status: "ready"; amount: bigint; quotedAtMs: number }
  | { status: "error"; message: string };

export type ItemQuotesMap = Record<string, ItemQuoteEntry | undefined>;

export function selectedQuoteFromMap(
  map: ItemQuotesMap,
  itemKey: string | null,
): CheckoutUsdcQuote {
  if (!itemKey) return { status: "idle" };
  const entry = map[itemKey];
  if (!entry) return { status: "idle" };
  if (entry.status === "loading") return { status: "loading", itemKey };
  if (entry.status === "error") {
    return { status: "error", itemKey, message: entry.message };
  }
  return {
    status: "ready",
    itemKey,
    amount: entry.amount,
    quotedAtMs: entry.quotedAtMs,
  };
}

export function itemQuoteNeedsRefresh(
  entry: ItemQuoteEntry | undefined,
  nowMs = Date.now(),
): boolean {
  if (!entry) return true;
  if (entry.status === "error") return true;
  if (entry.status === "loading") return false;
  return !isCheckoutQuoteFresh(entry.quotedAtMs, nowMs);
}

export type CatalogRowPriceDisplay = {
  priceUsdc6Formatted: string;
  showCatalogEstimateLabel: boolean;
  /** True while loading or when a ready quote is past max age (awaiting refresh). */
  showQuoteRefreshingLabel: boolean;
};

export function catalogRowPriceDisplay(opts: {
  catalogPriceUsdc: string;
  formatUsdc6: (raw: string | bigint) => string;
  itemQuote?: ItemQuoteEntry;
  nowMs?: number;
}): CatalogRowPriceDisplay {
  const nowMs = opts.nowMs ?? Date.now();
  if (opts.itemQuote?.status === "loading") {
    return {
      priceUsdc6Formatted: opts.formatUsdc6(opts.catalogPriceUsdc),
      showCatalogEstimateLabel: true,
      showQuoteRefreshingLabel: true,
    };
  }
  if (
    opts.itemQuote?.status === "ready" &&
    isCheckoutQuoteFresh(opts.itemQuote.quotedAtMs, nowMs)
  ) {
    return {
      priceUsdc6Formatted: opts.formatUsdc6(opts.itemQuote.amount),
      showCatalogEstimateLabel: false,
      showQuoteRefreshingLabel: false,
    };
  }
  const staleReady = opts.itemQuote?.status === "ready";
  return {
    priceUsdc6Formatted: opts.formatUsdc6(opts.catalogPriceUsdc),
    showCatalogEstimateLabel: true,
    showQuoteRefreshingLabel: staleReady,
  };
}