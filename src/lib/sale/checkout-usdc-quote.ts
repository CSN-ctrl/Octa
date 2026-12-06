import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import type { SaleCatalogItem } from "@/lib/sale/sale-types";
import { quoteOnChainPrice } from "@/lib/sale/checkout-purchase";

export const CHECKOUT_QUOTE_MAX_AGE_MS = 60_000;

export type CheckoutUsdcQuote =
  | { status: "idle" }
  | { status: "loading"; itemKey: string }
  | { status: "ready"; itemKey: string; amount: bigint; quotedAtMs: number }
  | { status: "error"; itemKey: string; message: string };

export function formatUsdc6(raw: string | bigint): string {
  const v = typeof raw === "string" ? BigInt(raw) : raw;
  const whole = v / 1_000_000n;
  const frac = v % 1_000_000n;
  const fracStr = frac.toString().padStart(6, "0").replace(/0+$/, "");
  return fracStr ? `${whole}.${fracStr}` : `${whole}`;
}

export function isCheckoutQuoteFresh(quotedAtMs: number, nowMs = Date.now()): boolean {
  return nowMs - quotedAtMs < CHECKOUT_QUOTE_MAX_AGE_MS;
}

/** True when Pay may use this quote (matches item, ready, fresh). */
export function canUseCheckoutQuoteForPay(
  quote: CheckoutUsdcQuote,
  itemKey: string | null,
  nowMs = Date.now(),
): quote is Extract<CheckoutUsdcQuote, { status: "ready" }> {
  if (!itemKey || quote.status !== "ready") return false;
  if (quote.itemKey !== itemKey) return false;
  return isCheckoutQuoteFresh(quote.quotedAtMs, nowMs);
}

export function checkoutQuoteBlockedPayReason(opts: {
  walletReadyForQuote: boolean;
  quote: CheckoutUsdcQuote;
  itemKey: string | null;
  nowMs?: number;
}): string | null {
  if (!opts.walletReadyForQuote || !opts.itemKey) return null;
  const nowMs = opts.nowMs ?? Date.now();
  if (opts.quote.status === "idle" || opts.quote.status === "loading") {
    return "Waiting for on-chain USDC price. Pay stays disabled until the quote succeeds.";
  }
  if (opts.quote.status === "error") {
    return opts.quote.message;
  }
  if (opts.quote.itemKey !== opts.itemKey) {
    return "Waiting for on-chain USDC price. Pay stays disabled until the quote succeeds.";
  }
  if (!isCheckoutQuoteFresh(opts.quote.quotedAtMs, nowMs)) {
    return "On-chain price expired. Refreshing quote before you can pay.";
  }
  return null;
}

export async function fetchCheckoutUsdcQuote(
  config: PlotNftEnvConfig,
  signer: { provider?: unknown },
  item: SaleCatalogItem,
): Promise<bigint> {
  return quoteOnChainPrice(config, signer as Parameters<typeof quoteOnChainPrice>[1], item);
}

/** Single amount used for display label, ERC-20 approve, and buyWithUSDC (tests + runtime guard). */
export function checkoutChargeAmountFromQuote(
  quote: CheckoutUsdcQuote,
  itemKey: string | null,
  nowMs = Date.now(),
): bigint | null {
  if (!canUseCheckoutQuoteForPay(quote, itemKey, nowMs)) return null;
  return quote.amount;
}