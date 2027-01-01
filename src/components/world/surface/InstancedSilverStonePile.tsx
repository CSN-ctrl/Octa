import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, InstancedMesh, MeshStandardMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildSilverStonePileMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { tuneSilverStoneGlbMaterial } from "@/lib/world/sarakt-biome-glb-materials";
import { firstStandardMaterialFromGlb, mergedGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { useSilverRockEnvironment } from "@/components/world/surface/SilverRockEnvironmentContext";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedSilverStonePileProps = {
  graphicsTierId: GraphicsTierId;
};

export function InstancedSilverStonePile({ graphicsTierId }: InstancedSilverStonePileProps) {
  const url = saraktBiomeGlbPath("silverStonePile");
  if (!url) return null;
  return <InstancedSilverStonePileGlb url={url} graphicsTierId={graphicsTierId} />;
}

function InstancedSilverStonePileGlb({
  url,
  graphicsTierId,
}: InstancedSilverStonePileProps & { url: string }) {
  const { scene } = useGLTF(url);
  const ref = useRef<InstancedMesh>(null);
  const envMap = useSilverRockEnvironment();
  const geo = useMemo(
    () => mergedGeometryFromGlbRoot(scene, "sarakt-silver-stone-pile"),
    [scene],
  );
  const material = useMemo(
    () => firstStandardMaterialFromGlb(scene) ?? new MeshStandardMaterial({ color: "#bbb3cc" }),
    [scene],
  );
  const matRef = useRef(material);
  matRef.current = material;

  const matrices = useMemo(
    () => buildSilverStonePileMatrices(graphicsTierId),
    [graphicsTierId],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || !geo || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 4);
  }, [matrices, geo]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    tuneSilverStoneGlbMaterial(mat, nightBlend(readSurfaceFrameCyclePhase()), envMap);
  });

  if (!geo || matrices.length === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      name="SaraktSilverStonePile"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}