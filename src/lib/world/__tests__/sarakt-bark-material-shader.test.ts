import { describe, expect, it } from "vitest";
import { MeshStandardMaterial } from "three";
import { applyPaintedBarkShader } from "@/lib/world/sarakt-bark-material-shader";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

describe("sarakt-bark-material-shader", () => {
  it("uses vSaraktBarkUv and uPaintedAlbedo instead of vMapUv", () => {
    const mat = new MeshStandardMaterial({ map: saraktShaderFallbackTexture() });
    applyPaintedBarkShader(mat);

    let fragmentShader = "#include <common>\n#include <map_fragment>";
    let vertexShader = "#include <common>\n#include <uv_vertex>";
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

    expect(vertexShader).toContain("vSaraktBarkUv");
    expect(fragmentShader).toContain("uPaintedAlbedo");
    expect(fragmentShader).toContain("vSaraktBarkUv");
    expect(fragmentShader).not.toContain("vMapUv");
    expect(uniforms.uPaintedAlbedo?.value).toBeTruthy();
  });
});