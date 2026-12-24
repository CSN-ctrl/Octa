import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PlaneGeometry,
  Vector2,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { terrainPbrTextures } from "@/lib/world/procedural/textures/surface-procedural-maps";
import { surfaceTerrainSegmentsForTier } from "@/lib/world/surface-visual-quality";
import {
  SURFACE_HALF_EXTENT,
  SURFACE_TILE_SIZE,
  surfaceTerrainHeight,
} from "@/lib/world/surface-terrain";

type SurfaceTerrainMeshProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

export function SurfaceTerrainMesh({ cyclePhase, graphicsTierId }: SurfaceTerrainMeshProps) {
  const { gl } = useThree();
  const night = nightBlend(cyclePhase);
  const segments = surfaceTerrainSegmentsForTier(graphicsTierId);

  const geometry = useMemo(() => {
    const gridSegments = Math.max(segments, Math.floor((SURFACE_HALF_EXTENT * 2) / SURFACE_TILE_SIZE));
    const geo = new PlaneGeometry(
      SURFACE_HALF_EXTENT * 2,
      SURFACE_HALF_EXTENT * 2,
      gridSegments,
      gridSegments,
    );
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, surfaceTerrainHeight(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, [segments]);

  const maps = useMemo(() => {
    if (typeof document === "undefined") return null;
    return terrainPbrTextures();
  }, []);

  useEffect(() => {
    if (!maps) return;
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    for (const tex of [maps.map, maps.normalMap, maps.roughnessMap, maps.emissiveMap]) {
      tex.anisotropy = aniso;
    }
  }, [maps, gl]);

  const emissive = useMemo(
    () => new Color("#2a1840").lerp(new Color("#6a1838"), night * 0.72),
    [night],
  );

  if (!maps) {
    return (
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial color="#140d1e" roughness={0.9} />
      </mesh>
    );
  }

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        map={maps.map}
        normalMap={maps.normalMap}
        roughnessMap={maps.roughnessMap}
        emissiveMap={maps.emissiveMap}
        roughness={0.88}
        metalness={0.06}
        emissive={emissive}
        emissiveIntensity={0.14 + night * 0.22}
        normalScale={new Vector2(0.85, 0.85)}
      />
    </mesh>
  );
}

export { surfaceTerrainHeight as sampleSurfaceYAt } from "@/lib/world/surface-terrain";
export { surfaceTerrainNormal } from "@/lib/world/surface-terrain";