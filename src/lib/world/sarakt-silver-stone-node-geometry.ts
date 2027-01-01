import {
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seededRandom } from "@/lib/world/surface-seeded-random";

/** Cluster height ~0.55 m before instance scale (target 0.4–0.8 m in world). */
export const SILVER_STONE_CLUSTER_HEIGHT = 0.55;

/** Faceted silver-grey rock heap on dark plum soil disc. */
export function buildSilverStoneNodeGeometry(seed = 41): BufferGeometry {
  const rnd = seededRandom(seed);
  const parts: BufferGeometry[] = [];
  const base = new CylinderGeometry(0.34, 0.38, 0.07, 16);
  base.translate(0, 0.035, 0);
  parts.push(base);

  const rockCount = 5 + Math.floor(rnd() * 4);
  for (let i = 0; i < rockCount; i++) {
    const size = 0.11 + rnd() * 0.14;
    const rock = new DodecahedronGeometry(size, 0);
    const squashY = 0.65 + rnd() * 0.45;
    rock.scale(0.85 + rnd() * 0.35, squashY, 0.8 + rnd() * 0.3);
    const ang = rnd() * Math.PI * 2;
    const rad = rnd() * 0.22;
    const lift = 0.06 + rnd() * 0.1;
    rock.rotateY(ang);
    rock.rotateX((rnd() - 0.5) * 0.65);
    rock.rotateZ((rnd() - 0.5) * 0.4);
    rock.translate(Math.cos(ang) * rad, lift + size * squashY * 0.35, Math.sin(ang) * rad);
    parts.push(rock);
  }

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  if (!merged) return new DodecahedronGeometry(0.15, 0);
  merged.computeVertexNormals();
  return merged;
}