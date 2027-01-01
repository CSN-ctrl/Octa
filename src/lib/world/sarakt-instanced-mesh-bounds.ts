import { Box3, InstancedMesh, Matrix4, Sphere, Vector3 } from "three";

const _box = new Box3();
const _mat = new Matrix4();
const _pos = new Vector3();
const _sphere = new Sphere();

/** InstancedMesh default bounds sit at origin — expand from instance positions for culling. */
export function expandInstancedMeshBounds(mesh: InstancedMesh, count: number, padding = 2.5): void {
  if (count <= 0) return;
  _box.makeEmpty();
  for (let i = 0; i < count; i++) {
    mesh.getMatrixAt(i, _mat);
    _pos.setFromMatrixPosition(_mat);
    _box.expandByPoint(_pos);
  }
  _box.expandByScalar(padding);
  _box.getBoundingSphere(_sphere);
  if (!mesh.geometry.boundingSphere) mesh.geometry.boundingSphere = new Sphere();
  mesh.geometry.boundingSphere.copy(_sphere);
}