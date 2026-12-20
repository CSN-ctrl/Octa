import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  FRAME_BUDGET_MIN_SAMPLES,
  FRAME_BUDGET_WINDOW_MS,
  rollingAverageFrameMs,
  shouldTriggerAutoDowngrade,
} from "@/lib/planet-hud/frame-budget";

type FrameBudgetMonitorProps = {
  /** False when the user manually picked a tier (auto-downgrade disabled). */
  autoDowngradeEnabled: boolean;
  userHasInteracted: boolean;
  onSuggestDowngrade: () => void;
};

/**
 * If the rolling 2s average frame time exceeds 20ms after warm-up, trigger a one-step tier downgrade.
 */
export function FrameBudgetMonitor({
  autoDowngradeEnabled,
  userHasInteracted,
  onSuggestDowngrade,
}: FrameBudgetMonitorProps) {
  const samplesRef = useRef<{ t: number; dt: number }[]>([]);
  const firedRef = useRef(false);
  const mountAtRef = useRef(typeof performance !== "undefined" ? performance.now() : 0);

  useFrame((_, delta) => {
    if (!autoDowngradeEnabled || firedRef.current) return;
    const now = performance.now();
    const dtMs = delta * 1000;
    const samples = samplesRef.current;
    samples.push({ t: now, dt: dtMs });
    const cutoff = now - FRAME_BUDGET_WINDOW_MS;
    while (samples.length && samples[0]!.t < cutoff) samples.shift();

    const mountElapsedMs = now - mountAtRef.current;
    const avg = rollingAverageFrameMs(samples);

    if (
      shouldTriggerAutoDowngrade({
        manualTierLocked: false,
        userHasInteracted,
        mountElapsedMs,
        avgFrameMs: avg,
        sampleCount: samples.length,
      })
    ) {
      firedRef.current = true;
      onSuggestDowngrade();
    }
  });

  return null;
}

export { FRAME_BUDGET_MIN_SAMPLES };