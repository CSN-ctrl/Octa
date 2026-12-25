import { useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector2,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applySoilAntiTileShader } from "@/lib/world/terrain-soil-anti-tile";
import { SOIL_TILE_REPEAT } from "@/lib/world/sarakt-world-texture-loader";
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
  const textures = useSaraktWorldTextures();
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

  const material = useMemo(() => {
    const emissive = new Color("#2a1840").lerp(new Color("#6a1838"), night * 0.72);
    if (!textures) {
      return new MeshStandardMaterial({
        color: "#140d1e",
        roughness: 0.9,
        emissive,
        emissiveIntensity: 0.14 + night * 0.22,
      });
    }
    const mat = new MeshStandardMaterial({
      map: textures.soil.albedo,
      normalMap: textures.soil.normal,
      roughnessMap: textures.soil.roughness,
      emissiveMap: textures.soil.emissive,
      roughness: 0.88,
      metalness: 0.06,
      emissive,
      emissiveIntensity: 0.14 + night * 0.22,
      normalScale: new Vector2(0.9, 0.9),
    });
    applySoilAntiTileShader(mat, SOIL_TILE_REPEAT);
    return mat;
  }, [textures, night]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow material={material} />
  );
}

export { surfaceTerrainHeight as sampleSurfaceYAt } from "@/lib/world/surface-terrain";
export { surfaceTerrainNormal } from "@/lib/world/surface-terrain";