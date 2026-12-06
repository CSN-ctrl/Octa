import { readPlotNftEnv } from "./plot-nft-config";

export function parseEvmChainId(raw: unknown): string | null {
  if (typeof raw === "number" && Number.isInteger(raw) && raw > 0) {
    return String(raw);
  }
  if (typeof raw === "string") {
    const t = raw.trim();
    if (/^\d+$/.test(t)) return t;
  }
  return null;
}

/** Canonical chain id for Sarakt wallet SIWE (Base Sepolia when PLOT_NFT_CHAIN_ID is set). */
export function expectedWalletLinkChainId(): string | null {
  return readPlotNftEnv()?.chainId ?? process.env.PLOT_NFT_CHAIN_ID?.trim() ?? null;
}