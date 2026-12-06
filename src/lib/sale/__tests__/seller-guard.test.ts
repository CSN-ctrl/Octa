import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isCheckoutNotYetOnSale,
  isPlaceholderSellerBypassEnvEnabled,
  isSellerReadyForCheckout,
  sellerLineHasPlaceholders,
} from "@/lib/sale/seller-guard";

describe("seller-guard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("detects docs placeholders in seller line", () => {
    expect(sellerLineHasPlaceholders("Seller: Georgi [Seller full legal name]")).toBe(true);
    expect(sellerLineHasPlaceholders("Seller: Jane Doe")).toBe(false);
  });

  it("blocks pay with Not yet on sale until placeholders are gone", () => {
    vi.stubEnv("VITE_SALE_ALLOW_PLACEHOLDER_SELLER", "");
    expect(isSellerReadyForCheckout(84532, "Seller: [Seller email]")).toBe(false);
    expect(isCheckoutNotYetOnSale(84532, "Seller: [Seller email]")).toBe(true);
  });

  it("allows bypass only on testnet chains when env flag is true", () => {
    vi.stubEnv("VITE_SALE_ALLOW_PLACEHOLDER_SELLER", "true");
    expect(isPlaceholderSellerBypassEnvEnabled()).toBe(true);
    expect(isSellerReadyForCheckout(84532, "Seller: [Seller email]")).toBe(true);
    expect(isSellerReadyForCheckout(1, "Seller: [Seller email]")).toBe(false);
    expect(isCheckoutNotYetOnSale(84532, "Seller: [Seller email]")).toBe(false);
  });
});