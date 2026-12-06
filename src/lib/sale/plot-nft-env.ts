import { BASE_SEPOLIA_CHAIN_ID } from "@/lib/wallet/base-sepolia";

export type PlotNftEnvConfig = {
  chainId: number;
  contract: `0x${string}`;
  usdc: `0x${string}`;
};

/** Optional client hints when `/api/sale/items` is temporarily unreachable (no USDC fallback). */
export type PlotNftEnvHints = {
  chainId: number;
  contract: `0x${string}` | "";
};

export function parsePlotNftChainId(raw: string | number | undefined): number | null {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n === 8453) return null;
  return n;
}

export function parsePlotNftAddress(raw: string | undefined): `0x${string}` | "" {
  const v = (raw ?? "").trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(v)) return "";
  return v as `0x${string}`;
}

/** Static `import.meta.env` reads only — required by client env guard. */
export function readPlotNftEnvHintsFromVite(): PlotNftEnvHints {
  const chainId = parsePlotNftChainId(import.meta.env.VITE_PLOT_NFT_CHAIN_ID as string | undefined);
  const contract = parsePlotNftAddress(import.meta.env.VITE_PLOT_NFT_CONTRACT_ADDRESS as string | undefined);
  return {
    chainId: chainId ?? BASE_SEPOLIA_CHAIN_ID,
    contract,
  };
}