import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody } from "@/lib/activation/http";

export type CompleteWalkthroughResult =
  | { status: "ok" }
  | { status: "unavailable" }
  | { status: "error"; message?: string };

/** Call when the user finishes reading the static walkthrough (required before quiz submit). */
export async function completeActivationWalkthrough(): Promise<CompleteWalkthroughResult> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("walkthrough"), {
      method: "POST",
      headers: await activationAuthHeaders({ "Content-Type": "application/json" }),
      cache: "no-store",
      body: JSON.stringify({}),
    });
  } catch {
    return { status: "unavailable" };
  }
  if (res.status === 404) return { status: "unavailable" };
  if (!res.ok) {
    const body = (await readJsonBody(res)) as { message?: string; error?: string } | null;
    return { status: "error", message: body?.message ?? body?.error };
  }
  return { status: "ok" };
}