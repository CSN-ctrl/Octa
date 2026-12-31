import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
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
import {
  applyPaintedTerrainSplatShader,
  syncTerrainCanopyShadeUniform,
} from "@/lib/world/terrain-splat-shader";
import { buildCanopyShadeMaskTexture } from "@/lib/world/sarakt-canopy-shade-mask";
import { buildSurfaceTreePlacements } from "@/lib/world/sarakt-surface-tree-placements";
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
  const reducedMotion = usePrefersReducedMotion();
  const night = nightBlend(cyclePhase);
  const veinPulse =
    graphicsTierId === "low" || reducedMotion ? 0 : 1;
  const segments = surfaceTerrainSegmentsForTier(graphicsTierId);

  const trees = useMemo(
    () => buildSurfaceTreePlacements(graphicsTierId),
    [graphicsTierId],
  );

  const canopyShadeMap = useMemo(() => buildCanopyShadeMaskTexture(trees), [trees]);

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
    const v3 = textures.v3;
    const mat = new MeshLambertMaterial({
      map: v3.soilAlbedo,
      envMapIntensity: 0.38,
    });
    mat.userData.mossMap = v3.moss;
    mat.userData.pathMap = v3.path;
    mat.userData.rockMap = v3.rock;
    mat.userData.veinsMap = v3.soilVeinsEmissive;
    mat.userData.canopyShadeMap = canopyShadeMap;
    applyPaintedTerrainSplatShader(mat);
    syncTerrainCanopyShadeUniform(mat);
    mat.needsUpdate = true;
    matRef.current = mat;
    return mat;
  }, [textures, canopyShadeMap]);

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat?.userData.splatShader) return;
    const shader = mat.userData.splatShader as ShaderMaterial & {
      uniforms: {
        uNight: { value: number };
        uVeinPulse?: { value: number };
        uTime?: { value: number };
      };
    };
    shader.uniforms.uNight.value = night;
    if (shader.uniforms.uVeinPulse) shader.uniforms.uVeinPulse.value = veinPulse;
    if (shader.uniforms.uTime) {
      shader.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
    }
    mat.userData.canopyShadeMap = canopyShadeMap;
    syncTerrainCanopyShadeUniform(mat);
  });

  return <mesh geometry={geometry} receiveShadow={false} castShadow material={material} renderOrder={0} />;
}

export { surfaceTerrainHeight as sampleSurfaceYAt } from "@/lib/world/surface-terrain";
export { surfaceTerrainNormal } from "@/lib/world/surface-terrain";