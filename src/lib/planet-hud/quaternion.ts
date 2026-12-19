import { Quaternion, Vector3 } from "three";

const UP = new Vector3(0, 1, 0);

/** Rotate models authored with Y-up so their base sits flush on the sphere normal. */
export function quaternionFromUpToNormal(nx: number, ny: number, nz: number): Quaternion {
  const normal = new Vector3(nx, ny, nz).normalize();
  const q = new Quaternion();
  if (normal.y > 0.9999) {
    return q;
  }
  if (normal.y < -0.9999) {
    q.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI);
    return q;
  }
  q.setFromUnitVectors(UP, normal);
  return q;
}