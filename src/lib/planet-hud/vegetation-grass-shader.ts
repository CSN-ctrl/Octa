import type { MeshStandardMaterial } from "three";

export const GRASS_WIND_SHADER_CACHE_KEY = "sarakt-violet-grass-wind-instanced-v1";
export const FOLIAGE_WIND_SHADER_CACHE_KEY = "sarakt-violet-foliage-wind-v1";

const UTIME_COMMON_INJECT = /* glsl */ `uniform float uTime;`;

const WIND_INSTANCED_VERTEX_INJECT = /* glsl */ `
#include <begin_vertex>
float tip = clamp(position.y * 2.5, 0.0, 1.0);
float sway = sin(uTime * 1.8 + instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 7.0) * 0.018 * tip;
transformed.x += sway;
transformed.z += sway * 0.5;
`;

const WIND_FOLIAGE_VERTEX_INJECT = /* glsl */ `
#include <begin_vertex>
float tip = clamp(position.y * 2.5, 0.0, 1.0);
float sway = sin(uTime * 1.8 + position.x * 11.0 + position.z * 8.0) * 0.014 * tip;
transformed.x += sway;
transformed.z += sway * 0.45;
`;

function injectWindSway(material: MeshStandardMaterial, windInject: string, cacheKey: string): void {
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    if (!shader.vertexShader.includes("uniform float uTime")) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>\n${UTIME_COMMON_INJECT}`,
      );
    }
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", windInject);
    material.userData.shader = shader;
  };
}

/** Instanced grass / fern tufts — uses instanceMatrix for per-tuft phase. */
export function applyGrassWindShader(material: MeshStandardMaterial): void {
  injectWindSway(material, WIND_INSTANCED_VERTEX_INJECT, GRASS_WIND_SHADER_CACHE_KEY);
}

/** Non-instanced foliage cards on trees — model-space position for sway phase. */
export function applyFoliageWindShader(material: MeshStandardMaterial): void {
  injectWindSway(material, WIND_FOLIAGE_VERTEX_INJECT, FOLIAGE_WIND_SHADER_CACHE_KEY);
}

export function grassWindVertexShaderDeclaresUTime(vertexShader: string): boolean {
  const commonIdx = vertexShader.indexOf("#include <common>");
  const beginIdx = vertexShader.indexOf("#include <begin_vertex>");
  if (commonIdx === -1 || beginIdx === -1) return false;
  const header = vertexShader.slice(0, beginIdx);
  return /uniform\s+float\s+uTime\s*;/.test(header);
}