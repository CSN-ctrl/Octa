import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, InstancedMesh, MeshStandardMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildWhiteTrunkLogMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeEmissiveIntensity, saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { tuneBiomeGlbEmissiveMaterials } from "@/lib/world/sarakt-biome-glb-materials";
import { firstStandardMaterialFromGlb, mergedGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type Props = { graphicsTierId: GraphicsTierId };

export function InstancedWhiteTrunkLogs({ graphicsTierId }: Props) {
  const url = saraktBiomeGlbPath("whiteTrunkLog");
  if (!url || graphicsTierId === "low") return null;
  return <InstancedWhiteTrunkLogsGlb url={url} graphicsTierId={graphicsTierId} />;
}

function InstancedWhiteTrunkLogsGlb({ url, graphicsTierId }: Props & { url: string }) {
  const { scene } = useGLTF(url);
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => mergedGeometryFromGlbRoot(scene, "sarakt-white-trunk-log"), [scene]);
  const material = useMemo(
    () => firstStandardMaterialFromGlb(scene) ?? new MeshStandardMaterial({ color: "#d8d2e8" }),
    [scene],
  );
  const matrices = useMemo(() => buildWhiteTrunkLogMatrices(graphicsTierId), [graphicsTierId]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || !geo || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 3);
  }, [matrices, geo]);

  useFrame(() => {
    tuneBiomeGlbEmissiveMaterials(scene, nightBlend(readSurfaceFrameCyclePhase()));
    material.emissiveIntensity = saraktBiomeEmissiveIntensity(nightBlend(readSurfaceFrameCyclePhase()));
  });

  if (!geo || matrices.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      name="SaraktWhiteTrunkLogs"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}