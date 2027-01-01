import { Color, MeshStandardMaterial } from "three";

const FACET_CACHE = "sarakt-crystal-facet-v7-stepped-lilac-contrast";

/** Lavender crystal — stepped facet values, N·L variation, soft base inner glow. */
export function createSaraktCrystalFacetMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: "#e8e3ee",
    roughness: 0.38,
    metalness: 0.06,
    flatShading: true,
    emissive: new Color("#c8b8e8"),
    emissiveIntensity: 0.22,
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
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying float vSaraktCrystalH;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `#include <begin_vertex>
      vSaraktCrystalH = transformed.y;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying float vSaraktCrystalH;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      /* glsl */ `#include <normal_fragment_maps>
      vec3 saraktFacetN = normalize(normal);
      vec3 saraktLightDir = normalize(vec3(0.42, 0.88, 0.2));
      float saraktNl = max(dot(saraktFacetN, saraktLightDir), 0.0);
      float saraktFacetHash = dot(floor(saraktFacetN * 5.5 + 0.02), vec3(0.17, 0.53, 0.31));
      float saraktFacetBand = floor(saraktNl * 4.55 + saraktFacetHash * 1.8);
      vec3 saraktHi = vec3(0.955, 0.942, 0.972);
      vec3 saraktMid = vec3(0.668, 0.632, 0.748);
      vec3 saraktLilac = vec3(0.816, 0.635, 0.918);
      vec3 saraktFacetRgb = saraktMid;
      if (saraktFacetBand < 1.0) saraktFacetRgb = mix(saraktMid, saraktLilac, 0.96);
      else if (saraktFacetBand < 2.5) saraktFacetRgb = saraktMid;
      else if (saraktFacetBand < 4.0) saraktFacetRgb = mix(saraktMid, saraktHi, 0.88);
      else saraktFacetRgb = saraktHi;
      saraktFacetRgb = mix(saraktFacetRgb, saraktLilac, smoothstep(0.0, 0.55, 1.0 - saraktNl) * 0.48);
      diffuseColor.rgb = saraktFacetRgb;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissive_fragment>",
      /* glsl */ `#include <emissive_fragment>
      float saraktBaseGlow = smoothstep(-0.15, 1.05, vSaraktCrystalH);
      totalEmissiveRadiance += vec3(0.68, 0.56, 0.88) * (0.18 + saraktBaseGlow * 0.38);`,
    );
  };
  return mat;
}