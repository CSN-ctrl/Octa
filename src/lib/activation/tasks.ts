import { PlotActivationApiError } from "@/lib/plot-activation-api";
import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody } from "@/lib/activation/http";

/** GET /api/activation/tasks — user-level task gate (not per token). */
export type ActivationTaskVerification = "auto" | "manual";

/** Normalized task row for the UI (wire names isolated in parseTaskRow). */
export type ActivationTask = {
  id: string;
  title: string;
  description: string;
  required: boolean;
  done: boolean;
  verification: ActivationTaskVerification;
};

export type ActivationTasksResponse = {
  eligible: boolean;
  tasks: ActivationTask[];
};

export type FetchActivationTasksResult =
  | { status: "ok"; data: ActivationTasksResponse }
  | { status: "unavailable" };

function isVerification(value: unknown): value is ActivationTaskVerification {
  return value === "auto" || value === "manual";
}

/** Maps API `key` → `id` and `completed` → `done` (adjust only here when backend renames). */
function parseTaskRow(row: unknown): ActivationTask | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const id = typeof r.key === "string" ? r.key : typeof r.id === "string" ? r.id : null;
  const done =
    typeof r.completed === "boolean"
      ? r.completed
      : typeof r.done === "boolean"
        ? r.done
        : null;
  if (!id || typeof r.title !== "string" || typeof r.description !== "string") return null;
  if (typeof r.required !== "boolean" || done === null) return null;
  if (!isVerification(r.verification)) return null;
  return {
    id,
    title: r.title,
    description: r.description,
    required: r.required,
    done,
    verification: r.verification,
  };
}

export function parseActivationTasksResponse(body: unknown): ActivationTasksResponse {
  if (!body || typeof body !== "object") {
    throw new PlotActivationApiError(0, "invalid_response");
  }
  const b = body as Record<string, unknown>;
  if (typeof b.eligible !== "boolean" || !Array.isArray(b.tasks)) {
    throw new PlotActivationApiError(0, "invalid_response");
  }
  const tasks = b.tasks.map(parseTaskRow).filter((t): t is ActivationTask => t !== null);
  return { eligible: b.eligible, tasks };
}

/** Required-task counts for display only — does not determine eligibility. */
export function requiredTaskProgress(tasks: ActivationTask[]): {
  completed: number;
  total: number;
} {
  const required = tasks.filter((t) => t.required);
  return {
    completed: required.filter((t) => t.done).length,
    total: required.length,
  };
}

/**
 * Load user activation tasks. Returns unavailable on network failure or non-OK (including 404).
 * Activate must stay disabled unless this returns ok with eligible === true.
 */
export async function fetchActivationTasks(): Promise<FetchActivationTasksResult> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("tasks"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }

  if (!res.ok) {
    return { status: "unavailable" };
  }

  try {
    const json = await readJsonBody(res);
    const data = parseActivationTasksResponse(json);
    return { status: "ok", data };
  } catch {
    return { status: "unavailable" };
  }
}

export function findTask(tasks: ActivationTask[], id: string): ActivationTask | undefined {
  return tasks.find((t) => t.id === id);
}