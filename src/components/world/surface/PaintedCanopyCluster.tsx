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

const VARIANT_CROWN_R: Record<TreeSizeVariant, number> = {
  framing: 1.55,
  hero: 1.22,
  forest: 0.95,
};

/** Crown width ≈ 1.9× trunk height → ellipsoid radius R. */
function crownRadiusForVariant(trunkH: number): number {
  return trunkH * 1.9 * 0.5;
}

function softOutwardRotation(
  offset: Vector3,
  jitter: [number, number, number],
): [number, number, number] {
  if (offset.lengthSq() < 1e-5) return jitter;
  const dir = offset.clone().normalize();
  const yaw = Math.atan2(dir.x, dir.z);
  const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
  return [
    pitch * 0.42 + jitter[0] * 0.22,
    yaw + jitter[1] * 0.12,
    jitter[2] * 0.18,
  ];
}

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

/** v3c crown — 12–20 cards on an ellipsoid + large inner violet cores (0.55–0.7 R). */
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
  const coreBlobMat = useCanopyBlobMaterial(cyclePhase, nightEmissiveScale * 0.12);
  const cardMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const R = crownRadiusForVariant(trunkH);
  const normR = VARIANT_CROWN_R[sizeVariant];
  const posToWorld = R / normR;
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

  const cardMeshes = useMemo(() => {
    return volumeCards.map((card, idx) => {
      const region = foliageCanopyV3cCellUv(card.shapeIndex % 8);
      const geo = buildCanopyClumpCrossGeometry(region);
      const offset = card.position.clone().multiplyScalar(posToWorld);
      const worldPos = crownCenter.clone().add(offset);
      const cardSize = card.scale * posToWorld * 0.58;
      return {
        geo,
        position: [worldPos.x, worldPos.y, worldPos.z] as [number, number, number],
        rotation: softOutwardRotation(offset, card.rotation),
        scale: cardSize,
        key: `card-${idx}-${card.shapeIndex}`,
      };
    });
  }, [crownCenter, volumeCards, posToWorld]);

  const innerBlobs = useMemo(() => {
    const coreCount = sizeVariant === "forest" ? 2 : 3;
    const coreR = R * (sizeVariant === "forest" ? 0.58 : 0.64);
    const cores: { position: Vector3; radius: number; key: string }[] = [];
    for (let i = 0; i < coreCount; i++) {
      const ang = (i / coreCount) * Math.PI * 2 + treeSeed * 0.31;
      const lift = (i % 2) * R * 0.08;
      cores.push({
        position: crownCenter
          .clone()
          .add(
            new Vector3(
              Math.cos(ang) * R * 0.14,
              lift + R * 0.06,
              Math.sin(ang) * R * 0.14,
            ),
          ),
        radius: coreR * (0.88 + (i % 3) * 0.05),
        key: `core-${i}`,
      });
    }
    return cores;
  }, [crownCenter, R, sizeVariant, treeSeed]);

  if (!textures) return null;
  if (cardMeshes.length === 0) return null;

  return (
    <group>
      {innerBlobs.map((c) => (
        <mesh
          key={c.key}
          geometry={blobGeo}
          material={coreBlobMat}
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
          scale={[c.scale, c.scale * 1.06, c.scale]}
          renderOrder={2}
          castShadow={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}