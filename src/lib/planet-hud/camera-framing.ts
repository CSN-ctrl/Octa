import { Vector3 } from "three";

/** Base overview hero: 3/4 north-facing, full alpine crown + atmosphere breathing room (desktop 16:9). */
export const OVERVIEW_HERO_CAMERA = new Vector3(0.42, 0.78, 4.05);
export const OVERVIEW_HERO_TARGET = new Vector3(0, 0.1, 0);

/**
 * Scale overview distance/height for portrait and narrow viewports so the +Y crown and halo are not cropped.
 */
export function overviewHeroFraming(viewportAspect: number): {
  camera: Vector3;
  target: Vector3;
} {
  let distanceScale = 1;
  let liftY = 0;

  if (viewportAspect < 0.68) {
    distanceScale = 1.28;
    liftY = 0.16;
  } else if (viewportAspect < 0.92) {
    distanceScale = 1.16;
    liftY = 0.1;
  } else if (viewportAspect < 1.12) {
    distanceScale = 1.08;
    liftY = 0.05;
  }

  const camera = OVERVIEW_HERO_CAMERA.clone().multiplyScalar(distanceScale);
  camera.y += liftY;

  const target = OVERVIEW_HERO_TARGET.clone();
  return { camera, target };
}