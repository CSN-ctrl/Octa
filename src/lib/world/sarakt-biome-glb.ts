import { useGLTF } from "@react-three/drei";
import { BufferGeometry, Mesh, type Object3D } from "three";
import {
  SARAKT_BIOME_GLB_PATHS,
  type SaraktBiomeGlbKey,
  saraktBiomeGlbPath,
} from "@/lib/world/sarakt-biome-asset-manifest";

/** First mesh geometry from a loaded GLB root (for instanced placeholders → GLB swap). */
export function bufferGeometryFromGlbRoot(root: Object3D, name: string): BufferGeometry | null {
  const clone = root.clone(true);
  let found: BufferGeometry | null = null;
  clone.traverse((obj) => {
    if (found) return;
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    if (!mesh.geometry) return;
    found = mesh.geometry.clone();
    found.name = name;
    found.computeVertexNormals();
    found.computeBoundingSphere();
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