import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, Group, Mesh, MeshLambertMaterial, type Object3D } from "three";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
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
  const swing = Math.sin(phase + index * 1.4) * 0.14;
  return [side * 0.28, swing, front * 0.34];
}

function useThornbackWalk(root: RefObject<Group | null>, spawn: ThornbackSpawn, legRefs: RefObject<Mesh[]>) {
  const state = useMemo(() => {
    const rnd = seededRandom(spawn.seed);
    return {
      heading: spawn.yaw,
      speed: 0.42 + rnd() * 0.22,
      x: spawn.x,
      z: spawn.z,
      phase: rnd() * Math.PI * 2,
      steer: rnd() * 0.35,
    };
  }, [spawn]);

  const isShowcase = spawn.seed === 610301;

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    state.phase += dt * 5.5;
    state.heading += Math.sin(state.phase * 0.3) * state.steer * dt;
    if (!isShowcase) {
      state.x += Math.sin(state.heading) * state.speed * dt;
      state.z += Math.cos(state.heading) * state.speed * dt;
    } else {
      state.x = spawn.x;
      state.z = spawn.z;
      state.heading = spawn.yaw;
    }
    if (isOnSpawnPath(state.x, state.z, 1.2)) {
      state.heading += Math.PI * 0.5 * dt;
    }
    const dist = Math.hypot(state.x - SURFACE_SPAWN_X, state.z - SURFACE_SPAWN_Z);
    if (dist < 16 || dist > 46) state.heading += dt * 1.2;
    const y = surfaceTerrainHeight(state.x, state.z) + 0.14;
    g.position.set(state.x, y, state.z);
    g.rotation.set(0, state.heading, 0);
    const bob = Math.sin(state.phase) * 0.03;
    g.position.y += bob;
    legRefs.current.forEach((leg, i) => {
      if (!leg) return;
      const [lx, ly, lz] = legOffset(state.phase, i);
      leg.position.set(lx, 0.08 + ly, lz);
    });
  });
}

/** ~1.2 m body-length critter with silver-lavender dorsal spines (placeholder until GLB). */
function ThornbackCritterPlaceholder({ spawn }: ThornbackCritterProps) {
  const root = useRef<Group>(null);
  const bodyMat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#7d788c",
        flatShading: true,
        emissive: new Color("#3a3848"),
        emissiveIntensity: 0.1,
      }),
    [],
  );
  const spineMat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#c5bcd8",
        flatShading: true,
        emissive: new Color("#8a82a8"),
        emissiveIntensity: 0.12,
      }),
    [],
  );
  const legRefs = useRef<Mesh[]>([]);
  useThornbackWalk(root, spawn, legRefs);

  return (
    <group
      ref={root}
      name={spawn.seed === 610301 ? "SaraktThornbackShowcase" : "SaraktThornback"}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z) + 0.14, spawn.z]}
    >
      <mesh material={bodyMat} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.3, 1.2]} />
      </mesh>
      <mesh position={[0, 0.26, 0]} material={spineMat} castShadow>
        <boxGeometry args={[0.26, 0.16, 0.95]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) legRefs.current[i] = el;
          }}
          material={bodyMat}
        >
          <boxGeometry args={[0.1, 0.16, 0.1]} />
        </mesh>
      ))}
      {[-0.34, -0.12, 0.12, 0.34].map((z, i) => (
        <mesh key={`spine-${i}`} position={[0, 0.48 + i * 0.05, z]} rotation={[0.35, 0, 0]} material={spineMat}>
          <coneGeometry args={[0.08, 0.22, 5]} />
        </mesh>
      ))}
    </group>
  );
}

function ThornbackCritterFromGlb({ url, spawn }: ThornbackCritterProps & { url: string }) {
  const root = useRef<Group>(null);
  const legRefs = useRef<Mesh[]>([]);
  const { scene } = useGLTF(url);
  const model = useMemo(() => scene.clone(true) as Object3D, [scene]);
  useThornbackWalk(root, spawn, legRefs);

  return (
    <group
      ref={root}
      name={spawn.seed === 610301 ? "SaraktThornbackShowcase" : "SaraktThornback"}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z) + 0.14, spawn.z]}
    >
      <primitive object={model} />
    </group>
  );
}

/** Set `SARAKT_BIOME_GLB_PATHS.thornback` + `VITE_SARAKT_SURFACE_THORNBACK=true` when the GLB is ready. */
export function ThornbackCritter(props: ThornbackCritterProps) {
  const glb = saraktBiomeGlbPath("thornback");
  if (glb) return <ThornbackCritterFromGlb url={glb} {...props} />;
  return <ThornbackCritterPlaceholder {...props} />;
}