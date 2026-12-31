import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";

function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

/** World position of the silver outcrop + crystal landmark group origin. */
export function saraktCrystalLandmarkWorldXZ(): { x: number; z: number } {
  const focalAlong = 17;
  return {
    x: DEFAULT_GROUNDED_POSE.x + pathWanderX(focalAlong) + 8.2,
    z: DEFAULT_GROUNDED_POSE.z - focalAlong,
  };
}

/** Night Medium QA framing: on-path ~15 m from landmark — full outcrop + crystal in frame. */
export function saraktCrystalLandmarkQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const { x: lx, z: lz } = saraktCrystalLandmarkWorldXZ();
  const camAlong = 3;
  const wanderPath = pathWanderX(camAlong);
  const x = DEFAULT_GROUNDED_POSE.x + wanderPath + 0.2;
  const z = DEFAULT_GROUNDED_POSE.z - camAlong;
  return {
    x,
    z,
    yaw: Math.atan2(lx - x, lz - z),
    pitch: -0.092,
  };
}