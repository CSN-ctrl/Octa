import { Color, MeshStandardMaterial } from "three";

const FACET_CACHE = "sarakt-crystal-facet-v1";

/** Hand-painted white/lavender crystal — flat facets with per-face value variation + soft inner glow. */
export function createSaraktCrystalFacetMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: "#f2effa",
    roughness: 0.22,
    metalness: 0.12,
    flatShading: true,
    emissive: new Color("#c8b4f0"),
    emissiveIntensity: 0.32,
  });
  const prevKey =
    typeof mat.customProgramCacheKey === "function"
      ? mat.customProgramCacheKey.bind(mat)
      : null;
  mat.customProgramCacheKey = () => `${FACET_CACHE}-${prevKey ? prevKey() : ""}`;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      vec3 saraktFacetN = normalize(vNormal);
      float saraktFacetSeed = fract(sin(dot(floor(saraktFacetN * 6.0 + 0.01), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      float saraktFacetVal = 0.86 + saraktFacetSeed * 0.22;
      float saraktFacetUp = clamp(saraktFacetN.y * 0.5 + 0.58, 0.72, 1.12);
      diffuseColor.rgb *= saraktFacetVal * saraktFacetUp;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.88, 0.98), saraktFacetSeed * 0.14);`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissive_fragment>",
      /* glsl */ `#include <emissive_fragment>
      float saraktInner = 0.35 + fract(sin(dot(vNormal, vec3(3.1, 7.7, 2.2))) * 412.0) * 0.25;
      totalEmissiveRadiance += vec3(0.76, 0.68, 0.94) * saraktInner * 0.12 * diffuseColor.a;`,
    );
  };
  return mat;
}