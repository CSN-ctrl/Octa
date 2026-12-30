import type { MeshStandardMaterial } from "three";
import { V3_TERRAIN_TILE_REPEAT } from "@/lib/world/sarakt-world-v3-texture-loader";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";

const CACHE_KEY = "sarakt-painted-terrain-splat-v1";

const VERT_DECL = /* glsl */ `
varying vec3 vSaraktWorldPos;
`;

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

vec4 sampleLayer(sampler2D tex, vec2 xz) {
  return texture2D(tex, fract(xz * uTile));
}
`;

const FRAG_SPLAT = /* glsl */ `
vec2 xz = vSaraktWorldPos.xz;
vec4 soilC = sampleLayer(map, xz);
vec4 mossC = sampleLayer(mossMap, xz);
vec4 pathC = sampleLayer(pathMap, xz);
vec4 rockC = sampleLayer(rockMap, xz);

float distSpawn = length(xz - uSpawnXZ);
float pathMask = smoothstep(5.5, 1.4, distSpawn) * smoothstep(0.0, 18.0, distSpawn);
pathMask *= 0.65 + 0.35 * saraktNoise(xz * 0.22);

float mossNoise = saraktNoise(xz * 0.16 + 3.1);
float mossMask = smoothstep(0.38, 0.72, mossNoise) * (1.0 - pathMask * 0.85);

float rockNoise = saraktNoise(xz * 0.11 + vec2(4.2, 1.8));
float rockMask = smoothstep(0.58, 0.82, rockNoise) * (1.0 - pathMask * 0.7);

float wSoil = 1.0 - clamp(pathMask + mossMask * 0.9 + rockMask * 0.95, 0.0, 1.0);
vec3 col = soilC.rgb * wSoil + mossC.rgb * mossMask + pathC.rgb * pathMask + rockC.rgb * rockMask;

float ao = 0.84 + 0.16 * saraktNoise(xz * 0.05);
col *= ao;
col = mix(col, col * vec3(0.72, 0.78, 1.05), uNight * 0.35);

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
    if (!shader.fragmentShader.includes("sampleLayer")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_DECL}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", FRAG_SPLAT);
    }
    material.userData.splatShader = shader;
  };
}