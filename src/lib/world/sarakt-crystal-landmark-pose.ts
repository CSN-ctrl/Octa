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

/** On-path framing: silver pile, crystal spire, and Forbidden Technique altar. */
export function saraktCrystalLandmarkQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const { x: lx, z: lz } = saraktCrystalLandmarkWorldXZ();
  const x = lx - 5.2;
  const z = lz + 3.8;
  const lookX = lx + 1.2;
  const lookZ = lz - 0.6;
  return {
    x,
    z,
    yaw: Math.atan2(lookX - x, lookZ - z),
    pitch: -0.078,
  };
}