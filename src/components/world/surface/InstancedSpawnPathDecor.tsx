import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  DodecahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type InstancedSpawnPathDecorProps = {
  graphicsTierId: GraphicsTierId;
};

function decorCounts(tier: GraphicsTierId): { pebbles: number; slabs: number } {
  if (tier === "high") return { pebbles: 92, slabs: 16 };
  if (tier === "medium") return { pebbles: 64, slabs: 12 };
  return { pebbles: 22, slabs: 5 };
}

function scatterAlongPath(
  count: number,
  seed: number,
  kind: "pebble" | "slab",
): Matrix4[] {
  const rnd = seededRandom(seed);
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const tmp = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const out: Matrix4[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 50) {
    guard += 1;
    const along = 0.8 + rnd() * 40;
    const wander = pathWanderX(along);
    const across =
      kind === "slab"
        ? (rnd() - 0.5) * 0.55
        : (rnd() - 0.5) * 1.05;
    const x = SURFACE_SPAWN_X + wander + across;
    const z = SURFACE_SPAWN_Z - along;
    const y = surfaceTerrainHeight(x, z) + (kind === "slab" ? 0.03 : 0.045);
    const yaw = rnd() * Math.PI * 2;
    quat.setFromAxisAngle(up, yaw);
    pos.set(x, y, z);
    if (kind === "pebble") {
      const s = 0.055 + rnd() * 0.11;
      scl.set(s * (0.85 + rnd() * 0.3), s * (0.7 + rnd() * 0.35), s * (0.9 + rnd() * 0.25));
    } else {
      const lx = 0.22 + rnd() * 0.28;
      const lz = 0.18 + rnd() * 0.22;
      scl.set(lx, 0.035 + rnd() * 0.02, lz);
    }
    tmp.compose(pos, quat, scl);
    out.push(tmp.clone());
  }
  return out;
}

export function InstancedSpawnPathDecor({ graphicsTierId }: InstancedSpawnPathDecorProps) {
  const { pebbles, slabs } = decorCounts(graphicsTierId);
  const pebbleRef = useRef<InstancedMesh>(null);
  const slabRef = useRef<InstancedMesh>(null);

  const pebbleGeo = useMemo(() => new DodecahedronGeometry(1, 0), []);
  const slabGeo = useMemo(() => new BoxGeometry(1, 1, 1), []);

  const pebbleMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#7a7388",
        roughness: 0.82,
        metalness: 0.08,
        flatShading: true,
      }),
    [],
  );

  const slabMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#8a8298",
        roughness: 0.78,
        metalness: 0.06,
        flatShading: true,
      }),
    [],
  );

  const pebbleMatrices = useMemo(
    () => scatterAlongPath(pebbles, 3107, "pebble"),
    [pebbles],
  );
  const slabMatrices = useMemo(
    () => scatterAlongPath(slabs, 3109, "slab"),
    [slabs],
  );

  useEffect(() => {
    const mesh = pebbleRef.current;
    if (!mesh) return;
    pebbleMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = pebbleMatrices.length;
    mesh.computeBoundingSphere();
  }, [pebbleMatrices]);

  useEffect(() => {
    const mesh = slabRef.current;
    if (!mesh) return;
    slabMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = slabMatrices.length;
    mesh.computeBoundingSphere();
  }, [slabMatrices]);

  if (pebbles === 0 && slabs === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={pebbleRef}
        args={[pebbleGeo, pebbleMat, Math.max(pebbles, 1)]}
        frustumCulled
        castShadow
        receiveShadow
      />
      {slabs > 0 ? (
        <instancedMesh
          ref={slabRef}
          args={[slabGeo, slabMat, Math.max(slabs, 1)]}
          frustumCulled
          castShadow
          receiveShadow
        />
      ) : null}
    </group>
  );
}