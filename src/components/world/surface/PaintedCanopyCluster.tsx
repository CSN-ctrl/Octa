import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { type Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import type { BufferGeometry } from "three";
import { buildCanopyClumpCrossGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { foliageCanopyV3cCellUv } from "@/lib/world/sarakt-v3c-canopy-atlas";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import {
  CANOPY_SHELL_CLAMP_R,
  canopyCentroidMaxReach,
} from "@/lib/world/sarakt-canopy-card-cull";
import { canopyVolumeCardsForTree } from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

const TRUNK_HEIGHT: Record<TreeSizeVariant, number> = {
  framing: 4.6,
  hero: 3.6,
  forest: 2.65,
};

const J25 = (25 * Math.PI) / 180;
const BILLBOARD_BLEND = 0.35;

function crownRadius(trunkH: number): number {
  return trunkH * 0.5;
}

function crownCentroid(trunkH: number, R: number, anchors: CanopyClumpAnchor[]): Vector3 {
  const targetY = trunkH * 0.58 + R * 0.34;
  if (anchors.length === 0) {
    return new Vector3(0, targetY, 0);
  }
  const c = new Vector3();
  for (const a of anchors) c.add(a.position);
  c.divideScalar(anchors.length);
  c.y = c.y * 0.35 + targetY * 0.65;
  return c;
}

function outwardRotation(
  offset: Vector3,
  jitter: [number, number, number],
): [number, number, number] {
  if (offset.lengthSq() < 1e-6) {
    return [jitter[0] * J25, jitter[1] * J25, jitter[2] * J25];
  }
  const dir = offset.clone().normalize();
  const yaw = Math.atan2(dir.x, dir.z);
  const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
  return [
    pitch + jitter[0] * J25,
    yaw + jitter[1] * J25,
    jitter[2] * J25 * 0.45,
  ];
}

type CrownCardProps = {
  position: Vector3;
  crownCenter: Vector3;
  maxReach: number;
  baseEuler: [number, number, number];
  scale: number;
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
};

function CrownCard({
  position,
  crownCenter,
  maxReach,
  baseEuler,
  scale,
  geometry,
  material,
}: CrownCardProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const clampedPos = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    clampedPos.copy(position);
    const delta = clampedPos.clone().sub(crownCenter);
    if (delta.length() > maxReach) {
      delta.multiplyScalar(maxReach / delta.length());
      clampedPos.copy(crownCenter).add(delta);
    }
    mesh.position.copy(clampedPos);
    const camYaw = Math.atan2(
      camera.position.x - mesh.position.x,
      camera.position.z - mesh.position.z,
    );
    mesh.rotation.set(
      baseEuler[0],
      baseEuler[1] * (1 - BILLBOARD_BLEND) + camYaw * BILLBOARD_BLEND,
      baseEuler[2],
    );
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={[scale, scale * 1.04, scale]}
      renderOrder={3}
      castShadow={false}
      frustumCulled={false}
    />
  );
}

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

/** v3c crown — outward-tilted cards only (shell silhouette). */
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
  const cardMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const R = crownRadius(trunkH);

  const crownCenter = useMemo(
    () => crownCentroid(trunkH, R, anchors),
    [anchors, trunkH, R],
  );

  const volumeCards = useMemo(
    () => canopyVolumeCardsForTree(treeSeed, sizeVariant),
    [treeSeed, sizeVariant],
  );

  const cardMeshes = useMemo(() => {
    const clumpWidth = 1.12;
    return volumeCards.flatMap((card, idx) => {
      const region = foliageCanopyV3cCellUv(card.shapeIndex % 8);
      const geo = buildCanopyClumpCrossGeometry(region);
      const offset = card.position.clone().multiplyScalar(R);
      if (offset.length() > R) offset.multiplyScalar(R / offset.length());
      const targetWidth = R * (0.78 + (card.scale - 0.72) * 0.28);
      const cardSize = targetWidth / clumpWidth;
      const worldPos = crownCenter.clone().add(offset);
      worldPos.y -= cardSize * 0.1;
      const fromCentroid = worldPos.clone().sub(crownCenter);
      const maxReach = canopyCentroidMaxReach(R, cardSize, CANOPY_SHELL_CLAMP_R);
      if (fromCentroid.length() > maxReach) {
        fromCentroid.multiplyScalar(maxReach / fromCentroid.length());
        worldPos.copy(crownCenter).add(fromCentroid);
      }
      if (maxReach < R * 0.38) return [];
      const baseEuler = outwardRotation(offset, card.rotation);
      return [
        {
          geo,
          position: worldPos,
          crownCenter: crownCenter.clone(),
          maxReach,
          baseEuler,
          scale: cardSize,
          key: `card-${idx}-${card.shapeIndex}`,
        },
      ];
    });
  }, [crownCenter, volumeCards, R]);

  if (!textures) return null;
  if (cardMeshes.length === 0) return null;

  return (
    <group>
      {cardMeshes.map((c) => (
        <CrownCard
          key={c.key}
          position={c.position}
          crownCenter={c.crownCenter}
          maxReach={c.maxReach}
          baseEuler={c.baseEuler}
          scale={c.scale}
          geometry={c.geo}
          material={cardMat}
        />
      ))}
    </group>
  );
}