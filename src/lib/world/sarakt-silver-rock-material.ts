import { Color, MeshLambertMaterial } from "three";

const ROCK_CACHE = "sarakt-silver-rock-v2-lambert-flat";

/** Silver outcrop / hero rocks — Lambert + flat facets (no metal-black facets). */
export function createSaraktSilverRockMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({
    color: "#b8b6c0",
    flatShading: true,
    emissive: new Color("#3a3848"),
    emissiveIntensity: 0.12,
  });
  const prevKey =
    typeof mat.customProgramCacheKey === "function"
      ? mat.customProgramCacheKey.bind(mat)
      : null;
  mat.customProgramCacheKey = () => `${ROCK_CACHE}-${prevKey ? prevKey() : ""}`;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `outgoingLight = max(outgoingLight, vec3(0.46, 0.45, 0.52));
      #include <opaque_fragment>`,
    );
  };
  return mat;
}

/** Per-frame albedo tune (call from useFrame). */
export function tuneSaraktSilverRockMaterial(mat: MeshLambertMaterial): void {
  mat.color.set("#b8b6c0");
  mat.emissive.set("#3e3c48");
  mat.emissiveIntensity = 0.14;
}