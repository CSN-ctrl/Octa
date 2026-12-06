import { OnboardingApiError, onboardingFetch, onboardingFetchWithMeta } from "@/lib/onboarding-api-request";

/** Shared with plot activation UI (PR #30) — keep identical for clean merges. */
export const WALLET_LINK_CHALLENGE_PATH = "/api/wallet/challenge" as const;
export const WALLET_LINK_VERIFY_PATH = "/api/wallet/verify" as const;

export type WalletLinkChallengeResponse = {
  message: string;
  nonce: string;
  expiresAt: string;
};

export type WalletLinkVerifyResponse = {
  address: string;
  /** API returns string (e.g. `"84532"`). */
  chainId: string | number;
  linked: true;
};

export type WalletLinkVerified = {
  address: string;
  chainId: number;
  linked: true;
};

const WALLET_LINK_ERROR_COPY: Record<string, string> = {
  unauthorized: "Your Sarakt session expired. Sign in again, then verify your wallet.",
  invalid_input: "Invalid wallet verification request. Refresh the page and try again.",
  invalid_signature: "Wallet signature could not be verified. Sign the exact message shown in your wallet and try again.",
  domain_mismatch:
    "This sign-in message was issued for a different site. Refresh the page and verify your wallet again.",
  chain_mismatch:
    "The chain in your sign-in message does not match this checkout. Switch to the correct network and verify again.",
  nonce_expired_or_used:
    "This sign-in request expired or was already used. Tap verify again to get a fresh message.",
  address_linked_to_other_user:
    "This wallet is already linked to a different Sarakt account. Connect another wallet or sign in to the account that owns it.",
};

/** Parse `chainId` from verify response (`"84532"` or number). */
export function parseWalletLinkChainId(chainId: string | number): number {
  const n = typeof chainId === "number" ? chainId : Number(String(chainId).trim());
  if (!Number.isFinite(n) || n <= 0) {
    throw new OnboardingApiError("invalid_input", 400, {
      error: "invalid_input",
      message: "Invalid chain id in wallet verification response.",
    });
  }
  return n;
}

export function normalizeWalletLinkVerifyResponse(
  raw: WalletLinkVerifyResponse,
  expectedChainId: number,
): WalletLinkVerified {
  const chainId = parseWalletLinkChainId(raw.chainId);
  if (chainId !== expectedChainId) {
    throw new OnboardingApiError("chain_mismatch", 400, { error: "chain_mismatch" });
  }
  return { address: raw.address, chainId, linked: true };
}

export function walletLinkErrorMessage(err: unknown): string {
  if (err instanceof OnboardingApiError) {
    const body = err.body as { error?: string; message?: string } | undefined;
    const code = body?.error ?? "";
    if (code && WALLET_LINK_ERROR_COPY[code]) return WALLET_LINK_ERROR_COPY[code];
    if (err.status === 401) {
      return WALLET_LINK_ERROR_COPY.unauthorized;
    }
    if (err.status === 404) {
      return "Wallet verification isn't available yet.";
    }
    return body?.message ?? code ?? `Request failed (${err.status})`;
  }
  if (err instanceof Error && err.message) {
    const lower = err.message.toLowerCase();
    if (lower.includes("user rejected") || lower.includes("user denied")) {
      return "You rejected the signature request in your wallet.";
    }
    return err.message.length < 200 ? err.message : "Wallet verification failed. Please try again.";
  }
  return "Wallet verification failed. Please try again.";
}

export function isWalletLinkNonceExpiredError(err: unknown): boolean {
  if (!(err instanceof OnboardingApiError)) return false;
  if (err.status !== 410) return false;
  const body = err.body as { error?: string } | undefined;
  return body?.error === "nonce_expired_or_used";
}

/** True when the wallet-link API routes are deployed (404 = not yet). */
export async function probeWalletLinkApiAvailable(
  address: string,
  chainId: number,
): Promise<boolean> {
  try {
    await onboardingFetchWithMeta(WALLET_LINK_CHALLENGE_PATH, {
      method: "POST",
      body: JSON.stringify({ address, chainId }),
    });
    return true;
  } catch (err) {
    if (err instanceof OnboardingApiError) {
      if (err.status === 404) return false;
      if ([400, 401, 405, 422].includes(err.status)) return true;
    }
    return false;
  }
}

export async function postWalletLinkChallenge(
  address: string,
  chainId: number,
): Promise<WalletLinkChallengeResponse> {
  return onboardingFetch<WalletLinkChallengeResponse>(WALLET_LINK_CHALLENGE_PATH, {
    method: "POST",
    body: JSON.stringify({ address, chainId }),
  });
}

export async function postWalletLinkVerify(
  message: string,
  signature: string,
  expectedChainId: number,
): Promise<WalletLinkVerified> {
  const raw = await onboardingFetch<WalletLinkVerifyResponse>(WALLET_LINK_VERIFY_PATH, {
    method: "POST",
    body: JSON.stringify({ message, signature }),
  });
  return normalizeWalletLinkVerifyResponse(raw, expectedChainId);
}

/**
 * Fetch challenge, sign the EIP-4361 message exactly as returned, verify with bearer session.
 * Retries once with a fresh challenge on nonce_expired_or_used.
 */
export async function linkWalletWithSigner(opts: {
  address: string;
  chainId: number;
  signMessage: (message: string) => Promise<string>;
}): Promise<WalletLinkVerified> {
  const run = async () => {
    const challenge = await postWalletLinkChallenge(opts.address, opts.chainId);
    const signature = await opts.signMessage(challenge.message);
    return postWalletLinkVerify(challenge.message, signature, opts.chainId);
  };

  try {
    return await run();
  } catch (err) {
    if (isWalletLinkNonceExpiredError(err)) {
      return run();
    }
    throw err;
  }
}