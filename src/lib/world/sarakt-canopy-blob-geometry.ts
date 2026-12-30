import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Quaternion, Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seededRandom } from "@/lib/world/surface-seeded-random";

function hash3(x: number, y: number, z: number, seed: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.13) * 43758.5453;
  return s - Math.floor(s);
}

export type CanopyBlobDetail = 2 | 3 | 4;

/** Soft foliage blob — low-frequency displacement + smooth vertex normals. */
export function buildCanopyBlobGeometry(blobSeed: number, detail: CanopyBlobDetail = 2): BufferGeometry {
  const geo = new IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as BufferAttribute;
  const normal = new Vector3();
  const p = new Vector3();
  const seed = Math.floor(blobSeed * 1000) % 100000;

  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    normal.copy(p).normalize();
    const n =
      hash3(p.x * 0.75, p.y * 0.8, p.z * 0.7, seed) * 0.09 +
      hash3(p.x * 1.45, p.y * 1.35, p.z * 1.4, seed + 17) * 0.055 +
      hash3(p.x * 2.6, p.y * 2.4, p.z * 2.5, seed + 41) * 0.028;
    const disp = 0.9 + n;
    p.copy(normal).multiplyScalar(disp);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  const merged = mergeVertices(geo, 1e-4);
  geo.dispose();
  merged.computeVertexNormals();
  merged.normalizeNormals();
  return merged;
}

export type FringeCardPlacement = {
  position: Vector3;
  quaternion: Quaternion;
  scale: number;
  shapeIndex: number;
};

const FRINGE_DIRS = [
  new Vector3(0.22, 0.86, 0.45),
  new Vector3(-0.58, 0.52, 0.62),
  new Vector3(0.52, 0.4, -0.72),
  new Vector3(-0.35, 0.74, -0.55),
  new Vector3(0.62, 0.28, -0.68),
];

/** v3c alpha fringe cards on blob hull — outward normals, readable leafy edge. */
export function fringeCardsOnBlob(
  blobSeed: number,
  blobRadius: number,
  center: Vector3,
  shapeBase: number,
): FringeCardPlacement[] {
  const rnd = seededRandom(8800 + Math.floor(blobSeed * 333) % 50000);
  const count = 3 + Math.floor(rnd() * 3);
  const planeNormal = new Vector3(0, 0, 1);
  const out: FringeCardPlacement[] = [];

  for (let i = 0; i < count; i++) {
    const d = FRINGE_DIRS[i % FRINGE_DIRS.length]!.clone();
    d.x += (rnd() - 0.5) * 0.16;
    d.y += (rnd() - 0.5) * 0.1;
    d.z += (rnd() - 0.5) * 0.16;
    d.normalize();
    const pos = center.clone().add(d.clone().multiplyScalar(blobRadius * 1.02));
    const quat = new Quaternion().setFromUnitVectors(planeNormal, d);
    const twist = (rnd() - 0.5) * 0.35;
    quat.multiply(new Quaternion().setFromAxisAngle(d, twist));
    out.push({
      position: pos,
      quaternion: quat,
      scale: blobRadius * (0.62 + rnd() * 0.22),
      shapeIndex: (shapeBase + i + Math.floor(rnd() * 5)) % 8,
    });
  }
  return out;
}