import type { ApiRequest, ApiResponse } from "../../types";
import { requireBearerToken } from "../../auth";
import { methodNotAllowed } from "../../http";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { plotJsonError, plotUnauthorized } from "../../plot-http";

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

  const { data, error } = await admin
    .from("plot_activations")
    .select("plot_id, wallet, activated_at")
    .eq("user_id", auth.userId)
    .is("deactivated_at", null)
    .order("activated_at", { ascending: false });

  if (error) {
    plotJsonError(res, 500, "internal_error", error.message);
    return;
  }

  res.status(200).json({
    activations: (data ?? []).map((row) => ({
      plotId: row.plot_id,
      wallet: row.wallet,
      activatedAt: row.activated_at,
    })),
  });
}