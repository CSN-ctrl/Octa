import { useMemo } from "react";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildCanopyClumpCrossGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

const TRUNK_HEIGHT: Record<TreeSizeVariant, number> = {
  framing: 4.6,
  hero: 3.6,
  forest: 2.65,
};

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

/** v3c crown — 4–6 crossed clumps on branch anchors (volume in 3D, not camera billboards). */
export function PaintedCanopyCluster({
  cyclePhase,
  anchors,
  nightEmissiveScale = 1,
  sizeVariant,
}: PaintedCanopyClusterProps) {
  const textures = useSaraktWorldTextures();
  const foliageAtlas = textures?.v3?.foliageCanopyAtlas ?? textures?.leaf.albedo ?? null;
  const foliageTint = textures?.v3?.foliageCanopyAtlasTint ?? foliageAtlas;
  const foliageMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const crownDiameter = trunkH * 0.74;
  const clumpBase = crownDiameter / 1.95;

  const clumps = useMemo(() => {
    return anchors.slice(0, 6).map((anchor) => {
      const region = FOLIAGE_CANOPY_CLUMP_UVS[anchor.shapeIndex % 8]!;
      const geo = buildCanopyClumpCrossGeometry(region);
      const scale = clumpBase * anchor.scale;
      return { anchor, geo, scale };
    });
  }, [anchors, clumpBase]);

  if (!textures) return null;
  if (clumps.length === 0) return null;

  return (
    <group>
      {clumps.map((c, i) => (
        <mesh
          key={`canopy-clump-${i}-${c.anchor.shapeIndex}`}
          geometry={c.geo}
          material={foliageMat}
          position={[c.anchor.position.x, c.anchor.position.y, c.anchor.position.z]}
          rotation={c.anchor.rotation}
          scale={c.scale}
          castShadow
          frustumCulled={false}
        />
      ))}
    </group>
  );
}