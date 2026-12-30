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
  const ridgeGeo = useMemo(() => new ConeGeometry(1.2, 2.6, 6), []);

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

      {[
        { x: -52, z: -62, sx: 22, sy: 34, rz: 0.18 },
        { x: 8, z: -68, sx: 28, sy: 42, rz: -0.06 },
        { x: 48, z: -64, sx: 24, sy: 38, rz: -0.22 },
        { x: -22, z: -74, sx: 18, sy: 30, rz: 0.12 },
        { x: 32, z: -76, sx: 20, sy: 32, rz: -0.14 },
        { x: -68, z: -70, sx: 16, sy: 26, rz: 0.28 },
        { x: 72, z: -72, sx: 17, sy: 28, rz: -0.3 },
      ].map((ridge, idx) => (
        <mesh
          key={`ridge-${idx}`}
          position={[ridge.x, surfaceTerrainHeight(ridge.x, ridge.z) - 0.5, ridge.z]}
          rotation={[0, ridge.rz, 0]}
          scale={[ridge.sx, ridge.sy, ridge.sx]}
          geometry={ridgeGeo}
        >
          <meshStandardMaterial
            color={new Color("#2a1a48").lerp(new Color("#120a22"), n * 0.55)}
            roughness={1}
            metalness={0}
            flatShading
            fog
          />
        </mesh>
      ))}
    </group>
  );
}