import { describe, expect, it } from "vitest";
import { MeshLambertMaterial } from "three";
import { applyPaintedTerrainSplatShader } from "@/lib/world/terrain-splat-shader";

describe("terrain-splat-shader", () => {
  it("injects uSoilMap and never references three.js map symbol", () => {
    const mat = new MeshLambertMaterial({ color: "#fff" });
    mat.userData.mossMap = null;
    mat.userData.pathMap = null;
    mat.userData.rockMap = null;
    mat.userData.veinsMap = null;
    applyPaintedTerrainSplatShader(mat);

    let fragmentShader = "#include <common>\n#include <map_fragment>";
    let vertexShader = "#include <common>\n#include <begin_vertex>";
    const uniforms: Record<string, { value: unknown }> = {};
    mat.onBeforeCompile?.(
      {
        uniforms,
        get vertexShader() {
          return vertexShader;
        },
        set vertexShader(v: string) {
          vertexShader = v;
        },
        get fragmentShader() {
          return fragmentShader;
        },
        set fragmentShader(v: string) {
          fragmentShader = v;
        },
      } as never,
      {} as never,
    );

    expect(fragmentShader).toContain("uniform sampler2D uSoilMap");
    expect(fragmentShader).toContain("saraktStochasticSample(uSoilMap");
    expect(fragmentShader).not.toContain("stochasticSample(map");
    expect(fragmentShader).not.toContain("texture2D( map");
    expect(uniforms.uSoilMap?.value).toBeTruthy();
    expect(mat.customProgramCacheKey?.()).toMatch(/sarakt-painted-terrain-splat-v\d+/);
    expect(fragmentShader).not.toContain("spawnMossBlob");
    expect(fragmentShader).toContain("mossBlend");
  });
});