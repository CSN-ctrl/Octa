import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { ActivationProfileStep } from "../ActivationOnboardingSteps";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import * as profileApi from "@/lib/activation/profile";

const races = [
  { id: "dulo_rider", label: "Dulo rider", enabled: true },
  { id: "zytherian_shadow_reaper", label: "Later phase", enabled: false },
];

const avatars = [
  { id: "avatar_preset_01", label: "Preset 1", imageUrl: "https://example.com/1.png", enabled: true },
  { id: "avatar_preset_06", label: "Later phase", imageUrl: "https://example.com/6.png", enabled: false },
];

describe("ActivationProfileStep", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(profileApi, "fetchProfileRaces").mockResolvedValue({ status: "ok", data: races });
    vi.spyOn(profileApi, "fetchProfileAvatars").mockResolvedValue({ status: "ok", data: avatars });
    vi.spyOn(profileApi, "fetchActivationProfile").mockResolvedValue({
      status: "ok",
      data: { displayName: "Tester", race: "zytherian_shadow_reaper", avatar: "avatar_preset_06" },
    });
    vi.spyOn(profileApi, "saveActivationProfile").mockResolvedValue({ status: "ok" });
  });

  it("renders server races and avatars; disabled rows are not selectable", async () => {
    render(<ActivationProfileStep onProgress={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByText("Dulo rider")).toBeInTheDocument();
      expect(screen.getAllByText("Later phase").length).toBeGreaterThan(0);
    });
    expect(document.querySelector('img[src="https://example.com/1.png"]')).toBeTruthy();
    const laterPhaseButtons = screen.getAllByRole("button", { name: "Later phase" });
    expect(laterPhaseButtons.length).toBeGreaterThan(0);
    expect(laterPhaseButtons.every((button) => button.hasAttribute("disabled"))).toBe(true);
    expect(screen.getByText(ACTIVATION_PENDING_COPY.profileSavedChoiceDisabled)).toBeInTheDocument();
  });

  it("shows retry when profile registry GET fails", async () => {
    vi.spyOn(profileApi, "fetchProfileRaces").mockResolvedValue({
      status: "registry_unconfigured",
    });
    vi.spyOn(profileApi, "fetchProfileAvatars").mockResolvedValue({ status: "ok", data: avatars });

    render(<ActivationProfileStep onProgress={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_PENDING_COPY.profileOptionsUnavailable)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Try again/i })).toBeInTheDocument();
  });

  it("refetches activation tasks after a successful save", async () => {
    const onTasksRefetch = vi.fn();
    render(<ActivationProfileStep onProgress={vi.fn()} onTasksRefetch={onTasksRefetch} />);
    await waitFor(() => expect(screen.getByText("Dulo rider")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /Save profile/i }));
    await waitFor(() => {
      expect(profileApi.saveActivationProfile).toHaveBeenCalled();
      expect(onTasksRefetch).toHaveBeenCalled();
    });
  });
});