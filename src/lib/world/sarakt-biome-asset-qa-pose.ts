import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";

/** Forest edge framing for emberfruit, thornbacks, and silver stone nodes in one shot. */
export function saraktBiomeAssetQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const x = SURFACE_SPAWN_X - 3.2;
  const z = SURFACE_SPAWN_Z - 22;
  return {
    x,
    z,
    yaw: Math.atan2(SURFACE_SPAWN_X - x - 4, SURFACE_SPAWN_Z - z),
    pitch: -0.06,
  };
}

export function saraktOrbitalHudQaNote(): string {
  return "orbital-overview-default";
}