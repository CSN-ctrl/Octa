import { useEffect, useRef, useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import {
  DEFAULT_GROUNDED_POSE,
  applyGroundedMove,
  clampGroundedPitch,
  groundedLookDelta,
  syncGroundedHeight,
  type GroundedPose,
  type MoveInput,
} from "@/lib/world/grounded-surface-camera";

export function useGroundedSurfaceControls(enabled: boolean) {
  const [pose, setPose] = useState<GroundedPose>(DEFAULT_GROUNDED_POSE);
  const poseRef = useRef(pose);
  poseRef.current = pose;
  const keysRef = useRef(new Set<string>());
  const moveRef = useRef<MoveInput>({ forward: 0, strafe: 0 });
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) return;
    const keys = keysRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const applyQaPoseFromUrl = () => {
      if (typeof window === "undefined") return;
      const raw = new URLSearchParams(window.location.search).get("saraktQaPose");
      if (!raw) return;
      const parts = raw.split(",").map((s) => Number(s.trim()));
      if (parts.length < 4 || parts.some((n) => Number.isNaN(n))) return;
      const [x, z, yaw, pitch] = parts as [number, number, number, number];
      const next = syncGroundedHeight({
        x,
        z,
        y: DEFAULT_GROUNDED_POSE.y,
        yaw,
        pitch: clampGroundedPitch(pitch),
      });
      poseRef.current = next;
      setPose(next);
    };
    applyQaPoseFromUrl();
    const reset = () => {
      const raw = new URLSearchParams(window.location.search).get("saraktQaPose");
      if (raw) {
        applyQaPoseFromUrl();
        return;
      }
      poseRef.current = DEFAULT_GROUNDED_POSE;
      setPose(DEFAULT_GROUNDED_POSE);
    };
    const onSetPose = (ev: Event) => {
      const detail = (ev as CustomEvent<Partial<GroundedPose>>).detail;
      if (!detail) return;
      const x = detail.x ?? DEFAULT_GROUNDED_POSE.x;
      const z = detail.z ?? DEFAULT_GROUNDED_POSE.z;
      const yaw = detail.yaw ?? DEFAULT_GROUNDED_POSE.yaw;
      const pitch = detail.pitch ?? DEFAULT_GROUNDED_POSE.pitch;
      const next = syncGroundedHeight({
        x,
        z,
        y: detail.y ?? DEFAULT_GROUNDED_POSE.y,
        yaw,
        pitch: clampGroundedPitch(pitch),
      });
      poseRef.current = next;
      setPose(next);
    };
    window.addEventListener("sarakt-surface-reset-camera", reset);
    window.addEventListener("sarakt-surface-set-pose", onSetPose);
    return () => {
      window.removeEventListener("sarakt-surface-reset-camera", reset);
      window.removeEventListener("sarakt-surface-set-pose", onSetPose);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let forward = 0;
      let strafe = 0;
      const keys = keysRef.current;
      if (keys.has("w") || keys.has("arrowup")) forward += 1;
      if (keys.has("s") || keys.has("arrowdown")) forward -= 1;
      if (keys.has("d") || keys.has("arrowright")) strafe += 1;
      if (keys.has("a") || keys.has("arrowleft")) strafe -= 1;
      moveRef.current = { forward, strafe };
      if (forward !== 0 || strafe !== 0) {
        setPose((p) => applyGroundedMove(p, { forward, strafe }, dt));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled) return;
    dragging.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled || !dragging.current) return;
    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    setPose((p) => groundedLookDelta(p, -dx * 0.004, -dy * 0.003));
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  const setMobileInput = (input: MoveInput) => {
    setPose((p) => applyGroundedMove(p, input, 1 / 30));
  };

  return {
    pose,
    poseRef,
    setPose,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
    },
    setMobileInput,
  };
}