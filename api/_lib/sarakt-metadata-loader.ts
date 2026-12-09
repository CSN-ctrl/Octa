import { createServiceSupabaseClient } from "./supabase-admin";
import { buildLandPermitState, buildTokenMetadata, type PlotRow } from "./sarakt-token-metadata";
import { isLandTokenId, typeOf } from "./sarakt-tribal-token-catalog";
import { metadataPublicBaseUrl } from "./metadata-public-base";

export async function loadTokenMetadataJson(tokenId: number) {
  const siteOrigin = metadataPublicBaseUrl() ?? undefined;
  if (!typeOf(tokenId)) return null;

  const admin = createServiceSupabaseClient();
  if (isLandTokenId(tokenId)) {
    const { data: plot } = await admin.from("plots").select("*").eq("id", tokenId).maybeSingle();
    if (!plot) return null;

    const { count } = await admin
      .from("plot_permit_applications")
      .select("id", { count: "exact", head: true })
      .eq("plot_id", tokenId)
      .eq("status", "approved")
      .eq("assigned_type", "residential");

    return buildTokenMetadata(tokenId, {
      plot: plot as PlotRow,
      permitState: buildLandPermitState((count ?? 0) > 0),
      siteOrigin,
    });
  }

  const { data: nftToken } = await admin
    .from("nft_tokens")
    .select("token_id, kind, subtype_key")
    .eq("token_id", tokenId)
    .maybeSingle();

  if (!nftToken) {
    return buildTokenMetadata(tokenId, {
      nftToken: { token_id: tokenId, kind: typeOf(tokenId)! },
      siteOrigin,
    });
  }

  return buildTokenMetadata(tokenId, { nftToken, siteOrigin });
}