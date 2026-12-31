import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 1.72;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v42-crown-local";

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
float topGrad = smoothstep(0.12, 0.92, vPaintedCanopyUv.y);
vec3 saraktCrimsonMul = vec3(0.902, 0.173, 0.102);
float nightTintMix = uNightCanopy * (1.0 - uDuskCanopy * 0.92);
vec3 dayVioletTop = vec3(0.82, 0.72, 0.96);
vec3 dayVioletUnder = vec3(0.32, 0.18, 0.52);
diffuseColor.rgb = mix(dayVioletUnder, dayVioletTop, topGrad * 0.82 + 0.12);
if (nightTintMix > 0.04) {
  vec3 tintBase = saraktCanopyTex.rgb * saraktTintTex.rgb;
  vec3 crimsonLit = tintBase * mix(vec3(1.15, 0.92, 0.9), saraktCrimsonMul, 0.94);
  float crimsonBody = nightTintMix * saraktAlphaEdge * (1.0 - saraktSolidCrown * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, crimsonLit, crimsonBody * 0.92);
  diffuseColor.rgb += saraktCrimsonMul * nightTintMix * saraktAlphaEdge * (1.0 - saraktSolidCrown) * 0.22;
}
vec3 saraktPlum = vec3(0.165, 0.078, 0.251);
vec3 duskMidViolet = vec3(0.541, 0.275, 0.847);
vec3 duskSkyFill = vec3(0.478, 0.216, 0.867);
float litShape = saraktAlphaEdge;
float duskShade = uDuskCanopy * (1.0 - litShape * 0.22);
diffuseColor.rgb = mix(diffuseColor.rgb, duskMidViolet, duskShade * 0.92 * (1.0 - saraktSolidCrown * 0.35));
diffuseColor.rgb += duskSkyFill * uDuskCanopy * (0.34 + litShape * 0.28) * (1.0 - saraktSolidCrown) * (1.0 - uNightCanopy * 0.92);
float nightPlumMix = uNightCanopy * (1.0 - litShape) * (1.0 - nightTintMix * 0.85);
diffuseColor.rgb = mix(diffuseColor.rgb, saraktPlum, nightPlumMix * 0.28 * (1.0 - uDuskCanopy * 0.75));
vec3 nightCrownViolet = vec3(0.29, 0.14, 0.45);
float nightShade = uNightCanopy * (1.0 - uDuskCanopy * 0.82);
diffuseColor.rgb = mix(diffuseColor.rgb, nightCrownViolet, nightShade * (1.0 - saraktSolidCrown) * (1.0 - nightTintMix * 0.92) * 0.55);
diffuseColor.rgb *= 1.0 + uDuskCanopy * (0.82 + litShape * 0.38);
diffuseColor.rgb += uDuskCanopy * vec3(0.2, 0.13, 0.26) * (0.38 + litShape * 0.48);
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
float saraktViewRim = smoothstep(0.08, 0.72, 1.0 - saraktNdV);
float saraktAlphaEdgeE = smoothstep(0.48, 0.05, diffuseColor.a);
float saraktClusterFringe = saraktAlphaEdgeE * (1.0 - step(0.78, diffuseColor.a));
float saraktCrownRim = max(saraktViewRim, saraktClusterFringe);
float saraktNightRimBoost = uNightCanopy * (1.0 - uDuskCanopy * 0.35);
totalEmissiveRadiance += saraktCrimsonGlow * saraktCrownRim * saraktNightRimBoost * uTipGlow * 16.5;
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
    if (shader.uniforms.uPaintedTintAlbedo) {
      shader.uniforms.uPaintedTintAlbedo.value = tint;
    }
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
    material.color.copy(DAY_VIOLET).lerp(new Color("#a878f0"), Math.min(1, dusk * 1.15));
    material.emissive.set("#9a5ae8").multiplyScalar(dusk * 0.28);
    material.emissiveIntensity = dusk * 1.25;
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
    dusk > 0.12 ? dusk * 0.22 : n < 0.12 ? 0 : 0.38 + nightForShader * (0.48 + 0.35 * scale),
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