import { useMemo } from "react";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildSingleCanopyAtlasCardGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import { useCanopyBlobMaterial } from "@/lib/world/sarakt-canopy-blob-material";
import {
  buildCanopyBlobGeometry,
  fringeCardsOnBlob,
} from "@/lib/world/sarakt-canopy-blob-geometry";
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

/** v3c crown — overlapping 3D blobs plus sparse normal-aligned atlas fringe. */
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
  const fringeMat = usePaintedCanopyMaterial(
    foliageAtlas,
    foliageTint,
    cyclePhase,
    nightEmissiveScale,
  );

  const trunkH = TRUNK_HEIGHT[sizeVariant];
  const crownDiameter = trunkH * 0.74;
  const blobBase = crownDiameter / 3.1;
  const blobDetail = sizeVariant === "forest" ? 2 : sizeVariant === "hero" ? 4 : 4;

  const blobGeo = useMemo(
    () => buildCanopyBlobGeometry(treeSeed * 17.3 + 0.41, blobDetail),
    [treeSeed, blobDetail],
  );

  const crowns = useMemo(() => {
    return anchors.slice(0, 6).map((anchor, idx) => {
      const radius = blobBase * anchor.scale * 0.52;
      const center = anchor.position;
      const fringe = fringeCardsOnBlob(
        treeSeed + idx * 1.73,
        radius,
        center,
        anchor.shapeIndex,
      ).map((f) => {
        const region = FOLIAGE_CANOPY_CLUMP_UVS[f.shapeIndex % 8]!;
        const geo = buildSingleCanopyAtlasCardGeometry(region);
        return { ...f, geo };
      });
      return { anchor, radius, fringe };
    });
  }, [anchors, blobBase, treeSeed]);

  if (!textures) return null;
  if (crowns.length === 0) return null;

  return (
    <group>
      {crowns.map((c, i) => (
        <group key={`canopy-blob-${i}`}>
          <mesh
            geometry={blobGeo}
            material={blobMat}
            position={[c.anchor.position.x, c.anchor.position.y, c.anchor.position.z]}
            scale={c.radius}
            castShadow
            receiveShadow
            frustumCulled={false}
          />
          {c.fringe.map((f, fi) => (
            <mesh
              key={`fringe-${i}-${fi}`}
              geometry={f.geo}
              material={fringeMat}
              position={[f.position.x, f.position.y, f.position.z]}
              quaternion={f.quaternion}
              scale={[f.scale * 1.12, f.scale * 1.08, 1]}
              renderOrder={2}
              castShadow={false}
              frustumCulled={false}
            />
          ))}
        </group>
      ))}
    </group>
  );
}