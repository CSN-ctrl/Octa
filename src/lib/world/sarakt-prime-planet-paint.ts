import { Color, Mesh, MeshStandardMaterial, Object3D } from "three";

const SOIL = new Color("#4a3858");
const FOREST = new Color("#7a58b8");
const HIGHLAND = new Color("#9a94a8");

function isAtmosphereMeshName(name: string): boolean {
  return /atmo|halo|shell|cloud|glow|ring|fade|fresnel|corona/i.test(name);
}

function isCityMesh(meshName: string, matName: string): boolean {
  return /golden|city|spire|urban/i.test(meshName) || /golden|city|spire/i.test(matName);
}

/** Tint orbital GLB materials — no shader injection (keeps normals/displacement intact). */
export function paintSaraktPrimePlanetMesh(
  root: Object3D,
  options: { cityEmissiveIntensity: number },
): void {
  const cityIntensity = Math.min(Math.max(options.cityEmissiveIntensity, 0.12), 0.48);

  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const meshName = (obj.name ?? "").toLowerCase();
    if (isAtmosphereMeshName(meshName)) return;

    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const raw of materials) {
      if (!(raw instanceof MeshStandardMaterial)) continue;
      const mat = raw;
      if (mat.userData.saraktPrimePainted) continue;
      mat.userData.saraktPrimePainted = true;

      mat.toneMapped = true;
      mat.flatShading = false;

      const matName = (mat.name ?? "").toLowerCase();
      if (isCityMesh(meshName, matName)) {
        mat.color.set("#3d3428");
        mat.emissive.set("#d4af37");
        mat.emissiveIntensity = cityIntensity;
        mat.roughness = 0.75;
        mat.metalness = 0.05;
        continue;
      }

      mat.emissive.set("#000000");
      mat.emissiveIntensity = 0;
      mat.metalness = Math.min(mat.metalness, 0.06);
      mat.roughness = Math.max(mat.roughness, 0.82);

      const basis = mat.map ? FOREST.clone() : SOIL.clone();
      basis.lerp(HIGHLAND, 0.22);
      mat.color.copy(basis);
    }
  });
}