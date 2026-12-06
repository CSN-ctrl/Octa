import type { ApiRequest, ApiResponse } from "../../types";
import { requireBearerToken } from "../../auth";
import { methodNotAllowed } from "../../http";
import { listTribalTokensForUser } from "../../list-user-tribal-tokens";
import { resolveSupabaseUser } from "../../node-auth";
import { plotJsonError, plotUnauthorized } from "../../plot-http";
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

  try {
    const items = await listTribalTokensForUser(admin, auth.userId);
    res.status(200).json({ items });
  } catch (e) {
    plotJsonError(res, 500, "internal_error", e instanceof Error ? e.message : "list failed");
  }
}