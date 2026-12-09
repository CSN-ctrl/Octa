import type {
  ActivationProfile,
  ActivationProfileSnapshot,
  ProfileAvatarOption,
  ProfileRaceOption,
} from "@/lib/activation/profile";

export function isRaceEnabled(races: ProfileRaceOption[], id: string): boolean {
  return races.find((r) => r.id === id)?.enabled === true;
}

export function isAvatarEnabled(avatars: ProfileAvatarOption[], id: string): boolean {
  return avatars.find((a) => a.id === id)?.enabled === true;
}

export function firstEnabledRaceId(races: ProfileRaceOption[]): string | null {
  return races.find((r) => r.enabled)?.id ?? null;
}

export function firstEnabledAvatarId(avatars: ProfileAvatarOption[]): string | null {
  return avatars.find((a) => a.enabled)?.id ?? null;
}

export type ReconciledProfileForm = {
  profile: ActivationProfile;
  savedRaceDisabled: boolean;
  savedAvatarDisabled: boolean;
};

/** Align saved profile with current server lists (enabled ids only). */
export function reconcileProfileWithServerOptions(
  snapshot: ActivationProfileSnapshot | null,
  races: ProfileRaceOption[],
  avatars: ProfileAvatarOption[],
): ReconciledProfileForm {
  const displayName = snapshot?.displayName ?? "";
  let race = snapshot?.race ?? "";
  let avatar = snapshot?.avatar ?? "";
  let savedRaceDisabled = false;
  let savedAvatarDisabled = false;

  if (race && !isRaceEnabled(races, race)) {
    savedRaceDisabled = true;
    race = "";
  }
  if (avatar && !isAvatarEnabled(avatars, avatar)) {
    savedAvatarDisabled = true;
    avatar = "";
  }
  if (!race) {
    race = firstEnabledRaceId(races) ?? "";
  }
  if (!avatar) {
    avatar = firstEnabledAvatarId(avatars) ?? "";
  }

  return {
    profile: { displayName, race, avatar },
    savedRaceDisabled,
    savedAvatarDisabled,
  };
}

export type ProfileSubmitValidation =
  | { ok: true; profile: ActivationProfile }
  | { ok: false; reason: "invalid_input" | "race_disabled" | "avatar_disabled" };

export function validateProfileForSubmit(
  profile: ActivationProfile,
  races: ProfileRaceOption[],
  avatars: ProfileAvatarOption[],
): ProfileSubmitValidation {
  if (!profile.displayName.trim()) {
    return { ok: false, reason: "invalid_input" };
  }
  if (!profile.race || !isRaceEnabled(races, profile.race)) {
    return { ok: false, reason: "race_disabled" };
  }
  if (!profile.avatar || !isAvatarEnabled(avatars, profile.avatar)) {
    return { ok: false, reason: "avatar_disabled" };
  }
  return {
    ok: true,
    profile: {
      displayName: profile.displayName.trim(),
      race: profile.race,
      avatar: profile.avatar,
    },
  };
}
