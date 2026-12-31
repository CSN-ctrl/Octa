import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { tickAmbientFromSurface } from "@/lib/world/ambient-audio-controller";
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

  useEffect(() => {
    if (!active || !audioEnabled) return;
    void import("@/lib/world/surface-ambient-audio").then(({ setSurfaceAudioMasterMuted }) => {
      setSurfaceAudioMasterMuted(false);
    });
    return () => {
      void import("@/lib/world/surface-ambient-audio").then(({ setSurfaceAudioMasterMuted }) => {
        setSurfaceAudioMasterMuted(true);
      });
    };
  }, [active, audioEnabled]);

  useFrame(() => {
    if (!active) return;
    const dx = pose.x - lastPos.current.x;
    const dz = pose.z - lastPos.current.z;
    movingRef.current = dx * dx + dz * dz > 1e-5;
    lastPos.current = { x: pose.x, z: pose.z };

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    void tickAmbientFromSurface({
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      moving: movingRef.current,
      cyclePhase,
      reducedAudio: Boolean(reduced),
      enabled: audioEnabled,
    });
  });

  return null;
}