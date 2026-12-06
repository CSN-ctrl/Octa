import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";

export type ActivationTermsVersion = {
  termsVersion: string;
};

export function parseTermsVersion(body: unknown): ActivationTermsVersion | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.termsVersion !== "string" || !b.termsVersion.trim()) return null;
  return { termsVersion: b.termsVersion.trim() };
}

export async function fetchActivationTermsVersion(): Promise<AdapterResult<ActivationTermsVersion>> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("terms"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (!res.ok) return { status: "unavailable" };
  const data = parseTermsVersion(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

export type AcceptTermsResult =
  | { status: "ok" }
  | { status: "unavailable" }
  | { status: "version_conflict" }
  | { status: "error"; message?: string };

export async function acceptActivationTerms(termsVersion: string): Promise<AcceptTermsResult> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("terms"), {
      method: "POST",
      headers: await activationAuthHeaders({ "Content-Type": "application/json" }),
      cache: "no-store",
      body: JSON.stringify({ termsVersion }),
    });
  } catch {
    return { status: "unavailable" };
  }
  if (res.status === 404) return { status: "unavailable" };
  if (res.status === 409) return { status: "version_conflict" };
  if (!res.ok) {
    const body = (await readJsonBody(res)) as { message?: string; error?: string } | null;
    return { status: "error", message: body?.message ?? body?.error };
  }
  return { status: "ok" };
}