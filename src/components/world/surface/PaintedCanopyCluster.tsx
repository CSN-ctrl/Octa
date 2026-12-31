import { useMemo } from "react";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import { buildCanopyClumpCrossGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { foliageCanopyV3cCellUv } from "@/lib/world/sarakt-v3c-canopy-atlas";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import { useCanopyBlobMaterial } from "@/lib/world/sarakt-canopy-blob-material";
import { buildCanopyBlobGeometry } from "@/lib/world/sarakt-canopy-blob-geometry";
import { canopyVolumeCardsForTree } from "@/lib/world/sarakt-canopy-volume-cards";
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

/** v3c crown — 12–20 painted clump cards + small inner violet blob cores (gap fill only). */
export function PaintedCanopyCluster({
  cyclePhase,
  anchors,
  nightEmissiveScale = 1,
  sizeVariant,
  treeSeed,
}: PaintedCanopyClusterProps) {
  const textures = useSaraktWorldTextures();
  const foliageAtlas = textures?.v3?.foliageCanopyAtlas ?? textures?.leaf.albedo ?? null;
  const foliageTint = textures?.v3?.foliageCanopyAtlasTint ?? foliageAtlas;
  const blobMat = useCanopyBlobMaterial(cyclePhase, nightEmissiveScale);
  const cardMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const crownDiameter = trunkH * 0.74;
  const blobBase = crownDiameter / 3.1;
  const blobDetail = sizeVariant === "forest" ? 2 : 4;

  const blobGeo = useMemo(
    () => buildCanopyBlobGeometry(treeSeed * 17.3 + 0.41, blobDetail),
    [treeSeed, blobDetail],
  );

  const volumeCards = useMemo(
    () => canopyVolumeCardsForTree(treeSeed, sizeVariant),
    [treeSeed, sizeVariant],
  );

  const cardMeshes = useMemo(() => {
    if (anchors.length === 0) return [];
    const cardScaleMul = blobBase * 0.92;
    return volumeCards.map((card, idx) => {
      const anchor = anchors[idx % anchors.length]!;
      const region = foliageCanopyV3cCellUv(card.shapeIndex % 8);
      const geo = buildCanopyClumpCrossGeometry(region);
      return {
        geo,
        position: [
          anchor.position.x + card.position.x * cardScaleMul,
          anchor.position.y + card.position.y * cardScaleMul,
          anchor.position.z + card.position.z * cardScaleMul,
        ] as [number, number, number],
        rotation: card.rotation,
        scale: card.scale * cardScaleMul * (0.88 + anchor.scale * 0.12),
        key: `card-${idx}-${card.shapeIndex}`,
      };
    });
  }, [anchors, volumeCards, blobBase]);

  const innerBlobs = useMemo(() => {
    return anchors.slice(0, 6).map((anchor, idx) => ({
      anchor,
      radius: blobBase * anchor.scale * 0.36,
      key: `core-${idx}`,
    }));
  }, [anchors, blobBase]);

  if (!textures) return null;
  if (cardMeshes.length === 0) return null;

  return (
    <group>
      {innerBlobs.map((c) => (
        <mesh
          key={c.key}
          geometry={blobGeo}
          material={blobMat}
          position={[c.anchor.position.x, c.anchor.position.y, c.anchor.position.z]}
          scale={c.radius}
          castShadow={false}
          receiveShadow
          frustumCulled={false}
        />
      ))}
      {cardMeshes.map((c) => (
        <mesh
          key={c.key}
          geometry={c.geo}
          material={cardMat}
          position={c.position}
          rotation={c.rotation}
          scale={[c.scale, c.scale * 1.04, c.scale]}
          renderOrder={2}
          castShadow={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}