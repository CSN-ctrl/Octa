import type { SaleCatalogItem } from "@/lib/sale/sale-types";

/**
 * AlreadyMinted recovery: re-quote replacement row, ensure USDC allowance for that amount, then buy.
 * Approve step is always run so approved and charged amounts match even when the retry price differs.
 */
export async function buyAfterAlreadyMintedWithAllowance(params: {
  fetchReplacement: () => Promise<{ item: SaleCatalogItem; amount: bigint } | null>;
  ensureAllowanceForAmount: (amount: bigint) => Promise<string | null>;
  buyItem: (item: SaleCatalogItem, amount: bigint) => Promise<{ txHash: string; tokenId: bigint }>;
}): Promise<{
  item: SaleCatalogItem;
  amount: bigint;
  approveTxHash: string | null;
  txHash: string;
  tokenId: bigint;
}> {
  const replacement = await params.fetchReplacement();
  if (!replacement) {
    throw new Error("No replacement catalog row is available after AlreadyMinted.");
  }
  const approveTxHash = await params.ensureAllowanceForAmount(replacement.amount);
  const bought = await params.buyItem(replacement.item, replacement.amount);
  return {
    item: replacement.item,
    amount: replacement.amount,
    approveTxHash,
    txHash: bought.txHash,
    tokenId: bought.tokenId,
  };
}