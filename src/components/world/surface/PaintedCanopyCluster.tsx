import { useMemo } from "react";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildCanopyClumpCrossGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedFoliageMaterial } from "@/lib/world/sarakt-painted-foliage-material";

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightColorMix?: number;
};

export function PaintedCanopyCluster({
  cyclePhase,
  anchors,
  nightColorMix = 1,
}: PaintedCanopyClusterProps) {
  const textures = useSaraktWorldTextures();
  const foliageMat = usePaintedFoliageMaterial(textures?.leaf.albedo, cyclePhase, nightColorMix);

  const clumpGeos = useMemo(() => {
    return FOLIAGE_CANOPY_CLUMP_UVS.map((region) => buildCanopyClumpCrossGeometry(region));
  }, []);

  if (!textures) return null;

  return (
    <group>
      {anchors.map((a, i) => (
        <mesh
          key={`canopy-clump-${i}`}
          position={a.position}
          rotation={a.rotation}
          scale={a.scale}
          geometry={clumpGeos[a.shapeIndex % clumpGeos.length]}
          material={foliageMat}
        />
      ))}
    </group>
  );
}