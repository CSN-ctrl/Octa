import { describe, expect, it } from "vitest";
import {
  isValidAvatarId,
  listAvatarsForApi,
  resolveAvatarImageUrl,
} from "../profile-wave1-config";

describe("GET /api/profile/avatars catalog", () => {
  it("returns allowlisted avatars with id, label, and imageUrl", () => {
    const avatars = listAvatarsForApi();
    expect(avatars.length).toBeGreaterThanOrEqual(4);
    for (const row of avatars) {
      expect(row.id).toMatch(/^avatar_placeholder_/);
      expect(row.label.length).toBeGreaterThan(0);
      expect(row.imageUrl).toContain("/profile/avatars/");
      expect(isValidAvatarId(row.id)).toBe(true);
    }
  });

  it("uses CDN base when PROFILE_AVATAR_IMAGE_BASE_URL is set", () => {
    const prev = process.env.PROFILE_AVATAR_IMAGE_BASE_URL;
    process.env.PROFILE_AVATAR_IMAGE_BASE_URL = "https://cdn.example.com/avatars";
    expect(resolveAvatarImageUrl("avatar-placeholder-01.png")).toBe(
      "https://cdn.example.com/avatars/avatar-placeholder-01.png",
    );
    process.env.PROFILE_AVATAR_IMAGE_BASE_URL = prev;
  });
});