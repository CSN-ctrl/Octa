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

const GRASS_TIP_EMISSIVE_CACHE_KEY = "sarakt-violet-grass-tip-emissive-v6";

const SHRUB_SOFT_ALPHA = /* glsl */ `
#ifdef USE_UV
vec2 saraktShrubCenter = vUv - vec2(0.5, 0.42);
float saraktShrubRound = 1.0 - smoothstep(0.1, 0.62, length(saraktShrubCenter * vec2(0.92, 1.22)));
diffuseColor.a *= saraktShrubRound;
float saraktShrubNight = clamp(uTipGlow * 2.2, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.24, 0.52), saraktShrubNight * (0.42 + (1.0 - saraktShrubRound) * 0.25));
#endif
`;

const SHRUB_DITHER_ALPHATEST = /* glsl */ `
#ifdef ALPHATEST
float saraktShrubDither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
float saraktShrubCut = 0.01 + saraktShrubDither * 0.18;
if ( diffuseColor.a < saraktShrubCut ) discard;
#endif
`;

const TIP_EMISSIVE_FRAGMENT_INJECT = /* glsl */ `
#include <emissive_fragment>
float saraktTipMask = smoothstep(0.72, 0.96, vUv.y);
float saraktEdgeMask = 1.0 - smoothstep(0.08, 0.58, diffuseColor.a);
vec3 saraktShrubCrimson = vec3(0.902, 0.173, 0.102);
float saraktShrubFresnel = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.15);
totalEmissiveRadiance += saraktShrubCrimson * (saraktTipMask * 0.45 + saraktEdgeMask * 0.85 + saraktShrubFresnel * 0.55) * uTipGlow;
`;

/** Night glow on blade tips / cutout edges only (not full-card emissive sheets). */
export function applyGrassTipEmissiveMask(material: MeshStandardMaterial): void {
  const cacheKey = `${GRASS_TIP_EMISSIVE_CACHE_KEY}-${GRASS_WIND_SHADER_CACHE_KEY}`;
  const prevKey = material.customProgramCacheKey;
  const prevCompile = material.onBeforeCompile;
  material.customProgramCacheKey = () => {
    const base = prevKey?.() ?? cacheKey;
    return `${base}-${GRASS_TIP_EMISSIVE_CACHE_KEY}`;
  };
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    if (!shader.fragmentShader.includes("uniform float uTipGlow")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\nuniform float uTipGlow;`,
      );
    }
    if (!shader.fragmentShader.includes("saraktTipMask")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissive_fragment>",
        TIP_EMISSIVE_FRAGMENT_INJECT,
      );
    }
    if (!shader.fragmentShader.includes("saraktShrubRound")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>\n${SHRUB_SOFT_ALPHA}`,
      );
    }
    if (!shader.fragmentShader.includes("saraktShrubDither")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <alphatest_fragment>",
        SHRUB_DITHER_ALPHATEST,
      );
    }
    shader.uniforms.uTipGlow = { value: 0 };
    material.userData.shader = shader;
    material.userData.tipGlowUniform = shader.uniforms.uTipGlow;
  };
}

/** Instanced grass / fern tufts — uses instanceMatrix for per-tuft phase. */
export function applyGrassWindShader(material: MeshStandardMaterial): void {
  injectWindSway(material, WIND_INSTANCED_VERTEX_INJECT, GRASS_WIND_SHADER_CACHE_KEY);
}

/** Wind + tip-only emissive mask for grounded surface cover. */
export function applyInstancedGroundCoverShaders(material: MeshStandardMaterial): void {
  applyGrassWindShader(material);
  applyGrassTipEmissiveMask(material);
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