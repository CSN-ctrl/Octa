import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { applyGrassWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import {
  buildFernRosetteGeometry,
  buildGrassTuftGeometry,
} from "@/lib/world/procedural/surface-flora-geometry";
import { fernFrondTexture } from "@/lib/world/procedural/textures/surface-procedural-maps";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type InstancedSurfaceFloraProps = {
  cyclePhase: number;
  grassCount: number;
  fernCount: number;
};

function placeMatrices(count: number, seed: number, minClearing: number): Matrix4[] {
  const rnd = seededRandom(seed);
  const matrices: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const rot = new Euler();
  const quat = new Quaternion();
  const scale = new Vector3();
  let placed = 0;
  while (placed < count) {
    const x = (rnd() * 2 - 1) * 74;
    const z = (rnd() * 2 - 1) * 74;
    if (Math.hypot(x, z) < minClearing) continue;
    const y = surfaceTerrainHeight(x, z);
    const s = 0.72 + rnd() * 0.48;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    scale.set(s, 0.92 + rnd() * 0.28, s);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    placed += 1;
  }
  return matrices;
}

function createWindFloraMaterial(
  color: string,
  opts: { map?: ReturnType<typeof fernFrondTexture>; alphaTest?: number } = {},
): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ color, roughness: 0.74 });
  if (opts.map) {
    mat.map = opts.map;
    mat.transparent = true;
    mat.alphaTest = opts.alphaTest ?? 0.42;
    mat.side = DoubleSide;
  }
  applyGrassWindShader(mat);
  return mat;
}

export function InstancedSurfaceFlora({
  cyclePhase,
  grassCount,
  fernCount,
}: InstancedSurfaceFloraProps) {
  const { gl } = useThree();
  const grassRef = useRef<InstancedMesh>(null);
  const fernRef = useRef<InstancedMesh>(null);

  const fernMap = useMemo(() => {
    if (typeof document === "undefined") return undefined;
    const tex = fernFrondTexture();
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return tex;
  }, [gl]);

  const grassMat = useMemo(() => createWindFloraMaterial("#6d2cdd"), []);
  const fernMat = useMemo(() => {
    if (!fernMap) return null;
    return createWindFloraMaterial("#7f47e1", { map: fernMap, alphaTest: 0.42 });
  }, [fernMap]);

  const grassGeo = useMemo(() => buildGrassTuftGeometry(6), []);
  const fernGeo = useMemo(() => buildFernRosetteGeometry(5), []);

  const grassMatrices = useMemo(
    () => placeMatrices(grassCount, 42, 5.5),
    [grassCount],
  );
  const fernMatrices = useMemo(() => placeMatrices(fernCount, 81, 7), [fernCount]);

  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    grassMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = grassMatrices.length;
  }, [grassMatrices]);

  useEffect(() => {
    const mesh = fernRef.current;
    if (!mesh) return;
    fernMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = fernMatrices.length;
  }, [fernMatrices]);

  useFrame((state) => {
    const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
    const em = surfaceFloraEmissiveIntensity(cyclePhase);
    const t = state.clock.elapsedTime;
    for (const mat of [grassMat, fernMat].filter((m): m is MeshStandardMaterial => m != null)) {
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = em;
      const shader = mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
      if (shader?.uniforms?.uTime) {
        shader.uniforms.uTime.value = t;
      }
    }
  });

  return (
    <group>
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, grassCount]}
        frustumCulled={false}
      />
      {fernMat ? (
        <instancedMesh
          ref={fernRef}
          args={[fernGeo, fernMat, fernCount]}
          frustumCulled={false}
        />
      ) : null}
    </group>
  );
}