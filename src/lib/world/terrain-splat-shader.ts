import type { MeshLambertMaterial } from "three";
import { V3_TERRAIN_TILE_REPEAT } from "@/lib/world/sarakt-world-v3-texture-loader";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";

const CACHE_KEY = "sarakt-painted-terrain-splat-v8";

const VERT_DECL = /* glsl */ `varying vec3 vSaraktWorldPos;`;
const VERT_ASSIGN = /* glsl */ `
#include <begin_vertex>
vSaraktWorldPos = (modelMatrix * vec4( transformed, 1.0 )).xyz;
`;

const FRAG_DECL = /* glsl */ `
varying vec3 vSaraktWorldPos;
uniform sampler2D mossMap;
uniform sampler2D pathMap;
uniform sampler2D rockMap;
uniform sampler2D veinsMap;
uniform float uTile;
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
vec4 saraktMacroSample(sampler2D tex, vec2 worldXZ) {
  float rep = uTile;
  vec2 macroUV = worldXZ * rep * 0.038;
  vec2 microUV = saraktRot(worldXZ, 0.71) * rep * 0.17 + vec2(9.1, 4.7);
  vec2 mesoUV = saraktRot(worldXZ, -1.12) * rep * 0.092 + vec2(3.3, 8.8);
  float blendA = saraktNoise(worldXZ * 0.06);
  float blendB = saraktNoise(worldXZ * 0.11 + vec2(4.0, 1.0));
  vec4 macro = texture2D(tex, fract(macroUV));
  vec4 micro = texture2D(tex, fract(microUV));
  vec4 meso = texture2D(tex, fract(mesoUV));
  return mix(mix(macro, meso, smoothstep(0.2, 0.8, blendB)), micro, smoothstep(0.15, 0.85, blendA));
}
vec4 soilAlignedSample(sampler2D tex, vec2 worldXZ) {
  return texture2D(tex, fract(worldXZ * uTile));
}
`;

const FRAG_SPLAT = /* glsl */ `
vec2 xz = vSaraktWorldPos.xz;
vec4 soilC = saraktMacroSample(map, xz);
vec4 mossC = saraktMacroSample(mossMap, xz);
vec4 pathC = saraktMacroSample(pathMap, xz);
vec4 rockC = saraktMacroSample(rockMap, xz);
vec4 veinC = soilAlignedSample(veinsMap, xz);

vec2 fromSpawn = xz - uSpawnXZ;
float pathAlong = -fromSpawn.y;
float pathWander = sin(pathAlong * 0.19 + 0.4) * 1.65;
float pathAcross = abs(fromSpawn.x - pathWander);

float trailCore = smoothstep(1.55, 0.32, pathAcross);
trailCore *= smoothstep(-0.8, 4.0, pathAlong);
trailCore *= 1.0 - smoothstep(32.0, 44.0, pathAlong);

float edgeNoise = 0.92 + 0.08 * saraktNoise(xz * 0.24 + vec2(6.0, 2.0));
float pathPaint = dot(pathC.rgb, vec3(0.34, 0.36, 0.3)) * (0.5 + pathC.a * 0.5);
float pathTexBoost = smoothstep(0.08, 0.55, pathPaint + 0.15);
float pathMask = clamp(trailCore * edgeNoise, 0.0, 1.0);
pathMask = max(pathMask, trailCore * 0.88) * mix(0.72, 1.0, pathTexBoost);

float mossMacro = saraktNoise(xz * 0.032 + vec2(11.0, 3.0));
float mossMask = smoothstep(0.4, 0.76, mossMacro) * (1.0 - pathMask * 0.94);

float rockMacro = saraktNoise(xz * 0.026 + vec2(1.5, 7.0));
float rockMask = smoothstep(0.6, 0.86, rockMacro) * (1.0 - pathMask * 0.85);

float wSoil = 1.0 - clamp(pathMask * 0.97 + mossMask * 0.8 + rockMask * 0.86, 0.0, 1.0);
vec3 col = soilC.rgb * wSoil + mossC.rgb * mossMask + pathC.rgb * pathMask + rockC.rgb * rockMask;
col = mix(col, pathC.rgb * vec3(1.12, 1.08, 1.05), pathMask * 0.62);

float ao = 0.88 + 0.12 * saraktNoise(xz * 0.038);
col *= ao;

float veinLuma = max(veinC.r, max(veinC.g, veinC.b)) * (0.55 + veinC.a * 0.45);
vec3 veinViolet = vec3(0.541, 0.275, 0.847);
vec3 veinCrimson = vec3(0.902, 0.173, 0.102);
vec3 veinLine = mix(veinViolet * veinLuma * 0.35, veinCrimson * veinLuma * 0.85, uNight);
col += veinLine * (0.18 + veinLuma * (0.22 + uNight * 0.35));

col = mix(col, col * vec3(0.78, 0.72, 0.95), uNight * 0.18);

diffuseColor.rgb = col;
`;

export function applyPaintedTerrainSplatShader(material: MeshLambertMaterial): void {
  material.customProgramCacheKey = () => CACHE_KEY;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.uniforms.uTile = { value: V3_TERRAIN_TILE_REPEAT };
    shader.uniforms.uSpawnXZ = { value: [SURFACE_SPAWN_X, SURFACE_SPAWN_Z] };
    shader.uniforms.uNight = { value: 0 };
    shader.uniforms.mossMap = { value: material.userData.mossMap };
    shader.uniforms.pathMap = { value: material.userData.pathMap };
    shader.uniforms.rockMap = { value: material.userData.rockMap };
    shader.uniforms.veinsMap = { value: material.userData.veinsMap };
    if (!shader.vertexShader.includes("vSaraktWorldPos")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("saraktMacroSample")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_DECL}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", FRAG_SPLAT);
    }
    material.userData.splatShader = shader;
  };
}