import { PLOT_TYPE_BY_KIND, plotTypeFromSaleItem } from "@/lib/sale/plot-type";
import type { SaleCatalogItem } from "@/lib/sale/sale-types";

export function formatCollectibleTitle(item: SaleCatalogItem): string {
  const plotType = plotTypeFromSaleItem(item);
  if (plotType === PLOT_TYPE_BY_KIND.land_plot) return "Land Plot collectible";
  if (plotType === PLOT_TYPE_BY_KIND.permit_charter) {
    return `Permit collectible: ${item.name}`;
  }
  if (plotType === PLOT_TYPE_BY_KIND.building) {
    return `Building collectible: ${item.name}`;
  }
  return `Collectible: ${item.name}`;
}