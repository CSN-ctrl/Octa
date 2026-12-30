import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  MeshStandardMaterial,
  OctahedronGeometry,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSilverRockEnvironment } from "@/components/world/surface/SilverRockEnvironmentContext";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import { SURFACE_ROCK_RENDER_LAYER } from "@/components/world/surface/SurfaceMetallicRocks";
import { buildHorizonRidgelineStrip } from "@/lib/world/sarakt-horizon-ridgeline-geometry";

function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

type SurfaceLandmarksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

function createSilverOutcropMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: "#b8b6c0",
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 0.95,
    flatShading: true,
    emissive: new Color("#000000"),
    emissiveIntensity: 0,
    toneMapped: true,
  });
}

export function SurfaceLandmarks({ cyclePhase }: SurfaceLandmarksProps) {
  const silverEnv = useSilverRockEnvironment();
  const rockMatRef = useRef<MeshStandardMaterial | null>(null);

  const rockMat = useMemo(() => {
    const mat = createSilverOutcropMaterial();
    rockMatRef.current = mat;
    return mat;
  }, []);

  useEffect(() => {
    const mat = rockMatRef.current;
    if (!mat || !silverEnv) return;
    mat.envMap = silverEnv;
    mat.needsUpdate = true;
  }, [silverEnv]);

  useFrame(() => {
    const mat = rockMatRef.current;
    if (!mat) return;
    const n = nightBlend(cyclePhase);
    mat.color.set("#b8b6c0");
    mat.metalness = 0.82;
    mat.roughness = 0.34;
    mat.envMapIntensity = 0.96;
    mat.emissive.set("#000000");
    mat.emissiveIntensity = 0;
  });

  const n = nightBlend(cyclePhase);
  const crystalMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: new Color("#7a38c8").lerp(new Color("#a848b8"), n * 0.3),
        emissive: new Color("#d4c8f0").lerp(new Color("#e8e0ff"), 0.35 + n * 0.25),
        emissiveIntensity: 0.42 + n * 0.22,
        roughness: 0.18,
        metalness: 0.22,
        flatShading: true,
      }),
    [n],
  );

  const rockGeo = useMemo(() => new DodecahedronGeometry(2.2, 0), []);
  const rockGeoSm = useMemo(() => new DodecahedronGeometry(1.4, 0), []);
  const rockGeoXs = useMemo(() => new DodecahedronGeometry(0.9, 0), []);
  const shardGeo = useMemo(() => new ConeGeometry(0.22, 1.15, 5), []);
  const crystalCoreGeo = useMemo(() => new OctahedronGeometry(0.28, 0), []);
  const horizonRidgeGeo = useMemo(() => buildHorizonRidgelineStrip(240, 16), []);
  const ridgeMatRef = useRef<MeshStandardMaterial | null>(null);
  const ridgeMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#1b1a41",
      roughness: 1,
      metalness: 0,
      flatShading: false,
      fog: true,
    });
    ridgeMatRef.current = mat;
    return mat;
  }, []);

  useFrame(() => {
    const mat = ridgeMatRef.current;
    if (!mat) return;
    mat.color.set("#1b1a41").lerp(new Color("#2d2a52"), n * 0.42);
  });

  /** Focal landmark ~16 m down-path, ~4 m left of trail — inside default spawn view. */
  const focalAlong = 17;
  const focalX = DEFAULT_GROUNDED_POSE.x + pathWanderX(focalAlong) + 8.2;
  const focalZ = DEFAULT_GROUNDED_POSE.z - focalAlong;

  const shardTransforms = useMemo(
    () =>
      [
        { x: -0.42, y: 0.52, z: 0.15, ry: 0.35, sx: 1.1, sy: 1.35 },
        { x: 0.28, y: 0.68, z: -0.22, ry: -0.55, sx: 0.85, sy: 1.55 },
        { x: 0.55, y: 0.38, z: 0.38, ry: 1.1, sx: 0.72, sy: 1.2 },
        { x: -0.18, y: 0.82, z: -0.08, ry: 0.85, sx: 0.62, sy: 1.85 },
        { x: 0.05, y: 0.45, z: -0.45, ry: -0.2, sx: 0.95, sy: 1.05 },
      ] as const,
    [],
  );

  return (
    <group>
      <group
        position={[focalX, surfaceTerrainHeight(focalX, focalZ), focalZ]}
        rotation={[0, 0.28, 0]}
        scale={1.35}
      >
        <mesh
          geometry={rockGeo}
          material={rockMat}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
          scale={1.18}
          rotation={[0.08, 0.5, 0]}
        />
        <mesh
          geometry={rockGeoSm}
          material={rockMat}
          position={[1.75, 0.35, -0.95]}
          rotation={[0.35, 0.75, -0.12]}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
        />
        <mesh
          geometry={rockGeoXs}
          material={rockMat}
          position={[-1.25, 0.22, 1.05]}
          rotation={[-0.25, -0.55, 0.15]}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
        />
        <group position={[0.35, 0.95, 0.12]}>
          <mesh geometry={crystalCoreGeo} material={crystalMat} scale={1.15} castShadow />
          {shardTransforms.map((s, i) => (
            <mesh
              key={`shard-${i}`}
              geometry={shardGeo}
              material={crystalMat}
              position={[s.x, s.y, s.z]}
              rotation={[0.22 + i * 0.08, s.ry, (i % 2) * 0.15 - 0.08]}
              scale={[s.sx, s.sy, s.sx]}
              castShadow
            />
          ))}
        </group>
      </group>

      <mesh
        position={[0, surfaceTerrainHeight(0, -72) + 9.5, -72]}
        rotation={[0, 0, 0]}
        scale={[1, 2.15, 1]}
        geometry={horizonRidgeGeo}
        material={ridgeMat}
        renderOrder={-2}
      />
      <mesh
        position={[-38, surfaceTerrainHeight(-38, -76) + 8.8, -76]}
        rotation={[0, 0.22, 0]}
        scale={[0.78, 1.95, 0.92]}
        geometry={horizonRidgeGeo}
        material={ridgeMat}
        renderOrder={-2}
      />
      <mesh
        position={[44, surfaceTerrainHeight(44, -75) + 9, -75]}
        rotation={[0, -0.18, 0]}
        scale={[0.74, 2.05, 0.88]}
        geometry={horizonRidgeGeo}
        material={ridgeMat}
        renderOrder={-2}
      />
    </group>
  );
}