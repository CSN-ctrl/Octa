import { ACTIVATION_TERMS_VERSION } from "@/lib/activation-copy";
import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";

export type ActivationTermsVersion = {
  termsVersion: string;
};

export function defaultActivationTermsVersion(): string {
  return ACTIVATION_TERMS_VERSION;
}

/** No GET on backend #29 — UI uses configured default until POST succeeds or tasks refetch updates copy. */
export async function fetchActivationTermsVersion(): Promise<AdapterResult<ActivationTermsVersion>> {
  return { status: "ok", data: { termsVersion: defaultActivationTermsVersion() } };
}

export type AcceptTermsResult =
  | { status: "ok"; accepted: true; termsVersion: string }
  | { status: "unavailable" }
  | { status: "terms_version_mismatch" }
  | { status: "error"; message?: string };

/** POST /api/activation/terms { termsVersion } → { accepted, termsVersion } */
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
  const body = (await readJsonBody(res)) as {
    accepted?: boolean;
    termsVersion?: string;
    error?: string;
    message?: string;
  } | null;
  if (res.status === 409 && body?.error === "terms_version_mismatch") {
    return { status: "terms_version_mismatch" };
  }
  if (!res.ok) {
    return { status: "error", message: body?.message ?? body?.error };
  }
  if (body?.accepted === true && typeof body.termsVersion === "string") {
    return { status: "ok", accepted: true, termsVersion: body.termsVersion };
  }
  return { status: "unavailable" };
}