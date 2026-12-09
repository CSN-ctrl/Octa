import { keccak256, toUtf8Bytes } from "ethers";
import type { ApiRequest, ApiResponse } from "../../types";
import { readJsonBody, methodNotAllowed } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { verifyWalletLinkSiwe } from "../../wallet-link-siwe";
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

  const body = readJsonBody<{ message?: string; signature?: string }>(req);
  const message = body.message?.trim();
  const signature = body.signature?.trim();
  if (!message || !signature) {
    plotJsonError(res, 400, "invalid_input", "message and signature are required");
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  let parsedNonce: string;
  try {
    const { SiweMessage } = await import("siwe");
    parsedNonce = new SiweMessage(message).nonce;
  } catch {
    plotJsonError(res, 400, "invalid_signature", "Invalid SIWE message");
    return;
  }

  const { data: challenge, error: chErr } = await admin
    .from("wallet_link_challenges")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("nonce", parsedNonce)
    .maybeSingle();

  if (chErr) {
    plotJsonError(res, 500, "internal_error", chErr.message);
    return;
  }

  if (!challenge) {
    plotJsonError(res, 410, "nonce_expired_or_used", "Challenge not found or already used");
    return;
  }

  if (challenge.consumed_at) {
    plotJsonError(res, 410, "nonce_expired_or_used", "Challenge was already used");
    return;
  }

  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    plotJsonError(res, 410, "nonce_expired_or_used", "Challenge has expired");
    return;
  }

  const verified = await verifyWalletLinkSiwe(
    message,
    signature,
    {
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
    const status =
      verified.error === "nonce_expired_or_used"
        ? 410
        : verified.error === "domain_mismatch" ||
            verified.error === "chain_mismatch" ||
            verified.error === "invalid_signature"
          ? 400
          : 400;
    plotJsonError(res, status, verified.error, verified.message);
    return;
  }

  const { data: consumedUpdate, error: consumeErr } = await admin
    .from("wallet_link_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", challenge.id)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();

  if (consumeErr || !consumedUpdate) {
    plotJsonError(res, 410, "nonce_expired_or_used", "Challenge was already used");
    return;
  }

  const { data: foreignLink } = await admin
    .from("wallet_links")
    .select("user_id")
    .eq("wallet_address", verified.address)
    .neq("user_id", auth.userId)
    .limit(1)
    .maybeSingle();

  if (foreignLink) {
    plotJsonError(res, 409, "address_linked_to_other_user", "Wallet is linked to another account");
    return;
  }

  const sigHash = keccak256(toUtf8Bytes(signature));
  const { error: linkErr } = await admin.from("wallet_links").upsert(
    {
      user_id: auth.userId,
      wallet_address: verified.address,
      signature_hash: sigHash,
      verified_at: new Date().toISOString(),
    },
    { onConflict: "user_id,wallet_address" },
  );

  if (linkErr) {
    plotJsonError(res, 500, "internal_error", linkErr.message);
    return;
  }

  res.status(200).json({
    address: verified.address,
    chainId: challenge.chain_id,
    linked: true,
  });
}