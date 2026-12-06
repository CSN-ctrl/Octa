import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody } from "@/lib/activation/http";

export type CompleteWalkthroughResult =
  | { status: "ok"; completed: true }
  | { status: "unavailable" }
  | { status: "error"; message?: string };

/** POST /api/activation/walkthrough {} → { completed: true } */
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
  const body = (await readJsonBody(res)) as { completed?: boolean; message?: string; error?: string } | null;
  if (!res.ok) {
    return { status: "error", message: body?.message ?? body?.error };
  }
  if (body?.completed === true) {
    return { status: "ok", completed: true };
  }
  return { status: "unavailable" };
}