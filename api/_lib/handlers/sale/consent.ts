import { createHash } from "node:crypto";
import { getAddress } from "ethers";
import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed, readJsonBody } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { plotJsonError, plotUnauthorized } from "../../plot-http";
import { fetchCurrentSaleTermsVersion } from "../../terms-version";

function clientIpHash(req: ApiRequest): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  const raw =
    (typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : undefined) ||
    (typeof req.headers["x-real-ip"] === "string" ? req.headers["x-real-ip"].trim() : undefined);
  if (!raw) return null;
  return createHash("sha256").update(raw).digest("hex");
}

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

  const body = readJsonBody<{
    address?: string;
    termsVersion?: string;
    waiverAccepted?: boolean;
  }>(req);

  const termsVersion = body.termsVersion?.trim();
  if (!termsVersion) {
    plotJsonError(res, 400, "invalid_input", "termsVersion is required");
    return;
  }

  if (body.waiverAccepted !== true) {
    plotJsonError(res, 400, "invalid_input", "waiverAccepted must be true");
    return;
  }

  const rawAddress = body.address?.trim();
  if (!rawAddress) {
    plotJsonError(res, 400, "invalid_input", "address is required");
    return;
  }

  let wallet: string;
  try {
    wallet = getAddress(rawAddress).toLowerCase();
  } catch {
    plotJsonError(res, 400, "invalid_input", "address is invalid");
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "plot_nft_unconfigured", (e as Error).message);
    return;
  }

  const { data: link, error: linkErr } = await admin
    .from("wallet_links")
    .select("wallet_address")
    .eq("user_id", auth.userId)
    .eq("wallet_address", wallet)
    .maybeSingle();

  if (linkErr) {
    plotJsonError(res, 500, "internal_error", linkErr.message);
    return;
  }

  if (!link) {
    plotJsonError(res, 409, "address_not_linked", "Wallet is not verified for this account");
    return;
  }

  const currentSaleTerms = await fetchCurrentSaleTermsVersion(admin);
  if (!currentSaleTerms) {
    plotJsonError(res, 503, "terms_unconfigured", "Sale terms version not configured");
    return;
  }

  if (termsVersion !== currentSaleTerms) {
    plotJsonError(
      res,
      409,
      "terms_version_mismatch",
      "termsVersion is not the current checkout terms",
      { currentTermsVersion: currentSaleTerms },
    );
    return;
  }

  const ipHash = clientIpHash(req);
  const { data: inserted, error: insErr } = await admin
    .from("sale_consents")
    .insert({
      user_id: auth.userId,
      wallet_address: wallet,
      terms_version: termsVersion,
      ip_hash: ipHash,
    })
    .select("id")
    .single();

  if (insErr || !inserted) {
    plotJsonError(res, 500, "internal_error", insErr?.message ?? "Insert failed");
    return;
  }

  res.status(200).json({ consentId: inserted.id });
}