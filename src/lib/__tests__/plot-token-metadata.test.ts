import { describe, expect, it } from "vitest";
import {
  findAttributeValue,
  tokenDisplayAreaM2,
  tokenDisplaySubType,
  tokenDisplayType,
} from "@/lib/plot-token-metadata";

describe("plot token metadata attributes", () => {
  const attributes = [
    { trait_type: "Type", value: "Land Plot" },
    { trait_type: "Sub-Type", value: "Frontier" },
    { trait_type: "Area (m²)", value: 500 },
  ];

  it("reads Type, Sub-Type, and Area (m²)", () => {
    expect(findAttributeValue(attributes, "Type")).toBe("Land Plot");
    expect(tokenDisplayType({ attributes })).toBe("Land Plot");
    expect(tokenDisplaySubType({ attributes })).toBe("Frontier");
    expect(tokenDisplayAreaM2({ attributes })).toBe("500");
  });

  it("returns undefined when attributes missing", () => {
    expect(tokenDisplayAreaM2({})).toBeUndefined();
  });
});