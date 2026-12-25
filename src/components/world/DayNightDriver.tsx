import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { advanceCyclePhase } from "@/lib/planet-hud/day-night-cycle";

type DayNightDriverProps = {
  autoCycleEnabled: boolean;
  cyclePhase: number;
  onCyclePhaseChange: (phase: number) => void;
};

export function DayNightDriver({
  autoCycleEnabled,
  cyclePhase,
  onCyclePhaseChange,
}: DayNightDriverProps) {
  const phaseRef = useRef(cyclePhase);
  phaseRef.current = cyclePhase;

  useFrame((_, delta) => {
    if (!autoCycleEnabled) return;
    const next = advanceCyclePhase(phaseRef.current, delta);
    if (Math.abs(next - phaseRef.current) > 1e-5) {
      onCyclePhaseChange(next);
    }
  });

  return null;
}