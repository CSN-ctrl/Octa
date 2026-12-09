import type { SupabaseClient } from "@supabase/supabase-js";
import { readPlotNftEnv } from "./plot-nft-config";
import { readLiveTokenOwner } from "./token-ownership";

export type OwnershipReconcileResult =
  | { status: "verified" }
  | { status: "ownership_check_unavailable" }
  | { status: "deactivated_mismatch" };

/** Live ownerOf must match activation wallet; otherwise end activations for that token. */
export async function reconcileLandActivationOwnership(
  admin: SupabaseClient,
  tokenId: number,
  activationWallet: string,
): Promise<OwnershipReconcileResult> {
  const ownerRead = await readLiveTokenOwner(tokenId);
  if (!ownerRead.ok) {
    return { status: "ownership_check_unavailable" };
  }

  const wallet = activationWallet.toLowerCase();
  if (ownerRead.owner === wallet) {
    return { status: "verified" };
  }

  const env = readPlotNftEnv();
  if (env) {
    await admin.rpc("end_platform_activations_for_token_transfer", {
      p_chain_id: env.chainId,
      p_contract: env.contractAddress,
      p_token_id: tokenId,
      p_reason: "ownership_mismatch",
    });
  } else {
    const now = new Date().toISOString();
    await admin
      .from("plot_activations")
      .update({ deactivated_at: now })
      .eq("plot_id", tokenId)
      .eq("wallet", wallet)
      .is("deactivated_at", null);
  }

  return { status: "deactivated_mismatch" };
}