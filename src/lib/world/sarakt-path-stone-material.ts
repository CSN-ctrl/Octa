import { Color, MeshLambertMaterial } from "three";
import type { Texture } from "three";

/** Light painted path stones — path albedo multiplied, never near-black. */
export function createSaraktPathStoneMaterial(pathMap: Texture | null): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({
    color: "#eeeaf6",
    emissive: new Color("#9a90b8"),
    emissiveIntensity: 0.14,
  });
  if (pathMap) {
    mat.map = pathMap;
    mat.map.wrapS = mat.map.wrapT = 1000;
    mat.map.repeat.set(0.42, 0.42);
  }
  return mat;
}

export function tintPathStoneInstanceColor(rnd: number): Color {
  const lav = new Color("#b4aed0").lerp(new Color("#d4cee8"), rnd);
  const grey = new Color("#9c99a8").lerp(new Color("#b8b5c2"), rnd * 0.8);
  return lav.clone().lerp(grey, 0.28 + rnd * 0.32);
}