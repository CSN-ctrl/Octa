import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { applyPaintedBarkShader } from "@/lib/world/sarakt-bark-material-shader";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import {
  SURFACE_CAMERA_CLEAR_RADIUS,
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";
import { filterTreesForDefaultSpawnView } from "@/lib/world/surface-spawn-view-cull";
import { PaintedCanopyCluster } from "@/components/world/surface/PaintedCanopyCluster";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  branchDefinitionsForVariant,
  canopyClumpAnchorsForTree,
  type TreeBranchDef,
} from "@/lib/world/sarakt-tree-branches";

export type TreeSizeVariant = "framing" | "hero" | "forest";

export type TreePlacement = {
  x: number;
  y: number;
  z: number;
  scale?: number;
  yaw?: number;
  sizeVariant?: TreeSizeVariant;
};

type BranchingSilverTreeProps = {
  scale?: number;
  yaw?: number;
  cyclePhase: number;
  sizeVariant: TreeSizeVariant;
  nightEmissiveScale?: number;
};

function buildTrunkGeometry(topY: number, radius: number, segments: number): BufferGeometry {
  const h = Math.max(0.85, topY);
  const pts: Vector3[] = [
    new Vector3(0, 0, 0),
    new Vector3(0.11, h * 0.28, -0.05),
    new Vector3(-0.09, h * 0.55, 0.07),
    new Vector3(0.06, h * 0.78, -0.04),
    new Vector3(-0.04, h * 0.92, 0.03),
    new Vector3(0, h, 0),
  ];
  const curve = new CatmullRomCurve3(pts);
  return new TubeGeometry(curve, segments, radius, 6, false);
}

function trunkCapY(branchDefs: TreeBranchDef[]): number {
  const maxStart = branchDefs.reduce((m, b) => Math.max(m, b.start.y), 0);
  return maxStart + 0.06;
}

function buildBranchGeometry(def: TreeBranchDef): BufferGeometry {
  const end = def.start.clone().add(def.dir.clone().normalize().multiplyScalar(def.len));
  const mid = def.start.clone().lerp(end, 0.5).add(new Vector3(0.04, 0.08, -0.03));
  const curve = new CatmullRomCurve3([def.start, mid, end]);
  return new TubeGeometry(curve, 10, def.radius, 6, false);
}

function trunkSpec(sizeVariant: TreeSizeVariant): { height: number; radius: number } {
  if (sizeVariant === "framing") return { height: 4.6, radius: 0.24 };
  if (sizeVariant === "hero") return { height: 3.6, radius: 0.2 };
  return { height: 2.65, radius: 0.14 };
}

function useBarkMaterial(cyclePhase: number): MeshStandardMaterial {
  const textures = useSaraktWorldTextures();
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = new MeshStandardMaterial({
      color: "#f8f6fc",
      roughness: 0.82,
      metalness: 0.02,
      flatShading: false,
      map: saraktShaderFallbackTexture(),
    });
    applyPaintedBarkShader(m);
    matRef.current = m;
    return m;
  }, []);

  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    const bark = textures?.bark.albedo ?? textures?.v3?.bark ?? null;
    if (bark) applyAlbedoMap(m, bark);
    const shader = m.userData.shader as { uniforms: { uPaintedAlbedo?: { value: unknown } } } | undefined;
    if (shader?.uniforms?.uPaintedAlbedo) {
      shader.uniforms.uPaintedAlbedo.value = bark ?? saraktShaderFallbackTexture();
    }
    if (bark) m.needsUpdate = true;
  }, [textures]);

  useFrame(() => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    m.color.copy(new Color("#f8f6fc").lerp(new Color("#f4f0fa"), n * 0.08));
  });

  return mat;
}

export function BranchingSilverTree({
  scale = 1,
  yaw = 0,
  cyclePhase,
  sizeVariant,
  nightEmissiveScale = 1,
}: BranchingSilverTreeProps) {
  const barkMat = useBarkMaterial(cyclePhase);
  const branchDefs = useMemo(
    () => branchDefinitionsForVariant(sizeVariant),
    [sizeVariant],
  );
  const canopyAnchors = useMemo(
    () => canopyClumpAnchorsForTree(branchDefs, sizeVariant, yaw + scale * 0.17),
    [branchDefs, sizeVariant, yaw, scale],
  );

  const { radius } = trunkSpec(sizeVariant);
  const trunkGeo = useMemo(
    () =>
      buildTrunkGeometry(
        trunkCapY(branchDefs),
        radius,
        sizeVariant === "framing" ? 22 : 18,
      ),
    [branchDefs, radius, sizeVariant],
  );
  const roots = useMemo(() => {
    const flare = sizeVariant === "framing" ? 1.35 : sizeVariant === "hero" ? 1.12 : 1;
    return [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.15;
      const start = new Vector3(0, 0.06, 0);
      const curl = 0.22 + (i % 3) * 0.06;
      const dir = new Vector3(
        Math.cos(a) * (0.48 + curl) * flare,
        -0.12 - (i % 2) * 0.04,
        Math.sin(a) * (0.48 + curl) * flare,
      );
      return buildBranchGeometry({
        start,
        dir,
        len: (0.78 + (i % 2) * 0.12) * flare,
        radius: sizeVariant === "framing" ? 0.11 : 0.085,
      });
    });
  }, [sizeVariant]);

  const limbGeos = useMemo(() => branchDefs.map((def) => buildBranchGeometry(def)), [branchDefs]);

  const flareRadius =
    sizeVariant === "framing" ? 0.3 : sizeVariant === "hero" ? 0.26 : 0.19;

  return (
    <group scale={scale} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.14, 0]} material={barkMat} castShadow>
        <cylinderGeometry args={[flareRadius, flareRadius * 0.48, 0.48, 12]} />
      </mesh>
      <mesh geometry={trunkGeo} material={barkMat} castShadow />
      {roots.map((geo, i) => (
        <mesh key={`root-${i}`} geometry={geo} material={barkMat} />
      ))}
      {limbGeos.map((geo, i) => (
        <mesh key={`limb-${i}`} geometry={geo} material={barkMat} castShadow />
      ))}
      <PaintedCanopyCluster
        cyclePhase={cyclePhase}
        anchors={canopyAnchors}
        nightEmissiveScale={nightEmissiveScale}
        sizeVariant={sizeVariant}
        treeSeed={yaw + scale * 0.17}
      />
    </group>
  );
}

type BranchingSilverForestProps = {
  cyclePhase: number;
  heroes: TreePlacement[];
  forest: TreePlacement[];
  nightEmissiveScale?: number;
};

export function BranchingSilverForest({
  cyclePhase,
  heroes,
  forest,
  nightEmissiveScale = 1,
}: BranchingSilverForestProps) {
  return (
    <group>
      {heroes.map((t, i) => (
        <group key={`hero-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={t.scale ?? 1.28}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            sizeVariant={t.sizeVariant ?? "hero"}
            nightEmissiveScale={nightEmissiveScale}
          />
        </group>
      ))}
      {forest.map((t, i) => (
        <group key={`forest-${i}`} position={[t.x, t.y, t.z]}>
          <BranchingSilverTree
            scale={(t.scale ?? 1.05) * 1.06}
            yaw={t.yaw ?? 0}
            cyclePhase={cyclePhase}
            sizeVariant={t.sizeVariant ?? "forest"}
            nightEmissiveScale={nightEmissiveScale}
          />
        </group>
      ))}
    </group>
  );
}

/** 3–5 framing giants + a few mid-ring heroes within ~40 m. */
export function buildHeroTreePlacements(
  terrainY: (x: number, z: number) => number,
): TreePlacement[] {
  const rnd = seededRandom(17);
  const framingSeeds: Omit<TreePlacement, "y">[] = [
    { x: SURFACE_SPAWN_X + 11.5, z: SURFACE_SPAWN_Z - 6.5, scale: 1.06, yaw: 2.65, sizeVariant: "framing" },
    { x: SURFACE_SPAWN_X - 5.5, z: SURFACE_SPAWN_Z - 15.5, scale: 0.98, yaw: 1.15, sizeVariant: "framing" },
    { x: SURFACE_SPAWN_X + 10, z: SURFACE_SPAWN_Z - 16, scale: 1.1, yaw: 2.35, sizeVariant: "framing" },
    { x: SURFACE_SPAWN_X + 0.5, z: SURFACE_SPAWN_Z - 18, scale: 1.02, yaw: Math.PI, sizeVariant: "framing" },
  ];
  const framing: TreePlacement[] = framingSeeds.map((t) => {
    const x = t.x + (rnd() - 0.5) * 1.2;
    const z = t.z + (rnd() - 0.5) * 1.2;
    return { ...t, x, z, y: terrainY(x, z) };
  });

  const mid: TreePlacement[] = [];
  let guard = 0;
  while (mid.length < 4 && guard < 80) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const r = 26 + rnd() * 12;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
    if (distXZFromSpawn(x, z) < SURFACE_CAMERA_CLEAR_RADIUS) continue;
    if (distXZFromSpawn(x, z) > 40) continue;
    mid.push({
      x,
      z,
      y: terrainY(x, z),
      scale: 1.05 + rnd() * 0.28,
      yaw: rnd() * Math.PI * 2,
      sizeVariant: "hero",
    });
  }
  return filterTreesForDefaultSpawnView([...framing, ...mid]);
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
      sizeVariant: "forest",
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
        sizeVariant: "forest",
      });
    }
  }
  return lines;
}