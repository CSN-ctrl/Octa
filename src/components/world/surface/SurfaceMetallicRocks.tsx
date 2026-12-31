import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useLayoutEffect } from "react";
import {
  DodecahedronGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import {
  createSaraktSilverRockMaterial,
  tuneSaraktSilverRockMaterial,
} from "@/lib/world/sarakt-silver-rock-material";

export const DEFAULT_HERO_ROCK_POSITIONS: [number, number, number][] = [
  [SURFACE_SPAWN_X - 5.2, SURFACE_SPAWN_Z - 4.2, 1.15],
  [SURFACE_SPAWN_X + 4.8, SURFACE_SPAWN_Z - 3.6, 1.05],
  [SURFACE_SPAWN_X - 2.4, SURFACE_SPAWN_Z - 7.5, 0.88],
];

type SurfaceMetallicRocksProps = {
  count: number;
  heroPositions?: [number, number, number][];
};

/** Layer 2 — excluded from surface bloom luminance pass (meshes stay visible; spec stays in base render). */
export const SURFACE_ROCK_RENDER_LAYER = 2;

export function SurfaceMetallicRocks({
  count,
  heroPositions = DEFAULT_HERO_ROCK_POSITIONS,
}: SurfaceMetallicRocksProps) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef<MeshLambertMaterial | null>(null);
  const geo = useMemo(() => new DodecahedronGeometry(1, 0), []);

  const material = useMemo(() => {
    const mat = createSaraktSilverRockMaterial();
    matRef.current = mat;
    return mat;
  }, []);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    tuneSaraktSilverRockMaterial(mat);
  });

  const matrices = useMemo(() => {
    const rnd = seededRandom(7);
    const mats: Matrix4[] = [];
    const tmp = new Matrix4();
    const pos = new Vector3();
    const rot = new Euler();
    const quat = new Quaternion();
    const scale = new Vector3();

    for (const [hx, hz, hs] of heroPositions) {
      const y = surfaceTerrainHeight(hx, hz);
      const s = hs * 0.98;
      rot.set(0.2, 0.45, -0.15);
      quat.setFromEuler(rot);
      scale.set(s, s * 0.82, s * 1.05);
      pos.set(hx, y + s * 0.25, hz);
      tmp.compose(pos, quat, scale);
      mats.push(tmp.clone());
    }

    for (let i = 0; i < count; i++) {
      const x = (rnd() * 2 - 1) * 80;
      const z = (rnd() * 2 - 1) * 80;
      const y = surfaceTerrainHeight(x, z);
      const s = 0.32 + rnd() * 0.95;
      rot.set(rnd() * 0.5, rnd() * Math.PI * 2, rnd() * 0.45);
      quat.setFromEuler(rot);
      scale.set(s, s * 0.78, s * 0.92);
      pos.set(x, y + s * 0.22, z);
      tmp.compose(pos, quat, scale);
      mats.push(tmp.clone());
    }
    return mats;
  }, [count, heroPositions]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
  }, [matrices]);

  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, 0]}
      castShadow
      receiveShadow
      layers={SURFACE_ROCK_RENDER_LAYER}
    />
  );
}