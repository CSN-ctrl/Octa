/**
 * Surface ambient audio loads only after `loadSurfaceAudioFromUserGesture()` (Audio toggle click).
 */

export type SurfaceAudioListener = {
  x: number;
  y: number;
  z: number;
  moving: boolean;
  cyclePhase: number;
  reducedAudio: boolean;
  enabled: boolean;
};

type SurfaceAudioModule = typeof import("@/lib/world/surface-ambient-audio");

let surfaceAudioMod: SurfaceAudioModule | null = null;

/** Must be called from the Audio toggle click handler only. */
export async function loadSurfaceAudioFromUserGesture(): Promise<SurfaceAudioModule> {
  if (!surfaceAudioMod) {
    surfaceAudioMod = await import("@/lib/world/surface-ambient-audio");
  }
  return surfaceAudioMod;
}

export function isSurfaceAudioModuleLoaded(): boolean {
  return surfaceAudioMod != null;
}

export function tickLoadedSurfaceAudio(listener: SurfaceAudioListener): void {
  if (!surfaceAudioMod || !listener.enabled) return;
  surfaceAudioMod.tickSurfaceAmbientAudio(listener);
}

export function disposeLoadedSurfaceAudio(): void {
  if (!surfaceAudioMod) return;
  surfaceAudioMod.disposeSurfaceAudio();
  surfaceAudioMod = null;
}