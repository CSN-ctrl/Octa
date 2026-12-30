import { useMemo } from "react";
import { BufferAttribute, Color } from "three";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildSingleCanopyAtlasCardGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import {
  applyOutwardCardRotation,
  canopyVolumeCardsForClump,
} from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

function tintedCardGeometry(
  region: (typeof FOLIAGE_CANOPY_CLUMP_UVS)[number],
  tint: number,
) {
  const geo = buildSingleCanopyAtlasCardGeometry(region);
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const base = new Color("#ddd0f5");
  base.multiplyScalar(tint);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = base.r;
    colors[i * 3 + 1] = base.g;
    colors[i * 3 + 2] = base.b;
  }
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

export function PaintedCanopyCluster({
  cyclePhase,
  anchors,
  nightEmissiveScale = 1,
  sizeVariant,
  treeSeed,
}: PaintedCanopyClusterProps) {
  const textures = useSaraktWorldTextures();
  const foliageMat = usePaintedCanopyMaterial(
    textures?.leaf.albedo,
    cyclePhase,
    nightEmissiveScale,
  );

  const clumpMeshes = useMemo(() => {
    const out: {
      key: string;
      position: [number, number, number];
      rotation: [number, number, number];
      scale: number;
      geo: ReturnType<typeof tintedCardGeometry>;
    }[] = [];
    anchors.forEach((a, clumpIndex) => {
      const region = FOLIAGE_CANOPY_CLUMP_UVS[a.shapeIndex % FOLIAGE_CANOPY_CLUMP_UVS.length]!;
      const cards = canopyVolumeCardsForClump(treeSeed + clumpIndex * 0.17, sizeVariant);
      cards.forEach((card, cardIndex) => {
        const rot = applyOutwardCardRotation(a.rotation, card.rotation);
        out.push({
          key: `c-${clumpIndex}-${cardIndex}`,
          position: [a.position.x + card.position.x, a.position.y + card.position.y, a.position.z + card.position.z],
          rotation: rot,
          scale: a.scale * card.scale,
          geo: tintedCardGeometry(region, card.tint),
        });
      });
    });
    return out;
  }, [anchors, sizeVariant, treeSeed]);

  if (!textures) return null;

  return (
    <group>
      {clumpMeshes.map((m) => (
        <mesh
          key={m.key}
          position={m.position}
          rotation={m.rotation}
          scale={m.scale}
          geometry={m.geo}
          material={foliageMat}
        />
      ))}
    </group>
  );
}