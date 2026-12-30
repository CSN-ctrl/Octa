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
import { canopyVolumeCardsForTree } from "@/lib/world/sarakt-canopy-volume-cards";
import type { TreeSizeVariant } from "@/components/world/surface/BranchingSilverTrees";

/** World scale for each crossed clump card — tuned for ~1.5–2× trunk width crowns. */
const CROWN_CARD_SCALE: Record<TreeSizeVariant, number> = {
  framing: 2.18,
  hero: 1.82,
  forest: 1.46,
};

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
  const posAttr = geo.attributes.position as BufferAttribute;
  const topLight = new Color("#e8dcfc");
  const under = new Color("#5a3888");
  for (let i = 0; i < count; i++) {
    const py = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, (py + 0.2) * 1.1));
    const c = under.clone().lerp(topLight, t * 0.92 + 0.08).multiplyScalar(tint);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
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
    const crownCenter = new Vector3();
    for (const a of anchors) crownCenter.add(a.position);
    crownCenter.multiplyScalar(1 / anchors.length);

    const cards = canopyVolumeCardsForTree(treeSeed, anchors.length, sizeVariant);
    const parts: ReturnType<typeof buildCanopyClumpCrossGeometry>[] = [];
    const pos = new Vector3();
    const quat = new Quaternion();
    const scl = new Vector3();
    const mat4 = new Matrix4();
    const baseScale = CROWN_CARD_SCALE[sizeVariant];

    for (const card of cards) {
      const region =
        FOLIAGE_CANOPY_CLUMP_UVS[card.shapeIndex % FOLIAGE_CANOPY_CLUMP_UVS.length]!;
      pos.copy(crownCenter).add(card.position);
      quat.setFromEuler(new Euler(...card.rotation, "YXZ"));
      const s = baseScale * card.scale;
      scl.set(s, s, s);
      mat4.compose(pos, quat, scl);
      const shellSoften = card.scale < 0.55 ? 0.78 : 1.0;
      parts.push(cardGeometryWithTint(region, card.tint * shellSoften, mat4));
    }

    const merged = mergeGeometries(parts, true);
    for (const g of parts) g.dispose();
    merged?.computeBoundingSphere();
    return merged;
  }, [anchors, sizeVariant, treeSeed]);

  if (!textures || !mergedGeo) return null;

  return (
    <mesh geometry={mergedGeo} material={foliageMat} castShadow frustumCulled={false} />
  );
}