import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from "react";
import { Color, Group, Mesh, MeshLambertMaterial, type Object3D } from "three";
import {
  saraktBiomeGlbPath,
  THORNBACK_V2_GLB_SCALE,
  THORNBACK_V2_WALK_CROSSFADE_SEC,
  THORNBACK_V2_WALK_SPEED_MPS,
} from "@/lib/world/sarakt-biome-asset-manifest";
import { useBiomeLod1Visible } from "@/lib/world/sarakt-biome-lod";
import {
  tintThornbackDayPlum,
  tuneThornbackGlbMaterials,
} from "@/lib/world/sarakt-biome-glb-materials";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
import {
  cloneSkinnedGlb,
  createWalkIdleMixer,
  updateWalkIdleMixer,
  type WalkIdleClips,
} from "@/lib/world/sarakt-skinned-creature-glb";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import type { ThornbackSpawn } from "@/lib/world/sarakt-biome-asset-placement";

type ThornbackCritterProps = {
  spawn: ThornbackSpawn;
};

function useThornbackWander(root: RefObject<Group | null>, spawn: ThornbackSpawn) {
  const state = useMemo(() => {
    const rnd = seededRandom(spawn.seed);
    return {
      heading: spawn.yaw,
      speed: THORNBACK_V2_WALK_SPEED_MPS,
      x: spawn.x,
      z: spawn.z,
      phase: rnd() * Math.PI * 2,
      steer: rnd() * 0.28,
      moving: true,
    };
  }, [spawn]);

  const isShowcase = spawn.seed === 610301;

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    state.phase += dt * 4.5;
    state.heading += Math.sin(state.phase * 0.28) * state.steer * dt;
    if (!isShowcase) {
      state.x += Math.sin(state.heading) * state.speed * dt;
      state.z += Math.cos(state.heading) * state.speed * dt;
      state.moving = true;
    } else {
      state.x = spawn.x;
      state.z = spawn.z;
      state.heading = spawn.yaw;
      state.moving = true;
    }
    if (isOnSpawnPath(state.x, state.z, 1.2)) {
      state.heading += Math.PI * 0.5 * dt;
    }
    const dist = Math.hypot(state.x - SURFACE_SPAWN_X, state.z - SURFACE_SPAWN_Z);
    if (dist < 16 || dist > 44) state.heading += dt * 0.9;
    const y = surfaceTerrainHeight(state.x, state.z);
    g.position.set(state.x, y, state.z);
    g.rotation.set(0, state.heading, 0);
    g.position.y += Math.sin(state.phase) * 0.025;
  });

  return state;
}

function captureMaterialBases(model: Object3D, bases: Map<number, { color: Color; emissive: Color }>) {
  model.traverse((obj) => {
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    const one = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!one || !("color" in one) || bases.has(mesh.id)) return;
    bases.set(mesh.id, {
      color: (one as MeshLambertMaterial).color.clone(),
      emissive: (one as MeshLambertMaterial).emissive?.clone() ?? new Color(0, 0, 0),
    });
  });
}

function applyThornbackMaterials(model: Object3D, n: number, bases: Map<number, { color: Color; emissive: Color }>) {
  model.traverse((obj) => {
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    const raw = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!raw || !("emissiveIntensity" in raw)) return;
    const base = bases.get(mesh.id);
    if (base) {
      const std = raw as MeshLambertMaterial;
      std.color.copy(tintThornbackDayPlum(base.color, n));
      std.emissive.copy(base.emissive);
    }
  });
  tuneThornbackGlbMaterials(model, n);
}

function SkinnedLodBranch({
  url,
  show,
  clipsRef,
  materialBases,
  moving,
  walkTimeScale,
}: {
  url: string;
  show: boolean;
  clipsRef: MutableRefObject<WalkIdleClips | null>;
  materialBases: Map<number, { color: Color; emissive: Color }>;
  moving: boolean;
  walkTimeScale: number;
}) {
  const { scene, animations } = useGLTF(url);
  const model = useMemo(() => cloneSkinnedGlb(scene), [scene]);

  useEffect(() => {
    captureMaterialBases(model, materialBases);
    const clips = createWalkIdleMixer(model, animations, THORNBACK_V2_WALK_CROSSFADE_SEC);
    clipsRef.current = clips;
    return () => {
      clips.mixer.stopAllAction();
    };
  }, [model, animations, materialBases, clipsRef]);

  useFrame((_, dt) => {
    if (!show) return;
    const clips = clipsRef.current;
    if (clips) {
      updateWalkIdleMixer(clips, dt, moving, walkTimeScale, THORNBACK_V2_WALK_CROSSFADE_SEC);
    }
    applyThornbackMaterials(model, nightBlend(readSurfaceFrameCyclePhase()), materialBases);
  });

  if (!show) return null;
  return (
    <group scale={THORNBACK_V2_GLB_SCALE}>
      <primitive object={model} />
    </group>
  );
}

function ThornbackCritterFromGlb({
  hiUrl,
  lod1Url,
  spawn,
}: ThornbackCritterProps & { hiUrl: string; lod1Url: string }) {
  const root = useRef<Group>(null);
  const hiClips = useRef<WalkIdleClips | null>(null);
  const loClips = useRef<WalkIdleClips | null>(null);
  const materialBases = useRef(new Map<number, { color: Color; emissive: Color }>()).current;
  const lod1 = useBiomeLod1Visible(root);
  const state = useThornbackWander(root, spawn);
  const walkTimeScale = Math.max(0.35, state.speed / THORNBACK_V2_WALK_SPEED_MPS);

  return (
    <group
      ref={root}
      name={spawn.seed === 610301 ? "SaraktThornbackShowcase" : "SaraktThornbackV2"}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z), spawn.z]}
    >
      <SkinnedLodBranch
        url={hiUrl}
        show={!lod1}
        clipsRef={hiClips}
        materialBases={materialBases}
        moving={state.moving}
        walkTimeScale={walkTimeScale}
      />
      <SkinnedLodBranch
        url={lod1Url}
        show={lod1}
        clipsRef={loClips}
        materialBases={materialBases}
        moving={state.moving}
        walkTimeScale={walkTimeScale}
      />
    </group>
  );
}

export function ThornbackCritter(props: ThornbackCritterProps) {
  const hiUrl = saraktBiomeGlbPath("thornbackV2");
  const lod1Url = saraktBiomeGlbPath("thornbackV2Lod1");
  if (!hiUrl || !lod1Url) return null;
  return <ThornbackCritterFromGlb hiUrl={hiUrl} lod1Url={lod1Url} {...props} />;
}