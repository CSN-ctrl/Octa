import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  buildCosmicPmremEnvironment,
  type CosmicPmremPair,
} from "@/lib/world/procedural/pmrem-cosmic-environment";

type SurfacePmremEnvironmentProps = {
  cyclePhase: number;
  active: boolean;
};

export function SurfacePmremEnvironment({ cyclePhase, active }: SurfacePmremEnvironmentProps) {
  const { gl, scene } = useThree();
  const pairRef = useRef<CosmicPmremPair | null>(null);

  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const pair = buildCosmicPmremEnvironment(gl);
    pairRef.current = pair;
    scene.environment = pair.day;
    return () => {
      pair.dispose();
      pairRef.current = null;
      scene.environment = null;
    };
  }, [active, gl, scene]);

  useFrame(() => {
    if (!active || !pairRef.current) return;
    scene.environment =
      nightBlend(cyclePhase) > 0.52 ? pairRef.current.night : pairRef.current.day;
  });

  return null;
}