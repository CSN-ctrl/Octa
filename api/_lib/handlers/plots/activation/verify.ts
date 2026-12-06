import type { ApiRequest, ApiResponse } from "../../../types";
import { readJsonBody, methodNotAllowed } from "../../../http";
import { requireBearerToken } from "../../../auth";
import { resolveSupabaseUser } from "../../../node-auth";
import { createServiceSupabaseClient } from "../../../supabase-admin";
import { verifyPlotActivateSiwe } from "../../../plot-siwe";
import { plotJsonError, plotUnauthorized } from "../../../plot-http";
import { isLandTokenId, typeOf } from "../../../sarakt-tribal-token-catalog";
import { readLandPlotOwnerOnChain, readPlotNftEnv } from "../../../plot-nft-config";
import { requireActivationEligible } from "../../../activation-eligibility";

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

  if (!readPlotNftEnv()) {
    plotJsonError(res, 503, "plot_nft_unconfigured", "PLOT_NFT_* environment is not configured");
    return;
  }

  const body = readJsonBody<{ plotId?: number | string; message?: string; signature?: string }>(req);
  const plotId =
    typeof body.plotId === "number" && Number.isInteger(body.plotId)
      ? body.plotId
      : typeof body.plotId === "string" && /^\d+$/.test(body.plotId.trim())
        ? Number.parseInt(body.plotId.trim(), 10)
        : null;
  const message = body.message?.trim();
  const signature = body.signature?.trim();

  if (
    plotId == null ||
    !Number.isInteger(plotId) ||
    !typeOf(plotId) ||
    !isLandTokenId(plotId) ||
    !message ||
    !signature
  ) {
    plotJsonError(res, 400, "invalid_input", "plotId (land), message, and signature are required");
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "plot_nft_unconfigured", (e as Error).message);
    return;
  }

  if (!(await requireActivationEligible(admin, auth.userId, res, "land_plot"))) {
    return;
  }

  const { data: challenge, error: chErr } = await admin
    .from("plot_activation_challenges")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("plot_id", plotId)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (chErr || !challenge) {
    plotJsonError(res, 400, "invalid_input", "No active challenge found");
    return;
  }

  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    plotJsonError(res, 410, "challenge_expired", "Challenge has expired");
    return;
  }

  const verified = await verifyPlotActivateSiwe(
    message,
    signature,
    {
      plotId,
      walletAddress: challenge.wallet_address,
      nonce: challenge.nonce,
      issuedAt: new Date(challenge.issued_at).toISOString(),
      expirationTime: new Date(challenge.expires_at).toISOString(),
      joinDomain: challenge.join_domain,
      chainId: challenge.chain_id,
    },
    new Date(),
  );

  if (!verified.ok) {
    if (verified.error === "challenge_expired") {
      plotJsonError(res, 410, "challenge_expired", verified.message);
      return;
    }
    plotJsonError(res, 400, "invalid_input", verified.message ?? verified.error);
    return;
  }

  const owner = await readLandPlotOwnerOnChain(plotId);
  if (!owner) {
    plotJsonError(res, 503, "plot_nft_unconfigured", "Unable to read on-chain owner");
    return;
  }

  if (owner !== verified.address) {
    plotJsonError(res, 409, "not_owner", "Wallet does not own this plot on-chain");
    return;
  }

  const { data: consumedUpdate, error: consumeErr } = await admin
    .from("plot_activation_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", challenge.id)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();

  if (consumeErr || !consumedUpdate) {
    plotJsonError(res, 409, "nonce_used", "Challenge was already used");
    return;
  }

  const { data: walletLink, error: linkLookupErr } = await admin
    .from("wallet_links")
    .select("wallet_address")
    .eq("user_id", auth.userId)
    .eq("wallet_address", verified.address)
    .maybeSingle();

  if (linkLookupErr) {
    plotJsonError(res, 500, "internal_error", linkLookupErr.message);
    return;
  }

  if (!walletLink) {
    plotJsonError(
      res,
      409,
      "wallet_not_linked",
      "Link this wallet via POST /api/wallet/verify before plot activation",
    );
    return;
  }

  const { data: priorActive } = await admin
    .from("plot_activations")
    .select("id")
    .eq("plot_id", plotId)
    .is("deactivated_at", null)
    .maybeSingle();

  if (priorActive) {
    await admin
      .from("plot_activations")
      .update({ deactivated_at: new Date().toISOString() })
      .eq("id", priorActive.id);
  }

  const activatedAt = new Date().toISOString();
  const { error: actErr } = await admin.from("plot_activations").upsert(
    {
      plot_id: plotId,
      user_id: auth.userId,
      wallet: verified.address,
      activated_at: activatedAt,
      deactivated_at: null,
    },
    { onConflict: "plot_id,user_id,wallet" },
  );

  if (actErr) {
    plotJsonError(res, 500, "internal_error", actErr.message);
    return;
  }

  res.status(200).json({
    activation: {
      plotId,
      wallet: verified.address,
      activatedAt,
    },
  });
}