import { useEffect, useMemo, useState } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  BranchingSilverForest,
  buildForestTreePlacements,
  buildHeroTreePlacements,
} from "@/components/world/surface/BranchingSilverTrees";
import { SaraktOnyroAccents } from "@/components/world/surface/SaraktOnyroAccents";
import { SaraktOnyroHeroTrees } from "@/components/world/surface/SaraktOnyroHeroTrees";
import { SurfaceContactShadows } from "@/components/world/surface/SurfaceContactShadows";
import { SurfaceForestImpostors } from "@/components/world/surface/SurfaceForestImpostors";
import { SurfaceLandmarks } from "@/components/world/surface/SurfaceLandmarks";
import { InstancedSurfaceFlora } from "@/components/world/surface/InstancedSurfaceFlora";
import { SurfaceMetallicRocks } from "@/components/world/surface/SurfaceMetallicRocks";
import { loadSaraktOnyroManifest, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { isOctaPrerender } from "@/lib/is-octa-prerender";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";

type SurfaceFloraAndRocksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  surfaceEntered: boolean;
};

export function SurfaceFloraAndRocks({
  cyclePhase,
  graphicsTierId,
  surfaceEntered,
}: SurfaceFloraAndRocksProps) {
  const counts = surfaceFloraCountsForTier(graphicsTierId);
  const [onyroManifest, setOnyroManifest] = useState<SaraktOnyroManifest | null>(null);

  useEffect(() => {
    if (!surfaceEntered || isOctaPrerender()) return;
    let cancelled = false;
    loadSaraktOnyroManifest()
      .then((m) => {
        if (!cancelled) setOnyroManifest(m);
      })
      .catch(() => {
        if (!cancelled) setOnyroManifest(null);
      });
    return () => {
      cancelled = true;
    };
  }, [surfaceEntered]);

  const heroes = useMemo(() => buildHeroTreePlacements(surfaceTerrainHeight), []);
  const forest = useMemo(
    () => buildForestTreePlacements(counts.forestTrees, 99, surfaceTerrainHeight),
    [counts.forestTrees],
  );

  const nearForest = useMemo(
    () => forest.filter((t) => distXZFromSpawn(t.x, t.z) < 38),
    [forest],
  );

  const allTrees = useMemo(() => [...heroes, ...nearForest], [heroes, nearForest]);

  return (
    <group>
      <SurfaceLandmarks cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <InstancedSurfaceFlora
        cyclePhase={cyclePhase}
        grassCount={counts.grass}
        fernCount={counts.fern}
        graphicsTierId={graphicsTierId}
        trees={allTrees}
      />
      {surfaceEntered && graphicsTierId === "high" ? (
        <SaraktOnyroHeroTrees
          heroes={heroes}
          cyclePhase={cyclePhase}
          graphicsTierId={graphicsTierId}
          manifest={onyroManifest}
        />
      ) : null}
      {surfaceEntered ? (
        <SaraktOnyroAccents cyclePhase={cyclePhase} manifest={onyroManifest} />
      ) : null}
      <BranchingSilverForest cyclePhase={cyclePhase} heroes={heroes} forest={nearForest} />
      <SurfaceForestImpostors forest={forest} />
      <SurfaceMetallicRocks cyclePhase={cyclePhase} count={counts.rocks} />
      <SurfaceContactShadows trees={allTrees} />
    </group>
  );
}