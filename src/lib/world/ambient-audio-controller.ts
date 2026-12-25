/**
 * Procedural cosmic/wind pad — muted by default; AudioContext resumes only on explicit user gesture.
 */

export type AmbientAudioState = {
  muted: boolean;
  contextRunning: boolean;
};

export const DEFAULT_AMBIENT_AUDIO_STATE: AmbientAudioState = {
  muted: true,
  contextRunning: false,
};

type Nodes = {
  context: AudioContext;
  gain: GainNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  filter: BiquadFilterNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
};

let nodes: Nodes | null = null;

function createPad(ctx: AudioContext): Nodes {
  const gain = ctx.createGain();
  gain.gain.value = 0;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 680;
  filter.Q.value = 0.6;

  const oscA = ctx.createOscillator();
  oscA.type = "sine";
  oscA.frequency.value = 55;

  const oscB = ctx.createOscillator();
  oscB.type = "triangle";
  oscB.frequency.value = 82.5;

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 28;

  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  oscA.connect(filter);
  oscB.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  oscA.start();
  oscB.start();
  lfo.start();

  return { context: ctx, gain, oscA, oscB, filter, lfo, lfoGain };
}

export async function resumeAmbientAudioContext(): Promise<AudioContext | null> {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!nodes) {
    nodes = createPad(new Ctx());
  }
  if (nodes.context.state === "suspended") {
    await nodes.context.resume();
  }
  return nodes.context;
}

export function setAmbientMuted(muted: boolean): AmbientAudioState {
  if (!nodes) {
    return { muted: true, contextRunning: false };
  }
  const target = muted ? 0 : 0.09;
  const now = nodes.context.currentTime;
  nodes.gain.gain.cancelScheduledValues(now);
  nodes.gain.gain.linearRampToValueAtTime(target, now + 0.35);
  return {
    muted,
    contextRunning: nodes.context.state === "running",
  };
}

export function disposeAmbientAudio(): void {
  if (!nodes) return;
  try {
    nodes.oscA.stop();
    nodes.oscB.stop();
    nodes.lfo.stop();
    nodes.gain.disconnect();
    void nodes.context.close();
  } catch {
    // already closed
  }
  nodes = null;
}

export function readAmbientAudioState(): AmbientAudioState {
  if (!nodes) return DEFAULT_AMBIENT_AUDIO_STATE;
  return {
    muted: nodes.gain.gain.value < 0.001,
    contextRunning: nodes.context.state === "running",
  };
}