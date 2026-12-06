import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApiResponse } from "./types";
import { plotJsonError } from "./plot-http";
import { isStoredProfileComplete, loadProfileCatalog } from "./profile-registry";

export type ActivationTaskRow = {
  task_key: string;
  title: string;
  description: string;
  required: boolean;
  active: boolean;
  sort_order: number;
  verification: "auto" | "manual";
  applies_to: string | null;
};

export type ActivationTaskStatus = {
  key: string;
  title: string;
  description: string;
  required: boolean;
  completed: boolean;
  verification: "auto" | "manual";
};

export type ActivationTasksResult = {
  eligible: boolean;
  tasks: ActivationTaskStatus[];
  missingRequired: string[];
};

type AutoEvalContext = {
  userId: string;
  admin: SupabaseClient;
};

type AutoEvaluator = (ctx: AutoEvalContext) => Promise<boolean>;

async function currentActivationTermsVersion(admin: SupabaseClient): Promise<string | null> {
  const { data, error } = await admin.rpc("current_activation_terms_version");
  if (error) return null;
  return typeof data === "string" ? data : null;
}

/** Task-key handlers for catalog rows with verification=auto (catalog rows come from DB). */
const AUTO_EVALUATORS: Record<string, AutoEvaluator> = {
  email_verified: async ({ userId, admin }) => {
    const { data, error } = await admin.rpc("auth_user_email_verified", { p_user_id: userId });
    return !error && data === true;
  },
  wallet_linked: async ({ userId, admin }) => {
    const { count, error } = await admin
      .from("wallet_links")
      .select("wallet_address", { count: "exact", head: true })
      .eq("user_id", userId);
    return !error && (count ?? 0) > 0;
  },
  activation_terms_accepted: async ({ userId, admin }) => {
    const version = await currentActivationTermsVersion(admin);
    if (!version) return false;
    const { count, error } = await admin
      .from("activation_terms_acceptances")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("terms_version", version);
    return !error && (count ?? 0) > 0;
  },
  walkthrough_quiz_passed: async ({ userId, admin }) => {
    const { data: walk, error: wErr } = await admin
      .from("activation_walkthrough_completions")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (wErr || !walk) return false;
    const { count, error } = await admin
      .from("activation_quiz_attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("passed", true);
    return !error && (count ?? 0) > 0;
  },
  profile_complete: async ({ userId, admin }) => {
    const { data, error } = await admin
      .from("user_game_profiles")
      .select("display_name, race, avatar_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return false;
    const name = (data.display_name as string)?.trim() ?? "";
    const race = (data.race as string)?.trim() ?? "";
    const avatar = (data.avatar_id as string)?.trim() ?? "";
    const catalog = await loadProfileCatalog(admin);
    return isStoredProfileComplete(name, race, avatar, catalog.races, catalog.avatars);
  },
};

async function manualTaskCompleted(
  admin: SupabaseClient,
  userId: string,
  taskKey: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("user_activation_tasks")
    .select("task_key")
    .eq("user_id", userId)
    .eq("task_key", taskKey)
    .maybeSingle();
  return !error && !!data;
}

async function autoTaskCompleted(
  admin: SupabaseClient,
  userId: string,
  taskKey: string,
): Promise<boolean> {
  const evaluate = AUTO_EVALUATORS[taskKey];
  if (!evaluate) return false;
  return evaluate({ userId, admin });
}

export async function evaluateActivationTasks(
  admin: SupabaseClient,
  userId: string,
): Promise<ActivationTasksResult> {
  const { data: catalog, error } = await admin
    .from("activation_tasks")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error || !catalog) {
    return { eligible: false, tasks: [], missingRequired: [] };
  }

  const rows = catalog as ActivationTaskRow[];

  const tasks: ActivationTaskStatus[] = [];
  const missingRequired: string[] = [];

  for (const row of rows) {
    const completed =
      row.verification === "manual"
        ? await manualTaskCompleted(admin, userId, row.task_key)
        : await autoTaskCompleted(admin, userId, row.task_key);

    if (row.required && !completed) {
      missingRequired.push(row.task_key);
    }

    tasks.push({
      key: row.task_key,
      title: row.title,
      description: row.description,
      required: row.required,
      completed,
      verification: row.verification,
    });
  }

  return {
    eligible: missingRequired.length === 0,
    tasks,
    missingRequired,
  };
}

export function respondTasksIncomplete(res: ApiResponse, missing: string[]): void {
  res.status(403).json({
    error: "tasks_incomplete",
    missing,
  });
}

export async function requireActivationEligible(
  admin: SupabaseClient,
  userId: string,
  res: ApiResponse,
): Promise<boolean> {
  const result = await evaluateActivationTasks(admin, userId);
  if (result.eligible) return true;
  respondTasksIncomplete(res, result.missingRequired);
  return false;
}