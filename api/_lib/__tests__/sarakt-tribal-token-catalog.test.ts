import { describe, expect, it } from "vitest";
import { allGovernanceCopyStrings } from "../sarakt-token-metadata";
import {
  findGovernanceBannedTerms,
  supplyCap,
  tokenIdFromSerial,
  typeOf,
  typeBase,
} from "../sarakt-tribal-token-catalog";

describe("sarakt tribal token catalog", () => {
  it("uses typeBase + serial id scheme", () => {
    expect(typeBase("land_plot")).toBe(0);
    expect(typeBase("permit_charter")).toBe(1_000_000);
    expect(typeBase("building")).toBe(2_000_000);
    expect(typeBase("seat_of_power")).toBe(3_000_000);
    expect(tokenIdFromSerial("land_plot", 42)).toBe(42);
    expect(tokenIdFromSerial("permit_charter", 1)).toBe(1_000_001);
    expect(tokenIdFromSerial("building", 1)).toBe(2_000_001);
    expect(tokenIdFromSerial("seat_of_power", 1)).toBe(3_000_001);
  });

  it("typeOf validates configured caps", () => {
    const landCap = supplyCap("land_plot");
    expect(typeOf(1)).toBe("land_plot");
    expect(typeOf(landCap)).toBe("land_plot");
    expect(typeOf(landCap + 1)).toBeNull();
    expect(typeOf(1_000_001)).toBe("permit_charter");
    expect(typeOf(2_000_001)).toBe("building");
    expect(typeOf(3_000_001)).toBe("seat_of_power");
    expect(typeOf(3_000_000 + supplyCap("seat_of_power") + 1)).toBeNull();
  });

  it("metadata and catalog copy contain no governance-banned terms", () => {
    const corpus = [...allGovernanceCopyStrings(), JSON.stringify(supplyCap("land_plot"))].join(
      "\n",
    );
    expect(findGovernanceBannedTerms(corpus)).toEqual([]);
  });
});