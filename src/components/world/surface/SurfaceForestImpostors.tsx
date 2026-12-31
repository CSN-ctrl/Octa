import { useMemo } from "react";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildCanopyClumpCrossGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { canopyShapeHasViableCoverage } from "@/lib/world/sarakt-canopy-card-cull";
import { usePaintedFoliageMaterial } from "@/lib/world/sarakt-painted-foliage-material";

type SurfaceForestImpostorsProps = {
  forest: TreePlacement[];
  minDistance?: number;
  cyclePhase: number;
};

const IMPOSTOR_SHAPE_INDICES = FOLIAGE_CANOPY_CLUMP_UVS.map((_, i) => i).filter((i) =>
  canopyShapeHasViableCoverage(i),
);
const impostorGeos = IMPOSTOR_SHAPE_INDICES.map((i) =>
  buildCanopyClumpCrossGeometry(FOLIAGE_CANOPY_CLUMP_UVS[i]!),
);

/** Distant forest read: billboard lines (clusters along arc tangent). */
export function SurfaceForestImpostors({
  forest,
  minDistance = 38,
  cyclePhase,
}: SurfaceForestImpostorsProps) {
  const textures = useSaraktWorldTextures();
  const mat = usePaintedFoliageMaterial(textures?.leaf.albedo, cyclePhase);

  const far = useMemo(
    () => forest.filter((t) => distXZFromSpawn(t.x, t.z) >= minDistance),
    [forest, minDistance],
  );

  if (!textures) return null;

  return (
    <group>
      {far.map((t, i) => {
        const yaw = t.yaw ?? 0;
        const baseY = t.y + 2.1 * (t.scale ?? 1);
        const treeScale = t.scale ?? 1;
        const scale = 1.05 * treeScale;
        const forestR = 2.65 * 0.5 * treeScale * 1.06;
        const impostorScale = Math.min(scale * 1.55, forestR * 1.05);
        const shape = i % impostorGeos.length;
        return (
          <group
            key={`impostor-line-${i}`}
            position={[t.x, baseY, t.z]}
            scale={impostorScale}
            rotation={[0, yaw, 0]}
          >
            <mesh geometry={impostorGeos[shape]!} material={mat} />
          </group>
        );
      })}
    </group>
  );
}