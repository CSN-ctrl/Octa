import { hourToCyclePhase } from "@/lib/planet-hud/day-night-cycle";

/** Latest surface `cyclePhase` written from the active Sarakt surface `useFrame` (HUD can lead by one React commit). */
let frameCyclePhase = hourToCyclePhase(14);

export function readSurfaceFrameCyclePhase(): number {
  return frameCyclePhase;
}

export function writeSurfaceFrameCyclePhase(phase: number): void {
  frameCyclePhase = ((phase % 1) + 1) % 1;
}