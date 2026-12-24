import { useMemo, useRef, useEffect } from "react";
import {
  DodecahedronGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  Color,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceMetallicRocksProps = {
  cyclePhase: number;
  count: number;
  /** Hero boulders near clearing — always placed */
  heroPositions?: [number, number, number][];
};

export function SurfaceMetallicRocks({
  cyclePhase,
  count,
  heroPositions = [
    [-2.2, -1.2, 0.92],
    [2.6, -0.8, 0.88],
    [-1.1, 1.4, 0.72],
  ],
}: SurfaceMetallicRocksProps) {
  const ref = useRef<InstancedMesh>(null);
  const n = nightBlend(cyclePhase);
  const geo = useMemo(() => new DodecahedronGeometry(1, 0), []);
  const rockColor = useMemo(
    () => new Color("#b8c2d4").lerp(new Color("#e8ecf6"), 0.25 + n * 0.12),
    [n],
  );

  const matrices = useMemo(() => {
    const rnd = seededRandom(7);
    const mats: Matrix4[] = [];
    const tmp = new Matrix4();
    const pos = new Vector3();
    const rot = new Euler();
    const quat = new Quaternion();
    const scale = new Vector3();

    for (const [hx, hz, hs] of heroPositions as [number, number, number][]) {
      const y = surfaceTerrainHeight(hx, hz);
      const s = hs * 0.95;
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

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
  }, [matrices]);

  return (
    <instancedMesh ref={ref} args={[geo, undefined, matrices.length]} castShadow receiveShadow>
      <meshStandardMaterial
        color={rockColor}
        flatShading
        roughness={0.28}
        metalness={0.84}
        emissive={n > 0.45 ? "#3a1018" : "#8a9ab8"}
        emissiveIntensity={n > 0.45 ? n * 0.08 : 0.035}
      />
    </instancedMesh>
  );
}