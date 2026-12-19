import { afterEach, describe, expect, it } from "vitest";
import {
  effectiveEnabled,
  envEnabledAvatarsOverride,
  envEnabledRacesOverride,
  isStoredProfileComplete,
  mapAvatarsForApi,
  mapRacesForApi,
  type ProfileAvatarRow,
  type ProfileRaceRow,
  validateProfilePutSelection,
} from "../profile-registry";

const SAMPLE_RACES: ProfileRaceRow[] = [
  { race_id: "dulo_rider", label: "Dulo Rider", enabled_default: true, sort_order: 1 },
  { race_id: "zytherian_shadow_reaper", label: "Later phase", enabled_default: false, sort_order: 2 },
];

const SAMPLE_AVATARS: ProfileAvatarRow[] = [
  {
    avatar_id: "avatar_preset_01",
    label: "Preset 01",
    image_path: "avatar-preset-01.png",
    enabled_default: true,
    sort_order: 1,
  },
  {
    avatar_id: "avatar_preset_06",
    label: "Preset 06",
    image_path: "avatar-preset-06.png",
    enabled_default: false,
    sort_order: 6,
  },
];

describe("profile registry", () => {
  afterEach(() => {
    delete process.env.PROFILE_ENABLED_RACES;
    delete process.env.PROFILE_ENABLED_AVATARS;
  });

  it("maps races with enabled defaults", () => {
    const races = mapRacesForApi(SAMPLE_RACES, null);
    expect(races).toEqual([
      { id: "dulo_rider", label: "Dulo Rider", enabled: true },
      { id: "zytherian_shadow_reaper", label: "Later phase", enabled: false },
    ]);
  });

  it("env PROFILE_ENABLED_RACES overrides enabled set", () => {
    process.env.PROFILE_ENABLED_RACES = "zytherian_shadow_reaper";
    const races = mapRacesForApi(SAMPLE_RACES, envEnabledRacesOverride());
    expect(races.find((r) => r.id === "dulo_rider")?.enabled).toBe(false);
    expect(races.find((r) => r.id === "zytherian_shadow_reaper")?.enabled).toBe(true);
  });

  it("maps avatars with imageUrl and enabled", () => {
    const avatars = mapAvatarsForApi(SAMPLE_AVATARS, null);
    expect(avatars[0]).toMatchObject({
      id: "avatar_preset_01",
      enabled: true,
      imageUrl: expect.stringContaining("avatar-preset-01.png"),
    });
    expect(avatars[1]?.enabled).toBe(false);
  });

  it("env PROFILE_ENABLED_AVATARS overrides avatar enabled", () => {
    process.env.PROFILE_ENABLED_AVATARS = "avatar_preset_06";
    const allow = envEnabledAvatarsOverride();
    expect(effectiveEnabled("avatar_preset_06", false, allow)).toBe(true);
    expect(effectiveEnabled("avatar_preset_01", true, allow)).toBe(false);
  });

  it("validateProfilePutSelection returns race_disabled and avatar_disabled", () => {
    const races = mapRacesForApi(SAMPLE_RACES, null);
    const avatars = mapAvatarsForApi(SAMPLE_AVATARS, null);

    expect(validateProfilePutSelection(races, avatars, "missing", "avatar_preset_01")).toEqual({
      ok: false,
      error: "invalid_input",
      message: "Unknown race id",
    });

    expect(
      validateProfilePutSelection(races, avatars, "zytherian_shadow_reaper", "avatar_preset_01"),
    ).toEqual({
      ok: false,
      error: "race_disabled",
      message: "Race is not selectable yet",
    });

    expect(validateProfilePutSelection(races, avatars, "dulo_rider", "avatar_preset_06")).toEqual({
      ok: false,
      error: "avatar_disabled",
      message: "Avatar preset is not selectable yet",
    });

    expect(validateProfilePutSelection(races, avatars, "dulo_rider", "avatar_preset_01")).toEqual({
      ok: true,
    });
  });

  it("isStoredProfileComplete false when stored race or avatar becomes disabled", () => {
    const races = mapRacesForApi(SAMPLE_RACES, null);
    const avatars = mapAvatarsForApi(SAMPLE_AVATARS, null);
    expect(isStoredProfileComplete("Ada", "dulo_rider", "avatar_preset_01", races, avatars)).toBe(
      true,
    );
    expect(
      isStoredProfileComplete("Ada", "zytherian_shadow_reaper", "avatar_preset_01", races, avatars),
    ).toBe(false);
    expect(isStoredProfileComplete("Ada", "dulo_rider", "avatar_preset_06", races, avatars)).toBe(
      false,
    );
  });
});