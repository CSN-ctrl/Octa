import { useMemo } from "react";
import {
  CanvasTexture,
  DoubleSide,
  MeshBasicMaterial,
  MultiplyBlending,
  SRGBColorSpace,
} from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function canopyShadeTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgb(140, 138, 148)");
  g.addColorStop(0.42, "rgb(178, 176, 186)");
  g.addColorStop(0.72, "rgb(218, 216, 224)");
  g.addColorStop(1, "rgb(255, 255, 255)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type SurfaceCanopyGroundShadeProps = {
  trees: TreePlacement[];
};

/** Multiply darkening under crown volumes (~45% luminance vs open ground at center). */
export function SurfaceCanopyGroundShade({ trees }: SurfaceCanopyGroundShadeProps) {
  const material = useMemo(() => {
    return new MeshBasicMaterial({
      map: canopyShadeTexture(),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: DoubleSide,
      blending: MultiplyBlending,
      fog: false,
    });
  }, []);

  const anchors = useMemo(() => {
    return trees.map((t) => {
      const variant = t.sizeVariant ?? "forest";
      const scale = t.scale ?? 1;
      const radius =
        (variant === "framing" ? 2.65 : variant === "hero" ? 2.2 : 1.65) * scale * 1.02;
      return { x: t.x, z: t.z, radius };
    });
  }, [trees]);

  return (
    <group renderOrder={1}>
      {anchors.map((a, i) => {
        const y = surfaceTerrainHeight(a.x, a.z) + 0.085;
        return (
          <mesh
            key={`canopy-shade-${i}`}
            position={[a.x, y, a.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[a.radius, a.radius, 1]}
            material={material}
          >
            <circleGeometry args={[1, 32]} />
          </mesh>
        );
      })}
    </group>
  );
}