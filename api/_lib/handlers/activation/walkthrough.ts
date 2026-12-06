import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { maybeLazySyncPlotNftIndex } from "../../lazy-plot-nft-sync";
import { plotJsonError, plotUnauthorized } from "../../plot-http";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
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
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  const { error } = await admin.from("activation_walkthrough_completions").upsert(
    { user_id: auth.userId, completed_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );

  if (error) {
    plotJsonError(res, 500, "internal_error", error.message);
    return;
  }

  res.status(200).json({ completed: true });
}