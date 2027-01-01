import { LatheGeometry, Vector2 } from "three";

/** Hand-modelled pear-shaped emberfruit (~120 tris). */
export function buildEmberfruitGeometry(): LatheGeometry {
  const profile: Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * 0.14;
    const bulb = t < 0.55 ? 0.028 + Math.sin(t * Math.PI) * 0.022 : 0.018 + (1 - t) * 0.024;
    profile.push(new Vector2(bulb, y));
  }
  return new LatheGeometry(profile, 8);
}