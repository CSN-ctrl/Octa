import { getOnboardingApiBase } from "@/lib/onboarding-api-config";
import { supabase } from "@/integrations/supabase/client";
import { parseTokenMetadata, type TokenMetadata } from "@/lib/plot-token-metadata";

export type PlotActivationRecord = {
  plotId: string;
  wallet: string;
  activatedAt: string;
};

export type OwnedTokenItem = {
  tokenId: string;
  type: string;
  subType?: string;
  /** Present for Land Plot titles (square metres). */
  areaM2?: number;
  /** Present for Land Plot titles — server-tracked activation flag. */
  active?: boolean;
};

type ApiErrorBody = {
  error?: string;
  message?: string;
};

export class PlotActivationApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.name = "PlotActivationApiError";
    this.status = status;
    this.code = code;
  }
}

export type ActivationChallenge = {
  message: string;
  nonce: string;
  expiresAt: string;
};

async function readErrorBody(res: Response): Promise<ApiErrorBody> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as ApiErrorBody;
  } catch {
    return { error: "invalid_json" };
  }
}

async function authHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...extra,
  };
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}

async function parseOkJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) {
    throw new PlotActivationApiError(res.status, "invalid_response", "Empty response body");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new PlotActivationApiError(res.status, "invalid_json");
  }
}

function throwApiError(res: Response, body: ApiErrorBody): never {
  throw new PlotActivationApiError(res.status, body.error ?? "request_failed", body.message);
}

/** Positive integer token id (basic input validation only). */
export function parsePlotTokenIdInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Assumed wallet SIWE session endpoints (backend in progress).
 * Same challenge/verify shape as plot activation.
 */
export async function postWalletSiweChallenge(address: string): Promise<ActivationChallenge> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/plots/wallet/challenge`, {
      method: "POST",
      headers: await authHeaders(),
      cache: "no-store",
      body: JSON.stringify({ address }),
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  return parseActivationChallengeBody(res);
}

export async function postWalletSiweVerify(message: string, signature: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/plots/wallet/verify`, {
      method: "POST",
      headers: await authHeaders(),
      cache: "no-store",
      body: JSON.stringify({ message, signature }),
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }
}

async function parseActivationChallengeBody(res: Response): Promise<ActivationChallenge> {
  const body = await parseOkJson<{
    message?: string;
    nonce?: string;
    expiresAt?: string;
  }>(res);

  if (
    typeof body.message !== "string" ||
    typeof body.nonce !== "string" ||
    typeof body.expiresAt !== "string"
  ) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  return { message: body.message, nonce: body.nonce, expiresAt: body.expiresAt };
}

export async function postPlotActivationChallenge(
  plotId: string,
  address: string,
): Promise<ActivationChallenge> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/plots/activation/challenge`, {
      method: "POST",
      headers: await authHeaders(),
      cache: "no-store",
      body: JSON.stringify({ plotId, address }),
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  return parseActivationChallengeBody(res);
}

export async function postPlotActivationVerify(
  plotId: string,
  message: string,
  signature: string,
): Promise<PlotActivationRecord> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/plots/activation/verify`, {
      method: "POST",
      headers: await authHeaders(),
      cache: "no-store",
      body: JSON.stringify({ plotId, message, signature }),
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  const body = await parseOkJson<{
    activation?: { plotId?: string; wallet?: string; activatedAt?: string };
  }>(res);

  const a = body.activation;
  if (
    !a ||
    typeof a.plotId !== "string" ||
    typeof a.wallet !== "string" ||
    typeof a.activatedAt !== "string"
  ) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  return { plotId: a.plotId, wallet: a.wallet, activatedAt: a.activatedAt };
}

export async function fetchMyPlotActivations(): Promise<PlotActivationRecord[]> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/plots/mine`, {
      method: "GET",
      headers: await authHeaders(),
      cache: "no-store",
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  const body = await parseOkJson<{
    activations?: PlotActivationRecord[];
  }>(res);

  if (!Array.isArray(body.activations)) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  return body.activations.filter(
    (row): row is PlotActivationRecord =>
      typeof row?.plotId === "string" &&
      typeof row?.wallet === "string" &&
      typeof row?.activatedAt === "string",
  );
}

function parseAreaM2Field(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const n = Number(trimmed);
      return Number.isFinite(n) ? n : undefined;
    }
  }
  return undefined;
}

function parseOwnedTokenRow(row: {
  tokenId?: unknown;
  type?: unknown;
  subType?: unknown;
  areaM2?: unknown;
  active?: unknown;
}): OwnedTokenItem | null {
  if (typeof row.tokenId !== "string" || typeof row.type !== "string") return null;
  const item: OwnedTokenItem = {
    tokenId: row.tokenId,
    type: row.type,
    subType: typeof row.subType === "string" ? row.subType : undefined,
  };
  const area = parseAreaM2Field(row.areaM2);
  if (area !== undefined) item.areaM2 = area;
  if (typeof row.active === "boolean") item.active = row.active;
  return item;
}

/** Wallet inventory (`GET /api/tokens/mine`, bearer). */
export async function fetchWalletOwnedTokens(): Promise<OwnedTokenItem[]> {
  let res: Response;
  try {
    res = await fetch(`${getOnboardingApiBase()}/api/tokens/mine`, {
      method: "GET",
      headers: await authHeaders(),
      cache: "no-store",
    });
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  const body = await parseOkJson<{
    items?: Array<{
      tokenId?: string;
      type?: string;
      subType?: string;
      areaM2?: unknown;
      active?: boolean;
    }>;
  }>(res);

  if (!Array.isArray(body.items)) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  return body.items
    .map((row) => parseOwnedTokenRow(row))
    .filter((row): row is OwnedTokenItem => row !== null);
}

export async function fetchTokenMetadataPublic(tokenId: string): Promise<TokenMetadata | null> {
  let res: Response;
  try {
    res = await fetch(
      `${getOnboardingApiBase()}/api/tokens/${encodeURIComponent(tokenId)}/metadata`,
      { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" },
    );
  } catch {
    throw new PlotActivationApiError(0, "network_error");
  }

  if (res.status === 404) return null;
  if (!res.ok) {
    throwApiError(res, await readErrorBody(res));
  }

  const body = await parseOkJson<unknown>(res);
  return parseTokenMetadata(body);
}

export type EnrichedOwnedToken = OwnedTokenItem & {
  metadata: TokenMetadata | null;
  metadataError?: boolean;
};

export async function fetchWalletOwnedTokensEnriched(): Promise<EnrichedOwnedToken[]> {
  const inventory = await fetchWalletOwnedTokens();
  return Promise.all(
    inventory.map(async (item): Promise<EnrichedOwnedToken> => {
      try {
        const metadata = await fetchTokenMetadataPublic(item.tokenId);
        return { ...item, metadata };
      } catch {
        return { ...item, metadata: null, metadataError: true };
      }
    }),
  );
}