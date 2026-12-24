import { Vector3 } from "three";

export type GalaxyLayout = {
  primePos: Vector3;
  zytheraPos: Vector3;
  primeLabelPos: Vector3;
  zytheraLabelPos: Vector3;
  cameraPosition: Vector3;
  orbitTarget: Vector3;
};

/**
 * Responsive galaxy framing — desktop dramatic; portrait mobile pulls back so
 * both planets + Html pills fit without overlap/clipping.
 */
export function galaxyViewLayout(
  star: [number, number, number],
  aspect: number,
): GalaxyLayout {
  const orbitTarget = new Vector3(...star);
  const portraitMobile = aspect < 0.72;
  const narrow = aspect < 1.05;

  const primeSpread = portraitMobile ? 0.72 : narrow ? 0.88 : 0.98;
  const zySpread = portraitMobile ? 0.82 : narrow ? 0.96 : 1.08;
  const primeLift = portraitMobile ? 0.42 : 0.06;
  const zyDrop = portraitMobile ? -0.38 : -0.1;

  const [sx, , sz] = star;
  const primePos = new Vector3(sx + primeSpread, primeLift, sz - (portraitMobile ? 0.55 : 0.78));
  const zytheraPos = new Vector3(sx - zySpread, zyDrop, sz + (portraitMobile ? 0.72 : 1.12));

  const primeLabelOffset = portraitMobile
    ? new Vector3(-0.08, 0.62, 0)
    : new Vector3(0, 0.58, 0);
  const zyLabelOffset = portraitMobile
    ? new Vector3(0.42, -0.58, 0)
    : new Vector3(0.58, -0.52, 0);

  const primeLabelPos = primePos.clone().add(primeLabelOffset);
  const zytheraLabelPos = zytheraPos.clone().add(zyLabelOffset);

  let cameraPosition: Vector3;
  if (portraitMobile) {
    cameraPosition = new Vector3(sx + 0.35, 2.05, sz + 3.65);
  } else if (narrow) {
    cameraPosition = new Vector3(3.05, 1.45, 3.05);
  } else {
    cameraPosition = new Vector3(3.15, 1.35, 2.85);
  }

  return {
    primePos,
    zytheraPos,
    primeLabelPos,
    zytheraLabelPos,
    cameraPosition,
    orbitTarget,
  };
}