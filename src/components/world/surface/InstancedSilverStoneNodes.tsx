import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, InstancedMesh, type MeshLambertMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildSilverStoneNodeMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { bufferGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { buildSilverStoneNodeGeometry } from "@/lib/world/sarakt-silver-stone-node-geometry";
import {
  createSaraktSilverStoneNodeMaterial,
  tuneSaraktSilverStoneNodeMaterial,
} from "@/lib/world/sarakt-silver-stone-node-material";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedSilverStoneNodesProps = {
  graphicsTierId: GraphicsTierId;
};

function InstancedSilverStoneNodesMesh({
  graphicsTierId,
  geo,
}: InstancedSilverStoneNodesProps & { geo: BufferGeometry }) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef<MeshLambertMaterial | null>(null);
  const material = useMemo(() => {
    const mat = createSaraktSilverStoneNodeMaterial();
    matRef.current = mat;
    return mat;
  }, []);

  const matrices = useMemo(
    () => buildSilverStoneNodeMatrices(graphicsTierId),
    [graphicsTierId],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 5.5);
  }, [matrices]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    tuneSaraktSilverStoneNodeMaterial(mat, nightBlend(readSurfaceFrameCyclePhase()));
  });

  const capacity = matrices.length;
  if (capacity === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, capacity]}
      name="SaraktSilverStoneNodes"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}

function InstancedSilverStoneNodesPlaceholder(props: InstancedSilverStoneNodesProps) {
  const geo = useMemo(() => buildSilverStoneNodeGeometry(41), []);
  return <InstancedSilverStoneNodesMesh {...props} geo={geo} />;
}

function InstancedSilverStoneNodesFromGlb({
  url,
  graphicsTierId,
}: InstancedSilverStoneNodesProps & { url: string }) {
  const { scene } = useGLTF(url);
  const geo = useMemo(
    () =>
      bufferGeometryFromGlbRoot(scene, "sarakt-silver-stone-node") ??
      buildSilverStoneNodeGeometry(41),
    [scene],
  );
  return <InstancedSilverStoneNodesMesh graphicsTierId={graphicsTierId} geo={geo} />;
}

/** Placeholder faceted rocks today; set `SARAKT_BIOME_GLB_PATHS.silverStoneNode` for Blender GLB. */
export function InstancedSilverStoneNodes(props: InstancedSilverStoneNodesProps) {
  const glb = saraktBiomeGlbPath("silverStoneNode");
  if (glb) return <InstancedSilverStoneNodesFromGlb url={glb} {...props} />;
  return <InstancedSilverStoneNodesPlaceholder {...props} />;
}