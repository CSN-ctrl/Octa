import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, InstancedMesh, MeshStandardMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildDuskplumInstanceMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeEmissiveIntensity, saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { firstStandardMaterialFromGlb, mergedGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedDuskplumProps = {
  trees: TreePlacement[];
  graphicsTierId: GraphicsTierId;
};

function InstancedDuskplumMesh({
  trees,
  graphicsTierId,
  geo,
  material,
}: InstancedDuskplumProps & { geo: BufferGeometry; material: MeshStandardMaterial }) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef(material);
  matRef.current = material;
  const matrices = useMemo(
    () => buildDuskplumInstanceMatrices(trees, graphicsTierId),
    [trees, graphicsTierId],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 2);
  }, [matrices]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    mat.emissiveIntensity = saraktBiomeEmissiveIntensity(nightBlend(readSurfaceFrameCyclePhase()));
  });

  if (matrices.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      name="SaraktDuskplum"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}

export function InstancedDuskplum({ trees, graphicsTierId }: InstancedDuskplumProps) {
  const url = saraktBiomeGlbPath("duskplum");
  if (!url || graphicsTierId === "low") return null;
  return <InstancedDuskplumFromGlb url={url} trees={trees} graphicsTierId={graphicsTierId} />;
}

function InstancedDuskplumFromGlb({
  url,
  trees,
  graphicsTierId,
}: InstancedDuskplumProps & { url: string }) {
  const { scene } = useGLTF(url);
  const geo = useMemo(() => mergedGeometryFromGlbRoot(scene, "sarakt-duskplum"), [scene]);
  const material = useMemo(
    () => firstStandardMaterialFromGlb(scene) ?? new MeshStandardMaterial({ color: "#b8a8d0" }),
    [scene],
  );
  if (!geo) return null;
  return (
    <InstancedDuskplumMesh
      trees={trees}
      graphicsTierId={graphicsTierId}
      geo={geo}
      material={material}
    />
  );
}