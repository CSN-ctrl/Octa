import { getNetworkByChainId } from "@/lib/networks";

/** ERC-721 plot titles on Base (default chainId 8453). Override with VITE_PLOT_NFT_CHAIN_ID. */
export function getPlotNftChainId(): number {
  const raw = import.meta.env.VITE_PLOT_NFT_CHAIN_ID as string | undefined;
  if (raw) {
    const parsed = Number.parseInt(String(raw).trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 8453;
}

export function getPlotNftNetworkLabel(chainId = getPlotNftChainId()): string {
  return getNetworkByChainId(chainId)?.name ?? `chain ${chainId}`;
}

/** On-chain type bases (server is authoritative; not used for client eligibility). */
export const PLOT_NFT_LAND_TYPE_BASE = 0;
export const PLOT_NFT_PERMIT_TYPE_BASE = 1_000_000;
export const PLOT_NFT_BUILDING_TYPE_BASE = 2_000_000;
export const PLOT_NFT_SEAT_TYPE_BASE = 3_000_000;