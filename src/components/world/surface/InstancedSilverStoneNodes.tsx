import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildSilverStoneNodeMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { buildSilverStoneNodeGeometry } from "@/lib/world/sarakt-silver-stone-node-geometry";
import {
  createSaraktSilverStoneNodeMaterial,
  tuneSaraktSilverStoneNodeMaterial,
} from "@/lib/world/sarakt-silver-stone-node-material";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedSilverStoneNodesProps = {
  graphicsTierId: GraphicsTierId;
};

export function InstancedSilverStoneNodes({ graphicsTierId }: InstancedSilverStoneNodesProps) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => buildSilverStoneNodeGeometry(41), []);
  const matRef = useRef<ReturnType<typeof createSaraktSilverStoneNodeMaterial> | null>(null);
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