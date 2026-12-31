/**
 * Ambient audio facade — muted by default; engine chunk loads only via surface-audio-runtime + toggle.
 */

import {
  disposeLoadedSurfaceAudio,
  isSurfaceAudioModuleLoaded,
  loadSurfaceAudioFromUserGesture,
  tickLoadedSurfaceAudio,
  type SurfaceAudioListener,
} from "@/lib/world/surface-audio-runtime";

export type AmbientAudioState = {
  muted: boolean;
  contextRunning: boolean;
};

export const DEFAULT_AMBIENT_AUDIO_STATE: AmbientAudioState = {
  muted: true,
  contextRunning: false,
};

export type { SurfaceAudioListener };

export async function resumeAmbientAudioContext(): Promise<AudioContext | null> {
  const { startSurfaceAudioContext } = await loadSurfaceAudioFromUserGesture();
  return startSurfaceAudioContext();
}

export async function setAmbientMuted(muted: boolean): Promise<AmbientAudioState> {
  const { setSurfaceAudioMasterMuted, readSurfaceAudioState } =
    await loadSurfaceAudioFromUserGesture();
  setSurfaceAudioMasterMuted(muted);
  return readSurfaceAudioState();
}

export function disposeAmbientAudio(): void {
  disposeLoadedSurfaceAudio();
}

export function readAmbientAudioState(): AmbientAudioState {
  return DEFAULT_AMBIENT_AUDIO_STATE;
}

export async function readAmbientAudioStateAsync(): Promise<AmbientAudioState> {
  if (!isSurfaceAudioModuleLoaded()) {
    return DEFAULT_AMBIENT_AUDIO_STATE;
  }
  const { readSurfaceAudioState } = await loadSurfaceAudioFromUserGesture();
  return readSurfaceAudioState();
}

export function tickAmbientFromSurface(listener: SurfaceAudioListener): void {
  tickLoadedSurfaceAudio(listener);
}