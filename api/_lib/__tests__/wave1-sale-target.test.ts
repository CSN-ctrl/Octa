import { describe, expect, it } from "vitest";
import { wave1SaleTarget } from "../wave1-sale-target";

describe("wave1 sale target reference", () => {
  it("matches reduced Wave 1 totals (25 per type, seats closed)", () => {
    const target = wave1SaleTarget();
    expect(target.saleWaveCapByPlotType.land_plot).toBe(25);
    expect(target.saleWaveCapByPlotType.permit_charter).toBe(25);
    expect(target.saleWaveCapByPlotType.building).toBe(25);
    expect(target.saleWaveCapByPlotType.seat_of_power).toBe(0);
    expect(target.perWalletLimitPerType).toBe(3);
  });

  it("sub-type caps sum to 25 for permits and buildings", () => {
    const target = wave1SaleTarget();
    const permitCaps = target.subTypes
      .filter((r) => r.kind === "permit_charter")
      .reduce((n, r) => n + r.cap, 0);
    const buildingCaps = target.subTypes
      .filter((r) => r.kind === "building")
      .reduce((n, r) => n + r.cap, 0);
    expect(permitCaps).toBe(25);
    expect(buildingCaps).toBe(25);
    expect(target.subTypes.find((r) => r.subtypeKey === "freedman_seal")?.cap).toBe(15);
    expect(target.subTypes.find((r) => r.subtypeKey === "artisan_tamga")?.cap).toBe(8);
    expect(target.subTypes.find((r) => r.subtypeKey === "bagatur_noble_charter")?.cap).toBe(2);
    expect(target.subTypes.find((r) => r.subtypeKey === "felt_yurt")?.cap).toBe(7);
    expect(target.subTypes.find((r) => r.subtypeKey === "caravan_waystation")?.cap).toBe(1);
  });

  it("does not use legacy 250-scale subtype caps", () => {
    const caps = wave1SaleTarget().subTypes.map((r) => r.cap);
    expect(caps).not.toContain(150);
    expect(caps).not.toContain(75);
    expect(caps).not.toContain(70);
    expect(Math.max(...caps)).toBe(25);
  });
});