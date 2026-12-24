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
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import {
  foliageLeafClusterTexture,
  silverBarkTextures,
} from "@/lib/world/procedural/textures/surface-procedural-maps";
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
  canopyCards: number;
};

function useBarkMaterial() {
  return useMemo(() => {
    if (typeof document === "undefined") {
      return <meshStandardMaterial color="#ece8f4" roughness={0.55} metalness={0.08} />;
    }
    const { map, normalMap, roughnessMap } = silverBarkTextures();
    return (
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        roughnessMap={roughnessMap}
        color="#ece8f4"
        roughness={0.58}
        metalness={0.1}
      />
    );
  }, []);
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

function CanopyCluster({ cyclePhase, cardCount }: { cyclePhase: number; cardCount: number }) {
  const matRef = useRef<MeshStandardMaterial>(null);
  const n = nightBlend(cyclePhase);
  const foliageMap = useMemo(() => {
    if (typeof document === "undefined") return undefined;
    return foliageLeafClusterTexture();
  }, []);

  const foliageColor = useMemo(() => {
    const dayViolet = new Color("#5b2ca8");
    const dayBright = new Color("#7f47e1");
    const nightCrimson = new Color("#d9201a");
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
        scale: (0.42 + rnd(i + 6) * 0.38) * 1.82,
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
    if (foliageMap) {
      mat.map = foliageMap;
    }
    applyFoliageWindShader(mat);
    matRef.current = mat;
    return mat;
  }, [foliageColor, foliageMap]);

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat) return;
    mat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    mat.emissiveIntensity = surfaceFloraEmissiveIntensity(cyclePhase);
    const shader = mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader?.uniforms?.uTime) {
      shader.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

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
  const bark = useBarkMaterial();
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
      <mesh geometry={trunkGeo}>{bark}</mesh>
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo}>
          {bark}
        </mesh>
      ))}
      {limbs.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo}>
          {bark}
        </mesh>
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