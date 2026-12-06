import { getAddress, verifyMessage } from "ethers";
import { SiweMessage } from "siwe";
import { validateSiweClock } from "./node-siwe";
import { validateSiweDomainAndUri } from "./siwe-sarakt-allowlist";

export const PLOT_ACTIVATE_PURPOSE = "plot-activate";

export type PlotSiweParams = {
  plotId: number;
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expirationTime: string;
  joinDomain: string;
  chainId: string;
};

export function plotSiweStatement(): string {
  return "Octa Sarakt Plot Activation";
}

export function buildPlotActivateResources(plotId: number): string[] {
  return [`urn:octa:purpose:${PLOT_ACTIVATE_PURPOSE}`, `urn:octa:plot:${plotId}`];
}

export function buildPlotSiweMessage(params: PlotSiweParams): SiweMessage {
  const domain = new URL(
    params.joinDomain.includes("://") ? params.joinDomain : `https://${params.joinDomain}`,
  ).host;
  const uri = params.joinDomain.includes("://")
    ? new URL(params.joinDomain).origin
    : `https://${params.joinDomain}`;
  const chainId = Number.parseInt(params.chainId, 10);
  return new SiweMessage({
    domain,
    address: getAddress(params.walletAddress.toLowerCase()),
    statement: plotSiweStatement(),
    uri,
    version: "1",
    chainId,
    nonce: params.nonce,
    issuedAt: params.issuedAt,
    expirationTime: params.expirationTime,
    resources: buildPlotActivateResources(params.plotId),
  });
}

export function preparePlotSiweMessage(params: PlotSiweParams): string {
  return buildPlotSiweMessage(params).prepareMessage();
}

export async function verifyPlotActivateSiwe(
  preparedMessage: string,
  signature: string,
  expected: PlotSiweParams,
  referenceTime: Date = new Date(),
): Promise<{ ok: true; address: string } | { ok: false; error: string; message?: string }> {
  let parsed: SiweMessage;
  try {
    parsed = new SiweMessage(preparedMessage);
  } catch {
    return { ok: false, error: "invalid_input", message: "Invalid SIWE message" };
  }

  const domainOk = validateSiweDomainAndUri(parsed, expected.joinDomain);
  if (!domainOk.ok) {
    return { ok: false, error: "invalid_input", message: domainOk.message };
  }

  if (parsed.nonce !== expected.nonce) {
    return { ok: false, error: "invalid_input", message: "Nonce mismatch" };
  }

  if (!validateSiweClock(parsed, referenceTime)) {
    return { ok: false, error: "challenge_expired", message: "Challenge expired" };
  }

  if (parsed.statement !== plotSiweStatement()) {
    return { ok: false, error: "invalid_input", message: "Statement mismatch" };
  }

  const resources = parsed.resources ?? [];
  const required = buildPlotActivateResources(expected.plotId);
  if (!required.every((urn) => resources.includes(urn))) {
    return { ok: false, error: "invalid_input", message: "Resources mismatch" };
  }

  if (parsed.chainId !== Number.parseInt(expected.chainId, 10)) {
    return { ok: false, error: "invalid_input", message: "Chain ID mismatch" };
  }

  let recovered: string;
  try {
    recovered = verifyMessage(preparedMessage, signature);
  } catch {
    return { ok: false, error: "invalid_input", message: "Invalid signature" };
  }

  const expectedAddr = getAddress(expected.walletAddress.toLowerCase());
  if (getAddress(recovered) !== expectedAddr || getAddress(parsed.address) !== expectedAddr) {
    return { ok: false, error: "invalid_input", message: "Signer mismatch" };
  }

  return { ok: true, address: expectedAddr.toLowerCase() };
}