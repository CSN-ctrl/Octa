import { activationApiUrl } from "@/lib/activation/endpoints";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";

export const PROFILE_RACE_IDS = ["dulo_rider", "zytherian_shadow_reaper"] as const;
export type ProfileRaceId = (typeof PROFILE_RACE_IDS)[number];

export type ActivationProfile = {
  displayName: string;
  race: ProfileRaceId;
  avatar: string;
};

export type ProfileAvatarPreset = {
  id: string;
  label: string;
  imageUrl: string;
};

function parseRace(value: unknown): ProfileRaceId | null {
  if (value === "dulo_rider" || value === "zytherian_shadow_reaper") return value;
  return null;
}

export function parseActivationProfile(body: unknown): ActivationProfile | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const race = parseRace(b.race);
  if (typeof b.displayName !== "string" || typeof b.avatar !== "string" || !race) return null;
  return { displayName: b.displayName, race, avatar: b.avatar };
}

export async function fetchActivationProfile(): Promise<AdapterResult<ActivationProfile>> {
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
  const data = parseActivationProfile(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

export type SaveProfileResult =
  | { status: "ok" }
  | { status: "unavailable" }
  | { status: "error"; message?: string };

export async function saveActivationProfile(profile: ActivationProfile): Promise<SaveProfileResult> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("profile"), {
      method: "PUT",
      headers: await activationAuthHeaders({ "Content-Type": "application/json" }),
      cache: "no-store",
      body: JSON.stringify(profile),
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