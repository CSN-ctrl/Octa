import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, MeshBasicMaterial, type Texture } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

const DAY_VIOLET = new Color("#7f47e1");
const NIGHT_CRIMSON = new Color("#d04858");
/** Crimson-violet silhouette — never near-black. */
const NIGHT_CANOPY = new Color("#8a3858");

/** Painted RGBA atlas — lavender-white base; tint violet (day) / crimson (night). */
export function createPaintedFoliageMaterial(map: Texture | null, cyclePhase: number): MeshBasicMaterial {
  const n = nightBlend(cyclePhase);
  return new MeshBasicMaterial({
    map: map ?? undefined,
    color: DAY_VIOLET.clone().lerp(NIGHT_CANOPY, n * 0.7).lerp(NIGHT_CRIMSON, n * 0.35),
    transparent: true,
    alphaTest: 0.22,
    side: DoubleSide,
    depthWrite: false,
    fog: true,
  });
}

export function usePaintedFoliageMaterial(
  map: Texture | null | undefined,
  cyclePhase: number,
): MeshBasicMaterial {
  const matRef = useRef<MeshBasicMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createPaintedFoliageMaterial(map ?? null, cyclePhase);
    matRef.current = m;
    return m;
  }, [map]);

  useFrame(() => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    m.color
      .copy(DAY_VIOLET)
      .lerp(NIGHT_CANOPY, n * 0.78)
      .lerp(NIGHT_CRIMSON, n * 0.42 * Math.min(1, n * 1.4));
  });

  return mat;
}