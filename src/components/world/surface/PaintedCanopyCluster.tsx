import { useMemo } from "react";
import { Vector3 } from "three";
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

/** v3c crown — painted clump cards in crown-local space around branch-tip centroid. */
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

  const crownCenter = useMemo(() => {
    if (anchors.length === 0) {
      return new Vector3(0, trunkH * 0.78, 0);
    }
    const c = new Vector3();
    for (const a of anchors) c.add(a.position);
    return c.divideScalar(anchors.length);
  }, [anchors, trunkH]);

  const blobGeo = useMemo(
    () => buildCanopyBlobGeometry(treeSeed * 17.3 + 0.41, blobDetail),
    [treeSeed, blobDetail],
  );

  const volumeCards = useMemo(
    () => canopyVolumeCardsForTree(treeSeed, sizeVariant),
    [treeSeed, sizeVariant],
  );

  const cardLocalScale = blobBase * 0.46;

  const cardMeshes = useMemo(() => {
    return volumeCards.map((card, idx) => {
      const region = foliageCanopyV3cCellUv(card.shapeIndex % 8);
      const geo = buildCanopyClumpCrossGeometry(region);
      return {
        geo,
        position: [
          crownCenter.x + card.position.x * cardLocalScale,
          crownCenter.y + card.position.y * cardLocalScale,
          crownCenter.z + card.position.z * cardLocalScale,
        ] as [number, number, number],
        rotation: card.rotation,
        scale: card.scale * cardLocalScale * 0.92,
        key: `card-${idx}-${card.shapeIndex}`,
      };
    });
  }, [crownCenter, volumeCards, cardLocalScale]);

  const innerBlobs = useMemo(() => {
    const coreCount = sizeVariant === "forest" ? 1 : 2;
    const cores: { position: Vector3; radius: number; key: string }[] = [];
    for (let i = 0; i < coreCount; i++) {
      const jitter = (i - (coreCount - 1) * 0.5) * blobBase * 0.06;
      cores.push({
        position: crownCenter.clone().add(new Vector3(jitter, blobBase * 0.04, jitter * 0.6)),
        radius: blobBase * 0.11,
        key: `core-${i}`,
      });
    }
    return cores;
  }, [crownCenter, blobBase, sizeVariant]);

  if (!textures) return null;
  if (cardMeshes.length === 0) return null;

  return (
    <group>
      {innerBlobs.map((c) => (
        <mesh
          key={c.key}
          geometry={blobGeo}
          material={blobMat}
          position={[c.position.x, c.position.y, c.position.z]}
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