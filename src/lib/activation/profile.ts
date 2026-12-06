import {
  SELECTABLE_PROFILE_RACE_ID,
  validateProfileForSubmit,
} from "@/lib/activation/profile-selectable";
import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";

export const PROFILE_RACE_IDS = ["dulo_rider", "zytherian_shadow_reaper"] as const;
export type ProfileRaceId = (typeof PROFILE_RACE_IDS)[number];

/** GET /api/profile — null fields when unset. */
export type ActivationProfileSnapshot = {
  displayName: string | null;
  race: ProfileRaceId | null;
  avatar: string | null;
};

export type ActivationProfile = {
  displayName: string;
  race: ProfileRaceId;
  avatar: string;
};

export type ProfileAvatarPreset = {
  id: string;
  label: string;
  imageUrl: string;
  selectable?: boolean;
  laterPhase?: boolean;
  disabled?: boolean;
  badge?: string;
};

function parseRace(value: unknown): ProfileRaceId | null {
  if (value === "dulo_rider" || value === "zytherian_shadow_reaper") return value;
  return null;
}

export function parseActivationProfileSnapshot(body: unknown): ActivationProfileSnapshot | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const displayName = b.displayName === null ? null : typeof b.displayName === "string" ? b.displayName : null;
  const avatar = b.avatar === null ? null : typeof b.avatar === "string" ? b.avatar : null;
  const race = b.race === null ? null : parseRace(b.race);
  if (displayName === undefined || avatar === undefined || race === undefined) return null;
  return { displayName, race, avatar };
}

export async function fetchActivationProfile(): Promise<AdapterResult<ActivationProfileSnapshot>> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("profile"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (!res.ok) return { status: "unavailable" };
  const data = parseActivationProfileSnapshot(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

export type SaveProfileResult =
  | { status: "ok" }
  | { status: "unavailable" }
  | { status: "error"; message?: string };

export async function saveActivationProfile(profile: ActivationProfile): Promise<SaveProfileResult> {
  const validated = validateProfileForSubmit(profile);
  if (validated.ok === false) {
    return { status: "error", message: validated.message };
  }

  let res: Response;
  try {
    res = await fetch(activationApiUrl("profile"), {
      method: "PUT",
      headers: await activationAuthHeaders({ "Content-Type": "application/json" }),
      cache: "no-store",
      body: JSON.stringify(validated.profile),
    });
  } catch {
    return { status: "unavailable" };
  }
  if (res.status === 404) return { status: "unavailable" };
  if (!res.ok) {
    const body = (await readJsonBody(res)) as { message?: string; error?: string } | null;
    return { status: "error", message: body?.message ?? body?.error };
  }
  return { status: "ok" };
}

export function parseProfileAvatars(body: unknown): ProfileAvatarPreset[] | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.avatars)) return null;
  const avatars = b.avatars
    .map((row): ProfileAvatarPreset | null => {
      if (!row || typeof row !== "object") return null;
      const a = row as Record<string, unknown>;
      if (typeof a.id !== "string" || typeof a.label !== "string" || typeof a.imageUrl !== "string") {
        return null;
      }
      return { id: a.id, label: a.label, imageUrl: a.imageUrl };
    })
    .filter((a): a is ProfileAvatarPreset => a !== null);
  return avatars.length > 0 ? avatars : null;
}

export async function fetchProfileAvatarPresets(): Promise<AdapterResult<ProfileAvatarPreset[]>> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("profileAvatars"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (!res.ok) return { status: "unavailable" };
  const data = parseProfileAvatars(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

/** Merge server snapshot into form state — only overwrite non-null server values. */
export function applyProfileSnapshotPrefill(
  current: ActivationProfile,
  snapshot: ActivationProfileSnapshot,
): ActivationProfile {
  const race =
    snapshot.race && snapshot.race !== SELECTABLE_PROFILE_RACE_ID
      ? SELECTABLE_PROFILE_RACE_ID
      : (snapshot.race ?? current.race);
  return {
    displayName: snapshot.displayName ?? current.displayName,
    race,
    avatar: snapshot.avatar ?? current.avatar,
  };
}