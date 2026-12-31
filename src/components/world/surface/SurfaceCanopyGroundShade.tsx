import { useMemo } from "react";
import { CanvasTexture, DoubleSide, MeshBasicMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function canopyShadeAlphaMap(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.5, "rgba(255, 255, 255, 0.42)");
  g.addColorStop(0.82, "rgba(255, 255, 255, 0.08)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

type SurfaceCanopyGroundShadeProps = {
  trees: TreePlacement[];
};

/** Dark soft discs under crowns (~55% of open-ground brightness at centre). */
export function SurfaceCanopyGroundShade({ trees }: SurfaceCanopyGroundShadeProps) {
  const material = useMemo(() => {
    const alphaMap = canopyShadeAlphaMap();
    return new MeshBasicMaterial({
      color: "#0d0812",
      alphaMap,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: DoubleSide,
      fog: true,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  }, []);

  const anchors = useMemo(() => {
    return trees.map((t) => {
      const variant = t.sizeVariant ?? "forest";
      const scale = t.scale ?? 1;
      const radius =
        (variant === "framing" ? 2.65 : variant === "hero" ? 2.2 : 1.65) * scale * 1.08;
      return { x: t.x, z: t.z, radius };
    });
  }, [trees]);

  return (
    <group renderOrder={8}>
      {anchors.map((a, i) => {
        const y = surfaceTerrainHeight(a.x, a.z) + 0.2;
        return (
          <mesh
            key={`canopy-shade-${i}`}
            position={[a.x, y, a.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[a.radius * 2.2, a.radius * 2.2, 1]}
            material={material}
          >
            <circleGeometry args={[1, 32]} />
          </mesh>
        );
      })}
    </group>
  );
}