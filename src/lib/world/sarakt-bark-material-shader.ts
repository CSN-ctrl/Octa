import type { MeshStandardMaterial } from "three";

const CACHE_KEY = "sarakt-painted-bark-v1";

const BARK_FRAGMENT = /* glsl */ `
#include <map_fragment>
float barkH = clamp(vMapUv.y, 0.0, 1.0);
float rootAo = mix(0.62, 1.05, smoothstep(0.0, 0.72, barkH));
diffuseColor.rgb *= rootAo;
diffuseColor.rgb *= vec3(1.04, 1.0, 1.06);
`;

export function applyPaintedBarkShader(material: MeshStandardMaterial): void {
  material.customProgramCacheKey = () => CACHE_KEY;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    if (!shader.fragmentShader.includes("rootAo")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        BARK_FRAGMENT,
      );
    }
  };
}