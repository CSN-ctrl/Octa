import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { Color } from "three";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 0.72;
export const PAINTED_CANOPY_SHADER_CACHE = "sarakt-painted-canopy-v24";

/** Night shading in canopy shaders — dusk preset (19h) has high nightBlend; attenuate while uDusk is up. */
export function canopyNightShaderBlend(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  const dusk = duskHorizonStrength(cyclePhase);
  return n * (1 - dusk * 0.94);
}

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
float saraktAlphaEdge = smoothstep(0.48, 0.02, diffuseColor.a);
float saraktSolidCrown = step(0.88, diffuseColor.a);
float saraktCanopyTip = smoothstep(0.38, 0.92, vPaintedCanopyUv.y);
vec3 lilacTop = vec3(0.68, 0.52, 0.86);
vec3 violetUnder = vec3(0.42, 0.26, 0.62);
float topGrad = smoothstep(0.18, 0.9, vPaintedCanopyUv.y);
diffuseColor.rgb = mix(violetUnder, lilacTop, topGrad * 0.78 * (1.0 - uNightCanopy * 0.92) + 0.14 * (1.0 - uNightCanopy * 0.75));
diffuseColor.rgb *= mix(vec3(0.85, 0.78, 0.95), vec3(1.0), saraktAlphaEdge * (1.0 - saraktSolidCrown * 0.85));
vec3 saraktPlum = vec3(0.165, 0.078, 0.251);
vec3 duskMidViolet = vec3(0.541, 0.275, 0.847);
vec3 duskSkyFill = vec3(0.478, 0.216, 0.867);
float litShape = saraktAlphaEdge;
float duskShade = uDuskCanopy * (1.0 - litShape * 0.22);
diffuseColor.rgb = mix(diffuseColor.rgb, duskMidViolet, duskShade * 0.92 * (1.0 - saraktSolidCrown * 0.35));
diffuseColor.rgb += duskSkyFill * uDuskCanopy * (0.34 + litShape * 0.28) * (1.0 - saraktSolidCrown);
diffuseColor.rgb = max(diffuseColor.rgb, duskMidViolet * uDuskCanopy * litShape * 0.42 * (1.0 - saraktSolidCrown * 0.6));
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
float saraktCut = 0.012 + saraktDither * 0.11;
if ( diffuseColor.a < saraktCut ) discard;
#endif
`;

const CANOPY_TIP_EMISSIVE = /* glsl */ `
#include <emissive_fragment>
float saraktAlphaEdgeE = smoothstep(0.48, 0.02, diffuseColor.a);
float litShapeE = saraktAlphaEdgeE;
totalEmissiveRadiance += vec3(0.541, 0.275, 0.847) * uDuskCanopy * (0.38 + litShapeE * 0.45);
float saraktOuterFringe = 1.0 - smoothstep(0.08, 0.45, diffuseColor.a);
float saraktSilhouetteFringe = smoothstep(0.42, 0.9, saraktAlphaEdgeE);
float saraktTopFringe = smoothstep(0.58, 0.94, vPaintedCanopyUv.y);
float saraktSolidCrownE = step(0.88, diffuseColor.a);
float saraktCrimsonMask = clamp(
  max(saraktOuterFringe * 1.05, saraktSilhouetteFringe * 0.92) * (0.62 + saraktTopFringe * 0.38)
    + saraktTopFringe * saraktSolidCrownE * uNightCanopy * 0.78,
  0.0,
  1.0
);
vec3 saraktCrimsonGlow = vec3(0.902, 0.173, 0.102);
float saraktCrimsonDrive = max(
  saraktCrimsonMask,
  saraktTopFringe * saraktSolidCrownE * uNightCanopy * 0.72
);
totalEmissiveRadiance += saraktCrimsonGlow * saraktCrimsonDrive * uTipGlow * 1.85;
float saraktFresnel = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.35);
totalEmissiveRadiance += saraktCrimsonGlow * saraktFresnel * saraktSolidCrownE * uNightCanopy * uTipGlow * 1.28;
totalEmissiveRadiance += saraktCrimsonGlow * saraktTopFringe * saraktSolidCrownE * uTipGlow * 0.4;
`;

const CANOPY_CRIMSON_DIFFUSE = /* glsl */ `
vec3 saraktViewDirC = normalize(vViewPosition);
vec3 saraktNrmC = normalize(normal);
float saraktRimLitC = pow(1.0 - clamp(dot(saraktNrmC, saraktViewDirC), 0.0, 1.0), 2.05);
vec3 saraktCrimsonTint = vec3(0.902, 0.173, 0.102);
float saraktCrownRimMask = max(step(0.88, diffuseColor.a), saraktAlphaEdge);
diffuseColor.rgb += saraktCrimsonTint * saraktRimLitC * max(uNightCanopy, 0.55) * uTipGlow * 0.52 * saraktCrownRimMask;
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
    if (!shader.fragmentShader.includes("saraktCrimsonMask")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <emissive_fragment>", CANOPY_TIP_EMISSIVE);
    }
    if (!shader.fragmentShader.includes("saraktRimLitC")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>\n${CANOPY_CRIMSON_DIFFUSE}`,
      );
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
    dusk > 0.12 ? dusk * 0.38 : n < 0.12 ? 0 : 0.55 + nightForShader * (0.62 + 0.5 * scale),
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