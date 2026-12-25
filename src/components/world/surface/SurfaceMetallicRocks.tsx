import { useMemo, useRef, useEffect } from "react";
import {
  DodecahedronGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Color,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

export const DEFAULT_HERO_ROCK_POSITIONS: [number, number, number][] = [
  [-2.2, -1.2, 0.92],
  [2.6, -0.8, 0.88],
  [-1.1, 1.4, 0.72],
];

type SurfaceMetallicRocksProps = {
  cyclePhase: number;
  count: number;
  heroPositions?: [number, number, number][];
};

export function SurfaceMetallicRocks({
  cyclePhase,
  count,
  heroPositions = DEFAULT_HERO_ROCK_POSITIONS,
}: SurfaceMetallicRocksProps) {
  const ref = useRef<InstancedMesh>(null);
  const textures = useSaraktWorldTextures();
  const n = nightBlend(cyclePhase);
  const geo = useMemo(() => new DodecahedronGeometry(1, 0), []);

  const material = useMemo(() => {
    const baseColor = new Color("#b8becb").lerp(new Color("#d4dae6"), n * 0.08);
  const mat = new MeshStandardMaterial({
      color: baseColor,
      metalness: 0.86,
      roughness: 0.24,
      envMapIntensity: 1.62,
      flatShading: true,
      emissive: n > 0.45 ? new Color("#4a1820") : new Color("#1a2030"),
      emissiveIntensity: n > 0.45 ? n * 0.12 : 0.04,
    });
    if (textures) {
      mat.map = textures.rock.albedo;
      mat.normalMap = textures.rock.normal;
      mat.roughnessMap = textures.rock.roughness;
    }
    return mat;
  }, [n, textures]);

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
    <instancedMesh
      ref={ref}
      args={[geo, material, matrices.length]}
      castShadow
      receiveShadow
    />
  );
}