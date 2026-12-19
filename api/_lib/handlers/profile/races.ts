import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { fetchProfileRaces, mapRacesForApi } from "../../profile-registry";
import { plotJsonError } from "../../plot-http";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  const rows = await fetchProfileRaces(admin);
  if (rows.length === 0) {
    plotJsonError(res, 503, "profile_registry_unconfigured", "Profile races are not seeded");
    return;
  }

  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({ races: mapRacesForApi(rows) });
}