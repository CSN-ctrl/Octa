import { useMemo } from "react";
import {
  CanvasTexture,
  DoubleSide,
  MeshBasicMaterial,
  SRGBColorSpace,
} from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { DEFAULT_HERO_ROCK_POSITIONS } from "@/components/world/surface/SurfaceMetallicRocks";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function radialContactShadowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(8, 4, 15, 0.52)");
  g.addColorStop(0.42, "rgba(8, 4, 15, 0.38)");
  g.addColorStop(1, "rgba(8, 4, 15, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type SurfaceContactShadowsProps = {
  trees: TreePlacement[];
  includeHeroRocks?: boolean;
};

export function SurfaceContactShadows({
  trees,
  includeHeroRocks = true,
}: SurfaceContactShadowsProps) {
  const material = useMemo(() => {
    const map = radialContactShadowTexture();
    return new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
      color: "#08040f",
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }, []);

  const anchors = useMemo(() => {
    const pts: { x: number; z: number; radius: number }[] = trees.map((t) => ({
      x: t.x,
      z: t.z,
      radius: 0.95 * (t.scale ?? 1),
    }));
    if (includeHeroRocks) {
      for (const [hx, hz, hs] of DEFAULT_HERO_ROCK_POSITIONS) {
        pts.push({ x: hx, z: hz, radius: 0.85 * hs });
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