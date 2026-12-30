import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  SURFACE_CAMERA_CLEAR_RADIUS,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";

export type TreePlacement = {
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
  variant: "hero" | "forest";
};

function buildTrunkGeometry(height: number, radius: number, segments: number): BufferGeometry {
  const pts: Vector3[] = [
    new Vector3(0, 0, 0),
    new Vector3(0.11, height * 0.28, -0.05),
    new Vector3(-0.09, height * 0.55, 0.07),
    new Vector3(0.06, height * 0.78, -0.04),
    new Vector3(-0.04, height * 0.92, 0.03),
    new Vector3(0, height, 0),
  ];
  const curve = new CatmullRomCurve3(pts);
  return new TubeGeometry(curve, segments, radius, 5, false);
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

function useBarkMaterial(cyclePhase: number): MeshStandardMaterial {
  const textures = useSaraktWorldTextures();
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: "#f4f0fa",
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    });
    if (textures?.bark.albedo) m.map = textures.bark.albedo;
    matRef.current = m;
    return m;
  }, [textures]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    const n = nightBlend(cyclePhase);
    mat.color.copy(new Color("#f4f0fa").lerp(new Color("#e8e3ee"), n * 0.32));
    mat.emissive.set("#d0a2ea");
    mat.emissiveIntensity = n * 0.05;
  });

  return mat;
}

function CanopyCluster({
  cyclePhase,
  variant,
}: {
  cyclePhase: number;
  variant: "hero" | "forest";
}) {
  const matRef = useRef<MeshStandardMaterial>(null);
  const textures = useSaraktWorldTextures();
  const n = nightBlend(cyclePhase);

  const foliageColor = useMemo(() => {
    const day = new Color("#6d2cdd");
    const nightCrimson = new Color("#e62c1a");
    return day.clone().lerp(nightCrimson, n * 0.82);
  }, [n]);

  const clumps = useMemo(
    () =>
      variant === "hero"
        ? [
            { pos: [0, 0.15, 0] as const, s: 2.35 },
            { pos: [0.55, 0.05, -0.35] as const, s: 1.65 },
            { pos: [-0.45, -0.05, 0.42] as const, s: 1.45 },
          ]
        : [
            { pos: [0, 0.1, 0] as const, s: 1.55 },
            { pos: [0.35, 0, -0.22] as const, s: 1.05 },
          ],
    [variant],
  );

  const fringeCards = useMemo(() => {
    const count = variant === "hero" ? 10 : 6;
    const out: { pos: Vector3; rot: [number, number, number]; scale: number }[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = variant === "hero" ? 1.55 + (i % 2) * 0.25 : 1.05;
      out.push({
        pos: new Vector3(Math.cos(a) * r, 0.35 + (i % 3) * 0.12, Math.sin(a) * r),
        rot: [0.25, a + 0.4, 0.1],
        scale: 0.55 + (i % 2) * 0.12,
      });
    }
    return out;
  }, [variant]);

  const foliageMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: foliageColor,
      transparent: true,
      alphaTest: 0.35,
      side: DoubleSide,
      depthWrite: false,
      roughness: 0.88,
      metalness: 0,
      flatShading: true,
    });
    if (textures?.leaf.albedo) mat.map = textures.leaf.albedo;
    applyFoliageWindShader(mat);
    matRef.current = mat;
    return mat;
  }, [foliageColor, textures]);

  const clumpMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: foliageColor,
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
    });
    if (textures?.leaf.albedo) mat.map = textures.leaf.albedo;
    return mat;
  }, [foliageColor, textures]);

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat) return;
    const nb = nightBlend(cyclePhase);
    mat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    mat.emissiveIntensity = Math.min(0.38, surfaceFloraEmissiveIntensity(cyclePhase) * (0.25 + nb * 0.22));
    const shader = mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (!textures) return null;

  return (
    <group position={[0, 2.55, 0]}>
      {clumps.map((c, i) => (
        <mesh key={`clump-${i}`} position={c.pos} scale={c.s} material={clumpMat}>
          <icosahedronGeometry args={[0.72, 0]} />
        </mesh>
      ))}
      {fringeCards.map((c, i) => (
        <mesh key={`fringe-${i}`} position={c.pos} rotation={c.rot} scale={c.scale} material={foliageMat}>
          <planeGeometry args={[1.1, 0.85]} />
        </mesh>
      ))}
    </group>
  );
}

export function BranchingSilverTree({
  scale = 1,
  yaw = 0,
  cyclePhase,
  variant,
}: BranchingSilverTreeProps) {
  const barkMat = useBarkMaterial(cyclePhase);
  const trunkGeo = useMemo(
    () => buildTrunkGeometry(variant === "hero" ? 3.4 : 2.6, variant === "hero" ? 0.16 : 0.12, 16),
    [variant],
  );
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
      <mesh geometry={trunkGeo} material={barkMat} />
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo} material={barkMat} />
      ))}
      {limbs.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo} material={barkMat} />
      ))}
      <CanopyCluster cyclePhase={cyclePhase} variant={variant} />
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
            scale={(t.scale ?? 1.28) * 1.22}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            variant="hero"
          />
        </group>
      ))}
      {forest.map((t, i) => (
        <group key={`forest-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={(t.scale ?? 1.05) * 1.08}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            variant="forest"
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
    { x: -14, y: terrainY(-14, 10), z: 10, scale: 1.35, yaw: 0.35 },
    { x: 16, y: terrainY(16, 6), z: 6, scale: 1.28, yaw: -0.42 },
    { x: -8, y: terrainY(-8, -16), z: -16, scale: 1.22, yaw: 1.05 },
    { x: 22, y: terrainY(22, -12), z: -12, scale: 1.18, yaw: -0.9 },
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
    if (distXZFromSpawn(x, z) < SURFACE_CAMERA_CLEAR_RADIUS) continue;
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