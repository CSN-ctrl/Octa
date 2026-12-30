import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Quaternion, Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

function hash3(x: number, y: number, z: number, seed: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.13) * 43758.5453;
  return s - Math.floor(s);
}

/** Low-poly foliage blob — icosphere with seeded vertex displacement. */
export function buildCanopyBlobGeometry(blobSeed: number, detail: 2 | 3 = 2): BufferGeometry {
  const geo = new IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as BufferAttribute;
  const normal = new Vector3();
  const p = new Vector3();
  const seed = Math.floor(blobSeed * 1000) % 100000;

  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    normal.copy(p).normalize();
    const n =
      hash3(p.x * 2.1, p.y * 2.3, p.z * 1.9, seed) * 0.22 +
      hash3(p.x * 5.2, p.y * 4.8, p.z * 5.5, seed + 17) * 0.12 +
      hash3(p.x * 11.0, p.y * 9.0, p.z * 10.0, seed + 41) * 0.06;
    const disp = 0.78 + n;
    p.copy(normal).multiplyScalar(disp);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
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
];

/** v3c alpha fringe cards hugging the blob hull along outward normals. */
export function fringeCardsOnBlob(
  blobSeed: number,
  blobRadius: number,
  center: Vector3,
  shapeBase: number,
): FringeCardPlacement[] {
  const rnd = seededRandom(8800 + Math.floor(blobSeed * 333) % 50000);
  const count = 2 + Math.floor(rnd() * 2);
  const planeNormal = new Vector3(0, 0, 1);
  const out: FringeCardPlacement[] = [];

  for (let i = 0; i < count; i++) {
    const d = FRINGE_DIRS[i % FRINGE_DIRS.length]!.clone();
    d.x += (rnd() - 0.5) * 0.2;
    d.y += (rnd() - 0.5) * 0.14;
    d.z += (rnd() - 0.5) * 0.2;
    d.normalize();
    const pos = center.clone().add(d.clone().multiplyScalar(blobRadius * 0.93));
    const quat = new Quaternion().setFromUnitVectors(planeNormal, d);
    const twist = (rnd() - 0.5) * 0.35;
    quat.multiply(new Quaternion().setFromAxisAngle(d, twist));
    out.push({
      position: pos,
      quaternion: quat,
      scale: blobRadius * (0.38 + rnd() * 0.14),
      shapeIndex: (shapeBase + i + Math.floor(rnd() * 5)) % 8,
    });
  }
  return out;
}