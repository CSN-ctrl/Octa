import { Vector3 } from "three";

export type GalaxyLayout = {
  primePos: Vector3;
  zytheraPos: Vector3;
  /** Local space below planet mesh (open band between HUD chrome) */
  primeLabelOffset: Vector3;
  zytheraLabelOffset: Vector3;
  cameraPosition: Vector3;
  orbitTarget: Vector3;
};

/** Shared Html anchor — below sphere center in planet group space */
export const GALAXY_LABEL_BELOW_LOCAL_Y = -0.42;

/**
 * Responsive galaxy framing — labels always below planets; desktop pulls camera
 * back so pills stay in the viewport safe rectangle.
 */
export function galaxyViewLayout(
  star: [number, number, number],
  aspect: number,
): GalaxyLayout {
  const orbitTarget = new Vector3(...star);
  const [sx, , sz] = star;
  const portrait = aspect < 1;

  const primeLabelOffset = new Vector3(0, GALAXY_LABEL_BELOW_LOCAL_Y, 0);
  const zytheraLabelOffset = new Vector3(0, GALAXY_LABEL_BELOW_LOCAL_Y, 0);

  let primePos: Vector3;
  let zytheraPos: Vector3;
  let cameraPosition: Vector3;

  if (portrait) {
    orbitTarget.set(sx, 0.02, sz);
    primePos = new Vector3(sx - 0.4, 0.36, sz - 0.1);
    zytheraPos = new Vector3(sx + 0.4, -0.2, sz + 0.22);
    cameraPosition = new Vector3(sx, 0.95, sz + 5.35);
  } else {
    orbitTarget.set(sx, 0, sz);
    primePos = new Vector3(sx - 1.05, 0.1, sz);
    zytheraPos = new Vector3(sx + 1.05, -0.1, sz);
    const camBack = 5.2;
    cameraPosition = new Vector3(sx + 0.12, 0.36, sz + camBack);
  }

  return {
    primePos,
    zytheraPos,
    primeLabelOffset,
    zytheraLabelOffset,
    cameraPosition,
    orbitTarget,
  };
}