import { activationApiUrl } from "@/lib/activation/endpoints";
import {
  isProfileRegistryUnconfiguredBody,
  messageForProfilePutError,
  parseProfilePutErrorCode,
} from "@/lib/activation/profile-errors";
import { messageForProfileSubmitValidation } from "@/lib/activation/profile-errors";
import { validateProfileForSubmit } from "@/lib/activation/profile-selectable";
import { activationAuthHeaders, readJsonBody, type AdapterResult } from "@/lib/activation/http";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";

/** GET /api/profile — null fields when unset. */
export type ActivationProfileSnapshot = {
  displayName: string | null;
  race: string | null;
  avatar: string | null;
};

export type ActivationProfile = {
  displayName: string;
  race: string;
  avatar: string;
};

export type ProfileRaceOption = {
  id: string;
  label: string;
  enabled: boolean;
};

export type ProfileAvatarOption = {
  id: string;
  label: string;
  imageUrl: string;
  enabled: boolean;
};

export type ProfileRegistryResult<T> =
  | { status: "ok"; data: T }
  | { status: "unavailable" }
  | { status: "registry_unconfigured" };

export type SaveProfileResult =
  | { status: "ok" }
  | { status: "unavailable" }
  | { status: "registry_unconfigured" }
  | { status: "invalid_input"; message: string }
  | { status: "race_disabled"; message: string }
  | { status: "avatar_disabled"; message: string }
  | { status: "error"; message?: string };

function parseRaceId(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function parseActivationProfileSnapshot(body: unknown): ActivationProfileSnapshot | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const displayName =
    b.displayName === null ? null : typeof b.displayName === "string" ? b.displayName : null;
  const avatar = b.avatar === null ? null : typeof b.avatar === "string" ? b.avatar : null;
  const race = b.race === null ? null : parseRaceId(b.race);
  if (displayName === undefined || avatar === undefined || race === undefined) return null;
  return { displayName, race, avatar };
}

export function parseProfileRaces(body: unknown): ProfileRaceOption[] | null {
  if (!body || typeof body !== "object") return null;
  const races = (body as { races?: unknown }).races;
  if (!Array.isArray(races)) return null;
  const rows = races
    .map((row): ProfileRaceOption | null => {
      if (!row || typeof row !== "object") return null;
      const r = row as Record<string, unknown>;
      if (typeof r.id !== "string" || typeof r.label !== "string" || typeof r.enabled !== "boolean") {
        return null;
      }
      return { id: r.id, label: r.label, enabled: r.enabled };
    })
    .filter((r): r is ProfileRaceOption => r !== null);
  return rows.length > 0 ? rows : null;
}

export function parseProfileAvatars(body: unknown): ProfileAvatarOption[] | null {
  if (!body || typeof body !== "object") return null;
  const avatars = (body as { avatars?: unknown }).avatars;
  if (!Array.isArray(avatars)) return null;
  const rows = avatars
    .map((row): ProfileAvatarOption | null => {
      if (!row || typeof row !== "object") return null;
      const a = row as Record<string, unknown>;
      if (
        typeof a.id !== "string" ||
        typeof a.label !== "string" ||
        typeof a.imageUrl !== "string" ||
        typeof a.enabled !== "boolean"
      ) {
        return null;
      }
      return { id: a.id, label: a.label, imageUrl: a.imageUrl, enabled: a.enabled };
    })
    .filter((a): a is ProfileAvatarOption => a !== null);
  return rows.length > 0 ? rows : null;
}

async function readRegistryFailure(res: Response): Promise<ProfileRegistryResult<never>> {
  if (res.status === 503) {
    const body = await readJsonBody(res);
    if (isProfileRegistryUnconfiguredBody(body)) {
      return { status: "registry_unconfigured" };
    }
  }
  return { status: "unavailable" };
}

export async function fetchProfileRaces(): Promise<ProfileRegistryResult<ProfileRaceOption[]>> {
  let res: Response;
  try {
    res = await fetch(activationApiUrl("profileRaces"), {
      method: "GET",
      headers: await activationAuthHeaders(),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (!res.ok) {
    return readRegistryFailure(res);
  }
  const data = parseProfileRaces(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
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

export async function fetchProfileAvatars(): Promise<ProfileRegistryResult<ProfileAvatarOption[]>> {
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
  if (!res.ok) {
    return readRegistryFailure(res);
  }
  const data = parseProfileAvatars(await readJsonBody(res));
  return data ? { status: "ok", data } : { status: "unavailable" };
}

/** @deprecated Use fetchProfileAvatars */
export const fetchProfileAvatarPresets = fetchProfileAvatars;

export async function saveActivationProfile(
  profile: ActivationProfile,
  options: {
    races: ProfileRaceOption[];
    avatars: ProfileAvatarOption[];
  },
): Promise<SaveProfileResult> {
  const validated = validateProfileForSubmit(profile, options.races, options.avatars);
  if (validated.ok === false) {
    return {
      status: validated.reason === "invalid_input" ? "invalid_input" : validated.reason,
      message: messageForProfileSubmitValidation(validated),
    };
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
    const body = await readJsonBody(res);
    const code = parseProfilePutErrorCode(body);
    if (code === "profile_registry_unconfigured") {
      return {
        status: "registry_unconfigured",
      };
    }
    if (code === "invalid_input") {
      return { status: "invalid_input", message: messageForProfilePutError(code) };
    }
    if (code === "race_disabled") {
      return { status: "race_disabled", message: messageForProfilePutError(code) };
    }
    if (code === "avatar_disabled") {
      return { status: "avatar_disabled", message: messageForProfilePutError(code) };
    }
    const fallback =
      body && typeof body === "object"
        ? String((body as { message?: string; error?: string }).message ?? (body as { error?: string }).error ?? "")
        : "";
    return { status: "error", message: fallback || ACTIVATION_PENDING_COPY.profileInvalidInput };
  }
  return { status: "ok" };
}

/** Merge server snapshot into form state — only overwrite non-null server values. */
export function applyProfileSnapshotPrefill(
  current: ActivationProfile,
  snapshot: ActivationProfileSnapshot,
): ActivationProfile {
  return {
    displayName: snapshot.displayName ?? current.displayName,
    race: snapshot.race ?? current.race,
    avatar: snapshot.avatar ?? current.avatar,
  };
}