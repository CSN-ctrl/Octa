import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, Mesh, MeshLambertMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildDistantMountainRingGeometry } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { useSaraktHorizonLayerVisible } from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";

type SurfaceDistantMountainsProps = {
  cyclePhase: number;
};

const DAY_LO = new Color("#4a3d62");
const DAY_HI = new Color("#6a5a82");
const NIGHT_VIOLET = new Color("#0e0818");

/** World-space distant mountain ring — depth-tested, fogged, behind terrain/trees. */
export function SurfaceDistantMountains({ cyclePhase }: SurfaceDistantMountainsProps) {
  const visible = useSaraktHorizonLayerVisible("mountains");
  const meshRef = useRef<Mesh>(null);
  const geo = useMemo(() => buildDistantMountainRingGeometry(78, 80, 8, 18), []);
  const mat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: DAY_HI.clone(),
        flatShading: false,
        fog: true,
        depthTest: true,
        depthWrite: true,
        side: DoubleSide,
      }),
    [],
  );

  useFrame(() => {
    const n = nightBlend(cyclePhase);
    mat.color.copy(DAY_LO).lerp(DAY_HI, 0.62);
    mat.color.lerp(NIGHT_VIOLET, n * 0.9);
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