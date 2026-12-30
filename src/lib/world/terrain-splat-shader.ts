import type { MeshLambertMaterial } from "three";
import type { Texture } from "three";
import { V3_TERRAIN_TILE_REPEAT } from "@/lib/world/sarakt-world-v3-texture-loader";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const CACHE_KEY = "sarakt-painted-terrain-splat-v32";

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
float spawnMossBlob(vec2 xz) {
  float cellW = 0.17;
  vec2 p = xz * cellW;
  vec2 i = floor(p);
  vec2 f = fract(p);
  float minSq = 1e4;
  for (float oy = -1.0; oy <= 1.0; oy += 1.0) {
    for (float ox = -1.0; ox <= 1.0; ox += 1.0) {
      vec2 g = vec2(ox, oy);
      vec2 cell = i + g;
      float pick = saraktHash(cell + 41.7);
      if (pick < 0.28) continue;
      vec2 o = vec2(saraktHash(cell), saraktHash(cell + 19.3));
      vec2 diff = g + o - f;
      minSq = min(minSq, dot(diff, diff));
    }
  }
  float r = 0.38 + saraktHash(i + 77.1) * 0.52;
  float blob = 1.0 - smoothstep(r * 0.38, r * 0.98, sqrt(minSq));
  return blob * blob;
}
`;

const FRAG_SPLAT = /* glsl */ `
vec2 xz = vSaraktWorldPos.xz;
float spawnDist = length(xz - uSpawnXZ);
float nearSpawn = smoothstep(28.0, 2.0, spawnDist);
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
float mossEdgeNoise = saraktNoise(xz * 0.48 + vec2(12.0, 3.0));
float mossFeather = smoothstep(0.1, 0.55, pathMask * (0.65 + mossEdgeNoise * 0.5));

float mossMacro = saraktNoise(xz * 0.038 + vec2(11.0, 3.0));
float mossBlobFar = smoothstep(0.38, 0.72, saraktNoise(xz * 0.09 + vec2(4.0, 17.0)));
float mossMask = smoothstep(0.22, 0.54, mossMacro) * (1.0 - mossFeather * 0.8);
mossMask *= mossBlobFar;
mossMask = clamp(mossMask * 1.22 * (1.0 - nearSpawn * 0.82), 0.0, 0.38);

float spawnMossGain = smoothstep(30.0, 0.0, spawnDist);
float spawnBlob = spawnMossBlob(xz) * spawnMossGain * (1.0 - pathMask * 0.98);
vec3 spawnMossRgb = vec3(0.470588, 0.313725, 0.666667);

float rockMacro = saraktNoise(xz * 0.028 + vec2(1.5, 7.0));
float rockMask = smoothstep(0.62, 0.88, rockMacro) * (1.0 - pathMask * 0.88);

vec3 violetMossPatch = vec3(0.498, 0.278, 0.882);
float wSoil = 1.0 - clamp(pathMask * 0.96 + mossMask * 0.78 + rockMask * 0.84 + spawnBlob * 0.88, 0.0, 1.0);
vec3 col = soilC.rgb * wSoil + mix(mossC.rgb, violetMossPatch, 0.78) * mossMask + rockC.rgb * rockMask;

vec3 dryPath = mix(pathTile.rgb, vec3(0.74, 0.7, 0.8), 0.52);
vec3 pathCol = dryPath * 1.22 + vec3(0.04, 0.03, 0.05);
col = mix(col, pathCol, clamp(pathMask, 0.0, 1.0));

float ao = 0.9 + 0.1 * saraktNoise(xz * 0.038);
ao = mix(ao, mix(ao, 0.96, 0.35), nearSpawn * 0.55);
col *= ao;
float mossPaint = clamp(spawnBlob, 0.0, 1.0);
col = mix(col, spawnMossRgb, mossPaint * (0.72 + mossPaint * 0.28));

float veinLuma = max(veinC.r, max(veinC.g, veinC.b)) * (0.55 + veinC.a * 0.45);
vec3 veinViolet = vec3(0.541, 0.275, 0.847);
vec3 veinCrimson = vec3(0.902, 0.173, 0.102);
vec3 veinLine = mix(veinViolet * veinLuma * 0.35, veinCrimson * veinLuma, uNight);
col += veinLine * (0.06 + uNight * (0.32 + veinLuma * 0.42)) * (1.0 - nearSpawn * 0.88);

col = mix(col, col * vec3(0.82, 0.78, 0.92), uNight * 0.14);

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
    return `${CACHE_KEY}-${mapId}-${prevKey ? prevKey() : ""}`;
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
    shader.uniforms.mossMap = samplerUniform(material.userData.mossMap as Texture);
    shader.uniforms.pathMap = samplerUniform(material.userData.pathMap as Texture);
    shader.uniforms.rockMap = samplerUniform(material.userData.rockMap as Texture);
    shader.uniforms.veinsMap = samplerUniform(material.userData.veinsMap as Texture);
    if (!shader.vertexShader.includes("vSaraktWorldPos")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("saraktStochasticSample")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_DECL}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", FRAG_SPLAT);
    }
    material.userData.splatShader = shader;
  };
}