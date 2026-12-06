import { getOnboardingApiBase } from "@/lib/onboarding-api-config";

/** Onboarding activation API paths (PR #29 — change only here). */
export const ACTIVATION_API_PATHS = {
  tasks: "/api/activation/tasks",
  walkthrough: "/api/activation/walkthrough",
  quiz: "/api/activation/quiz",
  profile: "/api/profile",
  profileRaces: "/api/profile/races",
  profileAvatars: "/api/profile/avatars",
  terms: "/api/activation/terms",
  plotChallenge: "/api/plots/activation/challenge",
  plotVerify: "/api/plots/activation/verify",
  tokensMine: "/api/tokens/mine",
  plotsMine: "/api/plots/mine",
} as const;

export function activationApiUrl(path: keyof typeof ACTIVATION_API_PATHS): string {
  return `${getOnboardingApiBase()}${ACTIVATION_API_PATHS[path]}`;
}