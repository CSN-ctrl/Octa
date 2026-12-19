import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed, readJsonBody } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { activationQuizVersion } from "../../profile-wave1-config";
import { maybeLazySyncPlotNftIndex } from "../../lazy-plot-nft-sync";
import { plotJsonError, plotUnauthorized } from "../../plot-http";

type QuizOption = { key: string; label: string };
type QuizQuestionRow = {
  question_key: string;
  sort_order: number;
  prompt: string;
  options: QuizOption[];
  correct_option_key: string;
};

export async function handler(req: ApiRequest, res: ApiResponse) {
  const token = requireBearerToken(req);
  if (!token) {
    plotUnauthorized(res);
    return;
  }

  const auth = await resolveSupabaseUser(req);
  if (!auth) {
    plotUnauthorized(res);
    return;
  }

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "service_unconfigured", (e as Error).message);
    return;
  }

  await maybeLazySyncPlotNftIndex();

  if (req.method === "GET") {
    const { data, error } = await admin
      .from("activation_quiz_questions")
      .select("question_key, sort_order, prompt, options")
      .eq("active", true)
      .order("sort_order", { ascending: true });

    if (error) {
      plotJsonError(res, 500, "internal_error", error.message);
      return;
    }

    res.status(200).json({
      version: activationQuizVersion(),
      questions: (data ?? []).map((row) => ({
        id: row.question_key,
        prompt: row.prompt,
        options: (row.options as QuizOption[]).map((o) => ({ id: o.key, label: o.label })),
      })),
    });
    return;
  }

  if (req.method !== "POST") {
    methodNotAllowed(res, ["GET", "POST"]);
    return;
  }

  const { data: walk } = await admin
    .from("activation_walkthrough_completions")
    .select("user_id")
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!walk) {
    plotJsonError(res, 409, "walkthrough_required", "Complete the walkthrough before the quiz");
    return;
  }

  const body = readJsonBody<{ answers?: Record<string, string> }>(req);
  const answers = body.answers ?? {};

  const { data: questions, error: qErr } = await admin
    .from("activation_quiz_questions")
    .select("question_key, correct_option_key")
    .eq("active", true);

  if (qErr || !questions?.length) {
    plotJsonError(res, 503, "quiz_unconfigured", qErr?.message ?? "No quiz questions");
    return;
  }

  let correctCount = 0;
  const graded: Record<string, string> = {};
  for (const q of questions as QuizQuestionRow[]) {
    const picked = answers[q.question_key]?.trim();
    graded[q.question_key] = picked ?? "";
    if (picked && picked === q.correct_option_key) correctCount += 1;
  }

  const total = questions.length;
  const passed = correctCount === total;

  const { error: insErr } = await admin.from("activation_quiz_attempts").insert({
    user_id: auth.userId,
    answers: graded,
    passed,
  });

  if (insErr) {
    plotJsonError(res, 500, "internal_error", insErr.message);
    return;
  }

  res.status(200).json({ passed, correctCount, total });
}