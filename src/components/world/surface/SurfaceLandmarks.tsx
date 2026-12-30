import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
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
        color: new Color("#8a46d8").lerp(new Color("#c04890"), n * 0.35),
        emissive: new Color("#6d2cdd").lerp(new Color("#e62c1a"), n * 0.55),
        emissiveIntensity: 0.12 + n * 0.28,
        roughness: 0.22,
        metalness: 0.15,
        flatShading: true,
      }),
    [n],
  );

  const rockGeo = useMemo(() => new DodecahedronGeometry(2.1, 0), []);
  const rockGeoSm = useMemo(() => new DodecahedronGeometry(1.35, 0), []);
  const rockGeoXs = useMemo(() => new DodecahedronGeometry(0.95, 0), []);
  const crystalGeo = useMemo(() => new OctahedronGeometry(0.55, 0), []);
  const ridgeGeo = useMemo(() => new ConeGeometry(1, 1, 4), []);

  /** Silver outcrop ahead of default spawn look (-Z path) — primary focal landmark. */
  const outcropX = DEFAULT_GROUNDED_POSE.x + 6.5;
  const outcropZ = DEFAULT_GROUNDED_POSE.z - 13.5;
  const crystalX = DEFAULT_GROUNDED_POSE.x - 8;
  const crystalZ = DEFAULT_GROUNDED_POSE.z - 6;
  const shrineX = DEFAULT_GROUNDED_POSE.x + 2.2;
  const shrineZ = DEFAULT_GROUNDED_POSE.z - 9.5;

  const shrineMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#4a3270",
        roughness: 0.88,
        metalness: 0.08,
        flatShading: true,
      }),
    [],
  );
  const shrineTrim = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#a8a4b8",
        roughness: 0.42,
        metalness: 0.72,
        flatShading: true,
      }),
    [],
  );
  const pillarGeo = useMemo(() => new BoxGeometry(0.35, 2.2, 0.35), []);
  const lintelGeo = useMemo(() => new BoxGeometry(1.65, 0.22, 0.32), []);

  return (
    <group>
      <group position={[outcropX, surfaceTerrainHeight(outcropX, outcropZ), outcropZ]}>
        <mesh
          geometry={rockGeo}
          material={rockMat}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
          scale={1.12}
        />
        <mesh
          geometry={rockGeoSm}
          material={rockMat}
          position={[1.6, 0.4, -0.8]}
          rotation={[0.3, 0.6, 0]}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
        />
        <mesh
          geometry={rockGeoXs}
          material={rockMat}
          position={[-1.1, 0.25, 1.2]}
          rotation={[-0.2, -0.4, 0.1]}
          castShadow
          layers={SURFACE_ROCK_RENDER_LAYER}
        />
      </group>

      <group position={[crystalX, surfaceTerrainHeight(crystalX, crystalZ), crystalZ]}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            geometry={crystalGeo}
            scale={0.9 + i * 0.22}
            material={crystalMat}
            position={[(i - 1) * 0.35, 0.35 + i * 0.22, (i - 1) * 0.2]}
            rotation={[0.4, i * 0.9, 0.2]}
            castShadow
          />
        ))}
      </group>

      <group position={[shrineX, surfaceTerrainHeight(shrineX, shrineZ), shrineZ]} rotation={[0, 0.55, 0]}>
        <mesh geometry={pillarGeo} material={shrineMat} position={[-0.55, 1.1, 0]} castShadow />
        <mesh geometry={pillarGeo} material={shrineMat} position={[0.55, 1.1, 0]} castShadow />
        <mesh geometry={lintelGeo} material={shrineTrim} position={[0, 2.28, 0]} castShadow />
        <mesh geometry={lintelGeo} material={shrineTrim} position={[0, 0.18, 0.28]} scale={[0.7, 0.55, 0.6]} />
      </group>

      {[
        { x: 0, z: -72, sx: 140, sy: 18, rz: 0 },
        { x: -62, z: -78, sx: 88, sy: 14, rz: 0.12 },
        { x: 58, z: -80, sx: 96, sy: 16, rz: -0.1 },
        { x: -28, z: -88, sx: 70, sy: 12, rz: -0.06 },
        { x: 34, z: -86, sx: 74, sy: 13, rz: 0.08 },
      ].map((ridge, idx) => (
        <mesh
          key={`ridge-${idx}`}
          position={[ridge.x, surfaceTerrainHeight(ridge.x, ridge.z) - 1, ridge.z]}
          rotation={[-0.08, ridge.rz, 0]}
          scale={[ridge.sx, ridge.sy, 8]}
          geometry={ridgeGeo}
        >
          <meshStandardMaterial
            color={new Color("#120a22").lerp(new Color("#06040c"), n * 0.5)}
            roughness={1}
            metalness={0}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}