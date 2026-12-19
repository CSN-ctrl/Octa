import { getAddress, verifyMessage } from "ethers";
import { SiweMessage } from "siwe";
import { validateSiweClock } from "./node-siwe";
import { validateSiweDomainAndUri } from "./siwe-sarakt-allowlist";

export const WALLET_LINK_PURPOSE = "wallet-link";

export type WalletLinkSiweParams = {
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expirationTime: string;
  joinDomain: string;
  chainId: string;
};

export function walletLinkSiweStatement(): string {
  return "Link wallet to Sarakt account";
}

export function buildWalletLinkResources(): string[] {
  return [`urn:octa:purpose:${WALLET_LINK_PURPOSE}`];
}

export function buildWalletLinkSiweMessage(params: WalletLinkSiweParams): SiweMessage {
  const domain = new URL(
    params.joinDomain.includes("://") ? params.joinDomain : `https://${params.joinDomain}`,
  ).host;
  const uri = params.joinDomain.includes("://")
    ? new URL(params.joinDomain).origin
    : `https://${params.joinDomain}`;
  return new SiweMessage({
    domain,
    address: getAddress(params.walletAddress.toLowerCase()),
    statement: walletLinkSiweStatement(),
    uri,
    version: "1",
    chainId: Number.parseInt(params.chainId, 10),
    nonce: params.nonce,
    issuedAt: params.issuedAt,
    expirationTime: params.expirationTime,
    resources: buildWalletLinkResources(),
  });
}

export function prepareWalletLinkSiweMessage(params: WalletLinkSiweParams): string {
  return buildWalletLinkSiweMessage(params).prepareMessage();
}

export async function verifyWalletLinkSiwe(
  preparedMessage: string,
  signature: string,
  expected: WalletLinkSiweParams,
  referenceTime: Date = new Date(),
): Promise<
  | { ok: true; address: string }
  | {
      ok: false;
      error: "invalid_signature" | "domain_mismatch" | "chain_mismatch" | "nonce_expired_or_used";
      message?: string;
    }
> {
  let parsed: SiweMessage;
  try {
    parsed = new SiweMessage(preparedMessage);
  } catch {
    return { ok: false, error: "invalid_signature", message: "Invalid SIWE message" };
  }

  const domainOk = validateSiweDomainAndUri(parsed, expected.joinDomain);
  if (!domainOk.ok) {
    return { ok: false, error: "domain_mismatch", message: domainOk.message };
  }

  if (parsed.nonce !== expected.nonce) {
    return { ok: false, error: "nonce_expired_or_used", message: "Nonce mismatch" };
  }

  if (!validateSiweClock(parsed, referenceTime)) {
    return { ok: false, error: "nonce_expired_or_used", message: "Challenge expired" };
  }

  if (parsed.statement !== walletLinkSiweStatement()) {
    return { ok: false, error: "invalid_signature", message: "Statement mismatch" };
  }

  const resources = parsed.resources ?? [];
  if (!buildWalletLinkResources().every((urn) => resources.includes(urn))) {
    return { ok: false, error: "invalid_signature", message: "Resources mismatch" };
  }

  if (parsed.chainId !== Number.parseInt(expected.chainId, 10)) {
    return { ok: false, error: "chain_mismatch", message: "Chain ID mismatch" };
  }

  let recovered: string;
  try {
    recovered = verifyMessage(preparedMessage, signature);
  } catch {
    return { ok: false, error: "invalid_signature", message: "Invalid signature" };
  }

  const expectedAddr = getAddress(expected.walletAddress.toLowerCase());
  if (getAddress(recovered) !== expectedAddr || getAddress(parsed.address) !== expectedAddr) {
    return { ok: false, error: "invalid_signature", message: "Signer mismatch" };
  }

  return { ok: true, address: expectedAddr.toLowerCase() };
}