import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  MeshLambertMaterial,
  PlaneGeometry,
  type ShaderMaterial,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyPaintedTerrainSplatShader } from "@/lib/world/terrain-splat-shader";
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
  const matRef = useRef<MeshLambertMaterial | null>(null);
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
    if (!textures?.v3) {
      return new MeshLambertMaterial({ color: "#140d1e" });
    }
    const mat = new MeshLambertMaterial({
      map: textures.v3.soilAlbedo,
    });
    mat.userData.mossMap = textures.v3.moss;
    mat.userData.pathMap = textures.v3.path;
    mat.userData.rockMap = textures.v3.rock;
    mat.userData.veinsMap = textures.v3.soilVeinsEmissive;
    applyPaintedTerrainSplatShader(mat);
    matRef.current = mat;
    return mat;
  }, [textures]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat?.userData.splatShader) return;
    const shader = mat.userData.splatShader as ShaderMaterial & {
      uniforms: { uNight: { value: number } };
    };
    shader.uniforms.uNight.value = night;
  });

  return <mesh geometry={geometry} receiveShadow castShadow material={material} />;
}

export { surfaceTerrainHeight as sampleSurfaceYAt } from "@/lib/world/surface-terrain";
export { surfaceTerrainNormal } from "@/lib/world/surface-terrain";