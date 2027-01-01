import {
  Color,
  type Material,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from "three";
import { saraktBiomeEmissiveIntensity } from "@/lib/world/sarakt-biome-asset-manifest";

const NIGHT_RIM = new Color("#9a8ab8");
const NIGHT_HEM = new Color("#4a4560");
const DAY_PLUM_TINT = new Color("#b8a0c8");

export function traverseBiomeMaterials(root: Object3D, fn: (mat: MeshStandardMaterial) => void): void {
  root.traverse((obj) => {
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m || !(m as MeshStandardMaterial).isMeshStandardMaterial) continue;
      fn(m as MeshStandardMaterial);
    }
  });
}

/** Day ~0.3 emissive intensity; night ~1.5–1.75 (maps baked at 1). */
export function tuneBiomeGlbEmissiveMaterials(root: Object3D, nightMix: number): void {
  const intensity = saraktBiomeEmissiveIntensity(nightMix);
  traverseBiomeMaterials(root, (mat) => {
    if (!mat.emissiveMap && mat.emissive.r <= 0.01 && mat.emissive.g <= 0.01 && mat.emissive.b <= 0.01) {
      return;
    }
    mat.emissiveIntensity = intensity;
  });
}

export function tuneSilverStoneGlbMaterial(
  mat: MeshStandardMaterial,
  nightMix: number,
  envMap: Texture | null,
): void {
  mat.metalness = 0.55;
  mat.roughness = 0.42;
  if (envMap) mat.envMap = envMap;
  mat.envMapIntensity = 0.85 + nightMix * 0.25;
  mat.emissiveIntensity = saraktBiomeEmissiveIntensity(nightMix);
}

export function tuneThornbackGlbMaterials(root: Object3D, nightMix: number): void {
  const intensity = saraktBiomeEmissiveIntensity(nightMix);
  traverseBiomeMaterials(root, (mat) => {
    mat.emissiveIntensity = intensity + nightMix * 0.35;
    if (nightMix > 0.35) {
      mat.emissive.lerp(NIGHT_RIM, nightMix * 0.22);
    }
    mat.color.lerp(NIGHT_HEM, nightMix * 0.12);
  });
}

export function tintThornbackDayPlum(baseColor: Color, nightMix: number): Color {
  const plum = baseColor.clone().multiply(DAY_PLUM_TINT);
  return baseColor.clone().lerp(plum, (1 - nightMix) * 0.72);
}

export function cloneMeshStandardMaterial(source: Material): MeshStandardMaterial {
  const mat = (source as MeshStandardMaterial).clone() as MeshStandardMaterial;
  if (mat.map) mat.map = mat.map.clone();
  if (mat.emissiveMap) mat.emissiveMap = mat.emissiveMap.clone();
  if (mat.normalMap) mat.normalMap = mat.normalMap.clone();
  return mat;
}