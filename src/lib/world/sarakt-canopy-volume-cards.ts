import { Euler, Quaternion, Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type CanopyVolumeCard = {
  position: Vector3;
  rotation: [number, number, number];
  scale: number;
  tint: number;
  shapeIndex: number;
};

const CARDS_PER_TREE: Record<"framing" | "hero" | "forest", [number, number]> = {
  framing: [34, 42],
  hero: [28, 36],
  forest: [24, 32],
};

/** Distribute ~22–40 small crossed-clump cards across branch-tip volumes. */
export function canopyVolumeCardsForTree(
  treeSeed: number,
  clumpCount: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(treeSeed * 977) % 100000);
  const range = CARDS_PER_TREE[variant];
  const total = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
  const cards: CanopyVolumeCard[] = [];
  const clumps = Math.max(1, clumpCount);

  for (let i = 0; i < total; i++) {
    const clumpIdx = i % clumps;
    const clumpPhase = (clumpIdx / clumps) * Math.PI * 2;
    const az = clumpPhase + rnd() * 1.4;
    const tilt = 0.35 + rnd() * 0.45;
    const shell = 0.35 + rnd() * 0.55;
    const outward = new Vector3(
      Math.sin(az) * Math.sin(tilt) * shell,
      (0.25 + Math.cos(tilt) * 0.75) * shell,
      Math.cos(az) * Math.sin(tilt) * shell,
    );
    const pos = outward.clone().multiplyScalar(0.55 + rnd() * 0.42);
    const yaw = Math.atan2(outward.x, outward.z) + (rnd() - 0.5) * 0.55;
    const pitch = Math.asin(Math.max(-1, Math.min(1, outward.y))) - Math.PI * 0.5 + (rnd() - 0.5) * 0.35;
    const roll = (rnd() - 0.5) * 0.32;
    const scale = (variant === "framing" ? 0.46 : 0.4) * (0.82 + rnd() * 0.36);
    const tint = 0.92 + rnd() * 0.16;
    const shapeIndex = Math.floor(rnd() * 4) % 4;
    cards.push({
      position: pos,
      rotation: [pitch, yaw, roll],
      scale,
      tint,
      shapeIndex,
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