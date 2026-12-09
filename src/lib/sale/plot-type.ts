import { SARAKT_DISPLAY_TYPES } from "@/lib/sale/sarakt-display-types";
import type { SaleCatalogItem } from "@/lib/sale/sale-types";

/**
 * Matches `enum PlotType { LandPlot, PermitCharter, Building, SeatOfPower }`
 * in SaraktTribalStage721.sol @ 6bea518 (land=0, permit=1, building=2, seat=3).
 */
export const PLOT_TYPE_BY_KIND = {
  land_plot: 0,
  permit_charter: 1,
  building: 2,
  seat_of_power: 3,
} as const;

export type SaraktPlotKind = keyof typeof PLOT_TYPE_BY_KIND;

export const PlotType = {
  LandPlot: PLOT_TYPE_BY_KIND.land_plot,
  PermitCharter: PLOT_TYPE_BY_KIND.permit_charter,
  Building: PLOT_TYPE_BY_KIND.building,
  SeatOfPower: PLOT_TYPE_BY_KIND.seat_of_power,
} as const;

const DISPLAY_TYPE_TO_KIND: Record<string, SaraktPlotKind> = {
  [SARAKT_DISPLAY_TYPES.landPlot]: "land_plot",
  [SARAKT_DISPLAY_TYPES.permitCharter]: "permit_charter",
  [SARAKT_DISPLAY_TYPES.building]: "building",
  [SARAKT_DISPLAY_TYPES.seatOfPower]: "seat_of_power",
};

export function plotTypeFromSaleItem(item: SaleCatalogItem): number {
  if (item.key === "land") return PLOT_TYPE_BY_KIND.land_plot;
  const kind = DISPLAY_TYPE_TO_KIND[item.type];
  if (kind) return PLOT_TYPE_BY_KIND[kind];
  return PLOT_TYPE_BY_KIND.land_plot;
}

export function itemNeedsBackingPlot(item: SaleCatalogItem): boolean {
  return plotTypeFromSaleItem(item) === PLOT_TYPE_BY_KIND.building;
}

export function isSeatOfPowerItem(item: SaleCatalogItem): boolean {
  return plotTypeFromSaleItem(item) === PLOT_TYPE_BY_KIND.seat_of_power;
}