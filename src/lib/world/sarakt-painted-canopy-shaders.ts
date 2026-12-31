import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import { readSaraktRimDebugForce } from "@/lib/world/sarakt-surface-rim-debug";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 0.88;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v51-flake-cull";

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
if (texSoftA < 0.052) discard;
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
vec3 dayVioletTop = vec3(0.82, 0.72, 0.96);
vec3 dayVioletUnder = vec3(0.32, 0.18, 0.52);
diffuseColor.rgb = mix(dayVioletUnder, dayVioletTop, topGrad * 0.82 + 0.12);
vec3 nightPlumLo = vec3(0.165, 0.094, 0.220);
vec3 nightPlumHi = vec3(0.239, 0.122, 0.310);
float nightBody = uNightCanopy * (1.0 - uDuskCanopy * 0.55);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(nightPlumLo, nightPlumHi, topGrad * 0.65 + 0.18), nightBody * 0.94);
vec3 duskPlum = mix(vec3(0.22, 0.12, 0.32), vec3(0.34, 0.18, 0.42), topGrad);
float litShape = saraktAlphaEdge;
float duskShade = uDuskCanopy * (1.0 - litShape * 0.35);
diffuseColor.rgb = mix(diffuseColor.rgb, duskPlum, duskShade * 0.78 * (1.0 - saraktSolidCrown * 0.25));
diffuseColor.rgb = mix(diffuseColor.rgb, saraktCanopyTex.rgb * 0.42 + nightPlumLo * 0.58, uNightCanopy * saraktAlphaEdge * 0.35 * (1.0 - uDuskCanopy * 0.4));
float saraktRimAlphaE = smoothstep(0.55, 0.03, diffuseColor.a);
float saraktRimBody = smoothstep(0.08, 0.62, diffuseColor.a);
float saraktRimFringe = saraktRimAlphaE * (1.0 - saraktRimBody);
float saraktRimDx = dFdx(diffuseColor.a);
float saraktRimDy = dFdy(diffuseColor.a);
float saraktRimScreen = smoothstep(0.012, 0.24, sqrt(saraktRimDx * saraktRimDx + saraktRimDy * saraktRimDy));
float saraktRimMask = clamp(max(saraktRimFringe, saraktRimScreen * saraktRimAlphaE), 0.0, 1.0);
float saraktRimThin = pow(saraktRimMask, 1.55);
float saraktRimEdge = smoothstep(0.42, 0.04, diffuseColor.a) * (1.0 - smoothstep(0.0, 0.78, diffuseColor.a));
float saraktRimNight = max(saraktRimThin, saraktRimEdge * 0.88) * uNightCanopy * (1.0 - uDuskCanopy * 0.32);
vec3 saraktRimColor = vec3(0.92, 0.14, 0.08);
float saraktRimAmt = clamp(saraktRimNight * 3.05, 0.0, 0.96);
if (uRimDebug > 0.5) {
  saraktRimColor = vec3(1.0, 0.0, 0.0);
  saraktRimAmt = 0.0;
}
diffuseColor.rgb = mix(diffuseColor.rgb, saraktRimColor, saraktRimAmt);
if (uRimDebug > 0.5) {
  diffuseColor.rgb = vec3(1.0, 0.0, 0.0);
}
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
float saraktAlphaEdgeE = smoothstep(0.55, 0.03, diffuseColor.a);
float saraktLobeBody = smoothstep(0.08, 0.62, diffuseColor.a);
float saraktLobeFringe = saraktAlphaEdgeE * (1.0 - saraktLobeBody);
float saraktAdx = dFdx(diffuseColor.a);
float saraktAdy = dFdy(diffuseColor.a);
float saraktScreenEdge = smoothstep(0.015, 0.2, sqrt(saraktAdx * saraktAdx + saraktAdy * saraktAdy));
float saraktCardRim = max(saraktLobeFringe, saraktScreenEdge * saraktAlphaEdgeE);
float saraktNdV = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
saraktCardRim = max(saraktCardRim, smoothstep(0.82, 0.35, 1.0 - saraktNdV) * saraktAlphaEdgeE * 0.55);
float saraktCrownRim = pow(clamp(saraktCardRim, 0.0, 1.0), 1.45) * 0.85;
float saraktNightRimBoost = uNightCanopy * (1.0 - uDuskCanopy * 0.28);
vec3 saraktGlowCol = vec3(0.95, 0.16, 0.09);
float saraktGlowAmt = saraktCrownRim * saraktNightRimBoost * max(uTipGlow, 0.38) * 5.2;
if (uRimDebug > 0.5) {
  totalEmissiveRadiance += vec3(1.0, 0.0, 0.0) * diffuseColor.a * 1.8;
} else {
  totalEmissiveRadiance += saraktGlowCol * saraktGlowAmt;
}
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
    shader.uniforms.uRimDebug = { value: 0 };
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
        `#include <common>\n${FRAG_DECL}\nuniform sampler2D uPaintedAlbedo;\nuniform sampler2D uPaintedTintAlbedo;\nuniform float uNightCanopy;\nuniform float uDuskCanopy;\nuniform float uRimDebug;${tipUniform}`,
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
    material.userData.rimDebugUniform = shader.uniforms.uRimDebug;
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
    material.color.copy(DAY_VIOLET).lerp(new Color("#5c3878"), Math.min(1, dusk * 0.85));
    material.emissive.set("#3a2850");
    material.emissiveIntensity = dusk * 0.12;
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
          uRimDebug?: { value: number };
        };
      }
    | undefined;
  if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = elapsedTime;
  const tipVal = Math.min(
    MAX_CANOPY_EMISSIVE,
    dusk > 0.12 ? dusk * 0.12 : n < 0.12 ? 0 : nightForShader * (0.52 + 0.18 * scale),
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
  const rimDbg = readSaraktRimDebugForce();
  const rimU = material.userData.rimDebugUniform as { value: number } | undefined;
  if (rimU) rimU.value = rimDbg;
  else if (shader?.uniforms?.uRimDebug) shader.uniforms.uRimDebug.value = rimDbg;
}