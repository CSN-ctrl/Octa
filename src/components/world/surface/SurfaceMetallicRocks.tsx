import { useFrame } from "@react-three/fiber";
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
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

export const DEFAULT_HERO_ROCK_POSITIONS: [number, number, number][] = [
  [SURFACE_SPAWN_X - 5.2, SURFACE_SPAWN_Z - 4.2, 1.15],
  [SURFACE_SPAWN_X + 4.8, SURFACE_SPAWN_Z - 3.6, 1.05],
  [SURFACE_SPAWN_X - 2.4, SURFACE_SPAWN_Z - 7.5, 0.88],
];

type SurfaceMetallicRocksProps = {
  cyclePhase: number;
  count: number;
  heroPositions?: [number, number, number][];
};

function createSilverRockMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: "#d8d4de",
    metalness: 0.8,
    roughness: 0.35,
    envMapIntensity: 1.65,
    flatShading: true,
    emissive: new Color("#000000"),
    emissiveIntensity: 0,
  });
}

export function SurfaceMetallicRocks({
  cyclePhase,
  count,
  heroPositions = DEFAULT_HERO_ROCK_POSITIONS,
}: SurfaceMetallicRocksProps) {
  const ref = useRef<InstancedMesh>(null);
  const textures = useSaraktWorldTextures();
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const geo = useMemo(() => new DodecahedronGeometry(1, 0), []);

  const material = useMemo(() => {
    const mat = createSilverRockMaterial();
    matRef.current = mat;
    return mat;
  }, []);

  useEffect(() => {
    const rockTex = textures?.rock.albedo ?? textures?.v3?.rock ?? null;
    applyAlbedoMap(material, rockTex);
  }, [material, textures]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    const n = nightBlend(cyclePhase);
    mat.color.copy(new Color("#c9c6d4").lerp(new Color("#e8e3ee"), n * 0.12));
    mat.metalness = 0.8;
    mat.roughness = 0.35;
    mat.envMapIntensity = 1.65;
    if (n < 0.35) {
      mat.emissive.set("#000000");
      mat.emissiveIntensity = 0;
    } else {
      mat.emissive.set("#4a1828");
      mat.emissiveIntensity = (n - 0.35) * 0.14;
    }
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