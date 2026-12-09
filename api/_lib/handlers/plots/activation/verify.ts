import type { ApiRequest, ApiResponse } from "../../../types";
import { readJsonBody, methodNotAllowed } from "../../../http";
import { requireBearerToken } from "../../../auth";
import { resolveSupabaseUser } from "../../../node-auth";
import { createServiceSupabaseClient } from "../../../supabase-admin";
import { verifyPlotActivateSiwe } from "../../../plot-siwe";
import { plotJsonError, plotUnauthorized } from "../../../plot-http";
import {
  isLandTokenId,
  isWave1OpenKind,
  type SaraktTokenKind,
  typeOf,
} from "../../../sarakt-tribal-token-catalog";
import { readPlotNftEnv } from "../../../plot-nft-config";
import { requireActivationEligible } from "../../../activation-eligibility";
import {
  assertAttachedPlotActive,
  findActivePlatformActivation,
  tokenKindNeedsPlotAttachment,
} from "../../../platform-token-activation";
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

  await maybeLazySyncPlotNftIndex();

  const body = readJsonBody<{
    tokenId?: unknown;
    plotId?: unknown;
    message?: string;
    signature?: string;
  }>(req);

  const tokenId = parsePositiveIntId(body.tokenId);
  const attachedLandPlotId = parsePositiveIntId(body.plotId);
  const message = body.message?.trim();
  const signature = body.signature?.trim();
  const kind = tokenId != null ? typeOf(tokenId) : null;

  if (tokenId == null || !kind || !isWave1OpenKind(kind) || !message || !signature) {
    plotJsonError(res, 400, "invalid_input", "tokenId, message, and signature are required");
    return;
  }

  if (tokenKindNeedsPlotAttachment(kind)) {
    if (attachedLandPlotId == null || !isLandTokenId(attachedLandPlotId)) {
      plotJsonError(res, 400, "invalid_input", "plotId is required for building and permit activation");
      return;
    }
  } else if (body.plotId != null && attachedLandPlotId != null) {
    plotJsonError(res, 400, "invalid_input", "Land activation must not include plotId");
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

  const { data: challenge, error: chErr } = await admin
    .from("plot_activation_challenges")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("plot_id", tokenId)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (chErr || !challenge) {
    plotJsonError(res, 400, "invalid_input", "No active challenge found");
    return;
  }

  if (challenge.attached_land_plot_id != null && attachedLandPlotId !== challenge.attached_land_plot_id) {
    plotJsonError(res, 400, "invalid_input", "plotId does not match challenge");
    return;
  }

  if (tokenKindNeedsPlotAttachment(kind) && challenge.attached_land_plot_id == null) {
    plotJsonError(res, 400, "invalid_input", "Challenge missing land plot attachment");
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
      plotId: tokenId,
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
      "Link this wallet via POST /api/wallet/verify before activation",
    );
    return;
  }

  const ownerRead = await readLiveTokenOwner(tokenId);
  if (!ownerRead.ok) {
    plotJsonError(res, 503, ownerRead.error, "Unable to verify token ownership on-chain");
    return;
  }

  if (ownerRead.owner !== verified.address) {
    plotJsonError(res, 409, "not_owner", "Wallet does not own this token on-chain");
    return;
  }

  const globalActive = await findActivePlatformActivation(
    admin,
    nftEnv.chainId,
    nftEnv.contractAddress,
    tokenId,
  );
  if (globalActive) {
    plotJsonError(res, 409, "already_activated", "This token already has an active platform activation");
    return;
  }

  let plotActivationParentId: string | null = null;
  let landPlotId: number | null = isLandTokenId(tokenId) ? tokenId : null;

  if (tokenKindNeedsPlotAttachment(kind)) {
    const attached = await assertAttachedPlotActive(admin, auth.userId, attachedLandPlotId!);
    if (!attached.ok) {
      plotJsonError(res, attached.status, attached.error, attached.message);
      return;
    }
    plotActivationParentId = attached.plotActivationId;
    landPlotId = attachedLandPlotId!;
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

  const activatedAt = new Date().toISOString();
  const tokenKind = kind as SaraktTokenKind;

  const { data: platformRow, error: platformErr } = await admin
    .from("platform_token_activations")
    .insert({
      chain_id: nftEnv.chainId,
      contract_address: nftEnv.contractAddress.toLowerCase(),
      token_id: tokenId,
      token_kind: tokenKind,
      user_id: auth.userId,
      wallet: verified.address,
      activated_at: activatedAt,
      ended_at: null,
      plot_activation_id: plotActivationParentId,
      land_plot_id: landPlotId,
    })
    .select("id")
    .single();

  if (platformErr || !platformRow) {
    if (platformErr?.code === "23505") {
      plotJsonError(res, 409, "already_activated", "This token already has an active platform activation");
      return;
    }
    plotJsonError(res, 500, "internal_error", platformErr?.message ?? "Activation insert failed");
    return;
  }

  if (isLandTokenId(tokenId)) {
    const { data: priorActive } = await admin
      .from("plot_activations")
      .select("id")
      .eq("plot_id", tokenId)
      .is("deactivated_at", null)
      .maybeSingle();

    if (priorActive) {
      await admin
        .from("plot_activations")
        .update({ deactivated_at: activatedAt })
        .eq("id", priorActive.id);
    }

    await admin.from("plot_activations").upsert(
      {
        plot_id: tokenId,
        user_id: auth.userId,
        wallet: verified.address,
        activated_at: activatedAt,
        deactivated_at: null,
      },
      { onConflict: "plot_id,user_id,wallet" },
    );
  }

  res.status(200).json({
    activation: {
      tokenId,
      tokenKind,
      wallet: verified.address,
      activatedAt,
      ...(landPlotId != null && !isLandTokenId(tokenId) ? { plotId: landPlotId } : {}),
    },
  });
}