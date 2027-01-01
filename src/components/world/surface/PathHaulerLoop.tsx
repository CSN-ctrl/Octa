import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, MeshLambertMaterial } from "three";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

/** Simple hauler + pack beast on the spawn path (High tier only). */
export function PathHaulerLoop() {
  const group = useRef<Group>(null);
  const along = useRef(6);
  const mat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#9a90b0",
        flatShading: true,
      }),
    [],
  );
  const beastMat = useMemo(
    () =>
      new MeshLambertMaterial({
        color: "#6e6880",
        flatShading: true,
      }),
    [],
  );

  useFrame((_, dt) => {
    along.current += dt * 1.1;
    if (along.current > 38) along.current = 4;
    const a = along.current;
    const wander = pathWanderX(a);
    const x = SURFACE_SPAWN_X + wander + 0.35;
    const z = SURFACE_SPAWN_Z - a;
    const y = surfaceTerrainHeight(x, z);
    const g = group.current;
    if (!g) return;
    const nextWander = pathWanderX(a + 0.4);
    const nx = SURFACE_SPAWN_X + nextWander + 0.35;
    const nz = SURFACE_SPAWN_Z - (a + 0.4);
    const yaw = Math.atan2(nx - x, nz - z);
    g.position.set(x, y, z);
    g.rotation.set(0, yaw, 0);
  });

  return (
    <group ref={group} name="SaraktPathHauler">
      <mesh material={mat} position={[0, 0.42, 0.15]} castShadow>
        <capsuleGeometry args={[0.08, 0.22, 4, 6]} />
      </mesh>
      <mesh material={beastMat} position={[0, 0.28, -0.35]} castShadow>
        <boxGeometry args={[0.22, 0.18, 0.38]} />
      </mesh>
      <mesh material={beastMat} position={[0.12, 0.32, -0.55]}>
        <boxGeometry args={[0.05, 0.12, 0.05]} />
      </mesh>
      <mesh material={beastMat} position={[-0.12, 0.32, -0.55]}>
        <boxGeometry args={[0.05, 0.12, 0.05]} />
      </mesh>
    </group>
  );
}