import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, MeshStandardMaterial, Vector3 } from "three";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildCanopyClumpCrossGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { foliageCanopyV3cCellUv } from "@/lib/world/sarakt-v3c-canopy-atlas";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import { buildCanopyBlobGeometry } from "@/lib/world/sarakt-canopy-blob-geometry";
import { canopyVolumeCardsForTree } from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

const TRUNK_HEIGHT: Record<TreeSizeVariant, number> = {
  framing: 4.6,
  hero: 3.6,
  forest: 2.65,
};

/** Crown radius R ≈ 0.45–0.55× trunk height. */
function crownRadius(trunkH: number): number {
  return trunkH * 0.5;
}

/** Crown centroid — bottom ~58–62% up trunk. */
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
  if (offset.lengthSq() < 1e-6) return jitter;
  const dir = offset.clone().normalize();
  const yaw = Math.atan2(dir.x, dir.z);
  const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
  return [
    pitch * 0.38 + jitter[0] * 0.18,
    yaw + jitter[1] * 0.1,
    jitter[2] * 0.12,
  ];
}

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

/** v3c crown — dark smooth core + painted cards on the shell (lobed silhouette). */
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

  const coreMatRef = useRef<MeshStandardMaterial | null>(null);
  const coreMat = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: "#2e2238",
      roughness: 0.97,
      metalness: 0,
      flatShading: false,
      fog: true,
    });
    coreMatRef.current = m;
    return m;
  }, []);

  useFrame(() => {
    const m = coreMatRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    m.color.copy(new Color("#3a2848").lerp(new Color("#2a1838"), n * 0.85));
    m.emissive.set("#120a18");
    m.emissiveIntensity = n * 0.06;
  });

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const R = crownRadius(trunkH);

  const crownCenter = useMemo(
    () => crownCentroid(trunkH, R, anchors),
    [anchors, trunkH, R],
  );

  const coreGeo = useMemo(
    () => buildCanopyBlobGeometry(treeSeed * 17.3 + 0.41, 4),
    [treeSeed],
  );

  const volumeCards = useMemo(
    () => canopyVolumeCardsForTree(treeSeed, sizeVariant),
    [treeSeed, sizeVariant],
  );

  const cardMeshes = useMemo(() => {
    const clumpWidth = 1.12;
    return volumeCards.map((card, idx) => {
      const region = foliageCanopyV3cCellUv(card.shapeIndex % 8);
      const geo = buildCanopyClumpCrossGeometry(region);
      const offset = card.position.clone().multiplyScalar(R);
      if (offset.length() > R * 0.96) offset.multiplyScalar((R * 0.96) / offset.length());
      const worldPos = crownCenter.clone().add(offset);
      const targetWidth = R * (0.78 + (card.scale - 0.72) * 0.28);
      const cardSize = targetWidth / clumpWidth;
      worldPos.y -= cardSize * 0.12;
      return {
        geo,
        position: [worldPos.x, worldPos.y, worldPos.z] as [number, number, number],
        rotation: outwardRotation(offset, card.rotation),
        scale: cardSize,
        key: `card-${idx}-${card.shapeIndex}`,
      };
    });
  }, [crownCenter, volumeCards, R]);

  const coreRadius = R * 0.5;

  if (!textures) return null;
  if (cardMeshes.length === 0) return null;

  return (
    <group>
      <mesh
        geometry={coreGeo}
        material={coreMat}
        position={[crownCenter.x, crownCenter.y, crownCenter.z]}
        scale={coreRadius}
        castShadow={false}
        receiveShadow
        frustumCulled={false}
      />
      {cardMeshes.map((c) => (
        <mesh
          key={c.key}
          geometry={c.geo}
          material={cardMat}
          position={c.position}
          rotation={c.rotation}
          scale={[c.scale, c.scale * 1.04, c.scale]}
          renderOrder={3}
          castShadow={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}