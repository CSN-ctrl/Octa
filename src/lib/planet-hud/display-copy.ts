import type { PermitTierId, PlotActivationStatus } from "@/lib/planet-hud/types";

export const PERMIT_TIER_LABEL: Record<PermitTierId, string> = {
  freedman: "Freedman · €15",
  artisan: "Artisan · €35",
  bagatur: "Bagatur · €75",
};

export const PLOT_STATUS_LABEL: Record<PlotActivationStatus, string> = {
  "held-activated": "Held · Activated",
  "held-unactivated": "Held · Unactivated",
  available: "Available",
};