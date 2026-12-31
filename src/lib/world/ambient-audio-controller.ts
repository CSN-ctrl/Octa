/**
 * Ambient audio facade — muted by default; surface engine loads only after explicit enable.
 */

export type AmbientAudioState = {
  muted: boolean;
  contextRunning: boolean;
};

export const DEFAULT_AMBIENT_AUDIO_STATE: AmbientAudioState = {
  muted: true,
  contextRunning: false,
};

export type { SurfaceAudioListener } from "@/lib/world/surface-ambient-audio";

export async function resumeAmbientAudioContext(): Promise<AudioContext | null> {
  const { startSurfaceAudioContext } = await import("@/lib/world/surface-ambient-audio");
  return startSurfaceAudioContext();
}

export async function setAmbientMuted(muted: boolean): Promise<AmbientAudioState> {
  const { setSurfaceAudioMasterMuted, readSurfaceAudioState } = await import(
    "@/lib/world/surface-ambient-audio"
  );
  setSurfaceAudioMasterMuted(muted);
  return readSurfaceAudioState();
}

export function disposeAmbientAudio(): void {
  void import("@/lib/world/surface-ambient-audio").then(({ disposeSurfaceAudio }) => {
    disposeSurfaceAudio();
  });
}

export function readAmbientAudioState(): AmbientAudioState {
  return DEFAULT_AMBIENT_AUDIO_STATE;
}

export async function readAmbientAudioStateAsync(): Promise<AmbientAudioState> {
  const { readSurfaceAudioState } = await import("@/lib/world/surface-ambient-audio");
  return readSurfaceAudioState();
}

export async function tickAmbientFromSurface(
  listener: import("@/lib/world/surface-ambient-audio").SurfaceAudioListener,
): Promise<void> {
  const { tickSurfaceAmbientAudio } = await import("@/lib/world/surface-ambient-audio");
  tickSurfaceAmbientAudio(listener);
}