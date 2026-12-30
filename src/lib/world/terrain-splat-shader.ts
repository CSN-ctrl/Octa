import type { MeshStandardMaterial } from "three";
import { V3_TERRAIN_TILE_REPEAT } from "@/lib/world/sarakt-world-v3-texture-loader";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";

const CACHE_KEY = "sarakt-painted-terrain-splat-v2";

const VERT_DECL = /* glsl */ `varying vec3 vSaraktWorldPos;`;
const VERT_ASSIGN = /* glsl */ `
#include <worldpos_vertex>
vSaraktWorldPos = worldPosition.xyz;
`;

const FRAG_DECL = /* glsl */ `
varying vec3 vSaraktWorldPos;
uniform sampler2D mossMap;
uniform sampler2D pathMap;
uniform sampler2D rockMap;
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
  vec2 macroUV = worldXZ * rep * 0.045;
  vec2 microUV = saraktRot(worldXZ, 0.63) * rep * 0.19 + vec2(9.1, 4.7);
  float blend = saraktNoise(worldXZ * 0.07);
  vec4 macro = texture2D(tex, fract(macroUV));
  vec4 micro = texture2D(tex, fract(microUV));
  return mix(macro, micro, smoothstep(0.18, 0.82, blend));
}
`;

const FRAG_SPLAT = /* glsl */ `
vec2 xz = vSaraktWorldPos.xz;
vec4 soilC = saraktMacroSample(map, xz);
vec4 mossC = saraktMacroSample(mossMap, xz);
vec4 pathC = saraktMacroSample(pathMap, xz);
vec4 rockC = saraktMacroSample(rockMap, xz);

float distSpawn = length(xz - uSpawnXZ);
float pathMask = smoothstep(6.0, 1.2, distSpawn) * smoothstep(0.5, 20.0, distSpawn);
pathMask *= 0.55 + 0.45 * saraktNoise(xz * 0.08 + vec2(2.0, 5.0));

float mossMacro = saraktNoise(xz * 0.035 + vec2(11.0, 3.0));
float mossMask = smoothstep(0.42, 0.78, mossMacro) * (1.0 - pathMask * 0.9);

float rockMacro = saraktNoise(xz * 0.028 + vec2(1.5, 7.0));
float rockMask = smoothstep(0.62, 0.88, rockMacro) * (1.0 - pathMask * 0.75);

float wSoil = 1.0 - clamp(pathMask * 0.95 + mossMask * 0.85 + rockMask * 0.9, 0.0, 1.0);
vec3 col = soilC.rgb * wSoil + mossC.rgb * mossMask + pathC.rgb * pathMask + rockC.rgb * rockMask;

float ao = 0.86 + 0.14 * saraktNoise(xz * 0.04);
col *= ao;
col = mix(col, col * vec3(0.74, 0.8, 1.06), uNight * 0.28);

diffuseColor.rgb = col;
`;

export function applyPaintedTerrainSplatShader(material: MeshStandardMaterial): void {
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
    if (!shader.vertexShader.includes("vSaraktWorldPos")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <worldpos_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("saraktMacroSample")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_DECL}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", FRAG_SPLAT);
    }
    material.userData.splatShader = shader;
  };
}