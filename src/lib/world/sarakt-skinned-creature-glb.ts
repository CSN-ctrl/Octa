import { useEffect, useMemo, useRef } from "react";
import {
  AnimationAction,
  AnimationMixer,
  LoopRepeat,
  type AnimationClip,
  type Object3D,
} from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

export type WalkIdleClips = {
  mixer: AnimationMixer;
  idle: AnimationAction | null;
  walk: AnimationAction | null;
};

export function cloneSkinnedGlb(scene: Object3D): Object3D {
  return cloneSkinned(scene) as Object3D;
}

export function createWalkIdleMixer(
  model: Object3D,
  animations: AnimationClip[],
  crossfadeSec: number,
): WalkIdleClips {
  const mixer = new AnimationMixer(model);
  const idleClip = animations.find((c) => c.name === "Idle");
  const walkClip = animations.find((c) => c.name === "Walk");
  let idle: AnimationAction | null = null;
  let walk: AnimationAction | null = null;
  if (idleClip) {
    idle = mixer.clipAction(idleClip);
    idle.setLoop(LoopRepeat, Infinity);
  }
  if (walkClip) {
    walk = mixer.clipAction(walkClip);
    walk.setLoop(LoopRepeat, Infinity);
  }
  walk?.play();
  return { mixer, idle, walk };
}

export function updateWalkIdleMixer(
  clips: WalkIdleClips,
  dt: number,
  moving: boolean,
  walkTimeScale: number,
  crossfadeSec: number,
): void {
  const { mixer, idle, walk } = clips;
  if (walk) walk.setEffectiveTimeScale(walkTimeScale);
  if (walk && idle) {
    if (moving) {
      if (idle.isRunning() && idle.getEffectiveWeight() > 0.01) {
        walk.play();
        walk.crossFadeFrom(idle, crossfadeSec, true);
      } else if (!walk.isRunning()) walk.play();
    } else if (walk.isRunning() && walk.getEffectiveWeight() > 0.01) {
      idle.play();
      idle.crossFadeFrom(walk, crossfadeSec, true);
    } else if (!idle.isRunning()) idle.play();
  } else {
    walk?.play();
  }
  mixer.update(dt);
}

export function useWalkIdleClips(model: Object3D, animations: AnimationClip[], crossfadeSec: number) {
  const clipsRef = useRef<WalkIdleClips | null>(null);
  const crossfade = useMemo(() => crossfadeSec, [crossfadeSec]);

  useEffect(() => {
    const clips = createWalkIdleMixer(model, animations, crossfade);
    clipsRef.current = clips;
    return () => {
      clips.mixer.stopAllAction();
      clipsRef.current = null;
    };
  }, [model, animations, crossfade]);

  return clipsRef;
}