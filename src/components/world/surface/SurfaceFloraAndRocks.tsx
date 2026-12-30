import { useEffect, useMemo, useState } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  BranchingSilverForest,
  buildFarForestImpostorLines,
  buildForestTreePlacements,
  buildHeroTreePlacements,
} from "@/components/world/surface/BranchingSilverTrees";
import { SaraktOnyroAccents } from "@/components/world/surface/SaraktOnyroAccents";
import { SaraktOnyroHeroTrees } from "@/components/world/surface/SaraktOnyroHeroTrees";
import { SurfaceAmbientParticles } from "@/components/world/surface/SurfaceAmbientParticles";
import { SurfaceCanopyGroundShade } from "@/components/world/surface/SurfaceCanopyGroundShade";
import { SurfaceContactShadows } from "@/components/world/surface/SurfaceContactShadows";
import { SurfaceGroundDressing } from "@/components/world/surface/SurfaceGroundDressing";
import { SurfaceForestImpostors } from "@/components/world/surface/SurfaceForestImpostors";
import { SurfaceLandmarks } from "@/components/world/surface/SurfaceLandmarks";
import { InstancedSurfaceFlora } from "@/components/world/surface/InstancedSurfaceFlora";
import { SpawnPathAccentTufts } from "@/components/world/surface/SpawnPathAccentTufts";
import { TreeBaseGrassTufts } from "@/components/world/surface/TreeBaseGrassTufts";
import { SurfaceMetallicRocks } from "@/components/world/surface/SurfaceMetallicRocks";
import { loadSaraktOnyroManifest, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { isOctaPrerender } from "@/lib/is-octa-prerender";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { filterTreesForDefaultSpawnView } from "@/lib/world/surface-spawn-view-cull";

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

  const heroes = useMemo(
    () => filterTreesForDefaultSpawnView(buildHeroTreePlacements(surfaceTerrainHeight)),
    [],
  );
  const nearForest = useMemo(
    () => buildForestTreePlacements(counts.nearForestTrees, 88, surfaceTerrainHeight, 22, 48),
    [counts.nearForestTrees],
  );
  const midForest = useMemo(
    () =>
      buildForestTreePlacements(counts.midForestTrees, 99, surfaceTerrainHeight, 48, 78).map((t) => ({
        ...t,
        scale: (t.scale ?? 1) * 0.82,
      })),
    [counts.midForestTrees],
  );
  const farImpostors = useMemo(() => buildFarForestImpostorLines(surfaceTerrainHeight), []);

  const fullTrees = useMemo(() => [...heroes, ...nearForest, ...midForest], [heroes, nearForest, midForest]);

  return (
    <group>
      <SurfaceLandmarks cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <InstancedSurfaceFlora
        cyclePhase={cyclePhase}
        grassCount={counts.grass}
        fernCount={counts.fern}
        graphicsTierId={graphicsTierId}
        trees={fullTrees}
      />
      <SpawnPathAccentTufts />
      <TreeBaseGrassTufts trees={fullTrees} />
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
      <BranchingSilverForest
        cyclePhase={cyclePhase}
        heroes={
          graphicsTierId === "high" && onyroManifest ? [] : heroes
        }
        forest={filterTreesForDefaultSpawnView([...nearForest, ...midForest])}
        nightEmissiveScale={graphicsTierId === "high" ? 1.48 : 1}
      />
      <SurfaceForestImpostors forest={farImpostors} minDistance={0} cyclePhase={cyclePhase} />
      <SurfaceMetallicRocks count={counts.rocks} />
      <SurfaceGroundDressing graphicsTierId={graphicsTierId} />
      <SurfaceAmbientParticles cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <SurfaceCanopyGroundShade trees={fullTrees.filter((t) => distXZFromSpawn(t.x, t.z) < 82 && distXZFromSpawn(t.x, t.z) > 8)} />
      <SurfaceContactShadows
        trees={fullTrees.filter((t) => distXZFromSpawn(t.x, t.z) < 82)}
        graphicsTierId={graphicsTierId}
      />
    </group>
  );
}