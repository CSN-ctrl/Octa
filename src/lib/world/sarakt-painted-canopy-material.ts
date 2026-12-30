import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  type Texture,
} from "three";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import {
  applyPaintedCanopyNightShaders,
  syncPaintedCanopyAlbedoUniform,
  updatePaintedCanopyMaterialFrame,
} from "@/lib/world/sarakt-painted-canopy-shaders";

const DAY_VIOLET = new Color("#8a5ed8");

/** Shared painted canopy material (fog off — avoids grey night haze on GLB crowns). */
export function createPaintedCanopyMaterial(map: Texture | null): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: DAY_VIOLET,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    alphaTest: 0.008,
    alphaToCoverage: false,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
    vertexColors: false,
    map: map ?? saraktShaderFallbackTexture(),
  });
  applyFoliageWindShader(mat);
  applyPaintedCanopyNightShaders(mat);
  return mat;
}

function createCanopyMaterial(map: Texture | null): MeshStandardMaterial {
  return createPaintedCanopyMaterial(map);
}

export function usePaintedCanopyMaterial(
  map: Texture | null | undefined,
  cyclePhase: number,
  nightEmissiveScale = 1,
): MeshStandardMaterial {
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createCanopyMaterial(map ?? null);
    matRef.current = m;
    return m;
  }, [map]);

  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    if (map) applyAlbedoMap(m, map);
    syncPaintedCanopyAlbedoUniform(m, map ?? null);
  }, [map]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    updatePaintedCanopyMaterialFrame(m, cyclePhase, nightEmissiveScale, state.clock.elapsedTime);
  });

  return mat;
}