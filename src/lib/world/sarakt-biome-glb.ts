import { useGLTF } from "@react-three/drei";
import { BufferGeometry, Mesh, type MeshStandardMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  SARAKT_BIOME_GLB_PATHS,
  type SaraktBiomeGlbKey,
  saraktBiomeGlbPath,
} from "@/lib/world/sarakt-biome-asset-manifest";
import { cloneMeshStandardMaterial } from "@/lib/world/sarakt-biome-glb-materials";

/** Merge all mesh geometries from a GLB root (single draw for instancing). */
export function mergedGeometryFromGlbRoot(root: Object3D, name: string): BufferGeometry | null {
  const parts: BufferGeometry[] = [];
  root.traverse((obj) => {
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    if (!mesh.geometry) return;
    mesh.updateWorldMatrix(true, false);
    const g = mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    parts.push(g);
  });
  if (parts.length === 0) return null;
  const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
  for (const g of parts) if (g !== merged) g.dispose();
  if (!merged) return null;
  merged.name = name;
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

/** @deprecated Use mergedGeometryFromGlbRoot — kept for tests. */
export function bufferGeometryFromGlbRoot(root: Object3D, name: string): BufferGeometry | null {
  return mergedGeometryFromGlbRoot(root, name);
}

export function firstStandardMaterialFromGlb(root: Object3D): MeshStandardMaterial | null {
  let found: MeshStandardMaterial | null = null;
  root.traverse((obj) => {
    if (found) return;
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    const m = mesh.material;
    const one = Array.isArray(m) ? m[0] : m;
    if (one && (one as MeshStandardMaterial).isMeshStandardMaterial) {
      found = cloneMeshStandardMaterial(one);
    }
  });
  return found;
}

export function preloadSaraktBiomeGlbs(): void {
  for (const key of Object.keys(SARAKT_BIOME_GLB_PATHS) as SaraktBiomeGlbKey[]) {
    const url = saraktBiomeGlbPath(key);
    if (url) useGLTF.preload(url);
  }
}

export { useGLTF };