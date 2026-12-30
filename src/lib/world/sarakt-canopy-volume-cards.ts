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
  framing: [32, 40],
  hero: [28, 36],
  forest: [22, 30],
};

const OUTER_SHELL_EXTRA: Record<"framing" | "hero" | "forest", [number, number]> = {
  framing: [22, 32],
  hero: [20, 28],
  forest: [14, 22],
};

function pushCard(
  cards: CanopyVolumeCard[],
  rnd: () => number,
  crownR: number,
  opts: { outer: boolean },
) {
  const az = rnd() * Math.PI * 2;
  const el = (rnd() - 0.15) * 1.1;
  const rBand = opts.outer ? [0.78, 1.02] : [0.32, 0.72];
  const r = (rBand[0]! + rnd() * (rBand[1]! - rBand[0]!)) * crownR;
  const pos = new Vector3(
    Math.cos(az) * Math.cos(el) * r,
    (0.22 + rnd() * 0.58) * crownR * 0.88,
    Math.sin(az) * Math.cos(el) * r,
  );
  const yaw = az + (rnd() - 0.5) * 0.4;
  const pitch = -0.35 + (rnd() - 0.5) * 0.55;
  const roll = (rnd() - 0.5) * 0.2;
  const scale = opts.outer ? 0.28 + rnd() * 0.16 : 0.72 + rnd() * 0.38;
  const tint = opts.outer ? 0.86 + rnd() * 0.14 : 0.88 + rnd() * 0.2;
  const shapeIndex = Math.floor(rnd() * 4) % 4;
  cards.push({
    position: pos,
    rotation: [pitch, yaw, roll],
    scale,
    tint,
    shapeIndex,
  });
}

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
    pushCard(cards, rnd, crownR, { outer: false });
  }
  const outerRange = OUTER_SHELL_EXTRA[variant];
  const outerN = outerRange[0] + Math.floor(rnd() * (outerRange[1] - outerRange[0] + 1));
  for (let i = 0; i < outerN; i++) {
    pushCard(cards, rnd, crownR, { outer: true });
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