/**
 * Grounded first-person style movement — clamp to terrain + eye height.
 */

import {
  SURFACE_EYE_HEIGHT,
  clampToSurfaceBounds,
  groundedCameraY,
  surfaceTerrainHeight,
} from "@/lib/world/surface-terrain";

export type GroundedPose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
};

export const DEFAULT_GROUNDED_POSE: GroundedPose = {
  x: 0.35,
  y: groundedCameraY(0.35, 5.5),
  z: 5.5,
  yaw: Math.PI * 0.978,
  pitch: -0.068,
};

const PITCH_MIN = -Math.PI / 2 + 0.12;
const PITCH_MAX = Math.PI / 2 - 0.12;

export function clampGroundedPitch(pitch: number): number {
  return Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch));
}

export type MoveInput = {
  forward: number;
  strafe: number;
};

export function applyGroundedMove(
  pose: GroundedPose,
  input: MoveInput,
  deltaSeconds: number,
  moveSpeed = 6.5,
): GroundedPose {
  const { forward, strafe } = input;
  if (forward === 0 && strafe === 0) {
    return syncGroundedHeight(pose);
  }
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const dx = (sinY * forward + cosY * strafe) * moveSpeed * deltaSeconds;
  const dz = (cosY * forward - sinY * strafe) * moveSpeed * deltaSeconds;
  const [nx, nz] = clampToSurfaceBounds(pose.x + dx, pose.z + dz);
  const ny = groundedCameraY(nx, nz, SURFACE_EYE_HEIGHT);
  return { ...pose, x: nx, z: nz, y: ny };
}

export function syncGroundedHeight(pose: GroundedPose): GroundedPose {
  const y = groundedCameraY(pose.x, pose.z, SURFACE_EYE_HEIGHT);
  if (Math.abs(pose.y - y) < 0.001) return pose;
  return { ...pose, y };
}

export function terrainHeightAtPose(pose: GroundedPose): number {
  return surfaceTerrainHeight(pose.x, pose.z);
}

export function groundedLookDelta(
  pose: GroundedPose,
  deltaYaw: number,
  deltaPitch: number,
): GroundedPose {
  return {
    ...pose,
    yaw: pose.yaw + deltaYaw,
    pitch: clampGroundedPitch(pose.pitch + deltaPitch),
  };
}