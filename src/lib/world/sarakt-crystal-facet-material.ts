import { Color, MeshStandardMaterial } from "three";

const FACET_CACHE = "sarakt-crystal-facet-v3-lit-lavender";

/** White/lavender crystal — flat facets; always lit (never black/grey unlit blobs). */
export function createSaraktCrystalFacetMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: "#f2effa",
    roughness: 0.2,
    metalness: 0.05,
    flatShading: true,
    emissive: new Color("#d0c0f0"),
    emissiveIntensity: 0.28,
    toneMapped: true,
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
      "#include <normal_fragment_maps>",
      /* glsl */ `#include <normal_fragment_maps>
      vec3 saraktFacetN = normalize(normal);
      float saraktFacetSeed = fract(sin(dot(floor(saraktFacetN * 6.0 + 0.01), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      diffuseColor.rgb *= 0.94 + saraktFacetSeed * 0.12;
      diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.68, 0.64, 0.78));`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissive_fragment>",
      /* glsl */ `#include <emissive_fragment>
      float saraktInner = 0.4 + fract(sin(dot(normalize(normal), vec3(3.1, 7.7, 2.2))) * 412.0) * 0.18;
      totalEmissiveRadiance += vec3(0.78, 0.7, 0.95) * saraktInner * 0.14;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `outgoingLight = max(outgoingLight, vec3(0.52, 0.5, 0.62));
      #include <opaque_fragment>`,
    );
  };
  return mat;
}