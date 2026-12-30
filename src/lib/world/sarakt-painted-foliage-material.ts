import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshBasicMaterial,
  type MeshBasicMaterialParameters,
  type Texture,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";

const DAY_VIOLET = new Color("#7f47e1");
const NIGHT_CRIMSON = new Color("#d04858");
/** Crimson-violet silhouette — never near-black. */
const NIGHT_CANOPY = new Color("#8a3858");

/** Painted RGBA atlas — lavender-white base; tint violet (day) / crimson (night). */
export function createPaintedFoliageMaterial(map: Texture | null, cyclePhase: number): MeshBasicMaterial {
  const n = nightBlend(cyclePhase);
  const params: MeshBasicMaterialParameters = {
    color: DAY_VIOLET.clone().lerp(NIGHT_CANOPY, n * 0.7).lerp(NIGHT_CRIMSON, n * 0.35),
    transparent: true,
    alphaTest: 0.22,
    side: DoubleSide,
    depthWrite: false,
    fog: true,
  };
  if (map) params.map = map;
  return new MeshBasicMaterial(params);
}

export function usePaintedFoliageMaterial(
  map: Texture | null | undefined,
  cyclePhase: number,
  /** Scales night crimson/violet tint (High tier uses lower values for readable silhouettes). */
  nightColorMix = 1,
): MeshBasicMaterial {
  const matRef = useRef<MeshBasicMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createPaintedFoliageMaterial(map ?? null, cyclePhase);
    matRef.current = m;
    return m;
  }, [map]);

  useEffect(() => {
    if (map && matRef.current) applyAlbedoMap(matRef.current, map);
  }, [map]);

  useFrame(() => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase) * Math.min(1, Math.max(0, nightColorMix));
    m.color
      .copy(DAY_VIOLET)
      .lerp(NIGHT_CANOPY, n * 0.55)
      .lerp(NIGHT_CRIMSON, n * 0.18 * Math.min(1, n * 1.1));
  });

  return mat;
}