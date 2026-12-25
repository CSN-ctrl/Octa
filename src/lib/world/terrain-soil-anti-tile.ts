import type { MeshStandardMaterial } from "three";

const CACHE_KEY = "sarakt-soil-anti-tile-v2";

const VERT_COMMON = /* glsl */ `
varying vec2 vSaraktSoilXZ;
`;

const VERT_WORLD = /* glsl */ `
#include <worldpos_vertex>
vSaraktSoilXZ = worldPosition.xz;
`;

const FRAG_COMMON = /* glsl */ `
varying vec2 vSaraktSoilXZ;
uniform float uSoilTileRepeat;

float saraktSoilHash(vec2 p) {
  return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453);
}
vec2 saraktSoilRot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
vec4 saraktSoilSample(sampler2D tex, vec2 worldXZ) {
  float rep = uSoilTileRepeat;
  vec2 macroUV = worldXZ * rep * 0.09;
  vec2 microUV = saraktSoilRot(worldXZ, 0.71) * rep * 0.38 + vec2(13.7, 8.2);
  float blend = saraktSoilHash(worldXZ * 0.14);
  vec4 macro = texture2D(tex, fract(macroUV));
  vec4 micro = texture2D(tex, fract(microUV));
  return mix(macro, micro, smoothstep(0.22, 0.78, blend));
}
`;

export function applySoilAntiTileShader(material: MeshStandardMaterial, soilTileRepeat: number): void {
  material.customProgramCacheKey = () => CACHE_KEY;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSoilTileRepeat = { value: soilTileRepeat };
    if (!shader.vertexShader.includes("vSaraktSoilXZ")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_COMMON}`);
      shader.vertexShader = shader.vertexShader.replace("#include <worldpos_vertex>", VERT_WORLD);
    }
    if (!shader.fragmentShader.includes("saraktSoilSample")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAG_COMMON}`);
      shader.fragmentShader = shader.fragmentShader.replace(
        "texture2D( map, vMapUv )",
        "saraktSoilSample( map, vSaraktSoilXZ )",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "texture2D( roughnessMap, vRoughnessMapUv )",
        "saraktSoilSample( roughnessMap, vSaraktSoilXZ )",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "texture2D( emissiveMap, vEmissiveMapUv )",
        "saraktSoilSample( emissiveMap, vSaraktSoilXZ )",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "texture2D( normalMap, vNormalMapUv )",
        "saraktSoilSample( normalMap, vSaraktSoilXZ )",
      );
    }
    material.userData.soilShader = shader;
  };
}