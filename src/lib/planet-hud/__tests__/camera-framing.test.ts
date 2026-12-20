import { describe, expect, it } from "vitest";
import {
  OVERVIEW_HERO_CAMERA,
  overviewHeroFraming,
} from "@/lib/planet-hud/camera-framing";

describe("overviewHeroFraming", () => {
  it("uses elevated north-facing hero camera on desktop", () => {
    const { camera, target } = overviewHeroFraming(16 / 9);
    expect(camera.y).toBeGreaterThan(OVERVIEW_HERO_CAMERA.y - 0.05);
    expect(camera.z).toBeGreaterThan(3.8);
    expect(target.y).toBeGreaterThan(0);
  });

  it("pulls back further on portrait mobile", () => {
    const desktop = overviewHeroFraming(16 / 9);
    const portrait = overviewHeroFraming(9 / 16);
    expect(portrait.camera.length()).toBeGreaterThan(desktop.camera.length());
  });
});