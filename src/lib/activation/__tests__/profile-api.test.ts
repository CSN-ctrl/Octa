import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  fetchProfileAvatars,
  fetchProfileRaces,
  parseProfileAvatars,
  parseProfileRaces,
  saveActivationProfile,
} from "@/lib/activation/profile";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import type { ProfileAvatarOption, ProfileRaceOption } from "@/lib/activation/profile";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "tok" } } }),
    },
  },
}));

vi.mock("@/lib/onboarding-api-config", () => ({
  getOnboardingApiBase: () => "https://onboarding.test",
}));

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

const races: ProfileRaceOption[] = [
  { id: "dulo_rider", label: "Dulo rider", enabled: true },
  { id: "zytherian_shadow_reaper", label: "Later phase", enabled: false },
];

const avatars: ProfileAvatarOption[] = [
  { id: "avatar_preset_01", label: "One", imageUrl: "https://x/1.png", enabled: true },
  { id: "avatar_preset_06", label: "Later phase", imageUrl: "https://x/6.png", enabled: false },
];

describe("profile API (#29 e0a0293)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("parses races and avatars lists with enabled flags", () => {
    expect(
      parseProfileRaces({
        races: [
          { id: "dulo_rider", label: "Dulo rider", enabled: true },
          { id: "zytherian_shadow_reaper", label: "Later phase", enabled: false },
        ],
      }),
    ).toEqual(races);
    expect(
      parseProfileAvatars({
        avatars: [
          { id: "avatar_preset_01", label: "One", imageUrl: "https://x/1.png", enabled: true },
          { id: "avatar_preset_06", label: "Later phase", imageUrl: "https://x/6.png", enabled: false },
        ],
      }),
    ).toEqual(avatars);
  });

  it("GET races returns registry_unconfigured on 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        json({ error: "profile_registry_unconfigured" }, false, 503),
      ),
    );
    const res = await fetchProfileRaces();
    expect(res.status).toBe("registry_unconfigured");
  });

  it("GET avatars returns unavailable on network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const res = await fetchProfileAvatars();
    expect(res.status).toBe("unavailable");
  });

  it("maps PUT invalid_input", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json({ error: "invalid_input" }, false, 400)),
    );
    const res = await saveActivationProfile(
      { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_01" },
      { races, avatars },
    );
    expect(res).toMatchObject({
      status: "invalid_input",
      message: ACTIVATION_PENDING_COPY.profileInvalidInput,
    });
  });

  it("maps PUT race_disabled and avatar_disabled", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ error: "race_disabled" }, false, 400))
      .mockResolvedValueOnce(json({ error: "avatar_disabled" }, false, 400));
    vi.stubGlobal("fetch", fetchMock);

    const raceRes = await saveActivationProfile(
      { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_01" },
      { races, avatars },
    );
    expect(raceRes.status).toBe("race_disabled");

    const avatarRes = await saveActivationProfile(
      { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_01" },
      { races, avatars },
    );
    expect(avatarRes.status).toBe("avatar_disabled");
  });

  it("maps PUT profile_registry_unconfigured", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        json({ error: "profile_registry_unconfigured" }, false, 503),
      ),
    );
    const res = await saveActivationProfile(
      { displayName: "A", race: "dulo_rider", avatar: "avatar_preset_01" },
      { races, avatars },
    );
    expect(res.status).toBe("registry_unconfigured");
  });
});