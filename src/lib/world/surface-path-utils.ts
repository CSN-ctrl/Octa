import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";

export function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

/** True when (x,z) lies on the spawn trail (not the mowed edge band). */
export function isOnSpawnPath(x: number, z: number, halfWidth = 1.05): boolean {
  const along = -(z - SURFACE_SPAWN_Z);
  if (along < -2 || along > 52) return false;
  const wander = pathWanderX(along);
  const across = Math.abs(x - SURFACE_SPAWN_X - wander);
  return across < halfWidth;
}