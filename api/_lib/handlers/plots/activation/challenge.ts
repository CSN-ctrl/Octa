import type { ApiRequest, ApiResponse } from "../../../types";
import { readJsonBody, methodNotAllowed } from "../../../http";
import { requireBearerToken } from "../../../auth";
import { resolveSupabaseUser } from "../../../node-auth";
import { createServiceSupabaseClient } from "../../../supabase-admin";
import { resolveJoinBindingFromRequest } from "../../../node-join-host";
import { challengeExpiryIso, generateNonce } from "../../../node-message";
import { normalizeWalletAddress } from "../../../node-constants";
import { preparePlotSiweMessage } from "../../../plot-siwe";
import { plotJsonError, plotUnauthorized } from "../../../plot-http";
import { isLandTokenId, typeOf } from "../../../sarakt-tribal-token-catalog";
import { readPlotNftEnv } from "../../../plot-nft-config";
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

  const nftEnv = readPlotNftEnv();
  if (!nftEnv) {
    plotJsonError(res, 503, "plot_nft_unconfigured", "PLOT_NFT_* environment is not configured");
    return;
  }

  const hostBinding = resolveJoinBindingFromRequest(req);
  if (!hostBinding.ok) {
    plotJsonError(res, 503, "plot_nft_unconfigured", hostBinding.message ?? "Join domain not configured");
    return;
  }

  const body = readJsonBody<{ plotId?: number; address?: string }>(req);
  const plotId = body.plotId;
  if (plotId == null || !Number.isInteger(plotId) || !typeOf(plotId)) {
    plotJsonError(res, 400, "invalid_input", "plotId must be a valid Sarakt land token id");
    return;
  }
  if (!isLandTokenId(plotId)) {
    plotJsonError(res, 400, "invalid_input", "Activation applies only to land plot token ids");
    return;
  }

  const wallet = body.address ? normalizeWalletAddress(body.address) : null;
  if (!wallet) {
    plotJsonError(res, 400, "invalid_input", "address must be a valid 0x-prefixed EVM address");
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

  const { data: existing } = await admin
    .from("plot_activations")
    .select("id")
    .eq("plot_id", plotId)
    .eq("user_id", auth.userId)
    .is("deactivated_at", null)
    .maybeSingle();

  if (existing) {
    plotJsonError(res, 409, "already_active", "This plot is already activated for your account");
    return;
  }

  const nonce = generateNonce();
  const { issuedAt, expiresAt } = challengeExpiryIso();
  const joinDomain = hostBinding.binding.joinDomain;
  const chainId = nftEnv.chainId;

  const message = preparePlotSiweMessage({
    plotId,
    walletAddress: wallet,
    nonce,
    issuedAt,
    expirationTime: expiresAt,
    joinDomain,
    chainId,
  });

  const { error } = await admin.from("plot_activation_challenges").insert({
    user_id: auth.userId,
    plot_id: plotId,
    wallet_address: wallet,
    nonce,
    issued_at: issuedAt,
    expires_at: expiresAt,
    join_domain: joinDomain,
    chain_id: chainId,
  });

  if (error) {
    plotJsonError(res, 500, "internal_error", error.message);
    return;
  }

  res.status(200).json({ message, nonce, expiresAt });
}