import { Color, MeshLambertMaterial } from "three";

const NODE_CACHE = "sarakt-silver-stone-node-v1-veins";

/** Silver facets with violet vein glow; min radiance like hero rocks. */
export function createSaraktSilverStoneNodeMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({
    color: "#b4b2bc",
    flatShading: true,
    emissive: new Color("#4a3868"),
    emissiveIntensity: 0.18,
  });
  const prevKey =
    typeof mat.customProgramCacheKey === "function"
      ? mat.customProgramCacheKey.bind(mat)
      : null;
  mat.customProgramCacheKey = () => `${NODE_CACHE}-${prevKey ? prevKey() : ""}`;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying vec3 vSaraktWorldPos;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `#include <begin_vertex>
      vSaraktWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying vec3 vSaraktWorldPos;
      float saraktVeinHash(vec3 p) {
        return fract(sin(dot(floor(p * 14.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `{
        vec3 lit = outgoingLight;
        float vein = smoothstep(0.42, 0.92, saraktVeinHash(vSaraktWorldPos * 2.2));
        vec3 violet = vec3(0.498, 0.278, 0.882);
        lit = mix(lit, mix(lit, violet, 0.55), vein * 0.42);
        outgoingLight = max(lit, vec3(0.44, 0.43, 0.5));
      }
      #include <opaque_fragment>`,
    );
  };
  return mat;
}

export function tuneSaraktSilverStoneNodeMaterial(mat: MeshLambertMaterial, nightMix: number): void {
  mat.color.set("#b4b2bc");
  mat.emissive.set("#4a3868").lerp(new Color("#7f47e1"), nightMix * 0.22);
  mat.emissiveIntensity = 0.16 + nightMix * 0.2;
}