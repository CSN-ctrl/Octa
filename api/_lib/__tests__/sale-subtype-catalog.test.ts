import { describe, expect, it } from "vitest";
import { saleCatalogRows } from "../sale-subtype-catalog";

describe("sale subtype catalog", () => {
  it("includes land, permits, buildings; excludes closed seats", () => {
    const rows = saleCatalogRows();
    const kinds = new Set(rows.map((r) => r.kind));
    expect(kinds.has("land_plot")).toBe(true);
    expect(kinds.has("permit_charter")).toBe(true);
    expect(kinds.has("building")).toBe(true);
    expect(kinds.has("seat_of_power")).toBe(false);
    expect(rows.find((r) => r.kind === "land_plot")?.subTypeId).toBe(0);
    expect(rows.filter((r) => r.kind === "permit_charter")).toHaveLength(3);
    expect(rows.filter((r) => r.kind === "building")).toHaveLength(8);
  });
});