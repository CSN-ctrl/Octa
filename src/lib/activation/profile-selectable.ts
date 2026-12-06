import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";
import type { ActivationProfile, ProfileAvatarPreset, ProfileRaceId } from "@/lib/activation/profile";

export const SELECTABLE_PROFILE_RACE_ID = "dulo_rider" as const satisfies ProfileRaceId;

type AvatarPresetMeta = (typeof ACTIVATION_COPY.avatarPicker.presets)[number];

const avatarPresetMetaById = new Map<string, AvatarPresetMeta>(
  ACTIVATION_COPY.avatarPicker.presets.map((preset) => [preset.id, preset]),
);

export function raceOptionApiId(optionId: string): ProfileRaceId | null {
  if (optionId === "duloRider") return "dulo_rider";
  if (optionId === "zytherianShadowReaper") return "zytherian_shadow_reaper";
  return null;
}

export function isRaceSelectableForProfile(race: ProfileRaceId): boolean {
  return race === SELECTABLE_PROFILE_RACE_ID;
}

function avatarMetaBlocksSelection(meta: AvatarPresetMeta): boolean {
  if (meta.laterPhase || meta.selectable === false) return true;
  return "disabled" in meta && meta.disabled === true;
}

export function isAvatarPresetSelectable(avatarId: string): boolean {
  const meta = avatarPresetMetaById.get(avatarId);
  if (!meta) return true;
  return !avatarMetaBlocksSelection(meta);
}

export function mergeApiAvatarsWithCopyPresets(apiAvatars: ProfileAvatarPreset[]): ProfileAvatarPreset[] {
  return apiAvatars.map((row) => {
    const meta = avatarPresetMetaById.get(row.id);
    if (!meta) {
      return {
        ...row,
        selectable: true,
        laterPhase: false,
        disabled: false,
      };
    }
    return {
      ...row,
      label: row.label || meta.label,
      selectable: meta.selectable,
      laterPhase: meta.laterPhase,
      disabled: "disabled" in meta ? meta.disabled : false,
      badge: "badge" in meta ? meta.badge : undefined,
    };
  });
}

export function copyPresetsAsAvatarRows(): ProfileAvatarPreset[] {
  return ACTIVATION_COPY.avatarPicker.presets.map((preset) => ({
    id: preset.id,
    label: preset.label,
    imageUrl: "",
    selectable: preset.selectable,
    laterPhase: preset.laterPhase,
    disabled: "disabled" in preset ? preset.disabled : false,
    badge: "badge" in preset ? preset.badge : undefined,
  }));
}

export function firstSelectableAvatarId(avatars: ProfileAvatarPreset[]): string | null {
  const hit = avatars.find((a) => isAvatarPresetSelectable(a.id));
  return hit?.id ?? null;
}

export function normalizeProfileForForm(profile: ActivationProfile): ActivationProfile {
  const race = isRaceSelectableForProfile(profile.race) ? profile.race : SELECTABLE_PROFILE_RACE_ID;
  const avatar = isAvatarPresetSelectable(profile.avatar) ? profile.avatar : "";
  return {
    ...profile,
    race,
    avatar,
  };
}

export type ProfileSubmitValidation =
  | { ok: true; profile: ActivationProfile }
  | { ok: false; message: string };

/** PUT /api/profile accepts Dulo rider only and selectable avatars only. */
export function validateProfileForSubmit(profile: ActivationProfile): ProfileSubmitValidation {
  if (!isRaceSelectableForProfile(profile.race)) {
    return { ok: false, message: ELIGIBILITY_COPY.races.laterPhaseHelper };
  }
  if (!profile.avatar || !isAvatarPresetSelectable(profile.avatar)) {
    return { ok: false, message: ACTIVATION_COPY.avatarPicker.laterPhaseHelper };
  }
  return {
    ok: true,
    profile: {
      displayName: profile.displayName.trim(),
      race: SELECTABLE_PROFILE_RACE_ID,
      avatar: profile.avatar,
    },
  };
}