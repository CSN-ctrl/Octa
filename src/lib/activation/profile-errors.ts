import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import type { ProfileSubmitValidation } from "@/lib/activation/profile-selectable";

export function messageForProfileSubmitValidation(
  validation: { ok: false; reason: "invalid_input" | "race_disabled" | "avatar_disabled" },
): string {
  switch (validation.reason) {
    case "invalid_input":
      return ACTIVATION_PENDING_COPY.profileInvalidInput;
    case "race_disabled":
    case "avatar_disabled":
      return ACTIVATION_PENDING_COPY.profileChoiceNoLongerAvailable;
    default:
      return ACTIVATION_PENDING_COPY.profileInvalidInput;
  }
}

export type ProfilePutErrorCode =
  | "invalid_input"
  | "race_disabled"
  | "avatar_disabled"
  | "profile_registry_unconfigured";

export function parseProfilePutErrorCode(body: unknown): ProfilePutErrorCode | null {
  if (!body || typeof body !== "object") return null;
  const error = (body as { error?: unknown }).error;
  if (error === "invalid_input") return "invalid_input";
  if (error === "race_disabled") return "race_disabled";
  if (error === "avatar_disabled") return "avatar_disabled";
  if (error === "profile_registry_unconfigured") return "profile_registry_unconfigured";
  return null;
}

export function messageForProfilePutError(code: ProfilePutErrorCode): string {
  switch (code) {
    case "invalid_input":
      return ACTIVATION_PENDING_COPY.profileInvalidInput;
    case "race_disabled":
    case "avatar_disabled":
      return ACTIVATION_PENDING_COPY.profileChoiceNoLongerAvailable;
    case "profile_registry_unconfigured":
      return ACTIVATION_PENDING_COPY.profileOptionsUnavailable;
    default:
      return ACTIVATION_PENDING_COPY.profileInvalidInput;
  }
}

export function isProfileRegistryUnconfiguredBody(body: unknown): boolean {
  return parseProfilePutErrorCode(body) === "profile_registry_unconfigured";
}