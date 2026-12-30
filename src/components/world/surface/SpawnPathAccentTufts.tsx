import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { buildAtlasGrassTuftGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { isOnSpawnPath, pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { buildHeroTreePlacements } from "@/components/world/surface/BranchingSilverTrees";

type Spot = {
  x: number;
  z: number;
  scale: number;
  yaw: number;
};

function buildAccentSpots(): Spot[] {
  const spots: Spot[] = [];
  const heroes = buildHeroTreePlacements((x, z) => surfaceTerrainHeight(x, z));
  for (const t of heroes) {
    for (let j = 0; j < 9; j++) {
      const ang = (j / 9) * Math.PI * 2 + (t.yaw ?? 0) * 0.12;
      const rad = 1.15 + (j % 3) * 0.28;
      spots.push({
        x: t.x + Math.cos(ang) * rad,
        z: t.z + Math.sin(ang) * rad,
        scale: 1.38 + (j % 4) * 0.12,
        yaw: ang,
      });
    }
  }
  for (let i = 0; i < 14; i++) {
    const along = 0.4 + i * 1.35;
    const wander = pathWanderX(along);
    spots.push({
      x: SURFACE_SPAWN_X + wander + 1.38,
      z: SURFACE_SPAWN_Z - along,
      scale: 1.42 + (i % 3) * 0.14,
      yaw: i * 0.65,
    });
    spots.push({
      x: SURFACE_SPAWN_X + wander - 1.38,
      z: SURFACE_SPAWN_Z - along,
      scale: 1.38 + (i % 2) * 0.16,
      yaw: i * 0.52 + 1.1,
    });
  }
  return spots.filter((s) => !isOnSpawnPath(s.x, s.z, 0.95));
}

export function SpawnPathAccentTufts() {
  const textures = useSaraktWorldTextures();
  const spots = useMemo(() => buildAccentSpots(), []);
  const grassGeo = useMemo(() => buildAtlasGrassTuftGeometry(), []);

  const grassMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#9a8ac8",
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

  if (!textures) return null;

  return (
    <group renderOrder={3}>
      {spots.map((s, i) => (
        <mesh
          key={`accent-tuft-${i}`}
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