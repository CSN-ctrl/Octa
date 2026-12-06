import { describe, expect, it } from "vitest";
import { mapAvatarsForApi, type ProfileAvatarRow } from "../profile-registry";

describe("profile avatars API mapping", () => {
  it("returns enabled on every avatar entry", () => {
    const rows: ProfileAvatarRow[] = [
      {
        avatar_id: "avatar_preset_01",
        label: "Preset 01",
        image_path: "avatar-preset-01.png",
        enabled_default: true,
        sort_order: 1,
      },
    ];
    const avatars = mapAvatarsForApi(rows, null);
    expect(avatars).toHaveLength(1);
    expect(avatars[0]).toEqual({
      id: "avatar_preset_01",
      label: "Preset 01",
      imageUrl: expect.stringContaining("avatar-preset-01.png"),
      enabled: true,
    });
  });
});