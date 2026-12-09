import type { SupabaseClient } from "@supabase/supabase-js";
import profileWave1 from "../../shared/sarakt-profile-wave1.json";

export type ProfileRaceRow = {
  race_id: string;
  label: string;
  enabled_default: boolean;
  sort_order: number;
};

export type ProfileAvatarRow = {
  avatar_id: string;
  label: string;
  image_path: string;
  enabled_default: boolean;
  sort_order: number;
};

export type ProfileRaceApi = { id: string; label: string; enabled: boolean };
export type ProfileAvatarApi = { id: string; label: string; imageUrl: string; enabled: boolean };

export function activationQuizVersion(): string {
  return profileWave1.quizVersion;
}

export function parseEnvIdList(raw: string | undefined): Set<string> | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return new Set(
    trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

export function envEnabledRacesOverride(): Set<string> | null {
  return parseEnvIdList(process.env.PROFILE_ENABLED_RACES);
}

export function envEnabledAvatarsOverride(): Set<string> | null {
  return parseEnvIdList(process.env.PROFILE_ENABLED_AVATARS);
}

export function effectiveEnabled(
  id: string,
  enabledDefault: boolean,
  envAllowlist: Set<string> | null,
): boolean {
  if (envAllowlist) return envAllowlist.has(id);
  return enabledDefault;
}

export function resolveAvatarImageUrl(imagePath: string): string {
  const cdn = process.env.PROFILE_AVATAR_IMAGE_BASE_URL?.trim();
  const file = imagePath.replace(/^\//, "");
  if (cdn) {
    return `${cdn.replace(/\/$/, "")}/${file}`;
  }
  const base = profileWave1.avatarPublicBasePath.replace(/\/$/, "");
  return `${base}/${file}`;
}

export function mapRacesForApi(
  rows: ProfileRaceRow[],
  envOverride: Set<string> | null = envEnabledRacesOverride(),
): ProfileRaceApi[] {
  return rows
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((r) => ({
      id: r.race_id,
      label: r.label,
      enabled: effectiveEnabled(r.race_id, r.enabled_default, envOverride),
    }));
}

export function mapAvatarsForApi(
  rows: ProfileAvatarRow[],
  envOverride: Set<string> | null = envEnabledAvatarsOverride(),
): ProfileAvatarApi[] {
  return rows
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((a) => ({
      id: a.avatar_id,
      label: a.label,
      imageUrl: resolveAvatarImageUrl(a.image_path),
      enabled: effectiveEnabled(a.avatar_id, a.enabled_default, envOverride),
    }));
}

export async function fetchProfileRaces(admin: SupabaseClient): Promise<ProfileRaceRow[]> {
  const { data, error } = await admin
    .from("profile_races")
    .select("race_id, label, enabled_default, sort_order")
    .order("sort_order", { ascending: true });
  if (error || !data) return [];
  return data as ProfileRaceRow[];
}

export async function fetchProfileAvatars(admin: SupabaseClient): Promise<ProfileAvatarRow[]> {
  const { data, error } = await admin
    .from("profile_avatars")
    .select("avatar_id, label, image_path, enabled_default, sort_order")
    .order("sort_order", { ascending: true });
  if (error || !data) return [];
  return data as ProfileAvatarRow[];
}

export type ProfilePutValidation =
  | { ok: true }
  | { ok: false; error: "invalid_input" | "race_disabled" | "avatar_disabled"; message: string };

export function validateProfilePutSelection(
  races: ProfileRaceApi[],
  avatars: ProfileAvatarApi[],
  raceId: string,
  avatarId: string,
): ProfilePutValidation {
  const race = races.find((r) => r.id === raceId);
  if (!race) {
    return { ok: false, error: "invalid_input", message: "Unknown race id" };
  }
  if (!race.enabled) {
    return { ok: false, error: "race_disabled", message: "Race is not selectable yet" };
  }
  const avatar = avatars.find((a) => a.id === avatarId);
  if (!avatar) {
    return { ok: false, error: "invalid_input", message: "Unknown avatar id" };
  }
  if (!avatar.enabled) {
    return { ok: false, error: "avatar_disabled", message: "Avatar preset is not selectable yet" };
  }
  return { ok: true };
}

export function isStoredProfileComplete(
  displayName: string,
  raceId: string,
  avatarId: string,
  races: ProfileRaceApi[],
  avatars: ProfileAvatarApi[],
): boolean {
  if (!displayName.trim()) return false;
  const race = races.find((r) => r.id === raceId);
  const avatar = avatars.find((a) => a.id === avatarId);
  if (!race?.enabled || !avatar?.enabled) return false;
  return true;
}

export async function loadProfileCatalog(admin: SupabaseClient): Promise<{
  races: ProfileRaceApi[];
  avatars: ProfileAvatarApi[];
}> {
  const raceRows = await fetchProfileRaces(admin);
  const avatarRows = await fetchProfileAvatars(admin);
  const raceEnv = envEnabledRacesOverride();
  const avatarEnv = envEnabledAvatarsOverride();
  return {
    races: mapRacesForApi(raceRows, raceEnv),
    avatars: mapAvatarsForApi(avatarRows, avatarEnv),
  };
}