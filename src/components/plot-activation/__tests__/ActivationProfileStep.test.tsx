import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ActivationProfileStep } from "../ActivationOnboardingSteps";
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { mergeApiAvatarsWithCopyPresets } from "@/lib/activation/profile-selectable";

vi.mock("@/lib/activation/profile", () => ({
  fetchActivationProfile: vi.fn().mockResolvedValue({
    status: "ok",
    data: { displayName: null, race: null, avatar: null },
  }),
  fetchProfileAvatarPresets: vi.fn().mockResolvedValue({
    status: "ok",
    data: [
      { id: "avatar_dulo_01", label: "Dulo rider 1", imageUrl: "https://example.com/d1.png" },
      { id: "avatar_zytherian_01", label: "Zytherian Shadow Reaper 1", imageUrl: "https://example.com/z1.png" },
    ],
  }),
  saveActivationProfile: vi.fn().mockResolvedValue({ status: "ok" }),
  applyProfileSnapshotPrefill: (
    current: { displayName: string; race: string; avatar: string },
    snapshot: { displayName: string | null; race: string | null; avatar: string | null },
  ) => ({
    displayName: snapshot.displayName ?? current.displayName,
    race: snapshot.race ?? current.race,
    avatar: snapshot.avatar ?? current.avatar,
  }),
}));

describe("ActivationProfileStep", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses copy where Zytherian race is disabled for later phase", () => {
    const shadow = ELIGIBILITY_COPY.races.options.find((o) => o.id === "zytherianShadowReaper");
    expect(shadow?.selectable).toBe(false);
    expect(shadow?.badge).toBe(ELIGIBILITY_COPY.races.laterPhaseLabel);
  });

  it("marks API Zytherian avatars disabled via copy merge", () => {
    const merged = mergeApiAvatarsWithCopyPresets([
      { id: "avatar_zytherian_01", label: "From API", imageUrl: "https://example.com/z.png" },
    ]);
    expect(merged[0]).toMatchObject({
      selectable: false,
      laterPhase: true,
      disabled: true,
      badge: ACTIVATION_COPY.avatarPicker.laterPhaseLabel,
    });
  });

  it("shows later-phase helper for disabled avatars from API", async () => {
    render(<ActivationProfileStep onProgress={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.avatarPicker.laterPhaseHelper)).toBeInTheDocument();
      expect(screen.getByText(ELIGIBILITY_COPY.races.finishHelper)).toBeInTheDocument();
    });
  });
});