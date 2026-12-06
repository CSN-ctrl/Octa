/**
 * Backend PR #29 task keys — tests and mocks only; production UI renders GET /api/activation/tasks.
 */
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";

export const ACTIVATION_TASK_SEED_KEYS = [
  "email_verified",
  "wallet_linked",
  "activation_terms_accepted",
  "walkthrough_quiz_passed",
  "profile_complete",
] as const;

export type ActivationTaskSeedKey = (typeof ACTIVATION_TASK_SEED_KEYS)[number];

export function buildActivationTasksFixture(options: {
  eligible: boolean;
  completedKeys?: readonly string[];
}): {
  eligible: boolean;
  tasks: Array<{
    key: ActivationTaskSeedKey;
    title: string;
    description: string;
    required: boolean;
    completed: boolean;
    verification: "auto" | "manual";
  }>;
} {
  const done = new Set(options.completedKeys ?? []);
  const row = (
    key: ActivationTaskSeedKey,
    title: string,
    description: string,
    verification: "auto" | "manual",
  ) => ({
    key,
    title,
    description,
    required: true,
    completed: done.has(key),
    verification,
  });
  const t = ELIGIBILITY_COPY.tasks;
  return {
    eligible: options.eligible,
    tasks: [
      row("email_verified", t.email_verified.name, t.email_verified.description, "auto"),
      row("wallet_linked", t.wallet_linked.name, t.wallet_linked.description, "auto"),
      row(
        "walkthrough_quiz_passed",
        t.walkthrough_quiz_passed.name,
        t.walkthrough_quiz_passed.description,
        "auto",
      ),
      row("profile_complete", t.profile_complete.name, t.profile_complete.description, "auto"),
      row(
        "activation_terms_accepted",
        t.activation_terms_accepted.name,
        t.activation_terms_accepted.description,
        "manual",
      ),
    ],
  };
}