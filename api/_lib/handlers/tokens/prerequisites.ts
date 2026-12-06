import type { ApiRequest, ApiResponse } from "../../types";
import { requireBearerToken } from "../../auth";
import { methodNotAllowed } from "../../http";
import { plotJsonError, plotUnauthorized } from "../../plot-http";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";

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

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "plot_nft_unconfigured", (e as Error).message);
    return;
  }

  const { data: walletRow } = await admin
    .from("wallet_links")
    .select("wallet_address")
    .eq("user_id", auth.userId)
    .order("verified_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const wallet = walletRow?.wallet_address;
  if (!wallet) {
    res.status(200).json({
      wallet_address: null,
      land_plots_held: 0,
      building_prerequisite_met: false,
      seat_prerequisite_met: false,
      building_requires_land_plots: 1,
      seat_requires_land_plots: 3,
    });
    return;
  }

  const { data, error } = await admin.rpc("get_sarakt_nft_prerequisites", { p_wallet: wallet });
  if (error) {
    plotJsonError(res, 500, "internal_error", error.message);
    return;
  }

  res.status(200).json(data);
}