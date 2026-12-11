import { describe, expect, it } from "vitest";
import { PLOT_TYPE_BY_KIND, PlotType, plotTypeFromSaleItem } from "@/lib/sale/plot-type";
import { SARAKT_DISPLAY_TYPES } from "@/lib/sale/sarakt-display-types";

describe("plot-type", () => {
  it("pins PlotType enum ordinals from SaraktTribalStage721 @ 6bea518", () => {
    expect(PLOT_TYPE_BY_KIND.land_plot).toBe(PlotType.LandPlot);
    expect(PLOT_TYPE_BY_KIND.permit_charter).toBe(PlotType.PermitCharter);
    expect(PLOT_TYPE_BY_KIND.building).toBe(PlotType.Building);
    expect(PLOT_TYPE_BY_KIND.seat_of_power).toBe(PlotType.SeatOfPower);
    expect(PlotType.LandPlot).toBe(0);
    expect(PlotType.PermitCharter).toBe(1);
    expect(PlotType.Building).toBe(2);
    expect(PlotType.SeatOfPower).toBe(3);
  });

  it("maps sale catalog display types to plot type ids", () => {
    expect(
      plotTypeFromSaleItem({
        type: SARAKT_DISPLAY_TYPES.building,
        subTypeId: 0,
        key: "felt_yurt",
        name: "Felt Yurt",
        priceUsdc: "1000000",
        remaining: 7,
        waveOpen: true,
        suggestedTokenId: "2000001",
      }),
    ).toBe(2);
  });
});