import type { SupabaseClient } from "@supabase/supabase-js";
import { readPlotNftEnv } from "./plot-nft-config";
import { readLiveTokenOwner } from "./token-ownership";
import type { SaraktTokenKind } from "./sarakt-tribal-token-catalog";
import { isLandTokenId, typeOf } from "./sarakt-tribal-token-catalog";

export async function findActivePlatformActivation(
  admin: SupabaseClient,
  chainId: string,
  contract: string,
  tokenId: number,
) {
  const { data } = await admin
    .from("platform_token_activations")
    .select("id, user_id, wallet, ended_at")
    .eq("chain_id", chainId)
    .eq("contract_address", contract.toLowerCase())
    .eq("token_id", tokenId)
    .is("ended_at", null)
    .maybeSingle();
  return data;
}

export async function findUserActiveLandPlotActivation(
  admin: SupabaseClient,
  userId: string,
  landPlotTokenId: number,
  chainId: string,
  contract: string,
) {
  const { data } = await admin
    .from("platform_token_activations")
    .select("id, token_id, wallet, ended_at")
    .eq("user_id", userId)
    .eq("chain_id", chainId)
    .eq("contract_address", contract.toLowerCase())
    .eq("token_id", landPlotTokenId)
    .eq("token_kind", "land_plot")
    .is("ended_at", null)
    .maybeSingle();
  if (!data) return null;
  const owner = await readLiveTokenOwner(landPlotTokenId);
  if (!owner.ok) return { error: owner.error as "ownership_check_unavailable" };
  return { activation: data, liveOwner: owner.owner };
}

export async function assertAttachedPlotActive(
  admin: SupabaseClient,
  userId: string,
  attachedPlotTokenId: number,
): Promise<
  | { ok: true; plotActivationId: string; wallet: string }
  | { ok: false; error: string; status: number; message?: string }
> {
  const env = readPlotNftEnv();
  if (!env) {
    return { ok: false, error: "plot_nft_unconfigured", status: 503 };
  }
  if (!isLandTokenId(attachedPlotTokenId)) {
    return { ok: false, error: "invalid_input", status: 400, message: "plotId must be a land plot token id" };
  }
  const land = await findUserActiveLandPlotActivation(
    admin,
    userId,
    attachedPlotTokenId,
    env.chainId,
    env.contractAddress,
  );
  if (!land) {
    return { ok: false, error: "plot_not_activated", status: 409, message: "Land plot is not actively activated for your account" };
  }
  if ("error" in land) {
    return { ok: false, error: land.error, status: 503, message: "Unable to verify plot ownership on-chain" };
  }
  if (land.liveOwner !== land.activation.wallet?.toLowerCase()) {
    return { ok: false, error: "plot_not_activated", status: 409, message: "Plot activation is stale; ownership no longer matches" };
  }
  return { ok: true, plotActivationId: land.activation.id as string, wallet: land.activation.wallet as string };
}

export function tokenKindNeedsPlotAttachment(kind: SaraktTokenKind): boolean {
  return kind === "building" || kind === "permit_charter";
}