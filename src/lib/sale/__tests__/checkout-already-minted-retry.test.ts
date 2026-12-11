import { describe, expect, it, vi } from "vitest";
import { buyAfterAlreadyMintedWithAllowance } from "@/lib/sale/checkout-already-minted-retry";
import type { SaleCatalogItem } from "@/lib/sale/sale-types";

const item: SaleCatalogItem = {
  key: "building.felt_yurt",
  type: "building",
  name: "Felt Yurt",
  subTypeId: 1,
  priceUsdc: "37800000",
  remaining: 1,
  waveOpen: true,
  suggestedTokenId: "42",
};

describe("checkout-already-minted-retry", () => {
  it("ensures allowance for the retry quote amount before buyWithUSDC", async () => {
    const firstCharge = 37_800_000n;
    const retryCharge = 38_000_000n;
    const ensureAllowanceForAmount = vi
      .fn()
      .mockResolvedValueOnce("0xapprove-retry");
    const buyItem = vi.fn().mockResolvedValue({ txHash: "0xbuy", tokenId: 42n });

    const result = await buyAfterAlreadyMintedWithAllowance({
      fetchReplacement: async () => ({ item, amount: retryCharge }),
      ensureAllowanceForAmount,
      buyItem,
    });

    expect(ensureAllowanceForAmount).toHaveBeenCalledTimes(1);
    expect(ensureAllowanceForAmount).toHaveBeenCalledWith(retryCharge);
    expect(buyItem).toHaveBeenCalledWith(item, retryCharge);
    expect(result.amount).toBe(retryCharge);
    expect(result.approveTxHash).toBe("0xapprove-retry");
    expect(firstCharge).not.toBe(retryCharge);
  });
});