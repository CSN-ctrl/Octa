import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import type { OwnedTokenItem } from "@/lib/plot-activation-api";
import { tokenDisplayAreaM2 } from "@/lib/plot-token-metadata";
import type { TokenMetadata } from "@/lib/plot-token-metadata";

/** UI-only: whether the API-reported type can show an Activate action (server still decides). */
export function isLandPlotType(type: string | undefined): boolean {
  if (!type) return false;
  return type.trim().toLowerCase() === ACTIVATION_PENDING_COPY.landPlotTypeLabel.toLowerCase();
}

/** Prefer `areaM2` from `/api/tokens/mine`; metadata attribute is not used when API provides area. */
export function formatTokenAreaM2(
  item: Pick<OwnedTokenItem, "areaM2"> & { metadata?: TokenMetadata | null },
): string | undefined {
  if (item.areaM2 !== undefined) return String(item.areaM2);
  return tokenDisplayAreaM2(item.metadata ?? null);
}