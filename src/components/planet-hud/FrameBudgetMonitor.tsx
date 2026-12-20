import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

const WINDOW_MS = 2000;
const MAX_FRAME_MS = 20;

type FrameBudgetMonitorProps = {
  enabled: boolean;
  onSuggestDowngrade: () => void;
};

/**
 * If the rolling 2s average frame time exceeds 20ms, trigger a one-step tier downgrade.
 */
export function FrameBudgetMonitor({ enabled, onSuggestDowngrade }: FrameBudgetMonitorProps) {
  const samplesRef = useRef<{ t: number; dt: number }[]>([]);
  const firedRef = useRef(false);

  useFrame((_, delta) => {
    if (!enabled || firedRef.current) return;
    const now = performance.now();
    const dtMs = delta * 1000;
    const samples = samplesRef.current;
    samples.push({ t: now, dt: dtMs });
    const cutoff = now - WINDOW_MS;
    while (samples.length && samples[0]!.t < cutoff) samples.shift();
    if (samples.length < 8) return;
    const avg = samples.reduce((s, x) => s + x.dt, 0) / samples.length;
    if (avg > MAX_FRAME_MS) {
      firedRef.current = true;
      onSuggestDowngrade();
    }
  });

  return null;
}

export function resetFrameBudgetMonitor(firedRef: { current: boolean }) {
  firedRef.current = false;
}