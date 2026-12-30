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
        const tx = Math.cos(yaw);
        const tz = Math.sin(yaw);
        const baseY = t.y + 2.1 * (t.scale ?? 1);
        const scale = 1.05 * (t.scale ?? 1);
        const offsets = [-3.2, -1.1, 1.4, 3.8];
        const shape = i % impostorGeos.length;
        return (
          <group key={`impostor-line-${i}`}>
            {offsets.map((off, j) => (
              <group
                key={j}
                position={[t.x + tx * off, baseY, t.z + tz * off]}
                scale={scale * (0.82 + (j % 3) * 0.08)}
                rotation={[0, yaw + (j % 2) * 0.4, 0]}
              >
                <mesh geometry={impostorGeos[shape]!} material={mat} />
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}