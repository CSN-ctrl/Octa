import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 1.62;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v40-v3c";

/** Night shading in canopy shaders — dusk preset (19h) has high nightBlend; attenuate while uDusk is up. */
export function canopyNightShaderBlend(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  const dusk = duskHorizonStrength(cyclePhase);
  return n * (1 - dusk * 0.94);
}

const VERT_DECL = /* glsl */ `
varying vec2 vPaintedCanopyUv;
`;
const FRAG_DECL = /* glsl */ `
varying vec2 vPaintedCanopyUv;
`;
const VERT_ASSIGN = /* glsl */ `
#include <uv_vertex>
vPaintedCanopyUv = uv;
`;

const CANOPY_MAP_FRAGMENT = /* glsl */ `
vec4 saraktCanopyTex = texture2D(uPaintedAlbedo, vPaintedCanopyUv);
vec4 saraktTintTex = texture2D(uPaintedTintAlbedo, vPaintedCanopyUv);
float texSoftA = saraktCanopyTex.a * smoothstep(0.04, 0.28, saraktCanopyTex.a);
saraktCanopyTex.a = texSoftA;
diffuseColor *= saraktCanopyTex;
diffuseColor.a = texSoftA;
#ifdef USE_COLOR
diffuseColor.rgb *= vColor;
#endif
float saraktAlphaEdge = smoothstep(0.48, 0.05, diffuseColor.a);
float saraktSolidCrown = step(0.85, diffuseColor.a);
vec3 lilacTop = vec3(0.82, 0.72, 0.96);
vec3 violetUnder = vec3(0.32, 0.18, 0.52);
float topGrad = smoothstep(0.12, 0.92, vPaintedCanopyUv.y);
diffuseColor.rgb = mix(violetUnder, lilacTop, topGrad * 0.85 * (1.0 - uNightCanopy * 0.88) + 0.1);
diffuseColor.rgb *= mix(vec3(0.88, 0.82, 0.98), vec3(1.04, 1.0, 1.06), topGrad * 0.55);
vec3 saraktCrimsonMul = vec3(0.902, 0.173, 0.102);
float nightTintMix = uNightCanopy * (1.0 - uDuskCanopy * 0.35);
vec3 nightLit = saraktCanopyTex.rgb * saraktTintTex.rgb;
diffuseColor.rgb = mix(diffuseColor.rgb, nightLit * mix(vec3(1.0), saraktCrimsonMul, nightTintMix * 0.92), nightTintMix);
diffuseColor.rgb *= mix(vec3(0.85, 0.78, 0.95), vec3(1.0), saraktAlphaEdge * (1.0 - saraktSolidCrown * 0.85));
vec3 saraktPlum = vec3(0.165, 0.078, 0.251);
vec3 duskMidViolet = vec3(0.541, 0.275, 0.847);
vec3 duskSkyFill = vec3(0.478, 0.216, 0.867);
float litShape = saraktAlphaEdge;
float duskShade = uDuskCanopy * (1.0 - litShape * 0.22);
diffuseColor.rgb = mix(diffuseColor.rgb, duskMidViolet, duskShade * 0.92 * (1.0 - saraktSolidCrown * 0.35));
diffuseColor.rgb += duskSkyFill * uDuskCanopy * (0.34 + litShape * 0.28) * (1.0 - saraktSolidCrown) * (1.0 - uNightCanopy * 0.92);
diffuseColor.rgb *= mix(1.0, 0.82, uNightCanopy * 0.55 * (1.0 - uDuskCanopy * 0.65) * (1.0 - saraktSolidCrown * 0.7));
diffuseColor.rgb = mix(diffuseColor.rgb, saraktPlum, uNightCanopy * (1.0 - litShape) * 0.32 * (1.0 - uDuskCanopy * 0.75));
vec3 nightCrownViolet = vec3(0.29, 0.14, 0.45);
float nightShade = uNightCanopy * (1.0 - uDuskCanopy * 0.82);
diffuseColor.rgb = mix(diffuseColor.rgb, nightCrownViolet, nightShade * mix(0.86, 0.96, saraktSolidCrown));
diffuseColor.rgb = mix(diffuseColor.rgb, nightCrownViolet, saraktSolidCrown * uNightCanopy * 0.42);
`;

const DITHER_ALPHATEST = /* glsl */ `
#ifdef ALPHATEST
float saraktDither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
float saraktCut = 0.1 + saraktDither * 0.05;
if ( diffuseColor.a < saraktCut ) discard;
#endif
`;

const CANOPY_TIP_EMISSIVE = /* glsl */ `
#include <emissive_fragment>
vec3 saraktCrimsonGlow = vec3(0.902, 0.173, 0.102);
float saraktNdV = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
float saraktViewRim = smoothstep(0.12, 0.78, 1.0 - saraktNdV);
float saraktAlphaEdgeE = smoothstep(0.48, 0.05, diffuseColor.a);
float saraktClusterFringe = saraktAlphaEdgeE * (1.0 - step(0.8, diffuseColor.a));
float saraktCrownRim = max(saraktViewRim * 0.95, saraktClusterFringe);
float saraktNightRimBoost = uNightCanopy * (1.0 - uDuskCanopy * 0.4);
totalEmissiveRadiance += saraktCrimsonGlow * saraktCrownRim * saraktNightRimBoost * uTipGlow * 24.0;
`;

/** Painted v3c canopy shading (atlas alpha masks; night uses tint atlas × crimson + rim emissive). */
export function applyPaintedCanopyNightShaders(material: MeshStandardMaterial): void {
  const prevKey =
    typeof material.customProgramCacheKey === "function"
      ? material.customProgramCacheKey.bind(material)
      : null;
  material.customProgramCacheKey = () => {
    const mapId = material.map?.uuid ?? "nomap";
    const tintId =
      (material.userData.tintMap as Texture | undefined)?.uuid ?? "notint";
    return `${PAINTED_CANOPY_SHADER_CACHE}-${mapId}-${tintId}-${prevKey ? prevKey() : ""}`;
  };
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    const albedo = material.map ?? saraktShaderFallbackTexture();
    const tint =
      (material.userData.tintMap as Texture | undefined) ?? saraktShaderFallbackTexture();
    shader.uniforms.uPaintedAlbedo = { value: albedo };
    shader.uniforms.uPaintedTintAlbedo = { value: tint };
    shader.uniforms.uNightCanopy = { value: 0 };
    shader.uniforms.uDuskCanopy = { value: 0 };
    shader.uniforms.uTipGlow = { value: 0 };
    if (!shader.vertexShader.includes("vPaintedCanopyUv")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("vPaintedCanopyUv")) {
      const tipUniform = shader.fragmentShader.includes("uniform float uTipGlow")
        ? ""
        : "\nuniform float uTipGlow;";
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\n${FRAG_DECL}\nuniform sampler2D uPaintedAlbedo;\nuniform sampler2D uPaintedTintAlbedo;\nuniform float uNightCanopy;\nuniform float uDuskCanopy;${tipUniform}`,
      );
    }
    if (!shader.fragmentShader.includes("saraktCanopyTex")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", CANOPY_MAP_FRAGMENT);
    }
    if (!shader.fragmentShader.includes("saraktCrimsonGlow")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <emissive_fragment>", CANOPY_TIP_EMISSIVE);
    }
    if (!shader.fragmentShader.includes("saraktDither")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphatest_fragment>", DITHER_ALPHATEST);
    }
    material.userData.shader = shader;
    material.userData.tipGlowUniform = shader.uniforms.uTipGlow;
    material.userData.nightCanopyUniform = shader.uniforms.uNightCanopy;
    material.userData.duskCanopyUniform = shader.uniforms.uDuskCanopy;
  };
}

export function syncPaintedCanopyAlbedoUniform(material: MeshStandardMaterial, map: Texture | null): void {
  const shader = material.userData.shader as { uniforms: { uPaintedAlbedo?: { value: Texture } } } | undefined;
  const tex = map ?? saraktShaderFallbackTexture();
  if (shader?.uniforms?.uPaintedAlbedo) shader.uniforms.uPaintedAlbedo.value = tex;
}

export function syncPaintedCanopyTintUniform(material: MeshStandardMaterial, tint: Texture | null): void {
  material.userData.tintMap = tint ?? saraktShaderFallbackTexture();
  const shader = material.userData.shader as { uniforms: { uPaintedTintAlbedo?: { value: Texture } } } | undefined;
  const tex = tint ?? saraktShaderFallbackTexture();
  if (shader?.uniforms?.uPaintedTintAlbedo) shader.uniforms.uPaintedTintAlbedo.value = tex;
}

export function updatePaintedCanopyMaterialFrame(
  material: MeshStandardMaterial,
  cyclePhase: number,
  nightEmissiveScale: number,
  elapsedTime: number,
): void {
  const n = nightBlend(cyclePhase);
  const dusk = duskHorizonStrength(cyclePhase);
  const nightForShader = canopyNightShaderBlend(cyclePhase);
  const scale = Math.max(0.2, Math.min(1, nightEmissiveScale));

  if (dusk > 0.12) {
    material.color.copy(DAY_VIOLET).lerp(new Color("#8a46d8"), Math.min(1, dusk * 1.1));
    material.emissive.set("#8a46d8").multiplyScalar(dusk * 0.14);
    material.emissiveIntensity = dusk * 0.42;
  } else if (n < 0.08) {
    material.color.copy(DAY_VIOLET);
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
  } else {
    material.color.copy(DAY_VIOLET).lerp(NIGHT_PLUM, Math.min(1, n * 0.92));
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
  }

  const shader = material.userData.shader as
    | {
        uniforms: {
          uTime?: { value: number };
          uTipGlow?: { value: number };
          uNightCanopy?: { value: number };
          uDuskCanopy?: { value: number };
        };
      }
    | undefined;
  if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = elapsedTime;
  const tipVal = Math.min(
    MAX_CANOPY_EMISSIVE,
    dusk > 0.12 ? dusk * 0.22 : n < 0.12 ? 0 : 0.55 + nightForShader * (0.78 + 0.55 * scale),
  );
  const tip = material.userData.tipGlowUniform as { value: number } | undefined;
  if (tip) tip.value = tipVal;
  else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = tipVal;
  const nightU = material.userData.nightCanopyUniform as { value: number } | undefined;
  if (nightU) nightU.value = nightForShader;
  else if (shader?.uniforms?.uNightCanopy) shader.uniforms.uNightCanopy.value = nightForShader;
  const duskU = material.userData.duskCanopyUniform as { value: number } | undefined;
  if (duskU) duskU.value = dusk;
  else if (shader?.uniforms?.uDuskCanopy) shader.uniforms.uDuskCanopy.value = dusk;
}