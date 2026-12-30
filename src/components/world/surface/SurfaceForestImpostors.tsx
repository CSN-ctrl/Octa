import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";

type SurfaceForestImpostorsProps = {
  forest: TreePlacement[];
  minDistance?: number;
};

/** Distant forest read: paired foliage billboards instead of full trunk geometry. */
export function SurfaceForestImpostors({ forest, minDistance = 38 }: SurfaceForestImpostorsProps) {
  const textures = useSaraktWorldTextures();
  const mat = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: "#6d2cdd",
      transparent: true,
      alphaTest: 0.32,
      side: DoubleSide,
      depthWrite: false,
      roughness: 0.9,
      flatShading: true,
    });
    if (textures?.leaf.albedo) m.map = textures.leaf.albedo;
    return m;
  }, [textures]);

  const far = useMemo(
    () => forest.filter((t) => distXZFromSpawn(t.x, t.z) >= minDistance),
    [forest, minDistance],
  );

  if (!textures) return null;

  return (
    <group>
      {far.map((t, i) => (
        <group key={`impostor-${i}`} position={[t.x, t.y + 2.2 * (t.scale ?? 1), t.z]} scale={1.1 * (t.scale ?? 1)}>
          <mesh rotation={[0, t.yaw ?? 0, 0]} material={mat}>
            <planeGeometry args={[2.8, 3.6]} />
          </mesh>
          <mesh rotation={[0, (t.yaw ?? 0) + Math.PI * 0.5, 0]} material={mat}>
            <planeGeometry args={[2.8, 3.6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}