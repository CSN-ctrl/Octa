import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceFloraAndRocksProps = {
  cyclePhase: number;
};

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function FernCluster({
  x,
  y,
  z,
  yaw,
  scale,
  cyclePhase,
}: {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  cyclePhase: number;
}) {
  const floraEmissive = surfaceFloraEmissiveIntensity(cyclePhase);
  const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
  const frondGeo = useMemo(() => new ConeGeometry(0.05, 0.42, 4), []);
  const fronds = [0, 1, 2, 3, 4, 5];

  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]} scale={scale}>
      {fronds.map((i) => {
        const a = (i / fronds.length) * Math.PI * 2;
        const tilt = 0.35 + (i % 2) * 0.12;
        return (
          <mesh
            key={i}
            geometry={frondGeo}
            position={[Math.cos(a) * 0.08, 0.12, Math.sin(a) * 0.08]}
            rotation={[tilt, a, 0]}
          >
            <meshStandardMaterial
              color="#5a2898"
              emissive={emissiveHex}
              emissiveIntensity={floraEmissive}
              roughness={0.72}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function SurfaceFloraAndRocks({ cyclePhase }: SurfaceFloraAndRocksProps) {
  const n = nightBlend(cyclePhase);
  const floraEmissive = surfaceFloraEmissiveIntensity(cyclePhase);
  const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);

  const grassMatrices = useMemo(() => {
    const rnd = seededRandom(42);
    const mats: Matrix4[] = [];
    const tmp = new Matrix4();
    const pos = new Vector3();
    const rot = new Euler();
    const quat = new Quaternion();
    const scale = new Vector3(1, 1, 1);
    for (let i = 0; i < 280; i++) {
      const x = (rnd() * 2 - 1) * 70;
      const z = (rnd() * 2 - 1) * 70;
      if (Math.hypot(x, z) < 6) continue;
      const y = surfaceTerrainHeight(x, z);
      rot.set(0, rnd() * Math.PI * 2, 0);
      pos.set(x, y, z);
      quat.setFromEuler(rot);
      tmp.compose(pos, quat, scale);
      mats.push(tmp.clone());
    }
    return mats;
  }, []);

  const fernData = useMemo(() => {
    const rnd = seededRandom(51);
    const ferns: { x: number; y: number; z: number; yaw: number; scale: number }[] = [];
    for (let i = 0; i < 95; i++) {
      const x = (rnd() * 2 - 1) * 72;
      const z = (rnd() * 2 - 1) * 72;
      if (Math.hypot(x, z) < 8) continue;
      ferns.push({
        x,
        y: surfaceTerrainHeight(x, z),
        z,
        yaw: rnd() * Math.PI * 2,
        scale: 0.85 + rnd() * 0.65,
      });
    }
    return ferns;
  }, []);

  const treeData = useMemo(() => {
    const rnd = seededRandom(99);
    const trees: { x: number; y: number; z: number; scale: number }[] = [];
    for (let i = 0; i < 48; i++) {
      const x = (rnd() * 2 - 1) * 75;
      const z = (rnd() * 2 - 1) * 75;
      if (Math.hypot(x, z) < 10) continue;
      trees.push({ x, y: surfaceTerrainHeight(x, z), z, scale: 0.85 + rnd() * 0.5 });
    }
    return trees;
  }, []);

  const rockMatrices = useMemo(() => {
    const rnd = seededRandom(7);
    const mats: Matrix4[] = [];
    const tmp = new Matrix4();
    const pos = new Vector3();
    const rot = new Euler();
    const quat = new Quaternion();
    const scale = new Vector3();
    for (let i = 0; i < 65; i++) {
      const x = (rnd() * 2 - 1) * 80;
      const z = (rnd() * 2 - 1) * 80;
      const y = surfaceTerrainHeight(x, z);
      const s = 0.35 + rnd() * 1.1;
      rot.set(rnd() * 0.4, rnd() * Math.PI * 2, rnd() * 0.4);
      quat.setFromEuler(rot);
      scale.set(s, s * 0.85, s);
      pos.set(x, y + s * 0.2, z);
      tmp.compose(pos, quat, scale);
      mats.push(tmp.clone());
    }
    return mats;
  }, []);

  const trunkGeo = useMemo(() => new CylinderGeometry(0.12, 0.16, 1.4, 6), []);
  const foliageGeo = useMemo(() => new ConeGeometry(0.65, 1.1, 6), []);
  const grassGeo = useMemo(() => new ConeGeometry(0.08, 0.35, 4), []);
  const rockGeo = useMemo(() => new DodecahedronGeometry(1, 0), []);

  const foliageColor = useMemo(
    () => new Color("#5a2898").lerp(new Color("#7f47e1"), 1 - n * 0.25),
    [n],
  );
  const trunkColor = new Color("#e8e3ee");
  const rockColor = useMemo(
    () => new Color("#cdd3e0").lerp(new Color("#e4e8f2"), 0.35 + n * 0.15),
    [n],
  );

  const grassRef = useRef<InstancedMesh>(null);
  const rockRef = useRef<InstancedMesh>(null);

  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    grassMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = grassMatrices.length;
  }, [grassMatrices]);

  useEffect(() => {
    const mesh = rockRef.current;
    if (!mesh) return;
    rockMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = rockMatrices.length;
  }, [rockMatrices]);

  return (
    <group>
      <instancedMesh ref={grassRef} args={[grassGeo, undefined, grassMatrices.length]}>
        <meshStandardMaterial
          color="#6d2cdd"
          emissive={emissiveHex}
          emissiveIntensity={floraEmissive}
          roughness={0.75}
        />
      </instancedMesh>

      {fernData.map((f, i) => (
        <FernCluster key={`fern-${i}`} {...f} cyclePhase={cyclePhase} />
      ))}

      {treeData.map((t, i) => (
        <group key={`tree-${i}`} position={[t.x, t.y, t.z]} scale={t.scale}>
          <mesh geometry={trunkGeo} position={[0, 0.7, 0]}>
            <meshStandardMaterial color={trunkColor} roughness={0.55} metalness={0.05} />
          </mesh>
          <mesh geometry={foliageGeo} position={[0, 1.65, 0]}>
            <meshStandardMaterial
              color={foliageColor}
              emissive={emissiveHex}
              emissiveIntensity={floraEmissive}
              roughness={0.7}
            />
          </mesh>
        </group>
      ))}

      <instancedMesh ref={rockRef} args={[rockGeo, undefined, rockMatrices.length]}>
        <meshStandardMaterial
          color={rockColor}
          flatShading
          roughness={0.24}
          metalness={0.82}
          emissive={n > 0.5 ? "#ff244c" : "#8a9ab8"}
          emissiveIntensity={n > 0.5 ? n * 0.06 : 0.04}
          envMapIntensity={1.1}
        />
      </instancedMesh>
    </group>
  );
}