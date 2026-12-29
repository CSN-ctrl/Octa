import { useEffect, useMemo, useState } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  BranchingSilverForest,
  buildForestTreePlacements,
  buildHeroTreePlacements,
} from "@/components/world/surface/BranchingSilverTrees";
import { InstancedOnyroGroundCover } from "@/components/world/surface/InstancedOnyroGroundCover";
import { SaraktOnyroAccents } from "@/components/world/surface/SaraktOnyroAccents";
import { SaraktOnyroHeroTrees } from "@/components/world/surface/SaraktOnyroHeroTrees";
import { SurfaceContactShadows } from "@/components/world/surface/SurfaceContactShadows";
import { InstancedSurfaceFlora } from "@/components/world/surface/InstancedSurfaceFlora";
import { SurfaceMetallicRocks } from "@/components/world/surface/SurfaceMetallicRocks";
import { loadSaraktOnyroManifest, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { isOctaPrerender } from "@/lib/is-octa-prerender";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceFloraAndRocksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  /** False on planet-select overlay; Onyro GLBs load only after Enter. */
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

  const heroes = useMemo(
    () => buildHeroTreePlacements(surfaceTerrainHeight),
    [],
  );
  const forest = useMemo(
    () => buildForestTreePlacements(counts.forestTrees, 99, surfaceTerrainHeight),
    [counts.forestTrees],
  );

  const allTrees = useMemo(() => [...heroes, ...forest], [heroes, forest]);

  const useOnyroGround = surfaceEntered && onyroManifest != null;

  return (
    <group>
      {useOnyroGround ? (
        <InstancedOnyroGroundCover
          manifest={onyroManifest}
          cyclePhase={cyclePhase}
          graphicsTierId={graphicsTierId}
          grassCount={counts.grass}
          fernCount={counts.fern}
        />
      ) : (
        <InstancedSurfaceFlora
          cyclePhase={cyclePhase}
          grassCount={counts.grass}
          fernCount={counts.fern}
          graphicsTierId={graphicsTierId}
        />
      )}
      {surfaceEntered ? (
        <>
          <SaraktOnyroHeroTrees
            heroes={heroes}
            cyclePhase={cyclePhase}
            graphicsTierId={graphicsTierId}
            manifest={onyroManifest}
          />
          <SaraktOnyroAccents cyclePhase={cyclePhase} manifest={onyroManifest} />
        </>
      ) : null}
      <BranchingSilverForest cyclePhase={cyclePhase} heroes={[]} forest={forest} />
      <SurfaceMetallicRocks cyclePhase={cyclePhase} count={counts.rocks} />
      <SurfaceContactShadows trees={allTrees} />
    </group>
  );
}