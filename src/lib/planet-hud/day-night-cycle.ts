/**
 * Deterministic Sarakt Prime day / night cycle (normalized phase + optional 24h clock).
 * Drives sun direction, hemisphere fill, starfield, flora crimson emissive, and city glow.
 */

export const FLORA_EMISSIVE_DAY = 0;
export const FLORA_EMISSIVE_NIGHT = 1.08;
export const CYCLE_HOURS = 24;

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

/** Sun elevation in radians (-π/2 below horizon at midnight, +π/2 at noon). */
export function sunElevationRadians(cyclePhase: number): number {
  const angle = (cyclePhase - 0.25) * Math.PI * 2;
  return Math.sin(angle) * 0.92;
}

/** Unit sun direction in world space (rotates around +Y, key from upper-right at noon). */
export function sunDirectionFromPhase(cyclePhase: number): [number, number, number] {
  const elev = sunElevationRadians(cyclePhase);
  const azimuth = cyclePhase * Math.PI * 2;
  const cosEl = Math.cos(elev);
  const y = Math.sin(elev);
  const x = cosEl * Math.sin(azimuth) * 0.85 + 0.12;
  const z = cosEl * Math.cos(azimuth) * 0.85 + 0.1;
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

/** 0 = full day, 1 = full night (smooth dusk / dawn ramps). */
export function nightBlend(cyclePhase: number): number {
  const elev = sunElevationRadians(cyclePhase);
  // Smooth transition centered on horizon (elev ≈ 0).
  const t = -elev / 0.35;
  return smoothstep01(t);
}

function smoothstep01(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function floraEmissiveIntensity(cyclePhase: number): number {
  return FLORA_EMISSIVE_DAY + nightBlend(cyclePhase) * (FLORA_EMISSIVE_NIGHT - FLORA_EMISSIVE_DAY);
}

/** Starfield opacity / brightness multiplier. */
export function starfieldIntensity(cyclePhase: number): number {
  return nightBlend(cyclePhase);
}

export function cityEmissiveIntensity(cyclePhase: number, baseNight = 1.6, baseDay = 0.35): number {
  const n = nightBlend(cyclePhase);
  return baseDay + n * (baseNight - baseDay);
}

export function directionalLightIntensity(cyclePhase: number, peak = 2.6, nightFloor = 0.06): number {
  const elev = sunElevationRadians(cyclePhase);
  const dayAmt = smoothstep01((elev + 0.08) / 0.55);
  return nightFloor + dayAmt * (peak - nightFloor);
}

export function hemisphereIntensities(cyclePhase: number): {
  skyColor: string;
  groundColor: string;
  intensity: number;
} {
  const n = nightBlend(cyclePhase);
  const skyDay = [0.31, 0.36, 0.84];
  const skyNight = [0.04, 0.05, 0.14];
  const groundNight = [0.035, 0.03, 0.05];
  const groundDay = [0.035, 0.03, 0.05];
  const sky = lerpRgb(skyDay, skyNight, n);
  const ground = lerpRgb(groundDay, groundNight, n);
  const intensity = 0.12 + (1 - n) * 0.22 + n * 0.38;
  return {
    skyColor: rgbToHex(sky),
    groundColor: rgbToHex(ground),
    intensity,
  };
}

export function ambientLightIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  return 0.05 + (1 - n) * 0.05 + n * 0.14;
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