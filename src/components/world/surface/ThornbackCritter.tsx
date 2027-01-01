import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  AnimationAction,
  AnimationMixer,
  Group,
  LoopRepeat,
  Mesh,
  MeshLambertMaterial,
  Color,
  type Object3D,
} from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { saraktBiomeGlbPath, THORNBACK_GLB_SCALE } from "@/lib/world/sarakt-biome-asset-manifest";
import {
  tintThornbackDayPlum,
  tuneThornbackGlbMaterials,
} from "@/lib/world/sarakt-biome-glb-materials";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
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

const WALK_CYCLE_M = 0.22;

function legOffset(phase: number, index: number): [number, number, number] {
  const side = index < 2 ? -1 : 1;
  const front = index % 2 === 0 ? 1 : -1;
  const swing = Math.sin(phase + index * 1.4) * 0.14;
  return [side * 0.28, swing, front * 0.34];
}

function useThornbackWander(root: RefObject<Group | null>, spawn: ThornbackSpawn) {
  const state = useMemo(() => {
    const rnd = seededRandom(spawn.seed);
    return {
      heading: spawn.yaw,
      speed: 0.16 + rnd() * 0.12,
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
      state.moving = state.speed > 0.04;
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

  return { state, isShowcase };
}

function ThornbackCritterPlaceholder({ spawn }: ThornbackCritterProps) {
  const root = useRef<Group>(null);
  const legRefs = useRef<Mesh[]>([]);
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

  useThornbackWander(root, spawn);

  useFrame((_, dt) => {
    const phase = Date.now() * 0.001;
    legRefs.current.forEach((leg, i) => {
      if (!leg) return;
      const [lx, ly, lz] = legOffset(phase, i);
      leg.position.set(lx, 0.08 + ly, lz);
    });
    void dt;
  });

  return (
    <group
      ref={root}
      name={spawn.seed === 610301 ? "SaraktThornbackShowcase" : "SaraktThornback"}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z), spawn.z]}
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
    </group>
  );
}

function ThornbackCritterFromGlb({ url, spawn }: ThornbackCritterProps & { url: string }) {
  const root = useRef<Group>(null);
  const { scene, animations } = useGLTF(url);
  const model = useMemo(() => cloneSkinned(scene) as Object3D, [scene]);
  const mixer = useRef<AnimationMixer | null>(null);
  const idle = useRef<AnimationAction | null>(null);
  const walk = useRef<AnimationAction | null>(null);
  const materialBases = useRef<Map<number, { color: Color; emissive: Color }>>(new Map());

  const { state } = useThornbackWander(root, spawn);

  useEffect(() => {
    const m = new AnimationMixer(model);
    mixer.current = m;
    const idleClip = animations.find((c) => c.name === "Idle");
    const walkClip = animations.find((c) => c.name === "Walk");
    if (idleClip) {
      idle.current = m.clipAction(idleClip);
      idle.current.setLoop(LoopRepeat, Infinity);
    }
    if (walkClip) {
      walk.current = m.clipAction(walkClip);
      walk.current.setLoop(LoopRepeat, Infinity);
    }
    walk.current?.play();
    return () => {
      m.stopAllAction();
    };
  }, [model, animations]);

  useEffect(() => {
    model.traverse((obj) => {
      if (!(obj as Mesh).isMesh) return;
      const mesh = obj as Mesh;
      const mat = mesh.material;
      const one = Array.isArray(mat) ? mat[0] : mat;
      if (!one || !("color" in one)) return;
      materialBases.current.set(mesh.id, {
        color: (one as MeshLambertMaterial).color.clone(),
        emissive: (one as MeshLambertMaterial).emissive?.clone() ?? new Color(0, 0, 0),
      });
    });
  }, [model]);

  useFrame((_, dt) => {
    const m = mixer.current;
    if (m) {
      const wantWalk = state.moving;
      if (walk.current && idle.current) {
        const fade = 0.32;
        walk.current.setEffectiveTimeScale(Math.max(0.35, state.speed / WALK_CYCLE_M));
        if (wantWalk) {
          if (idle.current.isRunning() && idle.current.getEffectiveWeight() > 0.01) {
            walk.current.play();
            walk.current.crossFadeFrom(idle.current, fade, true);
          } else if (!walk.current.isRunning()) walk.current.play();
        } else if (walk.current.isRunning() && walk.current.getEffectiveWeight() > 0.01) {
          idle.current.play();
          idle.current.crossFadeFrom(walk.current, fade, true);
        } else if (!idle.current.isRunning()) idle.current.play();
      } else {
        walk.current?.play();
      }
      m.update(dt);
    }

    const n = nightBlend(readSurfaceFrameCyclePhase());
    model.traverse((obj) => {
      if (!(obj as Mesh).isMesh) return;
      const mesh = obj as Mesh;
      const mat = mesh.material;
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const raw of mats) {
        if (!raw || !("emissiveIntensity" in raw)) continue;
        const base = materialBases.current.get(mesh.id);
        if (base) {
          const std = raw as MeshLambertMaterial;
          std.color.copy(tintThornbackDayPlum(base.color, n));
          std.emissive.copy(base.emissive);
        }
      }
    });
    tuneThornbackGlbMaterials(model, n);
  });

  return (
    <group
      ref={root}
      name={spawn.seed === 610301 ? "SaraktThornbackShowcase" : "SaraktThornback"}
      position={[spawn.x, surfaceTerrainHeight(spawn.x, spawn.z), spawn.z]}
    >
      <group scale={THORNBACK_GLB_SCALE}>
        <primitive object={model} />
      </group>
    </group>
  );
}

export function ThornbackCritter(props: ThornbackCritterProps) {
  const glb = saraktBiomeGlbPath("thornback");
  if (glb) return <ThornbackCritterFromGlb url={glb} {...props} />;
  return <ThornbackCritterPlaceholder {...props} />;
}