import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";

/** World XZ where the grounded camera starts after entering Sarakt Prime surface. */
export const SURFACE_SPAWN_X = DEFAULT_GROUNDED_POSE.x;
export const SURFACE_SPAWN_Z = DEFAULT_GROUNDED_POSE.z;

/** Keep hero trunks / huge cards out of the first-person view cone. */
export const SURFACE_CAMERA_CLEAR_RADIUS = 3;

/** Small grass, fern and moss tufts may fill in closer to the grounded camera. */
export const SURFACE_GROUND_COVER_MIN_RADIUS = 0.6;

export function distXZFromSpawn(x: number, z: number): number {
  const dx = x - SURFACE_SPAWN_X;
  const dz = z - SURFACE_SPAWN_Z;
  return Math.hypot(dx, dz);
}