import { getOnboardingApiBase } from "@/lib/onboarding-api-config";
import { supabase } from "@/integrations/supabase/client";
import { parseTokenMetadata, type TokenMetadata } from "@/lib/plot-token-metadata";
import { parseApiPlotId } from "@/lib/plot-activation-contract";

export type PlotActivationRecord = {
  plotId: number;
  wallet: string;
  activatedAt: string;
};

export type OwnedTokenItem = {
  tokenId: number;
  type: string;
  subType?: string;
  active?: boolean;
};

type ApiErrorBody = {
  error?: string;
  message?: string;
  missing?: unknown;
};

export class PlotActivationApiError extends Error {
  status: number;
  code: string;
  missingKeys: string[];

  constructor(status: number, code: string, message?: string, missingKeys?: string[]) {
    super(message ?? code);
    this.name = "PlotActivationApiError";
    this.status = status;
    this.code = code;
    this.missingKeys = missingKeys ?? [];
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

function parseMissingKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((k): k is string => typeof k === "string");
}

function throwApiError(res: Response, body: ApiErrorBody): never {
  const code = body.error ?? "request_failed";
  throw new PlotActivationApiError(
    res.status,
    code,
    body.message,
    code === "tasks_incomplete" ? parseMissingKeys(body.missing) : undefined,
  );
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

/** PR #29: POST /api/plots/activation/challenge { plotId: number, address } */
export async function postPlotActivationChallenge(
  plotId: number,
  address: string,
): Promise<ActivationChallenge> {
  if (!Number.isInteger(plotId) || plotId <= 0) {
    throw new PlotActivationApiError(0, "invalid_input");
  }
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

/** PR #29: POST /api/plots/activation/verify { plotId, message, signature } — links wallet on success. */
export async function postPlotActivationVerify(
  plotId: number,
  message: string,
  signature: string,
): Promise<PlotActivationRecord> {
  if (!Number.isInteger(plotId) || plotId <= 0) {
    throw new PlotActivationApiError(0, "invalid_input");
  }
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
    activation?: { plotId?: unknown; wallet?: string; activatedAt?: string };
  }>(res);

  const a = body.activation;
  const parsedPlotId = parseApiPlotId(a?.plotId);
  if (
    !a ||
    parsedPlotId === null ||
    typeof a.wallet !== "string" ||
    typeof a.activatedAt !== "string"
  ) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  return { plotId: parsedPlotId, wallet: a.wallet, activatedAt: a.activatedAt };
}

/** PR #29: GET /api/plots/mine → activations with numeric plotId. */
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
    activations?: Array<{ plotId?: unknown; wallet?: string; activatedAt?: string }>;
  }>(res);

  if (!Array.isArray(body.activations)) {
    throw new PlotActivationApiError(res.status, "invalid_response");
  }

  const out: PlotActivationRecord[] = [];
  for (const row of body.activations) {
    const plotId = parseApiPlotId(row?.plotId);
    if (
      plotId !== null &&
      typeof row?.wallet === "string" &&
      typeof row?.activatedAt === "string"
    ) {
      out.push({ plotId, wallet: row.wallet, activatedAt: row.activatedAt });
    }
  }
  return out;
}

function parseOwnedTokenRow(row: {
  tokenId?: unknown;
  type?: unknown;
  subType?: unknown;
  active?: unknown;
}): OwnedTokenItem | null {
  const tokenId = parseApiPlotId(row.tokenId);
  if (tokenId === null || typeof row.type !== "string") return null;
  const item: OwnedTokenItem = {
    tokenId,
    type: row.type,
    subType: typeof row.subType === "string" ? row.subType : undefined,
  };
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
      tokenId?: unknown;
      type?: string;
      subType?: string;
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

export async function fetchTokenMetadataPublic(tokenId: number): Promise<TokenMetadata | null> {
  let res: Response;
  try {
    res = await fetch(
      `${getOnboardingApiBase()}/api/tokens/${encodeURIComponent(String(tokenId))}/metadata`,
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

export { parsePlotTokenIdInput } from "@/lib/plot-activation-contract";