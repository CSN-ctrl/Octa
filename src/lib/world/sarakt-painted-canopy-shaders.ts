import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color, Vector3 } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import {
  readSaraktCanopyTexDebugForce,
  readSaraktRimDebugForce,
} from "@/lib/world/sarakt-surface-canopy-debug";
const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 0.88;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v71-pass71-crimson-attempt2";

/** Night shading in canopy shaders — dusk preset (19h) has high nightBlend; attenuate while uDusk is up. */
export function canopyNightShaderBlend(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  const dusk = duskHorizonStrength(cyclePhase);
  return n * (1 - dusk * 0.94);
}

const VERT_DECL = /* glsl */ `
varying vec2 vPaintedCanopyUv;
varying vec3 vSaraktModelPos;
varying vec3 vSaraktViewDir;
uniform vec3 uCrownCenter;
`;
const FRAG_DECL = /* glsl */ `
varying vec2 vPaintedCanopyUv;
varying vec3 vSaraktModelPos;
varying vec3 vSaraktViewDir;
uniform vec3 uCrownCenter;
`;
const VERT_ASSIGN = /* glsl */ `
#include <uv_vertex>
vPaintedCanopyUv = uv;
`;
const VERT_VIEWDIR = /* glsl */ `
vec4 saraktMvPosition = modelViewMatrix * vec4(transformed, 1.0);
vSaraktViewDir = normalize(-saraktMvPosition.xyz);
`;

const NORMAL_SPHERE = /* glsl */ `
#include <normal_fragment_maps>
vec3 saraktSphereN = normalize(vSaraktModelPos - uCrownCenter);
normal = normalize(mix(normal, saraktSphereN, 0.58));
`;

const CANOPY_MAP_FRAGMENT = /* glsl */ `
float saraktTintGlowAcc = 0.0;
vec4 saraktCanopyTex = texture2D(uPaintedAlbedo, vPaintedCanopyUv);
vec4 saraktTintTex = texture2D(uPaintedTintAlbedo, vPaintedCanopyUv);
float texSoftA = saraktCanopyTex.a * smoothstep(0.04, 0.28, saraktCanopyTex.a);
saraktCanopyTex.a = texSoftA;
diffuseColor.a = texSoftA;
if (uCanopyTexDebug > 0.5) {
  diffuseColor.rgb = saraktCanopyTex.rgb;
} else {
  vec3 paint = saraktCanopyTex.rgb;
  paint = mix(paint, saraktTintTex.rgb, 0.18);
  float cardGrad = smoothstep(0.1, 0.9, vPaintedCanopyUv.y);
  float hemUp = clamp(normalize(vSaraktModelPos - uCrownCenter).y * 0.5 + 0.5, 0.0, 1.0);
  float hem = mix(hemUp, cardGrad, 0.42);
  vec3 lavTop = vec3(0.78, 0.70, 0.94);
  vec3 vioUnder = vec3(0.28, 0.14, 0.48);
  vec3 hemTint = mix(vioUnder, lavTop, hem);
  diffuseColor.rgb = paint * hemTint * 1.42;
  #ifdef USE_COLOR
  diffuseColor.rgb *= vColor;
  #endif
  float saraktAlphaEdge = smoothstep(0.48, 0.05, texSoftA);
  float saraktSolidCrown = step(0.85, texSoftA);
  vec3 nightPlumLo = vec3(0.165, 0.094, 0.220);
  vec3 nightPlumHi = vec3(0.239, 0.122, 0.310);
  float tintLumaEarly = dot(saraktTintTex.rgb, vec3(0.299, 0.587, 0.114));
  float leafMaskEarly = tintLumaEarly * texSoftA * smoothstep(0.04, 0.38, tintLumaEarly);
  float nightBody = uNightCanopy * (1.0 - uDuskCanopy * 0.55);
  float nightBodyAtten = nightBody * (1.0 - leafMaskEarly * 0.78);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(nightPlumLo, nightPlumHi, hem * 0.72 + 0.16), nightBodyAtten * 0.32);
  vec3 duskPlum = mix(vec3(0.22, 0.12, 0.32), vec3(0.34, 0.18, 0.42), cardGrad);
  float litShape = saraktAlphaEdge;
  float duskShade = uDuskCanopy * (1.0 - litShape * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, duskPlum, duskShade * 0.62 * (1.0 - saraktSolidCrown * 0.22));
  diffuseColor.rgb = mix(diffuseColor.rgb, paint * 0.55 + nightPlumLo * 0.45, uNightCanopy * saraktAlphaEdge * 0.12 * (1.0 - leafMaskEarly * 0.85) * (1.0 - uDuskCanopy * 0.4));

  float tintLuma = dot(saraktTintTex.rgb, vec3(0.299, 0.587, 0.114));
  float leafMask = tintLuma * texSoftA * smoothstep(0.04, 0.38, tintLuma);
  vec2 radialXZ = vSaraktModelPos.xz - uCrownCenter.xz;
  float radialOut = clamp(length(radialXZ) * 0.52, 0.0, 1.0);
  float topBias = mix(cardGrad, hemUp, 0.52);
  float duskFade = 1.0 - uDuskCanopy * 0.52;
  float nightLeaf = uNightCanopy * duskFade;
  float edgeTop = topBias * 0.58 + radialOut * 0.42 + cardGrad * 0.22;
  float glowWeight = leafMask * (0.42 + edgeTop * 0.78);
  glowWeight = clamp(glowWeight * nightLeaf, 0.0, 1.0);
  vec3 nightLeafLo = vec3(0.753, 0.282, 0.565);
  vec3 nightLeafHi = vec3(0.898, 0.392, 0.667);
  vec3 nightLeafCol = mix(nightLeafLo, nightLeafHi, edgeTop * 0.82 + 0.12);
  float glowMix = glowWeight * (1.08 + topBias * 0.32 + radialOut * 0.22);
  diffuseColor.rgb = mix(diffuseColor.rgb, nightLeafCol, glowMix * 1.28);
  diffuseColor.rgb = mix(diffuseColor.rgb, nightLeafHi, glowWeight * edgeTop * 0.58);
  diffuseColor.rgb = max(diffuseColor.rgb, nightLeafLo * glowWeight * 1.05);
  saraktTintGlowAcc = glowWeight * (0.96 + topBias * 0.48 + radialOut * 0.42);
  if (uRimDebug > 0.5) {
    diffuseColor.rgb = vec3(1.0, 0.0, 0.0);
    saraktTintGlowAcc = 0.0;
  }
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
vec3 saraktLeafEmissive = mix(vec3(0.753, 0.282, 0.565), vec3(0.898, 0.392, 0.667), clamp(saraktTintGlowAcc * 1.22, 0.0, 1.0));
float saraktEmissiveAmt = saraktTintGlowAcc * uNightCanopy * (1.0 - uDuskCanopy * 0.4);
if (uRimDebug > 0.5) {
  totalEmissiveRadiance += vec3(1.0, 0.0, 0.0) * diffuseColor.a * 0.35;
} else {
  totalEmissiveRadiance += saraktLeafEmissive * saraktEmissiveAmt * 0.84;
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
    shader.uniforms.uCanopyTexDebug = { value: 0 };
    shader.uniforms.uCrownCenter = { value: new Vector3(0, 1.2, 0) };
    if (!shader.vertexShader.includes("vPaintedCanopyUv")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", VERT_ASSIGN);
    }
    if (!shader.vertexShader.includes("vSaraktModelPos = transformed")) {
      const modelPosLine = "vSaraktModelPos = transformed;";
      if (shader.vertexShader.includes("transformed.z += sway * 0.45;")) {
        shader.vertexShader = shader.vertexShader.replace(
          "transformed.z += sway * 0.45;",
          `transformed.z += sway * 0.45;\n${modelPosLine}`,
        );
      } else {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${modelPosLine}`,
        );
      }
    }
    if (!shader.vertexShader.includes("vSaraktViewDir = normalize")) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `${VERT_VIEWDIR}\n#include <project_vertex>`,
      );
    }
    if (!shader.fragmentShader.includes("vPaintedCanopyUv")) {
      const tipUniform = shader.fragmentShader.includes("uniform float uTipGlow")
        ? ""
        : "\nuniform float uTipGlow;";
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\n${FRAG_DECL}\nuniform sampler2D uPaintedAlbedo;\nuniform sampler2D uPaintedTintAlbedo;\nuniform float uNightCanopy;\nuniform float uDuskCanopy;\nuniform float uRimDebug;\nuniform float uCanopyTexDebug;${tipUniform}`,
      );
    }
    if (!shader.fragmentShader.includes("saraktCanopyTex")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", CANOPY_MAP_FRAGMENT);
    }
    if (!shader.fragmentShader.includes("saraktLeafEmissive")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <emissive_fragment>", CANOPY_TIP_EMISSIVE);
    }
    if (!shader.fragmentShader.includes("saraktDither")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphatest_fragment>", DITHER_ALPHATEST);
    }
    if (!shader.fragmentShader.includes("saraktSphereN")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        NORMAL_SPHERE,
      );
    }
    material.userData.shader = shader;
    material.userData.saraktCanopyCompiled = PAINTED_CANOPY_SHADER_CACHE;
    material.userData.tipGlowUniform = shader.uniforms.uTipGlow;
    material.userData.nightCanopyUniform = shader.uniforms.uNightCanopy;
    material.userData.duskCanopyUniform = shader.uniforms.uDuskCanopy;
    material.userData.rimDebugUniform = shader.uniforms.uRimDebug;
    material.userData.canopyTexDebugUniform = shader.uniforms.uCanopyTexDebug;
    material.userData.crownCenterUniform = shader.uniforms.uCrownCenter;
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
    material.color.set("#f4f0fc");
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
  } else {
    // Shader map/tint owns night plum; emissiveIntensity must stay >0 so rim emissive in the shader is not zeroed.
    material.color.set("#ffffff");
    material.emissive.set("#000000");
    material.emissiveIntensity = nightForShader > 0.42 ? 1 : 0;
  }

  const shader = material.userData.shader as
    | {
        uniforms: {
          uTime?: { value: number };
          uTipGlow?: { value: number };
          uNightCanopy?: { value: number };
          uDuskCanopy?: { value: number };
          uRimDebug?: { value: number };
          uCanopyTexDebug?: { value: number };
        };
      }
    | undefined;
  if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = elapsedTime;
  const tipVal = Math.min(
    MAX_CANOPY_EMISSIVE,
    dusk > 0.12
      ? dusk * 0.1
      : n < 0.12
        ? 0
        : Math.max(0.22, nightForShader * (0.28 + 0.12 * scale)),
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
  if (rimDbg > 0.5) {
    material.color.set("#ff1a12");
    material.emissive.set("#ff1a12");
    material.emissiveIntensity = 1.15;
    return;
  }
  const texDbg = readSaraktCanopyTexDebugForce();
  const texU = material.userData.canopyTexDebugUniform as { value: number } | undefined;
  if (texU) texU.value = texDbg;
  else if (shader?.uniforms?.uCanopyTexDebug) shader.uniforms.uCanopyTexDebug.value = texDbg;

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    const compiled = material.userData.saraktCanopyCompiled as string | undefined;
    if (compiled) root.dataset.saraktCanopyOnBeforeCompile = compiled;
    if (n > 0.38) {
      root.dataset.saraktCanopyShaderCache = PAINTED_CANOPY_SHADER_CACHE;
      root.dataset.saraktCanopyNightUniform = nightForShader.toFixed(3);
      root.dataset.saraktCanopyEmissiveIntensity = String(material.emissiveIntensity);
      root.dataset.saraktCanopyRimGlowUniform = tipVal.toFixed(3);
    }
  }
}

export function syncPaintedCanopyCrownCenterUniform(
  material: MeshStandardMaterial,
  crownCenter: Vector3,
): void {
  const shader = material.userData.shader as
    | { uniforms: { uCrownCenter?: { value: Vector3 } } }
    | undefined;
  const u = material.userData.crownCenterUniform as { value: Vector3 } | undefined;
  if (u) u.value.copy(crownCenter);
  else if (shader?.uniforms?.uCrownCenter) {
    const v = shader.uniforms.uCrownCenter.value;
    if (v && typeof (v as Vector3).copy === "function") {
      (v as Vector3).copy(crownCenter);
    } else {
      shader.uniforms.uCrownCenter.value = crownCenter;
    }
  }
}