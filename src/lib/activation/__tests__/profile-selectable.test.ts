import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  firstSelectableAvatarId,
  isAvatarPresetSelectable,
  isRaceSelectableForProfile,
  mergeApiAvatarsWithCopyPresets,
  validateProfileForSubmit,
} from "@/lib/activation/profile-selectable";
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";
import { saveActivationProfile } from "@/lib/activation/profile";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "tok" } } }),
    },
  },
}));

describe("profile-selectable", () => {
  it("marks Zytherian Shadow Reaper race as not selectable", () => {
    expect(isRaceSelectableForProfile("dulo_rider")).toBe(true);
    expect(isRaceSelectableForProfile("zytherian_shadow_reaper")).toBe(false);
  });

  it("marks later-phase avatars from copy as not selectable", () => {
    expect(isAvatarPresetSelectable("avatar_dulo_01")).toBe(true);
    expect(isAvatarPresetSelectable("avatar_zytherian_06")).toBe(false);
  });

  it("merges API avatars with copy later-phase flags", () => {
    const merged = mergeApiAvatarsWithCopyPresets([
      { id: "avatar_dulo_02", label: "From API", imageUrl: "https://example.com/a.png" },
      { id: "avatar_zytherian_03", label: "Shadow", imageUrl: "https://example.com/z.png" },
    ]);
    expect(merged[0]).toMatchObject({ selectable: true, laterPhase: false });
    expect(merged[1]).toMatchObject({
      selectable: false,
      laterPhase: true,
      disabled: true,
      badge: "Later phase",
    });
  });

  it("picks first selectable avatar for defaults", () => {
    const id = firstSelectableAvatarId(
      mergeApiAvatarsWithCopyPresets([
        { id: "avatar_zytherian_01", label: "Z", imageUrl: "" },
        { id: "avatar_dulo_04", label: "D", imageUrl: "" },
      ]),
    );
    expect(id).toBe("avatar_dulo_04");
  });

  it("validateProfileForSubmit rejects later-phase race and avatar", () => {
    expect(
      validateProfileForSubmit({
        displayName: "Test",
        race: "zytherian_shadow_reaper",
        avatar: "avatar_dulo_01",
      }).ok,
    ).toBe(false);
    expect(
      validateProfileForSubmit({
        displayName: "Test",
        race: "dulo_rider",
        avatar: "avatar_zytherian_02",
      }).ok,
    ).toBe(false);
    const ok = validateProfileForSubmit({
      displayName: "Test",
      race: "dulo_rider",
      avatar: "avatar_dulo_01",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.profile.race).toBe("dulo_rider");
    }
  });
});

describe("saveActivationProfile", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("never PUTs zytherian race or later-phase avatar", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const blocked = await saveActivationProfile({
      displayName: "Blocked",
      race: "zytherian_shadow_reaper",
      avatar: "avatar_dulo_01",
    });
    expect(blocked.status).toBe("error");
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "{}",
    });
    await saveActivationProfile({
      displayName: "Ok",
      race: "dulo_rider",
      avatar: "avatar_dulo_01",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      displayName: "Ok",
      race: "dulo_rider",
      avatar: "avatar_dulo_01",
    });
  });
});