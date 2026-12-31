import { useMemo } from "react";
import {
  AdditiveBlending,
  Color,
  FrontSide,
  ShaderMaterial,
  type Texture,
} from "three";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const CRIMSON = new Color("#e62c1a");
export const CROWN_RIM_SHELL_CACHE_KEY = "sarakt-crown-rim-shell-v67-front-fresnel";

const vertexShader = /* glsl */ `
varying vec2 vRimUv;
varying vec3 vRimNormal;
varying vec3 vRimViewDir;
void main() {
  vRimUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vRimViewDir = normalize(-mvPosition.xyz);
  vRimNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPosition;
}
`;

/** Matches canopy card alpha shaping; Fresnel × foliage edge only (no solid quads). */
const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uCrimson;
uniform float uOpacity;
varying vec2 vRimUv;
varying vec3 vRimNormal;
varying vec3 vRimViewDir;

void main() {
  vec4 tex = texture2D(uMap, vRimUv);
  float texSoftA = tex.a * smoothstep(0.04, 0.28, tex.a);
  if (texSoftA < 0.1) discard;

  float nDotV = clamp(dot(normalize(vRimNormal), normalize(vRimViewDir)), 0.0, 1.0);
  float fresnel = pow(1.0 - nDotV, 2.8);

  float alphaEdge = smoothstep(0.52, 0.05, texSoftA);
  float solid = smoothstep(0.42, 0.86, texSoftA);
  float edgeMask = alphaEdge * (1.0 - solid * 0.94);
  float dA = length(vec2(dFdx(texSoftA), dFdy(texSoftA)));
  edgeMask = max(edgeMask, dA * alphaEdge * 3.5);

  float glow = (fresnel * 0.82 + edgeMask * 0.28) * uOpacity;
  glow *= 1.0 - smoothstep(0.4, 0.8, texSoftA) * 0.94;
  if (glow < 0.002) discard;

  gl_FragColor = vec4(uCrimson, glow);
}
`;

export function createCrownCrimsonRimShellMaterial(map: Texture | null): ShaderMaterial {
  const tex = map ?? saraktShaderFallbackTexture();
  const mat = new ShaderMaterial({
    uniforms: {
      uMap: { value: tex },
      uCrimson: { value: CRIMSON },
      uOpacity: { value: 0.22 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: AdditiveBlending,
    side: FrontSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.customProgramCacheKey = () => `${CROWN_RIM_SHELL_CACHE_KEY}-${tex.uuid}`;
  return mat;
}

export function useCrownCrimsonRimShellMaterial(map: Texture | null | undefined): ShaderMaterial {
  return useMemo(() => createCrownCrimsonRimShellMaterial(map ?? null), [map]);
}