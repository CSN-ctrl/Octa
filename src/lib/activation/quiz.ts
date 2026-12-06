import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";

export type ActivationQuizOption = {
  id: string;
  label: string;
};

export type ActivationQuizQuestion = {
  id: string;
  prompt: string;
  options: ActivationQuizOption[];
};

export type ActivationQuizPayload = {
  version: string;
  questions: ActivationQuizQuestion[];
};

function parseOption(row: unknown): ActivationQuizOption | null {
  if (!row || typeof row !== "object") return null;
  const o = row as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.label !== "string") return null;
  return { id: o.id, label: o.label };
}

function parseQuestion(row: unknown): ActivationQuizQuestion | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.prompt !== "string" || !Array.isArray(r.options)) {
    return null;
  }
  const options = r.options.map(parseOption).filter((o): o is ActivationQuizOption => o !== null);
  if (options.length === 0) return null;
  return { id: r.id, prompt: r.prompt, options };
}

export function parseActivationQuizPayload(body: unknown): ActivationQuizPayload | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.version !== "string" || !Array.isArray(b.questions)) return null;
  const questions = b.questions
    .map(parseQuestion)
    .filter((q): q is ActivationQuizQuestion => q !== null);
  if (questions.length === 0) return null;
  return { version: b.version, questions };
}

export async function fetchActivationQuiz(): Promise<AdapterResult<ActivationQuizPayload>> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("quiz"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (!res.ok) return { status: "unavailable" };
  const data = parseActivationQuizPayload(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

export type QuizAnswersMap = Record<string, string>;

export type SubmitQuizResult =
  | { status: "ok"; passed: boolean; correctCount: number; total: number }
  | { status: "unavailable" }
  | { status: "walkthrough_required" }
  | { status: "error"; message?: string };

export async function submitActivationQuiz(answers: QuizAnswersMap): Promise<SubmitQuizResult> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("quiz"), {
      method: "POST",
      headers: await activationAuthHeaders({ "Content-Type": "application/json" }),
      cache: "no-store",
      body: JSON.stringify({ answers }),
    });
  } catch {
    return { status: "unavailable" };
  }
  if (res.status === 404) return { status: "unavailable" };
  const body = (await readJsonBody(res)) as {
    passed?: boolean;
    correctCount?: number;
    total?: number;
    error?: string;
    message?: string;
  } | null;
  if (!res.ok) {
    if (res.status === 409 && body?.error === "walkthrough_required") {
      return { status: "walkthrough_required" };
    }
    return { status: "error", message: body?.message ?? body?.error };
  }
  if (
    typeof body?.passed !== "boolean" ||
    typeof body.correctCount !== "number" ||
    typeof body.total !== "number"
  ) {
    return { status: "unavailable" };
  }
  return {
    status: "ok",
    passed: body.passed,
    correctCount: body.correctCount,
    total: body.total,
  };
}