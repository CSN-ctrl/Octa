import { getNetworkByChainId } from "@/lib/networks";
import { parsePlotNftChainId } from "@/lib/plot-nft-env";

export type PlotNftChainConfig =
  | { configured: false }
  | { configured: true; chainId: number };

/** Static env read — no runtime default; preview builds inject 84532 via Vite when unset. */
export function getPlotNftChainConfig(): PlotNftChainConfig {
  const chainId = parsePlotNftChainId(import.meta.env.VITE_PLOT_NFT_CHAIN_ID as string | undefined);
  if (chainId === null) {
    return { configured: false };
  }
  return { configured: true, chainId };
}

/** @deprecated Use getPlotNftChainConfig — returns 0 when unset (do not use for network switch). */
export function getPlotNftChainId(): number {
  const cfg = getPlotNftChainConfig();
  return cfg.configured ? cfg.chainId : 0;
}

export function getPlotNftNetworkLabel(chainId: number): string {
  return getNetworkByChainId(chainId)?.name ?? `chain ${chainId}`;
}

/** On-chain type bases (server is authoritative). */
export const PLOT_NFT_LAND_TYPE_BASE = 0;
export const PLOT_NFT_PERMIT_TYPE_BASE = 1_000_000;
export const PLOT_NFT_BUILDING_TYPE_BASE = 2_000_000;
export const PLOT_NFT_SEAT_TYPE_BASE = 3_000_000;