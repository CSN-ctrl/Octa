import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { ACESFilmicToneMapping } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

type WorldRendererToneProps = {
  active: boolean;
  cyclePhase: number;
};

export function WorldRendererTone({ active, cyclePhase }: WorldRendererToneProps) {
  const { gl } = useThree();
  useEffect(() => {
    if (!active) {
      gl.toneMapping = 0;
      gl.toneMappingExposure = 1;
      return;
    }
    gl.toneMapping = ACESFilmicToneMapping;
    const n = nightBlend(cyclePhase);
    gl.toneMappingExposure = 1.05 - n * 0.18;
  }, [active, cyclePhase, gl]);
  return null;
}