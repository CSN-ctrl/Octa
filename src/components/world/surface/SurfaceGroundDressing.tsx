import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { createSurfaceLeafSpriteTexture } from "@/lib/world/surface-leaf-sprite-texture";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z, distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceGroundDressingProps = {
  graphicsTierId: GraphicsTierId;
};

function countsForTier(tier: GraphicsTierId): { leaves: number; pebbles: number } {
  if (tier === "high") return { leaves: 280, pebbles: 128 };
  if (tier === "medium") return { leaves: 228, pebbles: 108 };
  return { leaves: 78, pebbles: 42 };
}

function scatterMatrices(
  count: number,
  seed: number,
  radiusMin: number,
  radiusMax: number,
): Matrix4[] {
  const rnd = seededRandom(seed);
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const tmp = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const out: Matrix4[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const r = radiusMin + rnd() * (radiusMax - radiusMin);
    const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
    if (distXZFromSpawn(x, z) < 2.2) continue;
    const along = -(z - SURFACE_SPAWN_Z);
    if (along > 2 && along < 42) {
      const wander = Math.sin(along * 0.19 + 0.4) * 1.65;
      if (Math.abs(x - SURFACE_SPAWN_X - wander) < 0.55) continue;
    }
    const y = surfaceTerrainHeight(x, z) + 0.014;
    const scale = 0.035 + rnd() * 0.055;
    quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
    pos.set(x, y, z);
    const lay = 0.75 + rnd() * 0.35;
    scl.set(scale * lay, scale * (0.18 + rnd() * 0.12), scale * lay);
    tmp.compose(pos, quat, scl);
    out.push(tmp.clone());
  }
  return out;
}

export function SurfaceGroundDressing({ graphicsTierId }: SurfaceGroundDressingProps) {
  const { leaves, pebbles } = countsForTier(graphicsTierId);
  const leafRef = useRef<InstancedMesh>(null);
  const pebbleRef = useRef<InstancedMesh>(null);
  const leafGeo = useMemo(() => new PlaneGeometry(1, 1), []);
  const pebbleGeo = useMemo(() => new PlaneGeometry(1, 0.72), []);

  const leafMat = useMemo(() => {
    const map = createSurfaceLeafSpriteTexture();
    return new MeshBasicMaterial({
      map,
      alphaMap: map,
      color: new Color("#6e42a8").lerp(new Color("#9a6cd4"), 0.42),
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: DoubleSide,
    });
  }, []);

  const pebbleMat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: "#9490a0",
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );

  const leafMatrices = useMemo(() => scatterMatrices(leaves, 712, 3, 36), [leaves]);
  const pebbleMatrices = useMemo(() => scatterMatrices(pebbles, 913, 4, 32), [pebbles]);

  useLayoutEffect(() => {
    const mesh = leafRef.current;
    if (!mesh) return;
    for (let i = 0; i < leafMatrices.length; i++) {
      mesh.setMatrixAt(i, leafMatrices[i]!);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [leafMatrices]);

  useLayoutEffect(() => {
    const mesh = pebbleRef.current;
    if (!mesh) return;
    for (let i = 0; i < pebbleMatrices.length; i++) {
      mesh.setMatrixAt(i, pebbleMatrices[i]!);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [pebbleMatrices]);

  if (leafMatrices.length === 0 && pebbleMatrices.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={leafRef}
        args={[leafGeo, leafMat, leafMatrices.length]}
        frustumCulled={false}
        renderOrder={1}
      />
      <instancedMesh
        ref={pebbleRef}
        args={[pebbleGeo, pebbleMat, pebbleMatrices.length]}
        frustumCulled={false}
        renderOrder={1}
      />
    </group>
  );
}