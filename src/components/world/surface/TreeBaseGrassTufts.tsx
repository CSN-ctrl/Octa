import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { buildAtlasGrassTuftGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type TreeBaseGrassTuftsProps = {
  trees: TreePlacement[];
};

export function TreeBaseGrassTufts({ trees }: TreeBaseGrassTuftsProps) {
  const textures = useSaraktWorldTextures();
  const grassGeo = useMemo(() => buildAtlasGrassTuftGeometry(), []);

  const grassMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#9488b8",
      roughness: 1,
      metalness: 0,
      transparent: true,
      alphaTest: 0.08,
      side: DoubleSide,
      depthWrite: false,
    });
    const albedo = textures?.fernGrass.albedo ?? textures?.v3?.foliageCanopyAtlas;
    if (albedo) applyAlbedoMap(mat, albedo);
    return mat;
  }, [textures]);

  const spots = useMemo(() => {
    const out: { x: number; z: number; scale: number; yaw: number }[] = [];
    for (const t of trees) {
      if (distXZFromSpawn(t.x, t.z) > 42) continue;
      const ring = (t.sizeVariant ?? "forest") === "framing" ? 10 : 8;
      const baseRad = (t.sizeVariant ?? "forest") === "framing" ? 1.35 : 1.1;
      for (let j = 0; j < ring; j++) {
        const ang = (j / ring) * Math.PI * 2 + (t.yaw ?? 0) * 0.15;
        const rad = baseRad + (j % 3) * 0.2;
        out.push({
          x: t.x + Math.cos(ang) * rad,
          z: t.z + Math.sin(ang) * rad,
          scale: 1.48 + (j % 4) * 0.12,
          yaw: ang + j * 0.35,
        });
      }
    }
    return out;
  }, [trees]);

  if (!textures || spots.length === 0) return null;

  return (
    <group renderOrder={3}>
      {spots.map((s, i) => (
        <mesh
          key={`tree-base-tuft-${i}`}
          position={[s.x, surfaceTerrainHeight(s.x, s.z) + 0.02, s.z]}
          rotation={[0, s.yaw, 0]}
          scale={s.scale}
          geometry={grassGeo}
          material={grassMat}
        />
      ))}
    </group>
  );
}