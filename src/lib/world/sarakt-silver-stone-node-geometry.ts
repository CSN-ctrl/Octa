import {
  BufferGeometry,
  CylinderGeometry,
  OctahedronGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seededRandom } from "@/lib/world/surface-seeded-random";

/** Faceted silver cluster + dark plum pedestal (~900 tris). */
export function buildSilverStoneNodeGeometry(seed = 41): BufferGeometry {
  const rnd = seededRandom(seed);
  const parts: BufferGeometry[] = [];
  const base = new CylinderGeometry(0.22, 0.28, 0.06, 8);
  base.translate(0, 0.03, 0);
  parts.push(base);
  const shardCount = 6 + Math.floor(rnd() * 3);
  for (let i = 0; i < shardCount; i++) {
    const h = 0.14 + rnd() * 0.22;
    const shard = new OctahedronGeometry(0.06 + rnd() * 0.05, 0);
    shard.scale(0.85 + rnd() * 0.35, h / 0.12, 0.75 + rnd() * 0.25);
    const ang = rnd() * Math.PI * 2;
    const rad = rnd() * 0.12;
    shard.rotateY(ang);
    shard.rotateX((rnd() - 0.5) * 0.55);
    shard.translate(Math.cos(ang) * rad, 0.07 + rnd() * 0.08, Math.sin(ang) * rad);
    parts.push(shard);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  if (!merged) return new OctahedronGeometry(0.1, 0);
  merged.computeVertexNormals();
  return merged;
}