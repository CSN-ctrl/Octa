/**
 * Backend PR #29 task keys — tests and mocks only; production UI renders GET /api/activation/tasks.
 */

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
  return {
    eligible: options.eligible,
    tasks: [
      row("email_verified", "Verify email", "Confirm your email address.", "auto"),
      row("wallet_linked", "Link wallet", "Verify the wallet that holds your collectible.", "auto"),
      row(
        "walkthrough_quiz_passed",
        "Walkthrough and quiz",
        "Complete the walkthrough and quiz.",
        "auto",
      ),
      row("profile_complete", "Complete profile", "Set display name, race, and avatar.", "auto"),
      row(
        "activation_terms_accepted",
        "Activation terms",
        "Accept the current activation terms.",
        "manual",
      ),
    ],
  };
}