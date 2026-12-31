import type { MeshLambertMaterial } from "three";
import type { Texture } from "three";
import { V3_TERRAIN_TILE_REPEAT } from "@/lib/world/sarakt-world-v3-texture-loader";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import {
  CANOPY_SHADE_TERRAIN_EXTENT,
  canopyShadeFallbackTexture,
} from "@/lib/world/sarakt-canopy-shade-mask";

const CACHE_KEY = "sarakt-painted-terrain-splat-v62-midfield-ground-paint";

/** ~1 path tile per 2.4 m world space */
const PATH_WORLD_REPEAT = 0.42;

const VERT_DECL = /* glsl */ `varying vec3 vSaraktWorldPos;`;
const VERT_ASSIGN = /* glsl */ `
#include <begin_vertex>
vSaraktWorldPos = (modelMatrix * vec4( transformed, 1.0 )).xyz;
`;

const FRAG_DECL = /* glsl */ `
varying vec3 vSaraktWorldPos;
uniform sampler2D uSoilMap;
uniform sampler2D mossMap;
uniform sampler2D pathMap;
uniform sampler2D rockMap;
uniform sampler2D veinsMap;
uniform float uTile;
uniform float uPathTile;
uniform vec2 uSpawnXZ;
uniform float uNight;
uniform float uVeinPulse;
uniform float uTime;
uniform sampler2D uCanopyShade;
uniform float uShadeExtent;

float saraktHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float saraktNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = saraktHash(i);
  float b = saraktHash(i + vec2(1.0, 0.0));
  float c = saraktHash(i + vec2(0.0, 1.0));
  float d = saraktHash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec2 saraktRot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
vec4 saraktStochasticSample(sampler2D tex, vec2 worldXZ, float baseRep) {
  vec2 cell = floor(worldXZ * baseRep);
  float rnd = saraktHash(cell);
  float ang = rnd * 6.28318530718;
  vec2 offset = vec2(saraktHash(cell + 1.7), saraktHash(cell + 4.3)) * 0.35;
  vec2 p = saraktRot(worldXZ * baseRep + offset, ang);
  return texture2D(tex, fract(p));
}
vec4 soilMacroSample(vec2 worldXZ) {
  float macroTint = 0.9 + 0.18 * saraktNoise(worldXZ * 0.011 + vec2(3.0, 9.0));
  vec4 a = saraktStochasticSample(uSoilMap, worldXZ, uTile * 1.12);
  vec4 b = saraktStochasticSample(uSoilMap, saraktRot(worldXZ, 1.3) + vec2(4.0, 1.5), uTile * 0.94);
  vec4 blended = mix(a, b, 0.35 + 0.3 * saraktNoise(worldXZ * 0.05));
  blended.rgb *= macroTint;
  return blended;
}
vec4 mossMacroSample(vec2 worldXZ) {
  vec4 a = saraktStochasticSample(mossMap, worldXZ, uTile * 1.05);
  vec4 b = saraktStochasticSample(mossMap, worldXZ + vec2(7.2, 2.1), uTile * 0.88);
  return mix(a, b, smoothstep(0.25, 0.75, saraktNoise(worldXZ * 0.042)));
}
vec4 soilAlignedSample(sampler2D tex, vec2 worldXZ) {
  return texture2D(tex, fract(worldXZ * uTile));
}
float saraktLuma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}
`;

const FRAG_SPLAT = /* glsl */ `
vec2 xz = vSaraktWorldPos.xz;
float spawnDist = length(xz - uSpawnXZ);
float nearSpawn = smoothstep(26.0, 6.0, spawnDist);
vec4 soilC = soilMacroSample(xz);
vec4 mossC = mossMacroSample(xz);
vec4 rockC = saraktStochasticSample(rockMap, xz, uTile * 0.9);
vec4 veinC = soilAlignedSample(veinsMap, xz);

vec2 fromSpawn = xz - uSpawnXZ;
float pathAlong = -fromSpawn.y;
float pathWander = sin(pathAlong * 0.19 + 0.4) * 1.65;
float pathAcross = abs(fromSpawn.x - pathWander);

float pathEdgeN1 = saraktNoise(xz * 1.65 + vec2(2.0, 5.0));
float pathEdgeN2 = saraktNoise(xz * 3.4 + vec2(pathEdgeN1 * 4.5, 1.3));
float wornAcross = pathAcross + (pathEdgeN1 - 0.5) * 0.48 + (pathEdgeN2 - 0.5) * 0.26;
float trailCore = smoothstep(1.72, 0.26, wornAcross);
trailCore *= smoothstep(-2.5, 0.8, pathAlong);
trailCore *= 1.0 - smoothstep(34.0, 46.0, pathAlong);
trailCore = pow(clamp(trailCore, 0.0, 1.0), 0.74);

float edgeRipple = saraktNoise(xz * 0.62 + vec2(4.0, 1.8));
float edgeCut = smoothstep(0.22, 0.76, edgeRipple + trailCore * 0.52);
float pathMask = trailCore * mix(0.88, 1.0, edgeCut);
float pathMossFeather = smoothstep(1.02, 1.62, wornAcross + pathEdgeN2 * 0.18) * (1.0 - pathMask);
pathMask *= 1.0 - pathMossFeather * 0.62;

vec4 pathTile = texture2D(pathMap, fract(xz * uPathTile));

float rockMacro = saraktNoise(xz * 0.028 + vec2(1.5, 7.0));
float rockMask = smoothstep(0.62, 0.88, rockMacro) * (1.0 - pathMask * 0.88);

vec3 plumSoil = vec3(0.165, 0.102, 0.255);
vec3 soilBase = mix(plumSoil, soilC.rgb * 0.58, 0.88);
float nearCam = smoothstep(16.0, 2.8, spawnDist);
float nearSoilVar = smoothstep(16.0, 4.0, spawnDist);
soilBase = mix(soilBase, soilC.rgb * (0.78 + saraktNoise(xz * 0.22) * 0.32), nearSoilVar * 0.88);
soilBase = mix(soilBase, mix(vec3(0.22, 0.13, 0.32), vec3(0.34, 0.22, 0.42), saraktNoise(xz * 0.55)), nearSoilVar * 0.48);
soilBase *= 1.0 + nearCam * 0.14;
float midFarDist = smoothstep(10.0, 52.0, spawnDist);
float groundMacroA = saraktNoise(xz * 0.048 + vec2(3.2, 8.5));
float groundMacroB = saraktNoise(xz * 0.092 + vec2(groundMacroA * 4.0, 1.8));
vec3 plumField = vec3(0.2, 0.11, 0.34);
vec3 vioField = vec3(0.34, 0.2, 0.48);
vec3 groundPaint = mix(plumField, vioField, groundMacroA * 0.62 + groundMacroB * 0.38);
soilBase = mix(soilBase, soilBase * 0.82 + groundPaint * 0.55, midFarDist * (0.34 + groundMacroB * 0.22));
vec3 col = soilBase;
col = mix(col, rockC.rgb * 0.9, rockMask * 0.72);

float mossA = saraktNoise(xz * 0.09 + vec2(4.0, 11.0));
float mossB = saraktNoise(xz * 0.15 + vec2(19.0, 3.0));
float mossC2 = saraktNoise(xz * 0.24 + vec2(7.0, 15.0));
float mossField = mossA * 0.5 + mossB * 0.32 + mossC2 * 0.18;
float mossBlend = smoothstep(0.42, 0.82, mossField);
mossBlend *= smoothstep(0.18, 0.48, mossField + mossB * 0.35);
mossBlend *= 1.0 - clamp(pathMask * 1.08, 0.0, 1.0);
float nearPatch = smoothstep(18.0, 3.5, spawnDist);
mossBlend = max(mossBlend, nearPatch * (0.62 + mossField * 0.78) * (1.0 - pathMask * 0.92));
mossBlend *= smoothstep(2.0, 24.0, spawnDist) * 0.42 + 0.48;
col *= 1.0 + nearPatch * 0.44;

float soilL = saraktLuma(col);
vec3 violetMoss = mix(mossC.rgb, vec3(0.62, 0.5, 0.86), 0.48 + mossField * 0.28);
vec3 mossTex = mix(col, violetMoss * vec3(0.58, 0.52, 0.7), 0.68);
mossTex = mix(mossTex, violetMoss * 1.06, nearPatch * 0.55);
float mossL = saraktLuma(mossTex);
float mossCap = soilL * 1.28;
if (mossL > mossCap) mossTex *= mossCap / max(mossL, 0.001);
col = mix(col, mossTex, mossBlend * mossBlend);

float nearMoss15 = smoothstep(15.0, 2.0, spawnDist);
vec2 mossWarp = vec2(
  saraktNoise(xz * 0.19 + vec2(2.0, 5.0)),
  saraktNoise(xz * 0.19 + vec2(9.0, 1.5))
);
vec2 wxz = xz + (mossWarp - 0.5) * 3.4;
float patchF1 = saraktNoise(wxz * 0.46);
float patchF2 = saraktNoise(wxz * 0.94 + vec2(patchF1 * 2.1, patchF1 * 0.6));
float patchF3 = saraktNoise(wxz * 1.82 + vec2(patchF2, patchF1 * 1.25));
float patchField = patchF1 * 0.5 + patchF2 * 0.32 + patchF3 * 0.18;
float patchRipple = saraktNoise(xz * 2.35 + vec2(patchF2 * 5.5, patchF3 * 4.2));
float nearMossPatchMix =
  smoothstep(0.46, 0.64, patchField + patchRipple * 0.24) *
  smoothstep(0.8, 0.5, patchField + patchF3 * 0.34);
nearMossPatchMix *= nearMoss15 * (1.0 - pathMask * 0.9);
float pathEdge = smoothstep(2.5, 0.38, pathAcross) * smoothstep(-1.5, 8.0, pathAlong);
nearMossPatchMix = max(
  nearMossPatchMix,
  pathEdge * nearMoss15 * smoothstep(0.48, 0.72, patchField + patchRipple * 0.18) * (1.0 - pathMask) * 0.62
);
vec4 patchMossTex = mossMacroSample(xz + mossWarp * 0.42);
vec3 nearMossPatchCol = patchMossTex.rgb;
nearMossPatchCol *= vec3(0.58, 1.02, 0.62);
nearMossPatchCol = mix(
  nearMossPatchCol,
  vec3(0.62, 0.44, 0.86) * (0.78 + patchMossTex.g * 0.48 + patchMossTex.b * 0.22),
  0.62
);
nearMossPatchCol = max(nearMossPatchCol, vec3(0.48, 0.32, 0.72) * 0.82);

float pathVarLo = saraktNoise(xz * 0.44 + vec2(7.0, 2.2));
float pathVarHi = saraktNoise(xz * 0.91 + vec2(pathVarLo * 3.0, 4.8));
vec3 pathLav = mix(vec3(0.58, 0.54, 0.7), vec3(0.76, 0.72, 0.88), pathVarLo);
vec3 pathGrey = mix(vec3(0.46, 0.44, 0.52), vec3(0.58, 0.56, 0.64), pathVarHi);
vec3 pathPaint = mix(pathLav, pathGrey, smoothstep(0.32, 0.7, saraktNoise(xz * 0.28 + 5.5)));
vec3 pathCol = mix(pathTile.rgb, pathPaint, 0.68) * (1.1 + pathVarLo * 0.16 + pathVarHi * 0.08);
pathCol += vec3(0.05, 0.04, 0.06) * smoothstep(0.4, 0.85, pathVarHi);
float pathMix = clamp(pathMask, 0.0, 1.0);
float pathL = saraktLuma(pathCol);
col = mix(col, pathCol, pathMix);
col = mix(col, mossTex, pathMossFeather * (1.0 - pathMix) * 0.68);
float outL = saraktLuma(col);
if (pathMix < 0.35 && outL > pathL * 0.86) {
  col *= (pathL * 0.82) / max(outL, 0.001);
}

float ao = 0.88 + 0.12 * saraktNoise(xz * 0.038);
col *= mix(ao, min(ao + 0.14, 1.02), nearCam * 0.72);

float veinLuma = max(veinC.r, max(veinC.g, veinC.b)) * (0.55 + veinC.a * 0.45);
vec3 veinViolet = vec3(0.541, 0.275, 0.847);
vec3 veinCrimson = vec3(0.902, 0.173, 0.102);
vec3 veinLine = mix(veinViolet * veinLuma * 0.35, veinCrimson * veinLuma, uNight);
float veinPulse = 0.55 + 0.45 * sin(uTime * 1.15 + xz.x * 0.42 + xz.y * 0.38);
vec3 veinGlow = veinLine * (0.06 + uNight * (0.32 + veinLuma * 0.42)) * (1.0 - nearSpawn * 0.88);
veinGlow *= mix(1.0, veinPulse, uNight * uVeinPulse * 0.85);
col += veinGlow;

col = mix(col, col * vec3(0.88, 0.84, 0.96), uNight * 0.08 * (1.0 - nearCam * 0.82) * (1.0 - nearMossPatchMix * 0.92));
col = mix(col, nearMossPatchCol, nearMossPatchMix * 0.88);

// Canopy shade mask disabled — was a diagonal seam on path/ground at lower right.

diffuseColor.rgb = col;
`;

function samplerUniform(tex: Texture | null | undefined) {
  return { value: tex ?? saraktShaderFallbackTexture() };
}

export function applyPaintedTerrainSplatShader(material: MeshLambertMaterial): void {
  const prevKey =
    typeof material.customProgramCacheKey === "function"
      ? material.customProgramCacheKey.bind(material)
      : null;
  material.customProgramCacheKey = () => {
    const mapId = material.map?.uuid ?? "nomap";
    const shadeId =
      (material.userData.canopyShadeMap as Texture | undefined)?.uuid ?? "noshade";
    return `${CACHE_KEY}-${mapId}-${shadeId}-${prevKey ? prevKey() : ""}`;
  };
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    const soil = material.map ?? (material.userData.soilMap as Texture | undefined);
    shader.uniforms.uSoilMap = samplerUniform(soil);
    shader.uniforms.uTile = { value: V3_TERRAIN_TILE_REPEAT };
    shader.uniforms.uPathTile = { value: PATH_WORLD_REPEAT };
    shader.uniforms.uSpawnXZ = { value: [SURFACE_SPAWN_X, SURFACE_SPAWN_Z] };
    shader.uniforms.uNight = { value: 0 };
    shader.uniforms.uVeinPulse = { value: 0 };
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.mossMap = samplerUniform(material.userData.mossMap as Texture);
    shader.uniforms.pathMap = samplerUniform(material.userData.pathMap as Texture);
    shader.uniforms.rockMap = samplerUniform(material.userData.rockMap as Texture);
    shader.uniforms.veinsMap = samplerUniform(material.userData.veinsMap as Texture);
    shader.uniforms.uCanopyShade = {
      value:
        (material.userData.canopyShadeMap as Texture | undefined) ??
        canopyShadeFallbackTexture(),
    };
    shader.uniforms.uShadeExtent = { value: CANOPY_SHADE_TERRAIN_EXTENT };
    if (!shader.vertexShader.includes("vSaraktWorldPos")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("saraktStochasticSample")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_DECL}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", FRAG_SPLAT);
    }
    if (!shader.fragmentShader.includes("saraktFlatTerrainLight")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        `float saraktNearBoost = 1.0 + smoothstep(14.0, 2.5, length(vSaraktWorldPos.xz - uSpawnXZ)) * 0.2;
	vec3 saraktFlatTerrainLight = (reflectedLight.directDiffuse * 0.36 + reflectedLight.indirectDiffuse) * saraktNearBoost;
	vec3 outgoingLight = saraktFlatTerrainLight + totalEmissiveRadiance;`,
      );
    }
    material.userData.splatShader = shader;
    syncTerrainCanopyShadeUniform(material);
  };
}

export function syncTerrainCanopyShadeUniform(material: MeshLambertMaterial): void {
  const shader = material.userData.splatShader as
    | { uniforms: { uCanopyShade?: { value: Texture } } }
    | undefined;
  const tex =
    (material.userData.canopyShadeMap as Texture | undefined) ?? canopyShadeFallbackTexture();
  if (shader?.uniforms?.uCanopyShade) {
    shader.uniforms.uCanopyShade.value = tex;
  }
}