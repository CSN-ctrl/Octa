import { useMemo } from "react";
import { CanvasTexture, DoubleSide, MeshBasicMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function canopyShadeAlphaMap(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const cx = size / 2;
  const maxR = cx;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cx) / maxR;
      const a = smoothstep(1.0, 0.12, r) * smoothstep(0.0, 0.08, 1.0 - r);
      const idx = (y * size + x) * 4;
      const v = Math.round(a * 255);
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

type SurfaceCanopyGroundShadeProps = {
  trees: TreePlacement[];
};

/** Dark soft discs under crowns; low opacity to avoid overlap stacking. */
export function SurfaceCanopyGroundShade({ trees }: SurfaceCanopyGroundShadeProps) {
  const material = useMemo(() => {
    const alphaMap = canopyShadeAlphaMap();
    return new MeshBasicMaterial({
      color: "#0d0812",
      alphaMap,
      transparent: true,
      opacity: 0.32,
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
      return { x: t.x, z: t.z, radius: radius * 1.2 };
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
            scale={[a.radius, a.radius, 1]}
            material={material}
          >
            <circleGeometry args={[1, 48]} />
          </mesh>
        );
      })}
    </group>
  );
}