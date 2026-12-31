import { useMemo } from "react";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildCanopyClumpCrossGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { usePaintedFoliageMaterial } from "@/lib/world/sarakt-painted-foliage-material";

type SurfaceForestImpostorsProps = {
  forest: TreePlacement[];
  minDistance?: number;
  cyclePhase: number;
};

const impostorGeos = FOLIAGE_CANOPY_CLUMP_UVS.map((region) => buildCanopyClumpCrossGeometry(region));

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
        const scale = 1.05 * (t.scale ?? 1);
        const shape = i % impostorGeos.length;
        return (
          <group
            key={`impostor-line-${i}`}
            position={[t.x, baseY, t.z]}
            scale={scale * 1.75}
            rotation={[0, yaw, 0]}
          >
            <mesh geometry={impostorGeos[shape]!} material={mat} />
          </group>
        );
      })}
    </group>
  );
}