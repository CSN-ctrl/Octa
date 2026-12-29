import { describe, expect, it } from "vitest";
import { Matrix4, Quaternion, Vector3 } from "three";
import { placeSurfaceFloraMatrices } from "@/lib/world/surface-flora-placement";
import {
  SURFACE_GROUND_COVER_MIN_RADIUS,
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";

describe("placeSurfaceFloraMatrices", () => {
  it("allows ground cover inside the 3 m tree clear radius", () => {
    const mats = placeSurfaceFloraMatrices(400, {
      seed: 7,
      tier: "medium",
      species: "grass",
      intimateSpawnFraction: 0.3,
      nearSpawnFraction: 0.55,
    });
    expect(mats.length).toBeGreaterThan(350);
    const inner = mats.filter((m) => {
      const pos = new Vector3();
      const rot = new Quaternion();
      const scale = new Vector3();
      m.decompose(pos, rot, scale);
      const d = distXZFromSpawn(pos.x, pos.z);
      return d >= SURFACE_GROUND_COVER_MIN_RADIUS && d < 3;
    });
    expect(inner.length).toBeGreaterThan(80);
  });

  it("never places closer than ground-cover minimum radius", () => {
    const mats = placeSurfaceFloraMatrices(200, { seed: 3, tier: "low", species: "fern" });
    for (const m of mats) {
      const pos = new Vector3();
      const rot = new Quaternion();
      const scale = new Vector3();
      m.decompose(pos, rot, scale);
      expect(distXZFromSpawn(pos.x, pos.z)).toBeGreaterThanOrEqual(SURFACE_GROUND_COVER_MIN_RADIUS - 0.001);
      expect(Number.isFinite(pos.x)).toBe(true);
      expect(pos.x).not.toBe(SURFACE_SPAWN_X);
      expect(pos.z).not.toBe(SURFACE_SPAWN_Z);
    }
  });
});