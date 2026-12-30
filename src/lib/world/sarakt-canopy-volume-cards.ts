import { Euler, Quaternion, Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type CanopyVolumeCard = {
  position: Vector3;
  rotation: [number, number, number];
  scale: number;
  tint: number;
};

/** 4–6 overlapping v3b cards per clump (≈12–24 per crown across 3–6 clumps). */
export function canopyVolumeCardsForClump(
  clumpSeed: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(clumpSeed * 977) % 100000);
  const baseCount =
    variant === "framing" ? 5 + Math.floor(rnd() * 2) : variant === "hero" ? 4 + Math.floor(rnd() * 3) : 4 + Math.floor(rnd() * 2);
  const cards: CanopyVolumeCard[] = [];

  for (let i = 0; i < baseCount; i++) {
    const az = rnd() * Math.PI * 2;
    const tilt = 0.42 + rnd() * 0.38;
    const outward = new Vector3(Math.sin(az) * Math.sin(tilt), Math.cos(tilt), Math.cos(az) * Math.sin(tilt));
    const pos = outward.clone().multiplyScalar(0.08 + rnd() * 0.22);
    const yaw = Math.atan2(outward.x, outward.z) + (rnd() - 0.5) * 0.35;
    const pitch = Math.asin(Math.max(-1, Math.min(1, outward.y))) - Math.PI * 0.5 + (rnd() - 0.5) * 0.22;
    const roll = (rnd() - 0.5) * 0.28;
    const scale = (variant === "framing" ? 0.92 : 0.82) * (0.8 + rnd() * 0.4);
    const tint = 0.92 + rnd() * 0.16;
    cards.push({
      position: pos,
      rotation: [pitch, yaw, roll],
      scale,
      tint,
    });
  }
  return cards;
}

export function applyOutwardCardRotation(
  baseRotation: [number, number, number],
  cardRotation: [number, number, number],
): [number, number, number] {
  const qBase = new Quaternion().setFromEuler(new Euler(...baseRotation, "YXZ"));
  const qCard = new Quaternion().setFromEuler(new Euler(...cardRotation, "YXZ"));
  const q = qBase.multiply(qCard);
  const e = new Euler().setFromQuaternion(q, "YXZ");
  return [e.x, e.y, e.z];
}