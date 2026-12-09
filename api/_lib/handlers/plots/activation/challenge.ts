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
import {
  isLandTokenId,
  isWave1OpenKind,
  typeOf,
} from "../../../sarakt-tribal-token-catalog";
import { readPlotNftEnv } from "../../../plot-nft-config";
import { requireActivationEligible } from "../../../activation-eligibility";
import { findActivePlatformActivation, tokenKindNeedsPlotAttachment } from "../../../platform-token-activation";
import { readLiveTokenOwner } from "../../../token-ownership";
import { parsePositiveIntId } from "../../../parse-token-id";
import { maybeLazySyncPlotNftIndex } from "../../../lazy-plot-nft-sync";
import { reconcileLandActivationOwnership } from "../../../activation-ownership-reconcile";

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

  await maybeLazySyncPlotNftIndex();

  const body = readJsonBody<{
    address?: string;
    tokenId?: unknown;
    plotId?: unknown;
  }>(req);

  const tokenId = parsePositiveIntId(body.tokenId);
  const attachedLandPlotId = parsePositiveIntId(body.plotId);
  const kind = tokenId != null ? typeOf(tokenId) : null;

  if (tokenId == null || !kind || !isWave1OpenKind(kind)) {
    plotJsonError(res, 400, "invalid_input", "tokenId must be a valid wave-1 collectible id");
    return;
  }

  if (tokenKindNeedsPlotAttachment(kind)) {
    if (attachedLandPlotId == null || !isLandTokenId(attachedLandPlotId)) {
      plotJsonError(
        res,
        400,
        "invalid_input",
        "plotId (activated land plot token id) is required for building and permit activation",
      );
      return;
    }
  } else if (body.plotId != null && attachedLandPlotId != null) {
    plotJsonError(res, 400, "invalid_input", "Land activation must not include plotId");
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

  if (!(await requireActivationEligible(admin, auth.userId, res))) {
    return;
  }

  const { data: walletLink } = await admin
    .from("wallet_links")
    .select("wallet_address")
    .eq("user_id", auth.userId)
    .eq("wallet_address", wallet)
    .maybeSingle();

  if (!walletLink) {
    plotJsonError(res, 409, "wallet_not_linked", "Link wallet via POST /api/wallet/verify first");
    return;
  }

  if (isLandTokenId(tokenId)) {
    const { data: activeLand } = await admin
      .from("plot_activations")
      .select("wallet")
      .eq("user_id", auth.userId)
      .eq("plot_id", tokenId)
      .is("deactivated_at", null)
      .maybeSingle();
    if (activeLand?.wallet) {
      const reconciled = await reconcileLandActivationOwnership(
        admin,
        tokenId,
        activeLand.wallet as string,
      );
      if (reconciled.status === "ownership_check_unavailable") {
        plotJsonError(
          res,
          503,
          "ownership_check_unavailable",
          "Unable to verify plot ownership on-chain",
        );
        return;
      }
    }
  }

  const ownerRead = await readLiveTokenOwner(tokenId);
  if (!ownerRead.ok) {
    plotJsonError(
      res,
      503,
      ownerRead.error,
      "Unable to verify token ownership on-chain",
    );
    return;
  }

  if (ownerRead.owner !== wallet) {
    plotJsonError(res, 409, "not_owner", "Wallet does not own this token on-chain");
    return;
  }

  const existing = await findActivePlatformActivation(
    admin,
    nftEnv.chainId,
    nftEnv.contractAddress,
    tokenId,
  );
  if (existing) {
    plotJsonError(res, 409, "already_activated", "This token already has an active platform activation");
    return;
  }

  const nonce = generateNonce();
  const { issuedAt, expiresAt } = challengeExpiryIso();
  const joinDomain = hostBinding.binding.joinDomain;
  const chainId = nftEnv.chainId;

  const message = preparePlotSiweMessage({
    plotId: tokenId,
    walletAddress: wallet,
    nonce,
    issuedAt,
    expirationTime: expiresAt,
    joinDomain,
    chainId,
  });

  const { error } = await admin.from("plot_activation_challenges").insert({
    user_id: auth.userId,
    plot_id: tokenId,
    attached_land_plot_id: attachedLandPlotId,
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

  res.status(200).json({
    message,
    nonce,
    expiresAt,
    tokenId,
    ...(attachedLandPlotId != null ? { plotId: attachedLandPlotId } : {}),
  });
}