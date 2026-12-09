import { createHash } from "node:crypto";
import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed, readJsonBody } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { maybeLazySyncPlotNftIndex } from "../../lazy-plot-nft-sync";
import { plotJsonError, plotUnauthorized } from "../../plot-http";
import { fetchCurrentActivationTermsVersion } from "../../terms-version";

function clientIpHash(req: ApiRequest): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  const raw =
    (typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : undefined) ||
    (typeof req.headers["x-real-ip"] === "string" ? req.headers["x-real-ip"].trim() : undefined);
  if (!raw) return null;
  return createHash("sha256").update(raw).digest("hex");
}

export async function handler(req: ApiRequest, res: ApiResponse) {
  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  if (req.method === "GET") {
    const currentVersion = await fetchCurrentActivationTermsVersion(admin);
    if (!currentVersion) {
      plotJsonError(res, 503, "terms_unconfigured", "Activation terms version not configured");
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=60");
    res.status(200).json({ termsVersion: currentVersion });
    return;
  }

  if (req.method !== "POST") {
    methodNotAllowed(res, ["GET", "POST"]);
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

  const body = readJsonBody<{ termsVersion?: string }>(req);
  const termsVersion = body.termsVersion?.trim();
  if (!termsVersion) {
    plotJsonError(res, 400, "invalid_input", "termsVersion is required");
    return;
  }

  const currentVersion = await fetchCurrentActivationTermsVersion(admin);
  if (!currentVersion) {
    plotJsonError(res, 503, "terms_unconfigured", "Activation terms version not configured");
    return;
  }

  if (termsVersion !== currentVersion) {
    plotJsonError(
      res,
      409,
      "terms_version_mismatch",
      "termsVersion is not the current activation terms",
      { currentTermsVersion: currentVersion },
    );
    return;
  }

  const { error } = await admin.from("activation_terms_acceptances").upsert(
    {
      user_id: auth.userId,
      terms_version: termsVersion,
      ip_hash: clientIpHash(req),
    },
    { onConflict: "user_id,terms_version" },
  );

  if (error) {
    plotJsonError(res, 500, "internal_error", error.message);
    return;
  }

  res.status(200).json({ accepted: true, termsVersion });
}