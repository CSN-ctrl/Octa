import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  ConeGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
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
    const s = 0.65 + rnd() * 0.55;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    scale.set(s, 0.85 + rnd() * 0.35, s);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    placed += 1;
  }
  return matrices;
}

function attachWindMaterial(base: MeshStandardMaterial): MeshStandardMaterial {
  const mat = base.clone();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uNightFactor = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `
#include <begin_vertex>
float sway = sin(uTime * 1.65 + (modelMatrix[3][0] + modelMatrix[3][2]) * 0.2);
float sway2 = cos(uTime * 1.25 + modelMatrix[3][0] * 0.14);
transformed.x += sway * 0.14 * max(transformed.y, 0.02);
transformed.z += sway2 * 0.09 * max(transformed.y, 0.02);
`,
    );
    mat.userData.shader = shader;
  };
  mat.customProgramCacheKey = () => "sarakt-flora-wind-v1";
  return mat;
}

export function InstancedSurfaceFlora({
  cyclePhase,
  grassCount,
  fernCount,
}: InstancedSurfaceFloraProps) {
  const grassRef = useRef<InstancedMesh>(null);
  const fernRef = useRef<InstancedMesh>(null);
  const grassMat = useMemo(
    () => attachWindMaterial(new MeshStandardMaterial({ color: "#6d2cdd", roughness: 0.76 })),
    [],
  );
  const fernMat = useMemo(
    () => attachWindMaterial(new MeshStandardMaterial({ color: "#7f47e1", roughness: 0.74 })),
    [],
  );

  const grassGeo = useMemo(() => {
    const geo = new ConeGeometry(0.045, 0.38, 4);
    geo.translate(0, 0.19, 0);
    return geo;
  }, []);

  const fernGeo = useMemo(() => {
    const geo = new PlaneGeometry(0.55, 0.42);
    geo.rotateX(-0.55);
    geo.translate(0, 0.28, 0);
    return geo;
  }, []);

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
    const n = nightBlend(cyclePhase);
    const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
    const em = surfaceFloraEmissiveIntensity(cyclePhase);
    for (const mat of [grassMat, fernMat]) {
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = em;
      const shader = mat.userData.shader as { uniforms: { uTime: { value: number }; uNightFactor: { value: number } } } | undefined;
      if (shader?.uniforms) {
        shader.uniforms.uTime.value = state.clock.elapsedTime;
        shader.uniforms.uNightFactor.value = n;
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
      <instancedMesh
        ref={fernRef}
        args={[fernGeo, fernMat, fernCount]}
        frustumCulled={false}
      />
    </group>
  );
}