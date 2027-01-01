import { Mesh, MeshStandardMaterial, Object3D } from "three";

const PAINT_CACHE = "sarakt-prime-painted-surface-v1";

/** Painted Sarakt Prime palette — violet forests, silver highs, plum soil; no warm fire tones. */
export function applySaraktPrimePaintedSurfaceMaterial(
  mat: MeshStandardMaterial,
  options: { cityEmissive: boolean },
): void {
  if (mat.userData.saraktPrimePainted) return;
  mat.userData.saraktPrimePainted = true;
  mat.roughness = Math.min(mat.roughness, 0.92);
  mat.metalness = Math.min(mat.metalness, 0.08);
  const prevKey =
    typeof mat.customProgramCacheKey === "function"
      ? mat.customProgramCacheKey.bind(mat)
      : null;
  mat.customProgramCacheKey = () => `${PAINT_CACHE}-${options.cityEmissive ? "city" : "surface"}-${prevKey ? prevKey() : ""}`;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `#include <map_fragment>
      float saraktElev = smoothstep(-0.15, 0.55, vNormal.y);
      vec3 saraktForest = vec3(0.22, 0.12, 0.34);
      vec3 saraktSoil = vec3(0.14, 0.08, 0.18);
      vec3 saraktSilver = vec3(0.62, 0.6, 0.68);
      vec3 painted = mix(saraktSoil, saraktForest, smoothstep(0.08, 0.72, diffuseColor.g + diffuseColor.r * 0.35));
      painted = mix(painted, saraktSilver, saraktElev * 0.55);
      diffuseColor.rgb = mix(diffuseColor.rgb, painted, 0.72);`,
    );
    if (!options.cityEmissive) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `// sarakt: no golden city emissive on surface/galaxy paint pass`,
      );
    }
  };
  mat.needsUpdate = true;
}

export function paintSaraktPrimePlanetMesh(root: Object3D, cityEmissive: boolean): void {
  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of materials) {
      if (!(m instanceof MeshStandardMaterial)) continue;
      const meshName = obj.name ?? "";
      const matName = m.name ?? "";
      const isCity = /golden|city|spire|light/i.test(meshName) || /golden|city/i.test(matName);
      applySaraktPrimePaintedSurfaceMaterial(m, { cityEmissive: cityEmissive && isCity });
      if (isCity && cityEmissive) {
        m.emissive.set("#d4a82a");
        m.emissiveIntensity = Math.max(m.emissiveIntensity, 1.1);
      }
    }
  });
}