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

const CACHE_KEY = "sarakt-painted-terrain-splat-v59-pass68-moss-read";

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

float trailCore = smoothstep(1.58, 0.34, pathAcross);
trailCore *= smoothstep(-2.5, 0.8, pathAlong);
trailCore *= 1.0 - smoothstep(34.0, 46.0, pathAlong);
trailCore = pow(clamp(trailCore, 0.0, 1.0), 0.78);

float edgeRipple = saraktNoise(xz * 0.62 + vec2(4.0, 1.8));
float edgeCut = smoothstep(0.28, 0.72, edgeRipple + trailCore * 0.45);
float pathMask = trailCore * mix(0.92, 1.0, edgeCut);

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
vec2 blobGrid = xz * 0.28 + vec2(2.7, 5.1);
vec2 blobCell = floor(blobGrid);
float blobSeed = saraktHash(blobCell);
vec2 blobLocal = fract(blobGrid);
vec2 blobCenter = vec2(saraktHash(blobCell + 1.7), saraktHash(blobCell + 4.9));
float blobRadius = 0.28 + blobSeed * 0.38;
float blobDist = length(blobLocal - blobCenter);
float pathEdge = smoothstep(2.4, 0.35, pathAcross) * smoothstep(-1.5, 8.0, pathAlong);
float blobMask =
  step(0.16, blobSeed) *
  smoothstep(blobRadius, blobRadius * 0.26, blobDist) *
  nearMoss15 *
  (1.0 - pathMask * 0.72);
blobMask = max(blobMask, pathEdge * nearMoss15 * step(0.22, blobSeed) * (1.0 - pathMask) * 0.55);
vec3 patchViolet = vec3(0.58, 0.38, 0.78);
vec3 patchHi = vec3(0.68, 0.48, 0.9);
vec3 patchCol = mix(patchViolet, patchHi, 0.42 + saraktNoise(xz * 1.15 + blobCell) * 0.35);
float patchMix = blobMask * 0.97;
col = mix(col, patchCol, patchMix);
float soilForPatch = saraktLuma(col);
if (patchMix > 0.08 && saraktLuma(patchCol) > soilForPatch * 1.12) {
  col = mix(col, patchCol, patchMix * 0.88);
}

vec3 pathCol = mix(pathTile.rgb, vec3(0.82, 0.76, 0.9), 0.45) * 1.35 + vec3(0.06, 0.05, 0.07);
float pathMix = clamp(pathMask, 0.0, 1.0);
float pathL = saraktLuma(pathCol);
col = mix(col, pathCol, pathMix);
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

col = mix(col, col * vec3(0.88, 0.84, 0.96), uNight * 0.08 * (1.0 - nearCam * 0.82));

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