import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  MeshLambertMaterial,
  OctahedronGeometry,
  TetrahedronGeometry,
} from "three";
import { createSaraktCrystalFacetMaterial } from "@/lib/world/sarakt-crystal-facet-material";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import { SURFACE_ROCK_RENDER_LAYER } from "@/components/world/surface/SurfaceMetallicRocks";
import {
  createSaraktSilverRockMaterial,
  tuneSaraktSilverRockMaterial,
} from "@/lib/world/sarakt-silver-rock-material";

function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

type SurfaceLandmarksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

export function SurfaceLandmarks({ cyclePhase }: SurfaceLandmarksProps) {
  const rockMatRef = useRef<MeshLambertMaterial | null>(null);

  const rockMat = useMemo(() => {
    const mat = createSaraktSilverRockMaterial();
    rockMatRef.current = mat;
    return mat;
  }, []);

  useFrame(() => {
    const mat = rockMatRef.current;
    if (!mat) return;
    tuneSaraktSilverRockMaterial(mat);
  });

  const crystalMatRef = useRef<ReturnType<typeof createSaraktCrystalFacetMaterial> | null>(null);
  const crystalShardMatRef = useRef<ReturnType<typeof createSaraktCrystalFacetMaterial> | null>(null);
  const crystalMat = useMemo(() => {
    const mat = createSaraktCrystalFacetMaterial();
    crystalMatRef.current = mat;
    return mat;
  }, []);
  const crystalShardMat = useMemo(() => {
    const mat = createSaraktCrystalFacetMaterial();
    mat.color.set("#e4dff4");
    mat.emissive.set("#b8a8e8");
    crystalShardMatRef.current = mat;
    return mat;
  }, []);

  useFrame(() => {
    const n = nightBlend(readSurfaceFrameCyclePhase());
    for (const mat of [crystalMatRef.current, crystalShardMatRef.current]) {
      if (!mat) continue;
      mat.emissiveIntensity = 0.2 + n * 0.36;
      mat.color.set("#e8e4f4").lerp(new Color("#ece4ff"), n * 0.28);
      mat.emissive.set("#b8a8d8").lerp(new Color("#e8dcff"), n * 0.35);
    }
  });

  const rockGeo = useMemo(() => new DodecahedronGeometry(2.2, 0), []);
  const rockGeoSm = useMemo(() => new DodecahedronGeometry(1.4, 0), []);
  const rockGeoXs = useMemo(() => new DodecahedronGeometry(0.9, 0), []);
  const shardGeo = useMemo(() => new ConeGeometry(0.22, 1.15, 5), []);
  const crystalCoreGeo = useMemo(() => new OctahedronGeometry(0.28, 0), []);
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

  const baseShardGeo = useMemo(() => new TetrahedronGeometry(0.18, 0), []);
  const baseShardTransforms = useMemo(
    () =>
      [
        { x: -1.05, y: 0.12, z: 0.55, ry: 0.4, s: 0.95 },
        { x: 0.82, y: 0.1, z: 0.72, ry: -0.6, s: 1.1 },
        { x: -0.35, y: 0.08, z: -0.95, ry: 1.2, s: 0.85 },
        { x: 1.15, y: 0.11, z: -0.42, ry: 0.15, s: 1.05 },
        { x: -0.72, y: 0.09, z: 1.18, ry: 2.1, s: 0.78 },
        { x: 0.22, y: 0.07, z: 1.25, ry: -1.4, s: 0.92 },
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
        {baseShardTransforms.map((s, i) => (
          <mesh
            key={`base-shard-${i}`}
            geometry={baseShardGeo}
            material={crystalShardMat}
            position={[s.x, s.y, s.z]}
            rotation={[0.35 + i * 0.06, s.ry, (i % 2) * 0.2 - 0.12]}
            scale={s.s * 0.88}
          />
        ))}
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

    </group>
  );
}