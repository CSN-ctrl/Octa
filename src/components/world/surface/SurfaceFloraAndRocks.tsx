import { useMemo } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  BranchingSilverForest,
  buildForestTreePlacements,
  buildHeroTreePlacements,
} from "@/components/world/surface/BranchingSilverTrees";
import { InstancedSurfaceFlora } from "@/components/world/surface/InstancedSurfaceFlora";
import { SurfaceMetallicRocks } from "@/components/world/surface/SurfaceMetallicRocks";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceFloraAndRocksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

export function SurfaceFloraAndRocks({
  cyclePhase,
  graphicsTierId,
}: SurfaceFloraAndRocksProps) {
  const counts = surfaceFloraCountsForTier(graphicsTierId);

  const heroes = useMemo(
    () => buildHeroTreePlacements(surfaceTerrainHeight),
    [],
  );
  const forest = useMemo(
    () => buildForestTreePlacements(counts.forestTrees, 99, surfaceTerrainHeight),
    [counts.forestTrees],
  );

  return (
    <group>
      <InstancedSurfaceFlora
        cyclePhase={cyclePhase}
        grassCount={counts.grass}
        fernCount={counts.fern}
      />
      <BranchingSilverForest cyclePhase={cyclePhase} heroes={heroes} forest={forest} />
      <SurfaceMetallicRocks cyclePhase={cyclePhase} count={counts.rocks} />
    </group>
  );
}