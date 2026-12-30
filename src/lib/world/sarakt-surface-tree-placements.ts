import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  buildForestTreePlacements,
  buildHeroTreePlacements,
  type TreePlacement,
} from "@/components/world/surface/BranchingSilverTrees";
import { filterTreesForDefaultSpawnView } from "@/lib/world/surface-spawn-view-cull";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";

export function buildSurfaceTreePlacements(graphicsTierId: GraphicsTierId): TreePlacement[] {
  const counts = surfaceFloraCountsForTier(graphicsTierId);
  const heroes = filterTreesForDefaultSpawnView(buildHeroTreePlacements(surfaceTerrainHeight));
  const nearForest = buildForestTreePlacements(
    counts.nearForestTrees,
    88,
    surfaceTerrainHeight,
    22,
    48,
  );
  const midForest = buildForestTreePlacements(
    counts.midForestTrees,
    99,
    surfaceTerrainHeight,
    48,
    78,
  ).map((t) => ({ ...t, scale: (t.scale ?? 1) * 0.82 }));
  return [...heroes, ...nearForest, ...midForest];
}