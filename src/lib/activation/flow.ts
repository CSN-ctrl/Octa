import type { ActivationTask as ActivationTaskRow } from "@/lib/activation/tasks";

export const ACTIVATION_FLOW_STEP_IDS = [
  "account",
  "wallet",
  "walkthrough",
  "profile",
  "items",
  "terms",
  "activate",
  "done",
] as const;

export type ActivationFlowStepId = (typeof ACTIVATION_FLOW_STEP_IDS)[number];

/** Server task ids used only for step UI hints — never used to compute eligible. */
/** UI step hints only — eligibility is exclusively `eligible` from GET /api/activation/tasks. */
export const ACTIVATION_TASK_HINT_IDS = {
  emailVerified: "email_verified",
  walletLinked: "wallet_linked",
  walkthroughQuizPassed: "walkthrough_quiz_passed",
  profileComplete: "profile_complete",
  activationTermsAccepted: "activation_terms_accepted",
} as const;

export function collectibleNeedsAttachPlot(type: string): boolean {
  const t = type.trim().toLowerCase();
  return t === "building" || t === "permit";
}

export function isSupabaseEmailVerified(emailConfirmedAt: string | null | undefined): boolean {
  return Boolean(emailConfirmedAt);
}

export function taskIsDone(tasks: ActivationTaskRow[], id: string): boolean {
  return findTaskById(tasks, id)?.done === true;
}

export function findTaskById(tasks: ActivationTaskRow[], id: string): ActivationTaskRow | undefined {
  return tasks.find((t) => t.id === id);
}

/** UI-only: whether the user may leave a step (not activation eligibility). */
export function canLeaveStep(
  step: ActivationFlowStepId,
  ctx: {
    emailConfirmedAt?: string | null;
    walletSiweVerified: boolean;
    tasks: ActivationTaskRow[];
    quizUnavailable: boolean;
    quizSubmitted: boolean;
    profileUnavailable: boolean;
    profileSaved: boolean;
    termsUnavailable: boolean;
    termsAcceptedLocal: boolean;
  },
): boolean {
  switch (step) {
    case "account":
      return isSupabaseEmailVerified(ctx.emailConfirmedAt);
    case "wallet":
      return ctx.walletSiweVerified && taskIsDone(ctx.tasks, ACTIVATION_TASK_HINT_IDS.walletLinked);
    case "walkthrough":
      if (ctx.quizUnavailable) return true;
      return (
        ctx.quizSubmitted ||
        taskIsDone(ctx.tasks, ACTIVATION_TASK_HINT_IDS.walkthroughQuizPassed)
      );
    case "profile":
      if (ctx.profileUnavailable) return true;
      return ctx.profileSaved || taskIsDone(ctx.tasks, ACTIVATION_TASK_HINT_IDS.profileComplete);
    case "items":
      return true;
    case "terms":
      if (ctx.termsUnavailable) return ctx.termsAcceptedLocal;
      return (
        ctx.termsAcceptedLocal ||
        taskIsDone(ctx.tasks, ACTIVATION_TASK_HINT_IDS.activationTermsAccepted)
      );
    case "activate":
    case "done":
      return true;
    default:
      return false;
  }
}

export function nextStep(step: ActivationFlowStepId): ActivationFlowStepId | null {
  const idx = ACTIVATION_FLOW_STEP_IDS.indexOf(step);
  if (idx < 0 || idx >= ACTIVATION_FLOW_STEP_IDS.length - 1) return null;
  return ACTIVATION_FLOW_STEP_IDS[idx + 1] ?? null;
}

export function prevStep(step: ActivationFlowStepId): ActivationFlowStepId | null {
  const idx = ACTIVATION_FLOW_STEP_IDS.indexOf(step);
  if (idx <= 0) return null;
  return ACTIVATION_FLOW_STEP_IDS[idx - 1] ?? null;
}