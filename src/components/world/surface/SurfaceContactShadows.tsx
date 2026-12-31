import { useMemo } from "react";
import {
  CanvasTexture,
  CustomBlending,
  DoubleSide,
  MeshBasicMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SRGBColorSpace,
  ZeroFactor,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { DEFAULT_HERO_ROCK_POSITIONS } from "@/components/world/surface/SurfaceMetallicRocks";
import { canopyShadeFootprintCenter } from "@/lib/world/sarakt-canopy-shade-mask";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { heroRockVisibleFromDefaultSpawnView } from "@/lib/world/surface-spawn-view-cull";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function radialContactShadowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0, 0, 0, 0.58)");
  g.addColorStop(0.5, "rgba(0, 0, 0, 0.28)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type SurfaceContactShadowsProps = {
  trees: TreePlacement[];
  graphicsTierId?: GraphicsTierId;
  includeHeroRocks?: boolean;
};

function blobOpacityForTier(tier: GraphicsTierId | undefined): number {
  if (tier === "low") return 0.38;
  if (tier === "medium") return 0.06;
  return 0.05;
}

export function SurfaceContactShadows({
  trees,
  graphicsTierId = "medium",
  includeHeroRocks = true,
}: SurfaceContactShadowsProps) {
  const material = useMemo(() => {
    const map = radialContactShadowTexture();
    return new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: blobOpacityForTier(graphicsTierId),
      color: "#000000",
      side: DoubleSide,
      blending: CustomBlending,
      blendSrc: ZeroFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }, [graphicsTierId]);

  const anchors = useMemo(() => {
    const pts: { x: number; z: number; radius: number }[] = [];
    const push = (x: number, z: number, radius: number) => {
      if (distXZFromSpawn(x, z) < 5.5) return;
      pts.push({ x, z, radius });
    };
    for (const t of trees) {
      const c = canopyShadeFootprintCenter(t);
      const variant = t.sizeVariant ?? "forest";
      const baseR =
        variant === "framing" ? 0.72 : variant === "hero" ? 0.62 : 0.48;
      push(c.x, c.z, baseR * (t.scale ?? 1));
    }
    if (includeHeroRocks) {
      for (const [hx, hz, hs] of DEFAULT_HERO_ROCK_POSITIONS) {
        if (!heroRockVisibleFromDefaultSpawnView(hx, hz, hs)) continue;
        push(hx, hz, 0.75 * hs);
      }
    }
    return pts;
  }, [trees, includeHeroRocks]);

  return (
    <group>
      {anchors.map((a, i) => {
        const y = surfaceTerrainHeight(a.x, a.z) + 0.02;
        const s = a.radius * 1.35;
        return (
          <mesh
            key={`contact-${i}`}
            position={[a.x, y, a.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={material}
          >
            <circleGeometry args={[s, 24]} />
          </mesh>
        );
      })}
    </group>
  );
}