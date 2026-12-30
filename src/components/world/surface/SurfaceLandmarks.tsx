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
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";

type SurfaceLandmarksProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

function createSilverOutcropMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: "#d4d0dc",
    roughness: 0.35,
    metalness: 0.8,
    envMapIntensity: 1.7,
    flatShading: true,
    emissive: new Color("#000000"),
    emissiveIntensity: 0,
  });
}

export function SurfaceLandmarks({ cyclePhase }: SurfaceLandmarksProps) {
  const textures = useSaraktWorldTextures();
  const rockMatRef = useRef<MeshStandardMaterial | null>(null);

  const rockMat = useMemo(() => {
    const mat = createSilverOutcropMaterial();
    rockMatRef.current = mat;
    return mat;
  }, []);

  useEffect(() => {
    const rockTex = textures?.rock.albedo ?? textures?.v3?.rock ?? null;
    applyAlbedoMap(rockMat, rockTex);
  }, [rockMat, textures]);

  const n = nightBlend(cyclePhase);
  useFrame(() => {
    const mat = rockMatRef.current;
    if (!mat) return;
    const night = nightBlend(cyclePhase);
    mat.color.copy(new Color("#c9c6d4").lerp(new Color("#e8e3ee"), night * 0.1));
    if (night < 0.38) {
      mat.emissive.set("#000000");
      mat.emissiveIntensity = 0;
    } else {
      mat.emissive.set("#5a2038");
      mat.emissiveIntensity = (night - 0.38) * 0.11;
    }
  });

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
  const skirtGeo = useMemo(() => new ConeGeometry(0.45, 0.35, 5), []);
  const ridgeGeo = useMemo(() => new ConeGeometry(1, 1, 4), []);

  const skirtMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#2a1c38",
      roughness: 0.94,
      metalness: 0.02,
      flatShading: true,
    });
    return mat;
  }, []);

  useEffect(() => {
    applyAlbedoMap(skirtMat, textures?.v3?.rock);
  }, [skirtMat, textures]);

  const outcropX = DEFAULT_GROUNDED_POSE.x + 9;
  const outcropZ = DEFAULT_GROUNDED_POSE.z + 6;
  const crystalX = DEFAULT_GROUNDED_POSE.x - 7;
  const crystalZ = DEFAULT_GROUNDED_POSE.z + 5;
  const padX = DEFAULT_GROUNDED_POSE.x;
  const padZ = DEFAULT_GROUNDED_POSE.z - 0.8;

  return (
    <group>
      <group position={[outcropX, surfaceTerrainHeight(outcropX, outcropZ), outcropZ]}>
        <mesh geometry={rockGeo} material={rockMat} castShadow />
        <mesh
          geometry={rockGeoSm}
          material={rockMat}
          position={[1.6, 0.4, -0.8]}
          rotation={[0.3, 0.6, 0]}
          castShadow
        />
        <mesh
          geometry={rockGeoXs}
          material={rockMat}
          position={[-1.1, 0.25, 1.2]}
          rotation={[-0.2, -0.4, 0.1]}
          castShadow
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

      <mesh
        position={[padX, surfaceTerrainHeight(padX, padZ) + 0.02, padZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[2.2, 24]} />
        <meshStandardMaterial color="#1a1228" roughness={0.92} metalness={0.04} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = (i / 6) * Math.PI * 2;
        const rx = padX + Math.cos(ang) * 2.35;
        const rz = padZ + Math.sin(ang) * 2.35;
        return (
          <mesh
            key={`skirt-${i}`}
            geometry={skirtGeo}
            scale={1 + (i % 2) * 0.24}
            material={skirtMat}
            position={[rx, surfaceTerrainHeight(rx, rz) + 0.12, rz]}
            rotation={[0, ang, 0]}
          />
        );
      })}

      <mesh
        position={[0, surfaceTerrainHeight(0, -72) - 1, -72]}
        rotation={[-0.08, 0, 0]}
        scale={[140, 18, 8]}
        geometry={ridgeGeo}
      >
        <meshStandardMaterial
          color={new Color("#120a22").lerp(new Color("#06040c"), n * 0.5)}
          roughness={1}
          metalness={0}
          flatShading
        />
      </mesh>
    </group>
  );
}