import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, MeshLambertMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildEmberfruitInstanceMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { buildEmberfruitGeometry } from "@/lib/world/sarakt-emberfruit-geometry";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedEmberfruitProps = {
  trees: TreePlacement[];
};

export function InstancedEmberfruit({ trees }: InstancedEmberfruitProps) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => buildEmberfruitGeometry(), []);
  const matRef = useRef<MeshLambertMaterial | null>(null);
  const material = useMemo(() => {
    const mat = new MeshLambertMaterial({
      color: "#d42818",
      flatShading: true,
      emissive: new Color("#5a1010"),
      emissiveIntensity: 0.12,
    });
    matRef.current = mat;
    return mat;
  }, []);

  const matrices = useMemo(() => buildEmberfruitInstanceMatrices(trees), [trees]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 3);
  }, [matrices]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    const n = nightBlend(readSurfaceFrameCyclePhase());
    mat.color.set("#c41e12").lerp(new Color("#e62c1a"), n * 0.35);
    mat.emissive.set("#330808").lerp(new Color("#e62c1a"), n * 0.92);
    mat.emissiveIntensity = 0.06 + n * 0.72;
  });

  const capacity = matrices.length;
  if (capacity === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, capacity]}
      name="SaraktEmberfruit"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}