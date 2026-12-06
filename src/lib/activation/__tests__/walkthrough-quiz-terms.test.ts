import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { completeActivationWalkthrough } from "@/lib/activation/walkthrough";
import { submitActivationQuiz } from "@/lib/activation/quiz";
import { acceptActivationTerms } from "@/lib/activation/terms";
import { parseActivationProfileSnapshot } from "@/lib/activation/profile";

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

describe("activation adapters (#29 @ 675414c)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("walkthrough POST parses completed true", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ completed: true })));
    const res = await completeActivationWalkthrough();
    expect(res).toEqual({ status: "ok", completed: true });
  });

  it("quiz POST maps walkthrough_required", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json({ error: "walkthrough_required" }, false, 409)),
    );
    const res = await submitActivationQuiz({ q1: "a" });
    expect(res).toEqual({ status: "walkthrough_required" });
  });

  it("terms POST maps terms_version_mismatch", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json({ error: "terms_version_mismatch" }, false, 409)),
    );
    const res = await acceptActivationTerms("old");
    expect(res).toEqual({ status: "terms_version_mismatch" });
  });

  it("profile GET allows null fields", () => {
    expect(
      parseActivationProfileSnapshot({ displayName: null, race: null, avatar: null }),
    ).toEqual({ displayName: null, race: null, avatar: null });
    expect(
      parseActivationProfileSnapshot({
        displayName: "A",
        race: "dulo_rider",
        avatar: "av1",
      }),
    ).toEqual({ displayName: "A", race: "dulo_rider", avatar: "av1" });
  });
});