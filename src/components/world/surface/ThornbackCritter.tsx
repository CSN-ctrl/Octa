import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Group, Mesh, MeshLambertMaterial } from "three";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import type { ThornbackSpawn } from "@/lib/world/sarakt-biome-asset-placement";

type ThornbackCritterProps = {
  spawn: ThornbackSpawn;
};

function legOffset(phase: number, index: number): [number, number, number] {
  const side = index < 2 ? -1 : 1;
  const front = index % 2 === 0 ? 1 : -1;
  const swing = Math.sin(phase + index * 1.4) * 0.06;
  return [side * 0.14, swing, front * 0.16];
}

export function ThornbackCritter({ spawn }: ThornbackCritterProps) {
  const root = useRef<Group>(null);
  const bodyMat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#7a7088",
        flatShading: true,
        emissive: new Color("#2a2838"),
        emissiveIntensity: 0.08,
      }),
    [],
  );
  const spineMat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#bbb3cc",
        flatShading: true,
        emissive: new Color("#3a3548"),
        emissiveIntensity: 0.1,
      }),
    [],
  );
  const legRefs = useRef<Mesh[]>([]);
  const state = useMemo(() => {
    const rnd = seededRandom(spawn.seed);
    return {
      heading: spawn.yaw,
      speed: 0.35 + rnd() * 0.25,
      x: spawn.x,
      z: spawn.z,
      phase: rnd() * Math.PI * 2,
      steer: rnd() * 0.4,
    };
  }, [spawn]);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    state.phase += dt * 5.5;
    state.heading += Math.sin(state.phase * 0.3) * state.steer * dt;
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;
    if (isOnSpawnPath(state.x, state.z, 1.2)) {
      state.heading += Math.PI * 0.5 * dt;
    }
    const dist = Math.hypot(state.x - SURFACE_SPAWN_X, state.z - SURFACE_SPAWN_Z);
    if (dist < 16 || dist > 46) state.heading += dt * 1.2;
    const y = surfaceTerrainHeight(state.x, state.z);
    g.position.set(state.x, y, state.z);
    g.rotation.set(0, state.heading, 0);
    const bob = Math.sin(state.phase) * 0.02;
    g.position.y += bob;
    legRefs.current.forEach((leg, i) => {
      if (!leg) return;
      const [lx, ly, lz] = legOffset(state.phase, i);
      leg.position.set(lx, 0.05 + ly, lz);
    });
  });

  const showcaseScale = spawn.seed === 610301 ? 1.85 : 1;

  return (
    <group
      ref={root}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z), spawn.z]}
      scale={showcaseScale}
    >
      <mesh material={bodyMat} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.22, 0.48]} />
      </mesh>
      <mesh position={[0, 0.16, 0]} material={spineMat} castShadow>
        <boxGeometry args={[0.2, 0.12, 0.42]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) legRefs.current[i] = el;
          }}
          material={bodyMat}
        >
          <boxGeometry args={[0.06, 0.1, 0.06]} />
        </mesh>
      ))}
      {[-0.12, -0.02, 0.08, 0.18].map((z, i) => (
        <mesh key={`spine-${i}`} position={[0, 0.28 + i * 0.04, z]} rotation={[0.35, 0, 0]} material={spineMat}>
          <coneGeometry args={[0.05, 0.14, 4]} />
        </mesh>
      ))}
    </group>
  );
}