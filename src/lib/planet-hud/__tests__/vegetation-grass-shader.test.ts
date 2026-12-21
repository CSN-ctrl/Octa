import { describe, expect, it } from "vitest";
import { MeshStandardMaterial } from "three";
import {
  GRASS_WIND_SHADER_CACHE_KEY,
  applyGrassWindShader,
  grassWindVertexShaderDeclaresUTime,
} from "@/lib/planet-hud/vegetation-grass-shader";

describe("vegetation-grass-shader", () => {
  it("injects uniform float uTime after #include <common>", () => {
    const mat = new MeshStandardMaterial();
    applyGrassWindShader(mat);

    let vertexShader = "#include <common>\n#include <begin_vertex>";
    mat.onBeforeCompile?.(
      {
        uniforms: {},
        get vertexShader() {
          return vertexShader;
        },
        set vertexShader(v: string) {
          vertexShader = v;
        },
        fragmentShader: "",
      } as never,
      {} as never,
    );

    expect(grassWindVertexShaderDeclaresUTime(vertexShader)).toBe(true);
    expect(vertexShader).toContain("uTime");
    expect(mat.customProgramCacheKey?.()).toBe(GRASS_WIND_SHADER_CACHE_KEY);
  });
});