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
  canopyCards: number;
};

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

function useBarkMaterial(cyclePhase: number): MeshStandardMaterial {
  const textures = useSaraktWorldTextures();
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: "#f4f0fa",
      roughness: 0.58,
      metalness: 0.1,
    });
    if (textures) {
      m.map = textures.bark.albedo;
      m.normalMap = textures.bark.normal;
      m.roughnessMap = textures.bark.roughness;
    }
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

function CanopyCluster({ cyclePhase, cardCount }: { cyclePhase: number; cardCount: number }) {
  const matRef = useRef<MeshStandardMaterial>(null);
  const textures = useSaraktWorldTextures();
  const n = nightBlend(cyclePhase);

  const foliageColor = useMemo(() => {
    const dayViolet = new Color("#5e2cb2");
    const dayBright = new Color("#7f47e1");
    const nightCrimson = new Color("#e0241c");
    const nightBright = new Color("#ff382b");
    const c = dayViolet.clone().lerp(nightCrimson, n * 0.92);
    c.lerp(dayBright, (1 - n) * 0.35);
    if (n > 0.4) c.lerp(nightBright, n * 0.45);
    return c;
  }, [n]);

  const cards = useMemo(() => {
    const out: { pos: Vector3; rot: [number, number, number]; scale: number }[] = [];
    const rnd = (i: number) => {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < cardCount; i++) {
      const a = rnd(i) * Math.PI * 2;
      const r = 0.12 + rnd(i + 1) * 0.55;
      const y = 0.05 + rnd(i + 2) * 0.75;
      out.push({
        pos: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
        rot: [0.35 + rnd(i + 3) * 0.55, a + rnd(i + 4) * 0.8, 0.15 + rnd(i + 5) * 0.45],
        scale: Math.min(1.35, (0.42 + rnd(i + 6) * 0.38) * 1.45),
      });
    }
    return out;
  }, [cardCount]);

  const foliageMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: foliageColor,
      transparent: true,
      alphaTest: 0.42,
      side: DoubleSide,
      depthWrite: false,
      roughness: 0.72,
    });
    if (textures) {
      mat.map = textures.leaf.albedo;
      mat.normalMap = textures.leaf.normal;
    }
    applyFoliageWindShader(mat);
    matRef.current = mat;
    return mat;
  }, [foliageColor, textures]);

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat) return;
    const n = nightBlend(cyclePhase);
    mat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    mat.emissiveIntensity = Math.min(
      0.55,
      surfaceFloraEmissiveIntensity(cyclePhase) * (0.4 + n * 0.35),
    );
    const shader = mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader?.uniforms?.uTime) {
      shader.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  if (!textures) return null;

  return (
    <group position={[0, 2.35, 0]}>
      {cards.map((c, i) => (
        <mesh key={i} position={c.pos} rotation={c.rot} scale={c.scale} material={foliageMat}>
          <planeGeometry args={[1.72, 1.22]} />
        </mesh>
      ))}
    </group>
  );
}

export function BranchingSilverTree({
  scale = 1,
  yaw = 0,
  cyclePhase,
  canopyCards,
}: BranchingSilverTreeProps) {
  const barkMat = useBarkMaterial(cyclePhase);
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
      <mesh geometry={trunkGeo} material={barkMat} />
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo} material={barkMat} />
      ))}
      {limbs.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo} material={barkMat} />
      ))}
      <CanopyCluster cyclePhase={cyclePhase} cardCount={canopyCards} />
    </group>
  );
}

type BranchingSilverForestProps = {
  cyclePhase: number;
  heroes: TreePlacement[];
  forest: TreePlacement[];
};

const HERO_CANOPY = 26;
const FOREST_CANOPY = 15;

export function BranchingSilverForest({ cyclePhase, heroes, forest }: BranchingSilverForestProps) {
  return (
    <group>
      {heroes.map((t, i) => (
        <group key={`hero-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={(t.scale ?? 1.15) * 1.08}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            canopyCards={HERO_CANOPY}
          />
        </group>
      ))}
      {forest.map((t, i) => (
        <group key={`forest-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={t.scale ?? 0.95}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            canopyCards={FOREST_CANOPY}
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
    { x: -11.5, y: terrainY(-11.5, 4), z: 4, scale: 1.18, yaw: 0.35 },
    { x: 13.2, y: terrainY(13.2, 2.5), z: 2.5, scale: 1.14, yaw: -0.42 },
    { x: -6.5, y: terrainY(-6.5, 14), z: 14, scale: 1.1, yaw: 1.05 },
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