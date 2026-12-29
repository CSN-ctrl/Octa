import { describe, expect, it } from "vitest";
import { PlaneGeometry } from "three";
import { applyAtlasRegion } from "@/lib/world/surface-flora-atlas-geometry";
import { GRASS_ATLAS_UV } from "@/lib/world/sarakt-world-texture-paths";

describe("applyAtlasRegion", () => {
  it("flips V when mapping into flipY atlas textures", () => {
    const geo = new PlaneGeometry(1, 1);
    applyAtlasRegion(geo, GRASS_ATLAS_UV, { flipTextureY: true });
    const uv = geo.attributes.uv;
  let vMin = Infinity;
  let vMax = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i);
    vMin = Math.min(vMin, v);
    vMax = Math.max(vMax, v);
  }
  expect(vMin).toBeCloseTo(GRASS_ATLAS_UV.v0, 3);
  expect(vMax).toBeCloseTo(GRASS_ATLAS_UV.v1, 3);
  });
});