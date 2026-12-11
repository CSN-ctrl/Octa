import { CHECKOUT_SELLER_LINE } from "@/lib/sale/checkout-copy";

export const PLACEHOLDER_SELLER_BYPASS_CHAIN_IDS = [84532, 43113] as const;

export function sellerLineHasPlaceholders(line: string = CHECKOUT_SELLER_LINE): boolean {
  return line.includes("[Seller");
}

/** Static env read — client bundle env guard. */
export function isPlaceholderSellerBypassEnvEnabled(): boolean {
  return String(import.meta.env.VITE_SALE_ALLOW_PLACEHOLDER_SELLER || "").toLowerCase() === "true";
}

export function isTestnetChainForSellerBypass(chainId: number | null | undefined): boolean {
  if (chainId == null) return false;
  return (PLACEHOLDER_SELLER_BYPASS_CHAIN_IDS as readonly number[]).includes(chainId);
}

/**
 * Pay allowed when seller line is final, or on testnet with explicit QA env flag.
 */
export function isSellerReadyForCheckout(
  chainId: number | null | undefined,
  line: string = CHECKOUT_SELLER_LINE,
): boolean {
  if (!sellerLineHasPlaceholders(line)) return true;
  return isPlaceholderSellerBypassEnvEnabled() && isTestnetChainForSellerBypass(chainId);
}

export function isCheckoutNotYetOnSale(
  chainId: number | null | undefined,
  line: string = CHECKOUT_SELLER_LINE,
): boolean {
  return sellerLineHasPlaceholders(line) && !isSellerReadyForCheckout(chainId, line);
}