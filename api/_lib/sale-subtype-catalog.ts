import catalogJson from "../../shared/sarakt-tribal-token-catalog.json";
import {
  displayTypeForKind,
  isWave1OpenKind,
  type SaraktTokenKind,
} from "./sarakt-tribal-token-catalog";

export const PLOT_TYPE_BY_KIND: Record<SaraktTokenKind, number> = {
  land_plot: 0,
  permit_charter: 1,
  building: 2,
  seat_of_power: 3,
};

export type SaleCatalogRow = {
  plotType: number;
  kind: SaraktTokenKind;
  subTypeId: number;
  key: string;
  name: string;
  type: string;
};

/** Checkout rows aligned with PR #28 `subTypeId` ordinals within each plot type. */
export function saleCatalogRows(): SaleCatalogRow[] {
  const rows: SaleCatalogRow[] = [];

  if (isWave1OpenKind("land_plot")) {
    rows.push({
      plotType: PLOT_TYPE_BY_KIND.land_plot,
      kind: "land_plot",
      subTypeId: 0,
      key: "land",
      name: displayTypeForKind("land_plot"),
      type: displayTypeForKind("land_plot"),
    });
  }

  const kinds: SaraktTokenKind[] = ["permit_charter", "building", "seat_of_power"];
  for (const kind of kinds) {
    if (!isWave1OpenKind(kind)) continue;
    const subtypes = catalogJson.subtypes.filter((s) => s.kind === kind);
    subtypes.forEach((st, index) => {
      rows.push({
        plotType: PLOT_TYPE_BY_KIND[kind],
        kind,
        subTypeId: index,
        key: st.subtypeKey,
        name: st.displayLabel,
        type: displayTypeForKind(kind),
      });
    });
  }

  return rows;
}