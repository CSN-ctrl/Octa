import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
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
  syncPaintedCanopyTintUniform,
  updatePaintedCanopyMaterialFrame,
} from "@/lib/world/sarakt-painted-canopy-shaders";

const DAY_VIOLET = new Color("#8a5ed8");

export function createPaintedCanopyMaterial(
  map: Texture | null,
  tintMap: Texture | null = null,
): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    alphaTest: 0.008,
    alphaToCoverage: false,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
    vertexColors: true,
    map: map ?? saraktShaderFallbackTexture(),
  });
  mat.userData.tintMap = tintMap ?? saraktShaderFallbackTexture();
  applyFoliageWindShader(mat);
  applyPaintedCanopyNightShaders(mat);
  return mat;
}

export function usePaintedCanopyMaterial(
  map: Texture | null | undefined,
  tintMap: Texture | null | undefined,
  cyclePhase: number,
  nightEmissiveScale = 1,
): MeshStandardMaterial {
  const reducedMotion = usePrefersReducedMotion();
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createPaintedCanopyMaterial(map ?? null, tintMap ?? null);
    matRef.current = m;
    return m;
  }, [map, tintMap]);

  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    if (map) applyAlbedoMap(m, map);
    syncPaintedCanopyAlbedoUniform(m, map ?? null);
    syncPaintedCanopyTintUniform(m, tintMap ?? null);
    m.needsUpdate = true;
  }, [map, tintMap]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    updatePaintedCanopyMaterialFrame(m, readSurfaceFrameCyclePhase(), nightEmissiveScale, t);
  });

  return mat;
}