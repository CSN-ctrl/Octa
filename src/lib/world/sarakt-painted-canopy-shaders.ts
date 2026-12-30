import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 0.6;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v11";

const VERT_DECL = /* glsl */ `varying vec2 vPaintedCanopyUv;`;
const VERT_ASSIGN = /* glsl */ `
#include <uv_vertex>
vPaintedCanopyUv = uv;
`;

const CANOPY_MAP_FRAGMENT = /* glsl */ `
vec4 saraktCanopyTex = texture2D(uPaintedAlbedo, vPaintedCanopyUv);
diffuseColor *= saraktCanopyTex;
#ifdef USE_COLOR
diffuseColor.rgb *= vColor;
#endif
float saraktAlphaEdge = smoothstep(0.55, 0.06, diffuseColor.a);
float saraktCanopyTip = smoothstep(0.38, 0.92, vPaintedCanopyUv.y);
vec3 lilacTop = vec3(0.68, 0.52, 0.86);
vec3 violetUnder = vec3(0.42, 0.26, 0.62);
float topGrad = smoothstep(0.18, 0.9, vPaintedCanopyUv.y);
diffuseColor.rgb = mix(violetUnder, lilacTop, topGrad * 0.78 + 0.14);
diffuseColor.rgb *= mix(vec3(0.85, 0.78, 0.95), vec3(1.0), saraktAlphaEdge);
vec3 saraktPlum = vec3(0.165, 0.078, 0.251);
vec3 duskViolet = vec3(0.32, 0.16, 0.48);
float litShape = saraktAlphaEdge;
diffuseColor.rgb *= mix(1.0, 0.78, uNightCanopy * 0.65);
diffuseColor.rgb = mix(diffuseColor.rgb, saraktPlum, uNightCanopy * (1.0 - litShape) * 0.42);
diffuseColor.rgb = mix(diffuseColor.rgb, duskViolet, uDuskCanopy * (1.0 - litShape * 0.55) * 0.65);
`;

const CANOPY_TIP_EMISSIVE = /* glsl */ `
#include <emissive_fragment>
float saraktTipMask = smoothstep(0.68, 0.94, vPaintedCanopyUv.y);
float saraktFringeMask = 1.0 - smoothstep(0.28, 0.58, diffuseColor.a);
vec3 saraktCrimsonGlow = vec3(0.902, 0.173, 0.102);
totalEmissiveRadiance = saraktCrimsonGlow * saraktTipMask * saraktFringeMask * uTipGlow;
`;

/** Plum interior + tip/fringe crimson emissive (no flat material.emissive sheets). */
export function applyPaintedCanopyNightShaders(material: MeshStandardMaterial): void {
  const prevKey =
    typeof material.customProgramCacheKey === "function"
      ? material.customProgramCacheKey.bind(material)
      : null;
  material.customProgramCacheKey = () => {
    const mapId = material.map?.uuid ?? "nomap";
    return `${PAINTED_CANOPY_SHADER_CACHE}-${mapId}-${prevKey ? prevKey() : ""}`;
  };
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    const albedo = material.map ?? saraktShaderFallbackTexture();
    shader.uniforms.uPaintedAlbedo = { value: albedo };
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
        `#include <common>\n${VERT_DECL}\nuniform sampler2D uPaintedAlbedo;\nuniform float uNightCanopy;\nuniform float uDuskCanopy;${tipUniform}`,
      );
    }
    if (!shader.fragmentShader.includes("saraktCanopyTex")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", CANOPY_MAP_FRAGMENT);
    }
    if (!shader.fragmentShader.includes("saraktTipMask")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <emissive_fragment>", CANOPY_TIP_EMISSIVE);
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

export function updatePaintedCanopyMaterialFrame(
  material: MeshStandardMaterial,
  cyclePhase: number,
  nightEmissiveScale: number,
  elapsedTime: number,
): void {
  const n = nightBlend(cyclePhase);
  const dusk = duskHorizonStrength(cyclePhase);
  const scale = Math.max(0.2, Math.min(1, nightEmissiveScale));

  if (n < 0.08) {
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
  const tipVal = Math.min(MAX_CANOPY_EMISSIVE, n * (0.72 + 0.28 * scale));
  const tip = material.userData.tipGlowUniform as { value: number } | undefined;
  if (tip) tip.value = tipVal;
  else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = tipVal;
  const nightU = material.userData.nightCanopyUniform as { value: number } | undefined;
  if (nightU) nightU.value = n;
  else if (shader?.uniforms?.uNightCanopy) shader.uniforms.uNightCanopy.value = n;
  const duskU = material.userData.duskCanopyUniform as { value: number } | undefined;
  if (duskU) duskU.value = dusk;
  else if (shader?.uniforms?.uDuskCanopy) shader.uniforms.uDuskCanopy.value = dusk;
}