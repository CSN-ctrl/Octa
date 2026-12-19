import type { ApiRequest, ApiResponse } from "../../types";
import { requireBearerToken } from "../../auth";
import { methodNotAllowed } from "../../http";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { plotJsonError, plotUnauthorized } from "../../plot-http";
import { reconcileLandActivationOwnership } from "../../activation-ownership-reconcile";
import { maybeLazySyncPlotNftIndex } from "../../lazy-plot-nft-sync";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  const token = requireBearerToken(req);
  if (!token) {
    plotUnauthorized(res);
    return;
  }

  const auth = await resolveSupabaseUser(req);
  if (!auth) {
    plotUnauthorized(res);
    return;
  }

  await maybeLazySyncPlotNftIndex();

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "plot_nft_unconfigured", (e as Error).message);
    return;
  }

  const { data: landRows, error: landErr } = await admin
    .from("plot_activations")
    .select("plot_id, wallet, activated_at")
    .eq("user_id", auth.userId)
    .is("deactivated_at", null)
    .order("activated_at", { ascending: false });

  if (landErr) {
    plotJsonError(res, 500, "internal_error", landErr.message);
    return;
  }

  const activations: {
    plotId: number;
    tokenId: number;
    wallet: string;
    activatedAt: string;
    ownershipVerified: boolean;
  }[] = [];

  for (const row of landRows ?? []) {
    const tokenId = row.plot_id as number;
    const reconcile = await reconcileLandActivationOwnership(
      admin,
      tokenId,
      row.wallet as string,
    );

    if (reconcile.status === "ownership_check_unavailable") {
      plotJsonError(res, 503, "ownership_check_unavailable", "Unable to verify plot ownership on-chain");
      return;
    }

    if (reconcile.status === "deactivated_mismatch") {
      continue;
    }

    activations.push({
      plotId: tokenId,
      tokenId,
      wallet: row.wallet as string,
      activatedAt: row.activated_at as string,
      ownershipVerified: true,
    });
  }

  res.status(200).json({ activations });
}