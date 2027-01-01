import { Color, MeshLambertMaterial } from "three";

const NODE_CACHE = "sarakt-silver-stone-node-v2-facet-plum";

/** Silver-grey facets, violet veins, plum soil base disc. */
export function createSaraktSilverStoneNodeMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({
    color: "#bbb3cc",
    flatShading: true,
    emissive: new Color("#2a2838"),
    emissiveIntensity: 0.1,
  });
  mat.customProgramCacheKey = () => NODE_CACHE;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying vec3 vSaraktWorldPos;
      varying vec3 vSaraktNormal;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `#include <begin_vertex>
      vSaraktWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vSaraktNormal = normalize(normalMatrix * normal);`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      /* glsl */ `#include <common>
      varying vec3 vSaraktWorldPos;
      varying vec3 vSaraktNormal;
      float saraktVeinHash(vec3 p) {
        return fract(sin(dot(floor(p * 11.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `{
        vec3 silverHi = vec3(0.910, 0.890, 0.933);
        vec3 facetDark = vec3(0.435, 0.416, 0.502);
        vec3 violet = vec3(0.498, 0.278, 0.882);
        vec3 plumSoil = vec3(0.184, 0.165, 0.220);
        float facet = 0.5 + 0.5 * dot(normalize(vSaraktNormal), vec3(0.25, 0.92, 0.3));
        vec3 rock = mix(facetDark, silverHi, smoothstep(0.12, 0.95, facet));
        float vein = smoothstep(0.52, 0.88, saraktVeinHash(vSaraktWorldPos * 3.1));
        rock = mix(rock, violet, vein * 0.48);
        float soilMask = smoothstep(0.13, 0.045, fract(vSaraktWorldPos.y * 6.0) * 0.15);
        rock = mix(rock, plumSoil, soilMask * 0.88);
        outgoingLight = mix(outgoingLight, rock, 0.78);
        outgoingLight = max(outgoingLight, vec3(0.36, 0.35, 0.42));
      }
      #include <opaque_fragment>`,
    );
  };
  return mat;
}

export function tuneSaraktSilverStoneNodeMaterial(mat: MeshLambertMaterial, nightMix: number): void {
  mat.color.set("#c8c0d4").lerp(new Color("#a8a0b8"), nightMix * 0.22);
  mat.emissive.set("#3a3548").lerp(new Color("#7f47e1"), nightMix * 0.35);
  mat.emissiveIntensity = 0.08 + nightMix * 0.22;
}