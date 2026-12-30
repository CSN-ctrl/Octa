import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import {
  buildAtlasFernRosetteGeometry,
  buildAtlasGrassTuftGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

type Spot = {
  x: number;
  z: number;
  species: "grass" | "fern";
  scale: number;
  yaw: number;
};

function buildAccentSpots(): Spot[] {
  const spots: Spot[] = [];
  const treeBases = [
    { x: SURFACE_SPAWN_X - 11, z: SURFACE_SPAWN_Z - 6 },
    { x: SURFACE_SPAWN_X + 13, z: SURFACE_SPAWN_Z - 5 },
    { x: SURFACE_SPAWN_X - 9, z: SURFACE_SPAWN_Z - 14 },
    { x: SURFACE_SPAWN_X + 10, z: SURFACE_SPAWN_Z - 16 },
  ];
  for (const b of treeBases) {
    for (let j = 0; j < 5; j++) {
      const ang = (j / 5) * Math.PI * 2 + j * 0.4;
      spots.push({
        x: b.x + Math.cos(ang) * 1.45,
        z: b.z + Math.sin(ang) * 1.45,
        species: j % 2 === 0 ? "grass" : "fern",
        scale: 1.22 + (j % 3) * 0.12,
        yaw: ang,
      });
    }
  }
  for (let i = 0; i < 11; i++) {
    const along = 0.8 + i * 2.2;
    const wander = pathWanderX(along);
    spots.push({
      x: SURFACE_SPAWN_X + wander + 1.42,
      z: SURFACE_SPAWN_Z - along,
      species: "grass",
      scale: 1.18 + (i % 3) * 0.14,
      yaw: i * 0.7,
    });
    spots.push({
      x: SURFACE_SPAWN_X + wander - 1.42,
      z: SURFACE_SPAWN_Z - along,
      species: i % 2 === 0 ? "fern" : "grass",
      scale: 1.12 + (i % 2) * 0.16,
      yaw: i * 0.55 + 1.2,
    });
  }
  return spots;
}

export function SpawnPathAccentTufts() {
  const textures = useSaraktWorldTextures();
  const spots = useMemo(() => buildAccentSpots(), []);
  const grassGeo = useMemo(() => buildAtlasGrassTuftGeometry(), []);
  const fernGeo = useMemo(() => buildAtlasFernRosetteGeometry(), []);

  const grassMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#b8a0e8",
      roughness: 1,
      metalness: 0,
      transparent: true,
      alphaTest: 0.1,
      side: DoubleSide,
      depthWrite: false,
    });
    const albedo =
      textures?.v3?.grassFernAtlas ?? textures?.fernGrass.albedo ?? textures?.v3?.foliageCanopyAtlas;
    if (albedo) applyAlbedoMap(mat, albedo);
    return mat;
  }, [textures]);

  const fernMat = useMemo(() => {
    const mat = grassMat.clone();
    mat.color.set("#a888e8");
    return mat;
  }, [grassMat]);

  if (!textures) return null;

  return (
    <group>
      {spots.map((s, i) => {
        const y = surfaceTerrainHeight(s.x, s.z);
        const isFern = s.species === "fern";
        return (
          <mesh
            key={`accent-tuft-${i}`}
            position={[s.x, y, s.z]}
            rotation={[0, s.yaw, 0]}
            scale={s.scale}
            geometry={isFern ? fernGeo : grassGeo}
            material={isFern ? fernMat : grassMat}
          />
        );
      })}
    </group>
  );
}