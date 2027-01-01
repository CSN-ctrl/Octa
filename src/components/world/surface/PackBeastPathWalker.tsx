import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { Group } from "three";
import {
  PACK_BEAST_PATH_ALONG_MAX,
  PACK_BEAST_PATH_ALONG_MIN,
  PACK_BEAST_PATH_END_IDLE_SEC,
  PACK_BEAST_WALK_SPEED_MPS,
  saraktBiomeGlbPath,
  THORNBACK_V2_WALK_CROSSFADE_SEC,
} from "@/lib/world/sarakt-biome-asset-manifest";
import { useBiomeLod1Visible } from "@/lib/world/sarakt-biome-lod";
import { tuneBiomeGlbEmissiveMaterials } from "@/lib/world/sarakt-biome-glb-materials";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
import {
  cloneSkinnedGlb,
  createWalkIdleMixer,
  updateWalkIdleMixer,
  type WalkIdleClips,
} from "@/lib/world/sarakt-skinned-creature-glb";
import { pathWanderX } from "@/lib/world/surface-path-utils";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";

type PackBeastPathWalkerProps = {
  graphicsTierId: GraphicsTierId;
};

const PATH_LATERAL = 0.32;

function packBeastWorldFromAlong(along: number): { x: number; z: number; yaw: number } {
  const wander = pathWanderX(along);
  const x = SURFACE_SPAWN_X + wander + PATH_LATERAL;
  const z = SURFACE_SPAWN_Z - along;
  const nextWander = pathWanderX(along + 0.35);
  const nx = SURFACE_SPAWN_X + nextWander + PATH_LATERAL;
  const nz = SURFACE_SPAWN_Z - (along + 0.35);
  const yaw = Math.atan2(nx - x, nz - z);
  return { x, z, yaw };
}

function PackBeastLodBranch({
  url,
  show,
  clipsRef,
  movingRef,
}: {
  url: string;
  show: boolean;
  clipsRef: MutableRefObject<WalkIdleClips | null>;
  movingRef: MutableRefObject<boolean>;
}) {
  const { scene, animations } = useGLTF(url);
  const model = useMemo(() => cloneSkinnedGlb(scene), [scene]);

  useEffect(() => {
    const clips = createWalkIdleMixer(model, animations, THORNBACK_V2_WALK_CROSSFADE_SEC);
    clipsRef.current = clips;
    return () => {
      clips.mixer.stopAllAction();
    };
  }, [model, animations, clipsRef]);

  useFrame((_, dt) => {
    if (!show) return;
    const clips = clipsRef.current;
    if (clips) {
      updateWalkIdleMixer(
        clips,
        dt,
        movingRef.current,
        1,
        THORNBACK_V2_WALK_CROSSFADE_SEC,
      );
    }
    tuneBiomeGlbEmissiveMaterials(model, nightBlend(readSurfaceFrameCyclePhase()));
  });

  if (!show) return null;
  return <primitive object={model} />;
}

function PackBeastPathWalkerInner({ hiUrl, lod1Url }: { hiUrl: string; lod1Url: string }) {
  const root = useRef<Group>(null);
  const hiClips = useRef<WalkIdleClips | null>(null);
  const loClips = useRef<WalkIdleClips | null>(null);
  const along = useRef(PACK_BEAST_PATH_ALONG_MIN + 4);
  const dir = useRef(1);
  const idleUntil = useRef(0);
  const moving = useRef(true);
  const lod1 = useBiomeLod1Visible(root);

  useFrame((state, dt) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (t < idleUntil.current) {
      moving.current = false;
    } else {
      moving.current = true;
      along.current += dir.current * PACK_BEAST_WALK_SPEED_MPS * dt;
      if (along.current >= PACK_BEAST_PATH_ALONG_MAX) {
        along.current = PACK_BEAST_PATH_ALONG_MAX;
        dir.current = -1;
        idleUntil.current = t + PACK_BEAST_PATH_END_IDLE_SEC;
        moving.current = false;
      } else if (along.current <= PACK_BEAST_PATH_ALONG_MIN) {
        along.current = PACK_BEAST_PATH_ALONG_MIN;
        dir.current = 1;
        idleUntil.current = t + PACK_BEAST_PATH_END_IDLE_SEC;
        moving.current = false;
      }
    }
    const pose = packBeastWorldFromAlong(along.current);
    const y = surfaceTerrainHeight(pose.x, pose.z);
    g.position.set(pose.x, y, pose.z);
    g.rotation.set(0, pose.yaw, 0);
  });

  return (
    <group ref={root} name="SaraktPackBeast">
      <PackBeastLodBranch url={hiUrl} show={!lod1} clipsRef={hiClips} movingRef={moving} />
      <PackBeastLodBranch url={lod1Url} show={lod1} clipsRef={loClips} movingRef={moving} />
    </group>
  );
}

export function PackBeastPathWalker({ graphicsTierId }: PackBeastPathWalkerProps) {
  const hiUrl = saraktBiomeGlbPath("packBeast");
  const lod1Url = saraktBiomeGlbPath("packBeastLod1");
  if (graphicsTierId === "low" || !hiUrl || !lod1Url) return null;
  return <PackBeastPathWalkerInner hiUrl={hiUrl} lod1Url={lod1Url} />;
}