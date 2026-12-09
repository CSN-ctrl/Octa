import { ethers } from "ethers";
import { ERC20_ABI } from "@/lib/contracts";
import { SARAKT_TRIBAL_STAGE721_ABI } from "@/contracts/abi/saraktTribalStage721";
import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import type { SaleCatalogItem } from "@/lib/sale/sale-types";
import { plotTypeFromSaleItem } from "@/lib/sale/plot-type";
import { decodeSaleContractRevert, isAlreadyMintedError } from "@/lib/sale/sale-errors";

export type PurchaseStep = "idle" | "approving" | "buying" | "success" | "error";

export async function quoteOnChainPrice(
  config: PlotNftEnvConfig,
  signer: ethers.Signer,
  item: SaleCatalogItem,
): Promise<bigint> {
  const contract = new ethers.Contract(config.contract, SARAKT_TRIBAL_STAGE721_ABI, signer);
  const plotType = plotTypeFromSaleItem(item);
  return contract.quoteUsdcPrice(plotType, item.subTypeId);
}

export async function readUsdcBalance(
  config: PlotNftEnvConfig,
  signer: ethers.Signer,
  owner: string,
): Promise<bigint> {
  const usdc = new ethers.Contract(config.usdc, ERC20_ABI, signer);
  return usdc.balanceOf(owner);
}

export async function ensureExactUsdcAllowance(
  config: PlotNftEnvConfig,
  signer: ethers.Signer,
  owner: string,
  spender: string,
  amount: bigint,
): Promise<string | null> {
  const usdc = new ethers.Contract(config.usdc, ERC20_ABI, signer);
  const current: bigint = await usdc.allowance(owner, spender);
  if (current >= amount) return null;
  const tx = await usdc.approve(spender, amount);
  await tx.wait();
  return tx.hash as string;
}

export async function buySaleItem(params: {
  config: PlotNftEnvConfig;
  signer: ethers.Signer;
  item: SaleCatalogItem;
  price: bigint;
  backingPlotIds: bigint[];
}): Promise<{ txHash: string; tokenId: bigint }> {
  const contract = new ethers.Contract(params.config.contract, SARAKT_TRIBAL_STAGE721_ABI, params.signer);
  if (params.item.suggestedTokenId == null) {
    throw new Error("No token id is available for this item. Refresh the catalog and try again.");
  }
  const tokenId = BigInt(params.item.suggestedTokenId);
  const tx = await contract.buyWithUSDC(tokenId, params.item.subTypeId, params.price, params.backingPlotIds);
  const receipt = await tx.wait();
  return { txHash: receipt.hash as string, tokenId };
}

export { isAlreadyMintedError, decodeSaleContractRevert };