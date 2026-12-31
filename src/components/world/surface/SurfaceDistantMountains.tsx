import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, FogExp2, Mesh, MeshBasicMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildDistantMountainRingGeometry } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { useSaraktHorizonLayerVisible } from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";

type SurfaceDistantMountainsProps = {
  cyclePhase: number;
};

const DAY_SILHOUETTE = new Color("#4a3a5c");
const DAY_RIDGE = new Color("#5e4a72");
const NIGHT_VIOLET = new Color("#12101c");
const fogScratch = new Color();

/** World-space distant mountain ring — depth-tested, fogged, behind terrain/trees. */
export function SurfaceDistantMountains({ cyclePhase }: SurfaceDistantMountainsProps) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const visible = useSaraktHorizonLayerVisible("mountains");
  const meshRef = useRef<Mesh>(null);
  const geo = useMemo(() => buildDistantMountainRingGeometry(152, 108, 2.6, 4.4), []);
  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: DAY_RIDGE.clone(),
        fog: true,
        depthTest: true,
        depthWrite: true,
        side: DoubleSide,
      }),
    [],
  );

  useFrame(({ scene }) => {
    const n = nightBlend(cyclePhaseRef.current);
    fogScratch.set("#7a58b8");
    if (scene.fog instanceof FogExp2) fogScratch.copy(scene.fog.color);
    mat.color.copy(DAY_SILHOUETTE).lerp(DAY_RIDGE, 0.35);
    mat.color.lerp(NIGHT_VIOLET, n * 0.92);
    const fogMix = 0.06 + n * 0.06;
    mat.color.lerp(fogScratch, fogMix);
  });

  if (!visible) return null;

  return (
    <mesh
      ref={meshRef}
      geometry={geo}
      material={mat}
      frustumCulled={false}
      renderOrder={0}
      receiveShadow={false}
      castShadow={false}
    />
  );
}