import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildCosmicPmremEnvironment } from "@/lib/world/procedural/pmrem-cosmic-environment";

type SurfacePmremEnvironmentProps = {
  cyclePhase: number;
  active: boolean;
};

export function SurfacePmremEnvironment({ cyclePhase, active }: SurfacePmremEnvironmentProps) {
  const { gl, scene } = useThree();

  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const pair = buildCosmicPmremEnvironment(gl);
    scene.environment = pair.day;
    return () => {
      pair.dispose();
      scene.environment = null;
    };
  }, [active, gl, scene]);

  useFrame(() => {
    if (!active) return;
    const pair = buildCosmicPmremEnvironment(gl);
    scene.environment = nightBlend(cyclePhase) > 0.52 ? pair.night : pair.day;
  });

  return null;
}