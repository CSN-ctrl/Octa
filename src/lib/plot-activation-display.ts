import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";

const ACTIVATABLE = new Set(
  ACTIVATION_PENDING_COPY.activatableCollectibleTypes.map((t) => t.toLowerCase()),
);

/** Types that may show an Activate action when the server allows (not client eligibility). */
export function isActivatableCollectibleType(type: string | undefined): boolean {
  if (!type) return false;
  return ACTIVATABLE.has(type.trim().toLowerCase());
}

/** Free-activation label for user messages (display only). */
export function freeActivationItemLabel(type: string): "plot" | "permit" | "building" | "item" {
  const t = type.trim().toLowerCase();
  if (t === "land plot") return "plot";
  if (t === "permit") return "permit";
  if (t === "building") return "building";
  return "item";
}