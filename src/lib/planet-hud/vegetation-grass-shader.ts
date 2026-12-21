import type { MeshStandardMaterial } from "three";

export const GRASS_WIND_SHADER_CACHE_KEY = "sarakt-violet-grass-wind-v1";

const UTIME_COMMON_INJECT = /* glsl */ `uniform float uTime;`;

const WIND_VERTEX_INJECT = /* glsl */ `
#include <begin_vertex>
float tip = clamp(position.y * 2.5, 0.0, 1.0);
float sway = sin(uTime * 1.8 + instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 7.0) * 0.018 * tip;
transformed.x += sway;
transformed.z += sway * 0.5;
`;

/** Applies wind sway with a safe uTime uniform for Three.js program cache. */
export function applyGrassWindShader(material: MeshStandardMaterial): void {
  material.customProgramCacheKey = () => GRASS_WIND_SHADER_CACHE_KEY;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };

    if (!shader.vertexShader.includes("uniform float uTime")) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>\n${UTIME_COMMON_INJECT}`,
      );
    }

    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", WIND_VERTEX_INJECT);

    material.userData.shader = shader;
  };
}

export function grassWindVertexShaderDeclaresUTime(vertexShader: string): boolean {
  const commonIdx = vertexShader.indexOf("#include <common>");
  const beginIdx = vertexShader.indexOf("#include <begin_vertex>");
  if (commonIdx === -1 || beginIdx === -1) return false;
  const header = vertexShader.slice(0, beginIdx);
  return /uniform\s+float\s+uTime\s*;/.test(header);
}