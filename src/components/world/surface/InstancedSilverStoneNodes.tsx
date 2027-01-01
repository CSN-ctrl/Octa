import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  type BufferGeometry,
  InstancedMesh,
  MeshStandardMaterial,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildSilverStoneNodeMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { tuneSilverStoneGlbMaterial } from "@/lib/world/sarakt-biome-glb-materials";
import { firstStandardMaterialFromGlb, mergedGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { buildSilverStoneNodeGeometry } from "@/lib/world/sarakt-silver-stone-node-geometry";
import {
  createSaraktSilverStoneNodeMaterial,
  tuneSaraktSilverStoneNodeMaterial,
} from "@/lib/world/sarakt-silver-stone-node-material";
import { useSilverRockEnvironment } from "@/components/world/surface/SilverRockEnvironmentContext";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedSilverStoneNodesProps = {
  graphicsTierId: GraphicsTierId;
};

function useSilverStoneNodeMatrices(graphicsTierId: GraphicsTierId) {
  return useMemo(() => buildSilverStoneNodeMatrices(graphicsTierId), [graphicsTierId]);
}

function InstancedSilverStoneNodesPlaceholder({ graphicsTierId }: InstancedSilverStoneNodesProps) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => buildSilverStoneNodeGeometry(41), []);
  const material = useMemo(() => createSaraktSilverStoneNodeMaterial(), []);
  const matrices = useSilverStoneNodeMatrices(graphicsTierId);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 5.5);
  }, [matrices]);

  useFrame(() => {
    tuneSaraktSilverStoneNodeMaterial(material, nightBlend(readSurfaceFrameCyclePhase()));
  });

  if (matrices.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      name="SaraktSilverStoneNodes"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}

function InstancedSilverStoneNodesFromGlb({
  url,
  graphicsTierId,
}: InstancedSilverStoneNodesProps & { url: string }) {
  const { scene } = useGLTF(url);
  const ref = useRef<InstancedMesh>(null);
  const envMap = useSilverRockEnvironment();
  const geo = useMemo(
    () =>
      mergedGeometryFromGlbRoot(scene, "sarakt-silver-stone-node") ??
      buildSilverStoneNodeGeometry(41),
    [scene],
  );
  const material = useMemo(
    () => firstStandardMaterialFromGlb(scene) ?? new MeshStandardMaterial({ color: "#bbb3cc" }),
    [scene],
  );
  const matRef = useRef(material);
  matRef.current = material;
  const matrices = useSilverStoneNodeMatrices(graphicsTierId);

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
    tuneSilverStoneGlbMaterial(mat, nightBlend(readSurfaceFrameCyclePhase()), envMap);
  });

  if (!geo || matrices.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      name="SaraktSilverStoneNodes"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}

export function InstancedSilverStoneNodes(props: InstancedSilverStoneNodesProps) {
  const glb = saraktBiomeGlbPath("silverStoneNode");
  if (glb) return <InstancedSilverStoneNodesFromGlb url={glb} {...props} />;
  return <InstancedSilverStoneNodesPlaceholder {...props} />;
}