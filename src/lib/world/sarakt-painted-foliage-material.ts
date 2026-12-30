import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, MeshBasicMaterial, type Texture } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

const DAY_VIOLET = new Color("#7f47e1");
const NIGHT_CRIMSON = new Color("#c83848");
const NIGHT_DEEP = new Color("#4a1838");

/** Painted RGBA atlas — lavender-white base; tint violet (day) / crimson (night). */
export function createPaintedFoliageMaterial(map: Texture | null, cyclePhase: number): MeshBasicMaterial {
  const n = nightBlend(cyclePhase);
  return new MeshBasicMaterial({
    map: map ?? undefined,
    color: DAY_VIOLET.clone().lerp(NIGHT_CRIMSON, n * 0.78),
    transparent: true,
    alphaTest: 0.22,
    side: DoubleSide,
    depthWrite: false,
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
    const nightTarget = n > 0.55 ? NIGHT_CRIMSON : NIGHT_DEEP;
    m.color.copy(DAY_VIOLET).lerp(nightTarget, n * 0.88);
  });

  return mat;
}

/** Low-spec painted albedo (bark, soil tiles) — no normal maps. */
export function createPaintedAlbedoMaterial(
  map: Texture | null,
  baseColor: string,
  cyclePhase: number,
  opts?: { metalness?: number },
): MeshBasicMaterial {
  const n = nightBlend(cyclePhase);
  const c = new Color(baseColor).lerp(new Color("#d8d0e8"), n * 0.12);
  void opts;
  return new MeshBasicMaterial({
    map: map ?? undefined,
    color: c,
  });
}