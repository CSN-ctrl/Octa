import { useEffect, useMemo, useState } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { BranchingSilverForest } from "@/components/world/surface/BranchingSilverTrees";
import { buildSurfaceTreePlacements } from "@/lib/world/sarakt-surface-tree-placements";
import { SaraktOnyroAccents } from "@/components/world/surface/SaraktOnyroAccents";
import { SurfaceAmbientParticles } from "@/components/world/surface/SurfaceAmbientParticles";
import { SurfacePathBiolume } from "@/components/world/surface/SurfacePathBiolume";
import { SurfaceGroundDressing } from "@/components/world/surface/SurfaceGroundDressing";
import { useSaraktHorizonLayerVisible } from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";
import { SurfaceLandmarks } from "@/components/world/surface/SurfaceLandmarks";
import { InstancedSurfaceFlora } from "@/components/world/surface/InstancedSurfaceFlora";
import { SpawnPathAccentTufts } from "@/components/world/surface/SpawnPathAccentTufts";
import { TreeBaseGrassTufts } from "@/components/world/surface/TreeBaseGrassTufts";
import { SurfaceMetallicRocks } from "@/components/world/surface/SurfaceMetallicRocks";
import { InstancedSpawnPathDecor } from "@/components/world/surface/InstancedSpawnPathDecor";
import { InstancedMidFieldGroundCover } from "@/components/world/surface/InstancedMidFieldGroundCover";
import { loadSaraktOnyroManifest, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { isOctaPrerender } from "@/lib/is-octa-prerender";
import { surfaceFloraCountsForTier } from "@/lib/world/surface-visual-quality";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { filterTreesForDefaultSpawnView } from "@/lib/world/surface-spawn-view-cull";
import { SaraktBiomeCreatures } from "@/components/world/surface/SaraktBiomeCreatures";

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
  const showDressing = useSaraktHorizonLayerVisible("groundDressing");
  const showRocks = useSaraktHorizonLayerVisible("rocks");
  const showMidForest = useSaraktHorizonLayerVisible("midForest");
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

  const fullTrees = useMemo(
    () => buildSurfaceTreePlacements(graphicsTierId),
    [graphicsTierId],
  );
  const heroes = useMemo(
    () =>
      filterTreesForDefaultSpawnView(
        fullTrees.filter((t) => t.sizeVariant === "framing" || t.sizeVariant === "hero"),
      ),
    [fullTrees],
  );
  const nearForest = useMemo(
    () => fullTrees.filter((t) => t.sizeVariant === "forest" && distXZFromSpawn(t.x, t.z) < 50),
    [fullTrees],
  );
  const midForest = useMemo(
    () => fullTrees.filter((t) => t.sizeVariant === "forest" && distXZFromSpawn(t.x, t.z) >= 50),
    [fullTrees],
  );
  const forestTrees = useMemo(
    () =>
      filterTreesForDefaultSpawnView([
        ...nearForest,
        ...(showMidForest ? midForest : []),
      ]),
    [nearForest, midForest, showMidForest],
  );

  return (
    <group>
      <SurfaceLandmarks cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <InstancedMidFieldGroundCover graphicsTierId={graphicsTierId} />
      <InstancedSurfaceFlora
        cyclePhase={cyclePhase}
        grassCount={counts.grass}
        fernCount={counts.fern}
        graphicsTierId={graphicsTierId}
        trees={fullTrees}
      />
      <SpawnPathAccentTufts />
      <InstancedSpawnPathDecor graphicsTierId={graphicsTierId} />
      <TreeBaseGrassTufts trees={fullTrees} />
      {/* Hero canopies use painted v3c billboards; Onyro GLB trunks stay disabled until foliage uses same atlas path. */}
      {surfaceEntered ? (
        <SaraktOnyroAccents cyclePhase={cyclePhase} manifest={onyroManifest} />
      ) : null}
      {/* Ground shade discs removed — hard edges read as a path/ground light seam in QA. */}
      <BranchingSilverForest
        cyclePhase={cyclePhase}
        heroes={heroes}
        forest={forestTrees}
        nightEmissiveScale={graphicsTierId === "high" ? 1.55 : 1}
      />
      {showRocks ? <SurfaceMetallicRocks count={counts.rocks} /> : null}
      {showDressing ? <SurfaceGroundDressing graphicsTierId={graphicsTierId} /> : null}
      <SurfacePathBiolume cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <SurfaceAmbientParticles cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
      <SaraktBiomeCreatures graphicsTierId={graphicsTierId} trees={fullTrees} />
    </group>
  );
}