import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, FogExp2, Mesh, MeshLambertMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildDistantMountainRingGeometry } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { useSaraktHorizonLayerVisible } from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";

type SurfaceDistantMountainsProps = {
  cyclePhase: number;
};

const DAY_LO = new Color("#9a90b0");
const DAY_HI = new Color("#b8b0c8");
const NIGHT_VIOLET = new Color("#1a1228");
const fogScratch = new Color();

/** World-space distant mountain ring — depth-tested, fogged, behind terrain/trees. */
export function SurfaceDistantMountains({ cyclePhase }: SurfaceDistantMountainsProps) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const visible = useSaraktHorizonLayerVisible("mountains");
  const meshRef = useRef<Mesh>(null);
  const geo = useMemo(() => buildDistantMountainRingGeometry(152, 108, 2.6, 4.4), []);
  const mat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: DAY_HI.clone(),
        flatShading: true,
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
    mat.color.copy(DAY_LO).lerp(DAY_HI, 0.5);
    mat.color.lerp(NIGHT_VIOLET, n * 0.88);
    const fogMix = 0.16 + n * 0.1;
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