import { PerspectiveCamera, type Camera } from "three";

export function asPerspectiveCamera(camera: Camera): PerspectiveCamera {
  return camera as PerspectiveCamera;
}

export function perspectiveCameraFovRad(camera: Camera): number {
  const p = camera as PerspectiveCamera;
  return (p.fov * Math.PI) / 180;
}

export function perspectiveCameraAspect(camera: Camera): number {
  return (camera as PerspectiveCamera).aspect;
}