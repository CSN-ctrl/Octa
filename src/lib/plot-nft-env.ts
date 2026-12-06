/**
 * Shared plot NFT client env parsing (aligned with checkout PR #31 `plot-nft-env`).
 * Never default a chain in runtime reads — preview/test defaults are injected at Vite build time only.
 */

export const BASE_MAINNET_CHAIN_ID = 8453;
export const BASE_SEPOLIA_CHAIN_ID = 84532;

export type PlotNftEnvHints = {
  /** `null` when unset or disallowed (e.g. Base mainnet 8453). Never default to a chain at runtime. */
  chainId: number | null;
};

/** Reject Base mainnet for Wave 1 activation/checkout (testnet-only for now). */
export function parsePlotNftChainId(raw: string | number | undefined): number | null {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n === BASE_MAINNET_CHAIN_ID) return null;
  return n;
}

/**
 * Vite `define` injection: default Base Sepolia on preview / non-production builds when env is unset.
 * Production stays unconfigured unless `VITE_PLOT_NFT_CHAIN_ID` is set explicitly.
 */
export function resolveVitePlotNftChainIdForDefine(options: {
  rawEnv?: string;
  vercelEnv?: string;
  mode: string;
}): string | undefined {
  const trimmed = options.rawEnv?.trim() ?? "";
  if (trimmed) return trimmed;
  if (options.vercelEnv === "preview" || options.mode !== "production") {
    return String(BASE_SEPOLIA_CHAIN_ID);
  }
  return undefined;
}

export function readPlotNftChainIdFromViteEnv(): number | null {
  return parsePlotNftChainId(import.meta.env.VITE_PLOT_NFT_CHAIN_ID as string | undefined);
}