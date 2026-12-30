import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  MeshBasicMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  SURFACE_CAMERA_CLEAR_RADIUS,
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { PaintedCanopyCluster } from "@/components/world/surface/PaintedCanopyCluster";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  branchDefinitionsForVariant,
  canopyClumpAnchorsForTree,
  type TreeBranchDef,
} from "@/lib/world/sarakt-tree-branches";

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

function buildBranchGeometry(def: TreeBranchDef): BufferGeometry {
  const end = def.start.clone().add(def.dir.clone().normalize().multiplyScalar(def.len));
  const mid = def.start.clone().lerp(end, 0.5).add(new Vector3(0.04, 0.08, -0.03));
  const curve = new CatmullRomCurve3([def.start, mid, end]);
  return new TubeGeometry(curve, 10, def.radius, 5, false);
}

function useBarkMaterial(cyclePhase: number): MeshBasicMaterial {
  const textures = useSaraktWorldTextures();
  const matRef = useRef<MeshBasicMaterial | null>(null);
  const mat = useMemo(() => {
    const m = new MeshBasicMaterial({ color: "#f4f0fa" });
    if (textures?.bark.albedo) m.map = textures.bark.albedo;
    matRef.current = m;
    return m;
  }, [textures]);

  useFrame(() => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    m.color.copy(new Color("#f4f0fa").lerp(new Color("#e8e3ee"), n * 0.28));
  });

  return mat;
}

export function BranchingSilverTree({
  scale = 1,
  yaw = 0,
  cyclePhase,
  variant,
}: BranchingSilverTreeProps) {
  const barkMat = useBarkMaterial(cyclePhase);
  const branchDefs = useMemo(() => branchDefinitionsForVariant(variant), [variant]);
  const canopyAnchors = useMemo(
    () => canopyClumpAnchorsForTree(branchDefs, variant, yaw + scale * 0.17),
    [branchDefs, variant, yaw, scale],
  );

  const trunkGeo = useMemo(
    () =>
      buildTrunkGeometry(
        variant === "hero" ? 3.6 : 2.8,
        variant === "hero" ? 0.19 : 0.14,
        18,
      ),
    [variant],
  );
  const roots = useMemo(() => {
    return [0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.2;
      const start = new Vector3(0, 0.05, 0);
      const dir = new Vector3(Math.cos(a) * 0.5, -0.12, Math.sin(a) * 0.5);
      return buildBranchGeometry({ start, dir, len: 0.72, radius: 0.09 });
    });
  }, []);

  const limbGeos = useMemo(() => branchDefs.map((def) => buildBranchGeometry(def)), [branchDefs]);

  const flareRadius = variant === "hero" ? 0.26 : 0.19;

  return (
    <group scale={scale} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.14, 0]} material={barkMat} castShadow>
        <cylinderGeometry args={[flareRadius, flareRadius * 0.55, 0.38, 10]} />
      </mesh>
      <mesh geometry={trunkGeo} material={barkMat} castShadow />
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo} material={barkMat} />
      ))}
      {limbGeos.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo} material={barkMat} castShadow />
      ))}
      <PaintedCanopyCluster cyclePhase={cyclePhase} anchors={canopyAnchors} />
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

/** 8–10 characterful heroes within ~40 m of spawn. */
export function buildHeroTreePlacements(
  terrainY: (x: number, z: number) => number,
): TreePlacement[] {
  const rnd = seededRandom(17);
  const target = 9;
  const trees: TreePlacement[] = [];
  let guard = 0;
  while (trees.length < target && guard < 120) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const r = 12 + rnd() * 26;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
    if (distXZFromSpawn(x, z) < SURFACE_CAMERA_CLEAR_RADIUS) continue;
    if (distXZFromSpawn(x, z) > 40) continue;
    const size = 1.08 + rnd() * 0.38;
    trees.push({
      x,
      z,
      y: terrainY(x, z),
      scale: size,
      yaw: rnd() * Math.PI * 2,
    });
  }
  return trees;
}

export function buildForestTreePlacements(
  count: number,
  seed: number,
  terrainY: (x: number, z: number) => number,
  minRadius: number,
  maxRadius: number,
): TreePlacement[] {
  const rnd = seededRandom(seed);
  const trees: TreePlacement[] = [];
  let guard = 0;
  while (trees.length < count && guard < count * 40) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const r = minRadius + rnd() * (maxRadius - minRadius);
    const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
    if (distXZFromSpawn(x, z) < SURFACE_CAMERA_CLEAR_RADIUS) continue;
    const dist = distXZFromSpawn(x, z);
    if (dist < minRadius - 0.5 || dist > maxRadius + 2) continue;
    trees.push({
      x,
      z,
      y: terrainY(x, z),
      scale: 0.78 + rnd() * 0.42,
      yaw: rnd() * Math.PI * 2,
    });
  }
  return trees;
}

/** Impostor lines along arcs at far range. */
export function buildFarForestImpostorLines(
  terrainY: (x: number, z: number) => number,
): TreePlacement[] {
  const lines: TreePlacement[] = [];
  const radii = [72, 88, 104, 118];
  for (const r of radii) {
    const count = Math.floor(r * 0.22);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + r * 0.01;
      const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
      const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
      lines.push({
        x,
        z,
        y: terrainY(x, z),
        scale: 0.92 + (i % 3) * 0.08,
        yaw: ang + Math.PI * 0.5,
      });
    }
  }
  return lines;
}