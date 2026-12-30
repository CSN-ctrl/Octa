import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  type Texture,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import {
  applyFoliageWindShader,
  applyGrassTipEmissiveMask,
} from "@/lib/planet-hud/vegetation-grass-shader";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const NIGHT_CRIMSON = new Color("#e62c1a");

const MAX_CANOPY_EMISSIVE = 0.35;

function createCanopyMaterial(map: Texture | null): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: DAY_VIOLET,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    alphaTest: 0.22,
    side: DoubleSide,
    depthWrite: false,
    fog: true,
  });
  if (map) mat.map = map;
  applyFoliageWindShader(mat);
  applyGrassTipEmissiveMask(mat);
  return mat;
}

export function usePaintedCanopyMaterial(
  map: Texture | null | undefined,
  cyclePhase: number,
  /** High tier lowers night emissive cap further. */
  nightEmissiveScale = 1,
): MeshStandardMaterial {
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createCanopyMaterial(map ?? null);
    matRef.current = m;
    return m;
  }, [map]);

  useEffect(() => {
    if (map && matRef.current) applyAlbedoMap(matRef.current, map);
  }, [map]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    const scale = Math.max(0.2, Math.min(1, nightEmissiveScale));

    if (n < 0.08) {
      m.color.copy(DAY_VIOLET);
      m.emissive.set("#000000");
      m.emissiveIntensity = 0;
    } else {
      m.color.copy(DAY_VIOLET).lerp(NIGHT_PLUM, n);
      m.emissive.copy(NIGHT_CRIMSON);
      m.emissiveIntensity = MAX_CANOPY_EMISSIVE * n * scale;
    }

    const shader = m.userData.shader as
      | { uniforms: { uTime?: { value: number }; uTipGlow?: { value: number } } }
      | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
    const tip = m.userData.tipGlowUniform as { value: number } | undefined;
    if (tip) tip.value = n * (0.55 + 0.45 * scale);
    else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = n * (0.55 + 0.45 * scale);
  });

  return mat;
}