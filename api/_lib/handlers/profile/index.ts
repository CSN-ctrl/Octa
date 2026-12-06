import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed, readJsonBody } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { loadProfileCatalog, validateProfilePutSelection } from "../../profile-registry";
import { plotJsonError, plotUnauthorized } from "../../plot-http";

function profileJson(row: { display_name: string; race: string; avatar_id: string }) {
  return {
    displayName: row.display_name,
    race: row.race,
    avatar: row.avatar_id,
  };
}

export async function handler(req: ApiRequest, res: ApiResponse) {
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
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  if (req.method === "GET") {
    const { data, error } = await admin
      .from("user_game_profiles")
      .select("display_name, race, avatar_id")
      .eq("user_id", auth.userId)
      .maybeSingle();

    if (error) {
      plotJsonError(res, 500, "internal_error", error.message);
      return;
    }

    if (!data) {
      res.status(200).json({ displayName: null, race: null, avatar: null });
      return;
    }

    res.status(200).json(profileJson(data));
    return;
  }

  if (req.method !== "PUT") {
    methodNotAllowed(res, ["GET", "PUT"]);
    return;
  }

  const body = readJsonBody<{ displayName?: string; race?: string; avatar?: string }>(req);
  const displayName = body.displayName?.trim() ?? "";
  const race = body.race?.trim() ?? "";
  const avatar = body.avatar?.trim() ?? "";

  if (!displayName) {
    plotJsonError(res, 400, "invalid_input", "displayName is required");
    return;
  }

  const catalog = await loadProfileCatalog(admin);
  if (catalog.races.length === 0 || catalog.avatars.length === 0) {
    plotJsonError(res, 503, "profile_registry_unconfigured", "Profile registry is not seeded");
    return;
  }

  const selection = validateProfilePutSelection(catalog.races, catalog.avatars, race, avatar);
  if (!selection.ok) {
    plotJsonError(res, 400, selection.error, selection.message);
    return;
  }

  const { data, error } = await admin
    .from("user_game_profiles")
    .upsert(
      {
        user_id: auth.userId,
        display_name: displayName,
        race,
        avatar_id: avatar,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select("display_name, race, avatar_id")
    .single();

  if (error || !data) {
    plotJsonError(res, 500, "internal_error", error?.message ?? "Upsert failed");
    return;
  }

  res.status(200).json(profileJson(data));
}