/**
 * Sarakt Prime alien campfires — purple by day, crimson at night (never Earth orange/yellow).
 */

import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

export const ALIEN_FIRE_BANNED_HUE_RANGES = [
  { name: "orange", minH: 20, maxH: 45 },
  { name: "yellow", minH: 46, maxH: 58 },
] as const;

export type AlienFirePalette = {
  core: string;
  mid: string;
  highlight: string;
  pointLight: string;
  emissiveIntensity: number;
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  switch (max) {
    case rn:
      h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      break;
    case gn:
      h = ((bn - rn) / d + 2) / 6;
      break;
    default:
      h = ((rn - gn) / d + 4) / 6;
      break;
  }
  return [h * 360, s * 100, l * 100];
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const f = (x: number, y: number) => Math.round(x + (y - x) * t);
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(f(ar, br))}${toHex(f(ag, bg))}${toHex(f(ab, bb))}`;
}

const FIRE_DAY = {
  core: "#8a46d8",
  mid: "#c04890",
  highlight: "#d0a2ea",
  pointLight: "#9b5de5",
} as const;

const FIRE_NIGHT = {
  core: "#e62c1a",
  mid: "#ff3b2f",
  highlight: "#ff3b2f",
  pointLight: "#ff3222",
} as const;

export function alienFirePalette(cyclePhase: number): AlienFirePalette {
  const n = nightBlend(cyclePhase);
  return {
    core: lerpHex(FIRE_DAY.core, FIRE_NIGHT.core, n),
    mid: lerpHex(FIRE_DAY.mid, FIRE_NIGHT.mid, n),
    highlight: lerpHex(FIRE_DAY.highlight, FIRE_NIGHT.highlight, n),
    pointLight: lerpHex(FIRE_DAY.pointLight, FIRE_NIGHT.pointLight, n),
    emissiveIntensity: 1.1 + n * 0.85,
  };
}

export function isBannedEarthFireColor(hex: string): boolean {
  const [h] = rgbToHsl(...hexToRgb(hex));
  return ALIEN_FIRE_BANNED_HUE_RANGES.some(
    (band) => h >= band.minH && h <= band.maxH,
  );
}

export function floraCrimsonEmissiveHex(cyclePhase: number): string {
  const n = nightBlend(cyclePhase);
  if (n < 0.35) return "#7f47e1";
  return lerpHex("#c4203a", "#ff1e4d", Math.min(1, (n - 0.35) / 0.65));
}