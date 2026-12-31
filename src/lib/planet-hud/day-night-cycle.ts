/**
 * Deterministic Sarakt Prime day / night cycle (normalized phase + optional 24h clock).
 * Drives sun direction, hemisphere fill, starfield, flora crimson emissive, and city glow.
 */

import { OVERVIEW_HERO_CAMERA } from "@/lib/planet-hud/camera-framing";

export const FLORA_EMISSIVE_DAY = 0;
export const FLORA_EMISSIVE_NIGHT = 1.08;
export const FLORA_EMISSIVE_NIGHT_PEAK = 1.25;
export const CYCLE_HOURS = 24;

/** Studio key matching overview hero camera (+X, +Y, +Z) — lights the north crown toward the viewer. */
export const OVERVIEW_HERO_SUN_DIRECTION: [number, number, number] = [0.52, 0.58, 0.63];

export type DayNightPhaseLabel = "night" | "dawn" | "day" | "dusk";

/** Normalized cycle position: 0 = midnight, 0.25 = dawn, 0.5 = solar noon, 0.75 = dusk. */
export function hourToCyclePhase(hour: number): number {
  const h = ((hour % CYCLE_HOURS) + CYCLE_HOURS) % CYCLE_HOURS;
  return h / CYCLE_HOURS;
}

export function cyclePhaseToHour(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  return p * CYCLE_HOURS;
}

function normalize3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

/** Direction from planet center toward overview hero camera (visible hemisphere). */
export function heroFacingDirection(): [number, number, number] {
  return normalize3([
    OVERVIEW_HERO_CAMERA.x,
    OVERVIEW_HERO_CAMERA.y,
    OVERVIEW_HERO_CAMERA.z,
  ]);
}

/** Sun elevation in radians (-π/2 below horizon at midnight, +π/2 at noon). */
export function sunElevationRadians(cyclePhase: number): number {
  const angle = (cyclePhase - 0.25) * Math.PI * 2;
  return Math.sin(angle) * 0.92;
}

/** Unit sun direction — day keys the hero-facing hemisphere; dusk sweeps the terminator; night is far side. */
export function sunDirectionFromPhase(cyclePhase: number): [number, number, number] {
  const hour = cyclePhaseToHour(cyclePhase);
  const dayKey = normalize3(OVERVIEW_HERO_SUN_DIRECTION);

  let yaw = 0;
  let pitch = 0.46;

  if (hour >= 7 && hour < 17.5) {
    yaw = 0;
    pitch = 0.5;
  } else if (hour >= 17.5 && hour < 20.5) {
    const t = (hour - 17.5) / 3;
    yaw = t * Math.PI * 0.58;
    pitch = 0.5 - t * 0.42;
  } else if (hour >= 5 && hour < 7) {
    const t = (7 - hour) / 2;
    yaw = -t * Math.PI * 0.42;
    pitch = 0.38 + t * 0.1;
  } else {
    yaw = Math.PI * 0.97;
    pitch = -0.38;
  }

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x = dayKey[0] * cosY + dayKey[2] * sinY;
  const z = -dayKey[0] * sinY + dayKey[2] * cosY;
  return normalize3([x, pitch, z]);
}

/** Dot product between sun direction and hero-facing vector (light on overview crown). */
export function sunDotHeroFacing(cyclePhase: number): number {
  const [sx, sy, sz] = sunDirectionFromPhase(cyclePhase);
  const [hx, hy, hz] = heroFacingDirection();
  return sx * hx + sy * hy + sz * hz;
}

/** Deep cosmic violet-navy orbital backdrop (never flat grey-olive). */
export function cosmicBackdropColor(cyclePhase: number): string {
  const n = nightBlend(cyclePhase);
  if (n >= 0.78) return "#09080c";
  if (n >= 0.38) return "#161233";
  return "#12102a";
}

/** 0 = full day, 1 = full night (smooth dusk / dawn ramps). */
export function nightBlend(cyclePhase: number): number {
  const elev = sunElevationRadians(cyclePhase);
  const t = -elev / 0.35;
  return smoothstep01(t);
}

/** Sky dome blend — keeps 19h visibly between day and night while lights use nightBlend. */
export function skyNightBlend(cyclePhase: number): number {
  const hour = cyclePhaseToHour(cyclePhase);
  const n = nightBlend(cyclePhase);
  if (hour >= 17 && hour <= 21) {
    const duskCore = hour < 19 ? (hour - 17) / 2 : (21 - hour) / 2;
    const damp = Math.min(1, Math.max(0, duskCore));
    return n * (1 - damp * 0.72);
  }
  return n;
}

export function duskHorizonStrength(cyclePhase: number): number {
  const hour = cyclePhaseToHour(cyclePhase);
  if (hour < 16.5 || hour > 21.5) return 0;
  const peak = hour >= 18 && hour <= 20 ? 1 : hour < 18 ? (hour - 16.5) / 1.5 : (21.5 - hour) / 1.5;
  return smoothstep01(peak);
}

function smoothstep01(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function floraEmissiveIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  const base = FLORA_EMISSIVE_NIGHT + n * (FLORA_EMISSIVE_NIGHT_PEAK - FLORA_EMISSIVE_NIGHT);
  return FLORA_EMISSIVE_DAY + n * base;
}

/** Starfield opacity / brightness multiplier (always subtly visible by day). */
export function starfieldIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  return 0.2 + n * 0.8;
}

export function cityEmissiveIntensity(cyclePhase: number, baseNight = 1.6, baseDay = 0.35): number {
  const n = nightBlend(cyclePhase);
  return baseDay + n * (baseNight - baseDay);
}

export function directionalLightIntensity(cyclePhase: number, peak = 1.45, nightFloor = 0.14): number {
  const elev = sunElevationRadians(cyclePhase);
  const dayAmt = smoothstep01((elev + 0.08) / 0.55);
  return nightFloor + dayAmt * (peak - nightFloor);
}

/** Cool moon fill for readable silhouettes at night. */
export function surfaceMoonFillLightIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  return n * 0.28;
}

export function hemisphereIntensities(cyclePhase: number): {
  skyColor: string;
  groundColor: string;
  intensity: number;
} {
  const hour = cyclePhaseToHour(cyclePhase);
  const n = nightBlend(cyclePhase);
  const skyDay = [0.18, 0.16, 0.38];
  const skyNight = [0.14, 0.13, 0.28];
  const skyDusk = [0.22, 0.16, 0.38];
  const groundNight = [0.06, 0.06, 0.1];
  const groundDay = [0.035, 0.03, 0.05];
  let sky = lerpRgb(skyDay, skyNight, n);
  const ground = lerpRgb(groundDay, groundNight, n);
  let intensity = 0.12 + (1 - n) * 0.22 + n * 0.52;
  if (hour >= 17.5 && hour <= 20.5) {
    const duskCore = hour < 19 ? (hour - 17.5) / 1.5 : (20.5 - hour) / 1.5;
    const d = Math.min(1, Math.max(0, duskCore));
    intensity += d * 0.26;
    sky = lerpRgb(sky, skyDusk, d * 0.85);
  }
  return {
    skyColor: rgbToHex(sky),
    groundColor: rgbToHex(ground),
    intensity,
  };
}

export function ambientLightIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  return 0.14 + (1 - n) * 0.12 + n * 0.24;
}

export function phaseLabel(cyclePhase: number): DayNightPhaseLabel {
  const hour = cyclePhaseToHour(cyclePhase);
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 18) return "day";
  if (hour >= 18 && hour < 20) return "dusk";
  return "night";
}

export function advanceCyclePhase(
  phase: number,
  deltaSeconds: number,
  fullCycleSeconds = 120,
): number {
  const p = ((phase % 1) + 1) % 1;
  return (p + deltaSeconds / fullCycleSeconds) % 1;
}

export type DayNightSnapshot = {
  cyclePhase: number;
  hour: number;
  phaseLabel: DayNightPhaseLabel;
  sunDirection: [number, number, number];
  sunElevation: number;
  nightBlend: number;
  floraEmissive: number;
  starfield: number;
  cityEmissive: number;
  directionalIntensity: number;
  backdropColor: string;
};

export function snapshotDayNight(cyclePhase: number): DayNightSnapshot {
  const phase = ((cyclePhase % 1) + 1) % 1;
  return {
    cyclePhase: phase,
    hour: cyclePhaseToHour(phase),
    phaseLabel: phaseLabel(phase),
    sunDirection: sunDirectionFromPhase(phase),
    sunElevation: sunElevationRadians(phase),
    nightBlend: nightBlend(phase),
    floraEmissive: floraEmissiveIntensity(phase),
    starfield: starfieldIntensity(phase),
    cityEmissive: cityEmissiveIntensity(phase),
    directionalIntensity: directionalLightIntensity(phase),
    backdropColor: cosmicBackdropColor(phase),
  };
}

function lerpRgb(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => v + (b[i]! - v) * t);
}

function rgbToHex([r, g, b]: number[]): string {
  const c = (x: number) =>
    Math.round(Math.min(255, Math.max(0, x * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Preset hours for HUD quick actions. */
export const DAY_NIGHT_PRESETS = {
  day: 13,
  dusk: 19,
  night: 1,
} as const;