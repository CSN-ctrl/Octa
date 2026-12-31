/**
 * Procedural Sarakt surface ambience (Web Audio only — no sample files).
 * Loaded lazily via dynamic import when the user enables Audio on /world.
 */
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

export type SurfaceAudioListener = {
  x: number;
  y: number;
  z: number;
  moving: boolean;
  cyclePhase: number;
  reducedAudio: boolean;
  enabled: boolean;
};

const FIRE_SPOTS: [number, number, number][] = [
  [0.5, surfaceTerrainHeight(0.5, -2), -2],
  [2.5, surfaceTerrainHeight(2.5, -4), -4],
  [-3, surfaceTerrainHeight(-3, 2), 2],
];

type Engine = {
  ctx: AudioContext;
  master: GainNode;
  dayGain: GainNode;
  nightGain: GainNode;
  windGain: GainNode;
  birdGain: GainNode;
  cricketGain: GainNode;
  droneGain: GainNode;
  footGain: GainNode;
  firePanners: PannerNode[];
  windSrc: AudioBufferSourceNode;
  forestSrc: AudioBufferSourceNode;
  droneOsc: OscillatorNode;
  disposed: boolean;
  lastFoot: number;
  birdTimer: number;
  cricketTimer: number;
  fireTimer: number;
};

let engine: Engine | null = null;
let userMuted = true;

export function prefersReducedAudio(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0)!;
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last;
  }
  return buf;
}

function loopNoise(
  ctx: AudioContext,
  buffer: AudioBuffer,
  type: BiquadFilterType,
  freq: number,
  dest: GainNode,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  src.connect(f);
  f.connect(dest);
  src.start();
  return src;
}

function scheduleBird(ctx: AudioContext, dest: GainNode, at: number): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1600 + Math.random() * 1200, at);
  osc.frequency.exponentialRampToValueAtTime(800, at + 0.14);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.016, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
  osc.connect(g);
  g.connect(dest);
  osc.start(at);
  osc.stop(at + 0.26);
}

function scheduleCricket(ctx: AudioContext, dest: GainNode, at: number): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = 4000 + Math.random() * 2000;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.01, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
  osc.connect(g);
  g.connect(dest);
  osc.start(at);
  osc.stop(at + 0.08);
}

function footstep(ctx: AudioContext, dest: GainNode, at: number): void {
  const buf = makeNoiseBuffer(ctx, 0.05);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 260;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(at);
  src.stop(at + 0.09);
}

function fireCrackle(ctx: AudioContext, panner: PannerNode, at: number): void {
  const buf = makeNoiseBuffer(ctx, 0.05);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 350;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.07, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
  src.connect(f);
  f.connect(g);
  g.connect(panner);
  src.start(at);
  src.stop(at + 0.05);
}

function setListener(ctx: AudioContext, x: number, y: number, z: number): void {
  const l = ctx.listener;
  if (typeof l.positionX !== "undefined") {
    l.positionX.value = x;
    l.positionY.value = y;
    l.positionZ.value = z;
  } else {
    l.setPosition(x, y, z);
  }
}

export async function startSurfaceAudioContext(): Promise<AudioContext | null> {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (engine && !engine.disposed) {
    if (engine.ctx.state === "suspended") await engine.ctx.resume();
    return engine.ctx;
  }

  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const dayGain = ctx.createGain();
  const nightGain = ctx.createGain();
  dayGain.connect(master);
  nightGain.connect(master);

  const windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  const birdGain = ctx.createGain();
  dayGain.connect(windGain);
  dayGain.connect(birdGain);

  const cricketGain = ctx.createGain();
  const droneGain = ctx.createGain();
  nightGain.connect(cricketGain);
  nightGain.connect(droneGain);

  const footGain = ctx.createGain();
  footGain.gain.value = 0.5;
  footGain.connect(master);

  const noise = makeNoiseBuffer(ctx, 4);
  const windSrc = loopNoise(ctx, noise, "bandpass", 340, windGain);
  const forestSrc = loopNoise(ctx, noise, "lowpass", 190, windGain);

  const droneOsc = ctx.createOscillator();
  droneOsc.type = "sine";
  droneOsc.frequency.value = 46;
  const droneF = ctx.createBiquadFilter();
  droneF.type = "lowpass";
  droneF.frequency.value = 110;
  droneOsc.connect(droneF);
  droneF.connect(droneGain);
  droneOsc.start();

  const firePanners: PannerNode[] = [];
  for (const spot of FIRE_SPOTS) {
    const panner = ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1.1;
    panner.maxDistance = 26;
    panner.rolloffFactor = 1.15;
    panner.positionX.value = spot[0];
    panner.positionY.value = spot[1];
    panner.positionZ.value = spot[2];
    panner.connect(nightGain);
    firePanners.push(panner);
  }

  engine = {
    ctx,
    master,
    dayGain,
    nightGain,
    windGain,
    birdGain,
    cricketGain,
    droneGain,
    footGain,
    firePanners,
    windSrc,
    forestSrc,
    droneOsc,
    disposed: false,
    lastFoot: 0,
    birdTimer: 0,
    cricketTimer: 0,
    fireTimer: 0,
  };

  if (ctx.state === "suspended") await ctx.resume();
  return ctx;
}

export function setSurfaceAudioMasterMuted(muted: boolean): void {
  userMuted = muted;
  if (!engine || engine.disposed) return;
  const target = muted ? 0 : prefersReducedAudio() ? 0.04 : 0.1;
  const now = engine.ctx.currentTime;
  engine.master.gain.cancelScheduledValues(now);
  engine.master.gain.linearRampToValueAtTime(target, now + 0.45);
}

export function disposeSurfaceAudio(): void {
  if (!engine) return;
  engine.disposed = true;
  userMuted = true;
  try {
    engine.windSrc.stop();
    engine.forestSrc.stop();
    engine.droneOsc.stop();
    engine.master.disconnect();
    void engine.ctx.close();
  } catch {
    // closed
  }
  engine = null;
}

export function readSurfaceAudioState(): { muted: boolean; contextRunning: boolean } {
  return {
    muted: userMuted,
    contextRunning: Boolean(engine && !engine.disposed && engine.ctx.state === "running"),
  };
}

export function tickSurfaceAmbientAudio(listener: SurfaceAudioListener): void {
  if (!engine || engine.disposed) return;
  if (!listener.enabled || userMuted) {
    setSurfaceAudioMasterMuted(true);
    return;
  }

  const { ctx } = engine;
  const n = nightBlend(listener.cyclePhase);
  const dusk = duskHorizonStrength(listener.cyclePhase);
  const dayW = Math.max(0, 1 - n * 0.9 - dusk * 0.4);
  const nightW = Math.max(0, n * 0.92 + dusk * 0.28);
  const now = ctx.currentTime;
  engine.dayGain.gain.setTargetAtTime(dayW, now, 0.4);
  engine.nightGain.gain.setTargetAtTime(nightW, now, 0.4);

  const reduced = listener.reducedAudio || prefersReducedAudio();
  engine.windGain.gain.setTargetAtTime(reduced ? 0.025 : 0.05, now, 0.25);

  setListener(ctx, listener.x, listener.y, listener.z);

  engine.birdTimer += 1 / 60;
  if (dayW > 0.3 && engine.birdTimer > 3 + Math.random() * 4) {
    engine.birdTimer = 0;
    if (!reduced) scheduleBird(ctx, engine.birdGain, now + 0.02);
  }

  engine.cricketTimer += 1 / 60;
  if (nightW > 0.35 && engine.cricketTimer > 0.1) {
    engine.cricketTimer = 0;
    if (!reduced) scheduleCricket(ctx, engine.cricketGain, now);
  }

  engine.fireTimer += 1 / 60;
  if (nightW > 0.45 && engine.fireTimer > 0.07 && !reduced) {
    engine.fireTimer = 0;
    const panner = engine.firePanners[Math.floor(Math.random() * engine.firePanners.length)]!;
    fireCrackle(ctx, panner, now);
  }

  if (listener.moving && isOnSpawnPath(listener.x, listener.z, 1.12)) {
    const t = performance.now() / 1000;
    if (t - engine.lastFoot > 0.36) {
      engine.lastFoot = t;
      if (!reduced) footstep(ctx, engine.footGain, now);
    }
  }
}