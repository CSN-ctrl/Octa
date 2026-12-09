import { readPlotNftEnv } from "./plot-nft-config";
import { readTokenOwnerOnChain } from "./sarakt-tribal-contract";

export type OwnershipRead =
  | { ok: true; owner: string }
  | { ok: false; error: "plot_nft_unconfigured" | "ownership_check_unavailable" };

/** Live ownerOf only — never indexer/DB for activation grants. Fail closed on RPC errors. */
export async function readLiveTokenOwner(tokenId: number): Promise<OwnershipRead> {
  if (!readPlotNftEnv()) {
    return { ok: false, error: "plot_nft_unconfigured" };
  }
  try {
    const owner = await readTokenOwnerOnChain(tokenId);
    if (!owner) {
      return { ok: false, error: "ownership_check_unavailable" };
    }
    return { ok: true, owner: owner.toLowerCase() };
  } catch {
    return { ok: false, error: "ownership_check_unavailable" };
  }
}