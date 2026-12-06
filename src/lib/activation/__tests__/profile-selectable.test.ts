import { describe, expect, it } from "vitest";
import {
  firstEnabledAvatarId,
  firstEnabledRaceId,
  isAvatarEnabled,
  isRaceEnabled,
  reconcileProfileWithServerOptions,
  validateProfileForSubmit,
} from "@/lib/activation/profile-selectable";
import type { ProfileAvatarOption, ProfileRaceOption } from "@/lib/activation/profile";

const SAMPLE_RACES: ProfileRaceOption[] = [
  { id: "dulo_rider", label: "Dulo rider", enabled: true },
  { id: "zytherian_shadow_reaper", label: "Later phase", enabled: false },
];

const SAMPLE_AVATARS: ProfileAvatarOption[] = [
  { id: "avatar_preset_01", label: "Preset 1", imageUrl: "https://example.com/1.png", enabled: true },
  { id: "avatar_preset_06", label: "Later phase", imageUrl: "https://example.com/6.png", enabled: false },
];

describe("profile-selectable (server-driven)", () => {
  it("respects enabled flags from server lists", () => {
    expect(isRaceEnabled(SAMPLE_RACES, "dulo_rider")).toBe(true);
    expect(isRaceEnabled(SAMPLE_RACES, "zytherian_shadow_reaper")).toBe(false);
    expect(isAvatarEnabled(SAMPLE_AVATARS, "avatar_preset_01")).toBe(true);
    expect(isAvatarEnabled(SAMPLE_AVATARS, "avatar_preset_06")).toBe(false);
  });

  it("picks first enabled ids for defaults", () => {
    expect(firstEnabledRaceId(SAMPLE_RACES)).toBe("dulo_rider");
    expect(firstEnabledAvatarId(SAMPLE_AVATARS)).toBe("avatar_preset_01");
  });

  it("clears stored ids that are now disabled", () => {
    const reconciled = reconcileProfileWithServerOptions(
      {
        displayName: "Player",
        race: "zytherian_shadow_reaper",
        avatar: "avatar_preset_06",
      },
      SAMPLE_RACES,
      SAMPLE_AVATARS,
    );
    expect(reconciled.savedRaceDisabled).toBe(true);
    expect(reconciled.savedAvatarDisabled).toBe(true);
    expect(reconciled.profile.race).toBe("dulo_rider");
    expect(reconciled.profile.avatar).toBe("avatar_preset_01");
  });

  it("validateProfileForSubmit rejects disabled selections", () => {
    expect(
      validateProfileForSubmit(
        { displayName: "A", race: "zytherian_shadow_reaper", avatar: "avatar_preset_01" },
        SAMPLE_RACES,
        SAMPLE_AVATARS,
      ).ok,
    ).toBe(false);
    expect(
      validateProfileForSubmit(
        { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_06" },
        SAMPLE_RACES,
        SAMPLE_AVATARS,
      ).ok,
    ).toBe(false);
    const ok = validateProfileForSubmit(
      { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_01" },
      SAMPLE_RACES,
      SAMPLE_AVATARS,
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.profile).toEqual({
        displayName: "A",
        race: "dulo_rider",
        avatar: "avatar_preset_01",
      });
    }
  });
});