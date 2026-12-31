import { BufferGeometry, SphereGeometry, Vector3 } from "three";

/** Rounded pebble / flat cobble silhouette with light vertex jitter (hand-painted, not low-poly facets). */
export function buildJitteredPebbleGeometry(
  radius = 1,
  widthSegments = 12,
  heightSegments = 10,
  jitter = 0.14,
  seed = 1,
): BufferGeometry {
  const geo = new SphereGeometry(radius, widthSegments, heightSegments);
  const pos = geo.attributes.position;
  const v = new Vector3();
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const j = jitter * (0.55 + rnd() * 0.45);
    v.addScaledVector(n, (rnd() - 0.5) * j);
    v.y *= 0.52 + rnd() * 0.18;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}