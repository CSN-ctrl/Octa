export const FRAME_BUDGET_WARMUP_MS = 5000;
export const FRAME_BUDGET_WINDOW_MS = 2000;
export const FRAME_BUDGET_MAX_AVG_MS = 20;
export const FRAME_BUDGET_MIN_SAMPLES = 8;

export type FrameBudgetInput = {
  manualTierLocked: boolean;
  mountElapsedMs: number;
  avgFrameMs: number;
  sampleCount: number;
};

/** Returns true when auto-downgrade is allowed to fire (not warm-up, not manual-locked, over budget). */
export function shouldTriggerAutoDowngrade(input: FrameBudgetInput): boolean {
  if (input.manualTierLocked) return false;
  if (input.mountElapsedMs < FRAME_BUDGET_WARMUP_MS) return false;
  if (input.sampleCount < FRAME_BUDGET_MIN_SAMPLES) return false;
  return input.avgFrameMs > FRAME_BUDGET_MAX_AVG_MS;
}

export function rollingAverageFrameMs(samples: { dt: number }[]): number {
  if (samples.length === 0) return 0;
  return samples.reduce((s, x) => s + x.dt, 0) / samples.length;
}