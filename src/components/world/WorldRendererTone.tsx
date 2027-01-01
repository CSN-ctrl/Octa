import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { ACESFilmicToneMapping } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";

type WorldRendererToneProps = {
  active: boolean;
  cyclePhase: number;
};

export function WorldRendererTone({ active, cyclePhase }: WorldRendererToneProps) {
  const { gl } = useThree();
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  useEffect(() => {
    if (!active) {
      gl.toneMapping = 0;
      gl.toneMappingExposure = 1;
      return () => undefined;
    }
    gl.toneMapping = ACESFilmicToneMapping;
    return () => {
      gl.toneMapping = 0;
      gl.toneMappingExposure = 1;
    };
  }, [active, gl]);

  useFrame(() => {
    if (!active) return;
    const n = nightBlend(cyclePhaseRef.current);
    gl.toneMappingExposure = 0.96 - n * 0.12;
  });

  return null;
}