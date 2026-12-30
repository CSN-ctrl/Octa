import { useMemo } from "react";
import { CanvasTexture, DoubleSide, MeshBasicMaterial, SRGBColorSpace } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function canopyShadeTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(12, 6, 22, 0.55)");
  g.addColorStop(0.45, "rgba(14, 8, 26, 0.42)");
  g.addColorStop(0.78, "rgba(18, 10, 30, 0.12)");
  g.addColorStop(1, "rgba(18, 10, 30, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type SurfaceCanopyGroundShadeProps = {
  trees: TreePlacement[];
};

/** Darker violet ground under crown volumes (complements trunk contact blobs). */
export function SurfaceCanopyGroundShade({ trees }: SurfaceCanopyGroundShadeProps) {
  const material = useMemo(() => {
    return new MeshBasicMaterial({
      map: canopyShadeTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
      color: "#0e0618",
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, []);

  const anchors = useMemo(() => {
    return trees.map((t) => {
      const variant = t.sizeVariant ?? "forest";
      const scale = t.scale ?? 1;
      const radius =
        (variant === "framing" ? 2.65 : variant === "hero" ? 2.15 : 1.55) * scale * 1.12;
      return { x: t.x, z: t.z, radius };
    });
  }, [trees]);

  return (
    <group renderOrder={0}>
      {anchors.map((a, i) => {
        const y = surfaceTerrainHeight(a.x, a.z) + 0.025;
        const rx = a.radius * 1.08;
        const rz = a.radius * 0.92;
        return (
          <mesh
            key={`canopy-shade-${i}`}
            position={[a.x, y, a.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[rx, rz, 1]}
            material={material}
          >
            <circleGeometry args={[1, 28]} />
          </mesh>
        );
      })}
    </group>
  );
}