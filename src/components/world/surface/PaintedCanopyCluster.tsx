import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildSingleCanopyAtlasCardGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import {
  canopyVolumeCardsForTree,
  type CanopyVolumeCard,
} from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";
import type { MeshStandardMaterial } from "three";

const BILLBOARD_SCALE: Record<TreeSizeVariant, number> = {
  framing: 1.18,
  hero: 1.02,
  forest: 0.88,
};

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

function CanopyBillboardLayer({
  regionIndex,
  cards,
  crownCenter,
  foliageMat,
  baseScale,
}: {
  regionIndex: number;
  cards: CanopyVolumeCard[];
  crownCenter: Vector3;
  foliageMat: MeshStandardMaterial;
  baseScale: number;
}) {
  const meshRef = useRef<InstancedMesh>(null);
  const { camera } = useThree();
  const region = FOLIAGE_CANOPY_CLUMP_UVS[regionIndex % FOLIAGE_CANOPY_CLUMP_UVS.length]!;
  const geo = useMemo(() => buildSingleCanopyAtlasCardGeometry(region), [region]);
  const compose = useMemo(() => new Matrix4(), []);
  const pos = useMemo(() => new Vector3(), []);
  const quat = useMemo(() => new Quaternion(), []);
  const scl = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh || cards.length === 0) return;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i]!;
      pos.copy(crownCenter).add(card.position);
      quat.copy(camera.quaternion);
      const s = baseScale * card.scale * 1.12 * card.tint;
      scl.set(s, s, s);
      compose.compose(pos, quat, scl);
      mesh.setMatrixAt(i, compose);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (cards.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geo, foliageMat, cards.length]}
      castShadow
      frustumCulled={false}
    />
  );
}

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
  const foliageMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const { crownCenter, buckets } = useMemo(() => {
    const center = new Vector3();
    if (anchors.length === 0) {
      return {
        crownCenter: center,
        buckets: Array.from({ length: 8 }, () => [] as CanopyVolumeCard[]),
      };
    }
    for (const a of anchors) center.add(a.position);
    center.multiplyScalar(1 / anchors.length);
    const cards = canopyVolumeCardsForTree(treeSeed, anchors.length, sizeVariant);
    const grouped = Array.from({ length: 8 }, () => [] as CanopyVolumeCard[]);
    for (const card of cards) {
      grouped[card.shapeIndex % 8]!.push(card);
    }
    return { crownCenter: center, buckets: grouped };
  }, [anchors, sizeVariant, treeSeed]);

  if (!textures) return null;
  if (anchors.length === 0) return null;

  const baseScale = BILLBOARD_SCALE[sizeVariant];

  return (
    <group>
      {buckets.map((cards, idx) =>
        cards.length === 0 ? null : (
          <CanopyBillboardLayer
            key={`canopy-billboard-${treeSeed}-${idx}`}
            regionIndex={idx}
            cards={cards}
            crownCenter={crownCenter}
            foliageMat={foliageMat}
            baseScale={baseScale}
          />
        ),
      )}
    </group>
  );
}