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
  framing: [18, 22],
  hero: [14, 18],
  forest: [12, 16],
};

/** Offsets in a rounded crown ellipsoid (metres, before variant radius scale). */
export function canopyVolumeCardsForTree(
  treeSeed: number,
  _clumpCount: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(treeSeed * 977) % 100000);
  const range = CARDS_PER_TREE[variant];
  const total = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
  const cards: CanopyVolumeCard[] = [];
  const crownR =
    variant === "framing" ? 1.35 : variant === "hero" ? 1.05 : 0.82;

  for (let i = 0; i < total; i++) {
    const az = rnd() * Math.PI * 2;
    const el = (rnd() - 0.15) * 1.1;
    const r = (0.35 + rnd() * 0.65) * crownR;
    const pos = new Vector3(
      Math.cos(az) * Math.cos(el) * r,
      (0.25 + rnd() * 0.55) * crownR * 0.85,
      Math.sin(az) * Math.cos(el) * r,
    );
    const yaw = az + (rnd() - 0.5) * 0.4;
    const pitch = -0.35 + (rnd() - 0.5) * 0.55;
    const roll = (rnd() - 0.5) * 0.2;
    const scale = 0.92 + rnd() * 0.22;
    const tint = 0.94 + rnd() * 0.12;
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