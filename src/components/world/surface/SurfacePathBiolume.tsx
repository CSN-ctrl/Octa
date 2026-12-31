import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshStandardMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const MAGENTA = "#c04890";
const VIOLET = "#8a5ed8";
const CRIMSON = "#e62c1a";

type Spot = { x: number; z: number; hue: number; scale: number };

function biolumeSpots(): Spot[] {
  const spots: Spot[] = [];
  for (let i = 0; i < 22; i++) {
    const along = 1.2 + i * 2.05;
    const wander = pathWanderX(along);
    const side = i % 2 === 0 ? 1.55 : -1.55;
    spots.push({
      x: SURFACE_SPAWN_X + wander + side,
      z: SURFACE_SPAWN_Z - along,
      hue: i % 3,
      scale: 0.22 + (i % 4) * 0.05,
    });
  }
  return spots;
}

type SurfacePathBiolumeProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

export function SurfacePathBiolume({ cyclePhase, graphicsTierId }: SurfacePathBiolumeProps) {
  const reducedMotion = usePrefersReducedMotion();
  const n = nightBlend(cyclePhase);
  const spots = useMemo(() => biolumeSpots(), []);
  const meshRefs = useRef<Mesh[]>([]);

  const materials = useMemo(
    () =>
      [VIOLET, MAGENTA, CRIMSON].map((hex) => {
        const c = new Color(hex);
        return new MeshStandardMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0.85,
          roughness: 0.85,
          metalness: 0,
          transparent: true,
          opacity: 0.9,
        });
      }),
    [],
  );

  useFrame((state) => {
    if (graphicsTierId === "low") return;
    const pulse = reducedMotion
      ? 0.55
      : 0.45 + Math.sin(state.clock.elapsedTime * 1.8) * 0.22;
    const intensity = n * pulse * 1.35;
    for (const mat of materials) {
      mat.emissiveIntensity = intensity;
      mat.opacity = 0.15 + n * 0.75;
    }
    meshRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const bob =
        reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2 + i) * 0.04;
      mesh.position.y = surfaceTerrainHeight(spots[i]!.x, spots[i]!.z) + 0.12 + bob;
    });
  });

  if (graphicsTierId === "low" || n < 0.35) return null;

  return (
    <group>
      {spots.map((s, i) => (
        <mesh
          key={`biolume-${i}`}
          ref={(el) => {
            if (el) meshRefs.current[i] = el;
          }}
          position={[s.x, surfaceTerrainHeight(s.x, s.z) + 0.12, s.z]}
          scale={s.scale}
          material={materials[s.hue]!}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
        </mesh>
      ))}
    </group>
  );
}