import { Vector3 } from "three";

export type GalaxyLayout = {
  primePos: Vector3;
  zytheraPos: Vector3;
  /** Local space above Sarakt Prime mesh */
  primeLabelOffset: Vector3;
  /** Local space below Zythera mesh */
  zytheraLabelOffset: Vector3;
  cameraPosition: Vector3;
  orbitTarget: Vector3;
};

const PRIME_RADIUS = 0.22;
const ZYTHERA_RADIUS = 0.16;

/**
 * Responsive galaxy framing — desktop dramatic; portrait mobile centers planets
 * and pulls camera back so Html pills stay inside the HUD safe band.
 */
export function galaxyViewLayout(
  star: [number, number, number],
  aspect: number,
): GalaxyLayout {
  const orbitTarget = new Vector3(...star);
  const [sx, , sz] = star;
  const portrait = aspect < 1;
  const narrow = aspect < 1.05;

  let primePos: Vector3;
  let zytheraPos: Vector3;
  let cameraPosition: Vector3;

  if (portrait) {
    primePos = new Vector3(sx - 0.38, 0.5, sz - 0.18);
    zytheraPos = new Vector3(sx + 0.38, -0.42, sz + 0.26);
    cameraPosition = new Vector3(sx, 1.15, sz + 5.25);
    orbitTarget.set(sx, 0.04, sz);
  } else if (narrow) {
    primePos = new Vector3(sx - 0.92, 0.05, sz - 0.8);
    zytheraPos = new Vector3(sx + 0.98, -0.1, sz + 1.02);
    cameraPosition = new Vector3(3.02, 1.42, 3.1);
  } else {
    primePos = new Vector3(sx - 0.95, 0.06, sz - 0.82);
    zytheraPos = new Vector3(sx + 1.02, -0.12, sz + 1.05);
    cameraPosition = new Vector3(3.12, 1.32, 2.92);
  }

  const primeLabelOffset = new Vector3(0, PRIME_RADIUS + 0.48, 0);
  const zytheraLabelOffset = new Vector3(0, -ZYTHERA_RADIUS - 0.44, 0);

  return {
    primePos,
    zytheraPos,
    primeLabelOffset,
    zytheraLabelOffset,
    cameraPosition,
    orbitTarget,
  };
}