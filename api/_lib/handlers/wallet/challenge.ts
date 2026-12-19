import type { ApiRequest, ApiResponse } from "../../types";
import { readJsonBody, methodNotAllowed } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { resolveJoinBindingFromRequest } from "../../node-join-host";
import { challengeExpiryIso, generateNonce } from "../../node-message";
import { normalizeWalletAddress } from "../../node-constants";
import { prepareWalletLinkSiweMessage } from "../../wallet-link-siwe";
import { expectedWalletLinkChainId, parseEvmChainId } from "../../wallet-link-chain";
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

  const hostBinding = resolveJoinBindingFromRequest(req);
  if (!hostBinding.ok) {
    plotJsonError(res, 503, "join_context_unconfigured", hostBinding.message ?? "Join domain not configured");
    return;
  }

  const body = readJsonBody<{ address?: string; chainId?: unknown }>(req);
  const wallet = body.address ? normalizeWalletAddress(body.address) : null;
  if (!wallet) {
    plotJsonError(res, 400, "invalid_input", "address must be a valid 0x-prefixed EVM address");
    return;
  }

  const chainId = parseEvmChainId(body.chainId);
  if (!chainId) {
    plotJsonError(res, 400, "invalid_input", "chainId must be a positive integer");
    return;
  }

  const expectedChain = expectedWalletLinkChainId();
  if (expectedChain && chainId !== expectedChain) {
    plotJsonError(res, 400, "chain_mismatch", "chainId does not match the configured Sarakt network");
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  const nonce = generateNonce();
  const { issuedAt, expiresAt } = challengeExpiryIso();
  const joinDomain = hostBinding.binding.joinDomain;

  const message = prepareWalletLinkSiweMessage({
    walletAddress: wallet,
    nonce,
    issuedAt,
    expirationTime: expiresAt,
    joinDomain,
    chainId,
  });

  const { error } = await admin.from("wallet_link_challenges").insert({
    user_id: auth.userId,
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