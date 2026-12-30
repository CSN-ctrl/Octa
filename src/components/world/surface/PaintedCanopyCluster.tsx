import { useMemo } from "react";
import { BufferAttribute, Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CanopyClumpAnchor } from "@/lib/world/sarakt-tree-branches";
import {
  FOLIAGE_CANOPY_CLUMP_UVS,
  buildCanopyClumpCrossGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import {
  applyOutwardCardRotation,
  canopyVolumeCardsForTree,
} from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

const ANCHOR_CANOPY_SCALE = 0.52;

type PaintedCanopyClusterProps = {
  cyclePhase: number;
  anchors: CanopyClumpAnchor[];
  nightEmissiveScale?: number;
  sizeVariant: TreeSizeVariant;
  treeSeed: number;
};

function cardGeometryWithTint(
  region: (typeof FOLIAGE_CANOPY_CLUMP_UVS)[number],
  tint: number,
  matrix: Matrix4,
) {
  const geo = buildCanopyClumpCrossGeometry(region);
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
  geo.applyMatrix4(matrix);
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
  const foliageAtlas = textures?.v3?.foliageCanopyAtlas ?? textures?.leaf.albedo ?? null;
  const foliageMat = usePaintedCanopyMaterial(foliageAtlas, cyclePhase, nightEmissiveScale);

  const mergedGeo = useMemo(() => {
    if (anchors.length === 0) return null;
    const cards = canopyVolumeCardsForTree(treeSeed, anchors.length, sizeVariant);
    const parts: ReturnType<typeof buildCanopyClumpCrossGeometry>[] = [];
    const pos = new Vector3();
    const quat = new Quaternion();
    const scl = new Vector3();
    const mat4 = new Matrix4();
    for (let ci = 0; ci < cards.length; ci++) {
      const card = cards[ci]!;
      const clumpIndex = ci % anchors.length;
      const a = anchors[clumpIndex]!;
      const region =
        FOLIAGE_CANOPY_CLUMP_UVS[card.shapeIndex % FOLIAGE_CANOPY_CLUMP_UVS.length]!;
      const rot = applyOutwardCardRotation(a.rotation, card.rotation);
      const anchorOffset = card.position.clone().multiplyScalar(a.scale * 0.62);
      pos.set(
        a.position.x + anchorOffset.x,
        a.position.y + anchorOffset.y,
        a.position.z + anchorOffset.z,
      );
      quat.setFromEuler(new Euler(rot[0], rot[1], rot[2], "YXZ"));
      const s = a.scale * ANCHOR_CANOPY_SCALE * card.scale;
      scl.set(s, s, s);
      mat4.compose(pos, quat, scl);
      parts.push(cardGeometryWithTint(region, card.tint, mat4));
    }

    const merged = mergeGeometries(parts, true);
    for (const g of parts) g.dispose();
    merged?.computeBoundingSphere();
    merged?.computeBoundingBox();
    return merged;
  }, [anchors, sizeVariant, treeSeed]);

  if (!textures || !mergedGeo) return null;

  return (
    <mesh geometry={mergedGeo} material={foliageMat} castShadow frustumCulled={false} />
  );
}