import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { tickLoadedSurfaceAudio } from "@/lib/world/surface-audio-runtime";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import type { GroundedPose } from "@/lib/world/grounded-surface-camera";

type SurfaceAmbientAudioDriverProps = {
  active: boolean;
  audioEnabled: boolean;
  cyclePhase: number;
  pose: GroundedPose;
};

export function SurfaceAmbientAudioDriver({
  active,
  audioEnabled,
  cyclePhase,
  pose,
}: SurfaceAmbientAudioDriverProps) {
  const { camera } = useThree();
  const lastPos = useRef({ x: pose.x, z: pose.z });
  const movingRef = useRef(false);

  useFrame(() => {
    if (!active || !audioEnabled) return;
    const dx = pose.x - lastPos.current.x;
    const dz = pose.z - lastPos.current.z;
    movingRef.current = dx * dx + dz * dz > 1e-5;
    lastPos.current = { x: pose.x, z: pose.z };

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    tickLoadedSurfaceAudio({
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      moving: movingRef.current,
      cyclePhase: readSurfaceFrameCyclePhase(),
      reducedAudio: Boolean(reduced),
      enabled: true,
    });
  });

  return null;
}