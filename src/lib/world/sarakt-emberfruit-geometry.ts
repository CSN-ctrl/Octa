import { LatheGeometry, Vector2 } from "three";

/** World-space height of the authored berry (stem tip to bottom). */
export const EMBERFRUIT_AUTHORED_HEIGHT = 0.2;

/** Reference bulge radius for instance scaling (m). */
export const EMBERFRUIT_AUTHORED_RADIUS = 0.16;

/**
 * Smooth teardrop berry + short stem for instancing (~220 tris).
 * Target world radius 0.12–0.2 m via uniform instance scale.
 */
export function buildEmberfruitGeometry(): LatheGeometry {
  const profile: Vector2[] = [];
  const add = (y: number, r: number) => profile.push(new Vector2(r, y));

  add(0, 0.018);
  add(0.012, 0.038);
  add(0.028, 0.11);
  add(0.052, 0.145);
  add(0.078, 0.158);
  add(0.1, 0.152);
  add(0.122, 0.132);
  add(0.138, 0.098);
  add(0.152, 0.062);
  add(0.162, 0.032);
  add(0.168, 0.014);
  add(0.172, 0.006);
  add(0.178, 0.004);
  add(0.188, 0.003);
  add(0.198, 0.002);

  const geo = new LatheGeometry(profile, 32);
  geo.computeVertexNormals();
  return geo;
}