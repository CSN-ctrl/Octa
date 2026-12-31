import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Group, MeshStandardMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { seededRandom } from "@/lib/world/surface-seeded-random";

const VIOLET = "#8a5ed8";
const LILAC = "#b088e8";
const MAGENTA = "#c04890";
const CRIMSON = "#e62c1a";

type CapSpot = {
  x: number;
  z: number;
  yOff: number;
  scale: number;
  hue: number;
  stalk: boolean;
};

function buildBiolumeCaps(): CapSpot[] {
  const caps: CapSpot[] = [];
  const rnd = seededRandom(8801);
  for (let cluster = 0; cluster < 14; cluster++) {
    const along = 1.4 + cluster * 2.35;
    const wander = pathWanderX(along);
    const side = cluster % 2 === 0 ? 1.42 : -1.38;
    const cx = SURFACE_SPAWN_X + wander + side;
    const cz = SURFACE_SPAWN_Z - along;
    const count = 3 + Math.floor(rnd() * 5);
    for (let j = 0; j < count; j++) {
      const hueRoll = rnd();
      const hue = hueRoll < 0.05 ? 3 : hueRoll < 0.4 ? 0 : hueRoll < 0.75 ? 1 : 2;
      caps.push({
        x: cx + (rnd() - 0.5) * 0.55,
        z: cz + (rnd() - 0.5) * 0.45,
        yOff: 0.04 + rnd() * 0.08,
        scale: 0.1 + rnd() * 0.14,
        hue,
        stalk: rnd() > 0.35,
      });
    }
  }
  return caps;
}

type SurfacePathBiolumeProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

export function SurfacePathBiolume({ cyclePhase, graphicsTierId }: SurfacePathBiolumeProps) {
  const reducedMotion = usePrefersReducedMotion();
  const n = nightBlend(cyclePhase);
  const caps = useMemo(() => buildBiolumeCaps(), []);
  const groupRef = useRef<Group>(null);

  const materials = useMemo(
    () =>
      [VIOLET, LILAC, MAGENTA, CRIMSON].map((hex) => {
        const c = new Color(hex);
        return new MeshStandardMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0.42,
          roughness: 0.92,
          metalness: 0,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
      }),
    [],
  );

  useFrame((state) => {
    if (graphicsTierId === "low") return;
    const pulse = reducedMotion
      ? 0.5
      : 0.48 + Math.sin(state.clock.elapsedTime * 2.1) * 0.12;
    const intensity = n * pulse * 0.72;
    for (const mat of materials) {
      mat.emissiveIntensity = 0.1 + intensity * 0.88;
      mat.opacity = 0.22 + n * 0.55;
    }
  });

  if (graphicsTierId === "low" || n < 0.22) return null;

  return (
    <group ref={groupRef}>
      {caps.map((s, i) => {
        const baseY = surfaceTerrainHeight(s.x, s.z) + s.yOff;
        const mat = materials[s.hue]!;
        return (
          <group key={`biolume-cap-${i}`} position={[s.x, baseY, s.z]}>
            {s.stalk ? (
              <mesh position={[0, s.scale * 0.35, 0]} scale={[s.scale * 0.22, s.scale * 0.55, s.scale * 0.22]}>
                <cylinderGeometry args={[1, 1.15, 1, 5]} />
                <meshStandardMaterial
                  color="#2a1e38"
                  emissive="#3d2850"
                  emissiveIntensity={n * 0.15}
                  roughness={0.95}
                  transparent
                  opacity={0.85}
                />
              </mesh>
            ) : null}
            <mesh
              position={[0, s.scale * (s.stalk ? 0.72 : 0.38), 0]}
              scale={s.scale * 0.36}
              material={mat}
            >
              <sphereGeometry args={[1, 6, 5]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}