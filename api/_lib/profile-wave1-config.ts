import profileWave1 from "../../shared/sarakt-profile-wave1.json";

export type SaraktRaceId = "dulo_rider" | "zytherian_shadow_reaper";

const RACE_SET = new Set(profileWave1.races.map((r) => r.id));
const AVATAR_SET = new Set(profileWave1.avatars.map((a) => a.id));

export function activationQuizVersion(): string {
  return profileWave1.quizVersion;
}

export function isValidRace(race: string): race is SaraktRaceId {
  return RACE_SET.has(race);
}

export function isValidAvatarId(avatarId: string): boolean {
  return AVATAR_SET.has(avatarId);
}

export function listRaces() {
  return profileWave1.races;
}

export function listAvatars() {
  return profileWave1.avatars;
}

export function resolveAvatarImageUrl(imageFile: string): string {
  const cdn = process.env.PROFILE_AVATAR_IMAGE_BASE_URL?.trim();
  const file = imageFile.replace(/^\//, "");
  if (cdn) {
    return `${cdn.replace(/\/$/, "")}/${file}`;
  }
  const base = profileWave1.avatarPublicBasePath.replace(/\/$/, "");
  return `${base}/${file}`;
}

/** Public catalog for GET /api/profile/avatars (same ids validated on PUT /api/profile). */
export function listAvatarsForApi() {
  return profileWave1.avatars.map((a) => ({
    id: a.id,
    label: a.label,
    imageUrl: resolveAvatarImageUrl(a.imageFile),
  }));
}