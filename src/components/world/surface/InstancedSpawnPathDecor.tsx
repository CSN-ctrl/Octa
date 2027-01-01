import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
} from "@/lib/world/surface-spawn-anchor";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { buildJitteredPebbleGeometry } from "@/lib/world/surface-jittered-pebble-geometry";
import {
  createSaraktPathStoneMaterial,
  tintPathStoneInstanceColor,
} from "@/lib/world/sarakt-path-stone-material";

type InstancedSpawnPathDecorProps = {
  graphicsTierId: GraphicsTierId;
};

function decorCounts(tier: GraphicsTierId): { pebbles: number; slabs: number } {
  if (tier === "high") return { pebbles: 78, slabs: 8 };
  if (tier === "medium") return { pebbles: 54, slabs: 6 };
  return { pebbles: 18, slabs: 3 };
}

type StonePlacement = { matrix: Matrix4; color: Color };

function scatterAlongPath(
  pebbleCount: number,
  slabCount: number,
  seed: number,
): { pebbles: StonePlacement[]; slabs: StonePlacement[] } {
  const rnd = seededRandom(seed);
  const pebbles: StonePlacement[] = [];
  const slabs: StonePlacement[] = [];
  const edgePebbles = Math.floor(pebbleCount * 0.7);
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const tmp = new Matrix4();
  const up = new Vector3(0, 1, 0);

  const placePebble = (along: number, acrossAbs: number, edgeBand: boolean) => {
    const wander = pathWanderX(along);
    const side = rnd() > 0.5 ? 1 : -1;
    const across = side * acrossAbs * (edgeBand ? 1 : 0.55 + rnd() * 0.35);
    const x = SURFACE_SPAWN_X + wander + across;
    const z = SURFACE_SPAWN_Z - along;
    const radius = 0.012 + rnd() * 0.022;
    const proud = 0.008 + rnd() * 0.022;
    const y = surfaceTerrainHeight(x, z) + proud - radius * 0.35;
    quat.setFromEuler(
      new Euler((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25),
    );
    pos.set(x, y, z);
    const flatten = 0.42 + rnd() * 0.22;
    scl.set(radius * (0.9 + rnd() * 0.25), radius * flatten, radius * (0.85 + rnd() * 0.3));
    tmp.compose(pos, quat, scl);
    pebbles.push({ matrix: tmp.clone(), color: tintPathStoneInstanceColor(rnd()) });
  };

  let guard = 0;
  while (pebbles.length < edgePebbles && guard < pebbleCount * 40) {
    guard += 1;
    placePebble(0.6 + rnd() * 42, 0.82 + rnd() * 0.62, true);
  }
  guard = 0;
  while (pebbles.length < pebbleCount && guard < pebbleCount * 40) {
    guard += 1;
    placePebble(0.6 + rnd() * 40, 0.12 + rnd() * 0.42, false);
  }

  guard = 0;
  while (slabs.length < slabCount && guard < slabCount * 50) {
    guard += 1;
    const along = 1.2 + rnd() * 38;
    const wander = pathWanderX(along);
    const across = (rnd() - 0.5) * 0.42;
    const x = SURFACE_SPAWN_X + wander + across;
    const z = SURFACE_SPAWN_Z - along;
    const lx = 0.1 + rnd() * 0.14;
    const lz = 0.08 + rnd() * 0.12;
    const thick = 0.008 + rnd() * 0.006;
    const y = surfaceTerrainHeight(x, z) + thick * 0.35;
    quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
    pos.set(x, y, z);
    scl.set(lx, thick, lz);
    tmp.compose(pos, quat, scl);
    slabs.push({ matrix: tmp.clone(), color: tintPathStoneInstanceColor(rnd()) });
  }

  return { pebbles, slabs };
}

function applyInstanceColors(mesh: InstancedMesh, placements: StonePlacement[]) {
  const colors = new Float32Array(placements.length * 3);
  placements.forEach((p, i) => {
    colors[i * 3] = p.color.r;
    colors[i * 3 + 1] = p.color.g;
    colors[i * 3 + 2] = p.color.b;
  });
  mesh.instanceColor = new InstancedBufferAttribute(colors, 3);
  mesh.instanceColor.needsUpdate = true;
}

export function InstancedSpawnPathDecor({ graphicsTierId }: InstancedSpawnPathDecorProps) {
  const textures = useSaraktWorldTextures();
  const { pebbles, slabs } = decorCounts(graphicsTierId);
  const pebbleRef = useRef<InstancedMesh>(null);
  const slabRef = useRef<InstancedMesh>(null);

  const pebbleGeo = useMemo(
    () => buildJitteredPebbleGeometry(1, 14, 12, 0.1, 17),
    [],
  );
  const slabGeo = useMemo(() => buildJitteredPebbleGeometry(1, 10, 8, 0.06, 23), []);

  const stoneMat = useMemo(() => {
    const pathMap = textures?.v3?.path ?? textures?.path ?? null;
    const mat = createSaraktPathStoneMaterial(pathMap ?? null);
    mat.vertexColors = true;
    return mat;
  }, [textures]);

  const placement = useMemo(
    () => scatterAlongPath(pebbles, slabs, 3107 + pebbles * 3),
    [pebbles, slabs],
  );

  useLayoutEffect(() => {
    const mesh = pebbleRef.current;
    if (!mesh || placement.pebbles.length === 0) return;
    placement.pebbles.forEach((p, i) => mesh.setMatrixAt(i, p.matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = placement.pebbles.length;
    applyInstanceColors(mesh, placement.pebbles);
    mesh.computeBoundingSphere();
  }, [placement.pebbles]);

  useLayoutEffect(() => {
    const mesh = slabRef.current;
    if (!mesh || placement.slabs.length === 0) return;
    placement.slabs.forEach((p, i) => mesh.setMatrixAt(i, p.matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = placement.slabs.length;
    applyInstanceColors(mesh, placement.slabs);
    mesh.computeBoundingSphere();
  }, [placement.slabs]);

  if (!textures || (pebbles === 0 && slabs === 0)) return null;

  return (
    <group>
      <instancedMesh
        ref={pebbleRef}
        args={[pebbleGeo, stoneMat, 0]}
        name="SaraktSpawnPathPebbles"
        userData={{ saraktInstanceKind: "spawn-path-pebbles" }}
        frustumCulled
        receiveShadow
      />
      {slabs > 0 ? (
        <instancedMesh
          ref={slabRef}
          args={[slabGeo, stoneMat, 0]}
          name="SaraktSpawnPathSlabs"
          userData={{ saraktInstanceKind: "spawn-path-slabs" }}
          frustumCulled
          receiveShadow
        />
      ) : null}
    </group>
  );
}