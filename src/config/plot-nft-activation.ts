import { getNetworkByChainId } from "@/lib/networks";

/** Static env read — no default chain when unset (fail closed). */
const PLOT_NFT_CHAIN_ID_RAW = import.meta.env.VITE_PLOT_NFT_CHAIN_ID as string | undefined;

export type PlotNftChainConfig =
  | { configured: false }
  | { configured: true; chainId: number };

export function getPlotNftChainConfig(): PlotNftChainConfig {
  const raw = PLOT_NFT_CHAIN_ID_RAW;
  if (raw === undefined || String(raw).trim() === "") {
    return { configured: false };
  }
  const parsed = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { configured: false };
  }
  return { configured: true, chainId: parsed };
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