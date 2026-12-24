import { useMemo } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  TubeGeometry,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";

type TreePlacement = {
  x: number;
  y: number;
  z: number;
  scale?: number;
  yaw?: number;
};

type BranchingSilverTreeProps = {
  scale?: number;
  yaw?: number;
  cyclePhase: number;
};

function barkMaterial() {
  return (
    <meshStandardMaterial
      color="#e0dce8"
      emissive="#c8c0d8"
      emissiveIntensity={0.08}
      roughness={0.62}
      metalness={0.12}
    />
  );
}

function buildTrunkGeometry(height: number, radius: number, segments: number): BufferGeometry {
  const pts: Vector3[] = [
    new Vector3(0, 0, 0),
    new Vector3(0.04, height * 0.35, 0.02),
    new Vector3(-0.03, height * 0.62, -0.02),
    new Vector3(0.02, height * 0.9, 0.01),
    new Vector3(0, height, 0),
  ];
  const curve = new CatmullRomCurve3(pts);
  return new TubeGeometry(curve, segments, radius, 6, false);
}

function buildBranchGeometry(
  start: Vector3,
  dir: Vector3,
  length: number,
  radius: number,
): BufferGeometry {
  const end = start.clone().add(dir.clone().normalize().multiplyScalar(length));
  const mid = start.clone().lerp(end, 0.5).add(new Vector3(0.04, 0.08, -0.03));
  const curve = new CatmullRomCurve3([start, mid, end]);
  return new TubeGeometry(curve, 10, radius, 5, false);
}

function CanopyCluster({ cyclePhase }: { cyclePhase: number }) {
  const n = nightBlend(cyclePhase);
  const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
  const emissiveIntensity = surfaceFloraEmissiveIntensity(cyclePhase);
  const dayViolet = new Color("#5b2ca8");
  const dayBright = new Color("#7f47e1");
  const nightCrimson = new Color("#c91f1a");
  const foliageColor = dayViolet.clone().lerp(nightCrimson, n * 0.92);
  foliageColor.lerp(dayBright, (1 - n) * 0.35);

  const clusters = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const r = 0.22 + (i % 3) * 0.08;
        return {
          x: Math.cos(a) * r,
          y: 0.15 + (i % 4) * 0.12,
          z: Math.sin(a) * r,
          s: 0.22 + (i % 3) * 0.06,
        };
      }),
    [],
  );

  return (
    <group position={[0, 2.35, 0]}>
      {clusters.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={foliageColor}
            emissive={emissiveHex}
            emissiveIntensity={emissiveIntensity}
            roughness={0.78}
            flatShading
          />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => {
        const a = i * 1.2;
        return (
          <mesh
            key={`card-${i}`}
            position={[Math.cos(a) * 0.35, 0.35, Math.sin(a) * 0.35]}
            rotation={[0.45, a, 0.25]}
          >
            <planeGeometry args={[0.9, 0.55]} />
            <meshStandardMaterial
              color={foliageColor}
              emissive={emissiveHex}
              emissiveIntensity={emissiveIntensity * 0.85}
              transparent
              opacity={0.82}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function BranchingSilverTree({ scale = 1, yaw = 0, cyclePhase }: BranchingSilverTreeProps) {
  const trunkGeo = useMemo(() => buildTrunkGeometry(2.2, 0.11, 18), []);
  const roots = useMemo(() => {
    return [0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.2;
      const start = new Vector3(0, 0.05, 0);
      const dir = new Vector3(Math.cos(a) * 0.5, -0.12, Math.sin(a) * 0.5);
      return buildBranchGeometry(start, dir, 0.55, 0.07);
    });
  }, []);

  const limbs = useMemo(() => {
    const h = 1.45;
    return [
      { start: new Vector3(0, h, 0), dir: new Vector3(0.55, 0.38, 0.12), len: 0.72 },
      { start: new Vector3(0, h + 0.15, 0), dir: new Vector3(-0.48, 0.42, -0.18), len: 0.68 },
      { start: new Vector3(0, h + 0.35, 0), dir: new Vector3(0.12, 0.5, 0.45), len: 0.62 },
      { start: new Vector3(0, h + 0.52, 0), dir: new Vector3(-0.22, 0.46, -0.4), len: 0.58 },
    ].map((b) => buildBranchGeometry(b.start, b.dir, b.len, 0.055));
  }, []);

  return (
    <group scale={scale} rotation={[0, yaw, 0]}>
      <mesh geometry={trunkGeo}>{barkMaterial()}</mesh>
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo}>
          {barkMaterial()}
        </mesh>
      ))}
      {limbs.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo}>
          {barkMaterial()}
        </mesh>
      ))}
      <CanopyCluster cyclePhase={cyclePhase} />
    </group>
  );
}

type BranchingSilverForestProps = {
  cyclePhase: number;
  heroes: TreePlacement[];
  forest: TreePlacement[];
};

export function BranchingSilverForest({ cyclePhase, heroes, forest }: BranchingSilverForestProps) {
  return (
    <group>
      {heroes.map((t, i) => (
        <group key={`hero-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={(t.scale ?? 1.15) * 1.08}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
          />
        </group>
      ))}
      {forest.map((t, i) => (
        <group key={`forest-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={t.scale ?? 0.95}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
          />
        </group>
      ))}
    </group>
  );
}

export function buildHeroTreePlacements(
  terrainY: (x: number, z: number) => number,
): TreePlacement[] {
  return [
    { x: -4.8, y: terrainY(-4.8, -2.5), z: -2.5, scale: 1.22, yaw: 0.35 },
    { x: 5.2, y: terrainY(5.2, -1.8), z: -1.8, scale: 1.18, yaw: -0.42 },
  ];
}

export function buildForestTreePlacements(
  count: number,
  seed: number,
  terrainY: (x: number, z: number) => number,
): TreePlacement[] {
  const rnd = (() => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  })();
  const trees: TreePlacement[] = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd() * 2 - 1) * 75;
    const z = (rnd() * 2 - 1) * 75;
    if (Math.hypot(x, z) < 11) continue;
    trees.push({
      x,
      y: terrainY(x, z),
      z,
      scale: 0.82 + rnd() * 0.48,
      yaw: rnd() * Math.PI * 2,
    });
  }
  return trees;
}