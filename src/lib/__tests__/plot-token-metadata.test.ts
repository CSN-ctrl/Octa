import { describe, expect, it } from "vitest";
import {
  findAttributeValue,
  tokenDisplaySubType,
  tokenDisplayType,
} from "@/lib/plot-token-metadata";

describe("plot token metadata attributes", () => {
  const attributes = [
    { trait_type: "Type", value: "Land Plot" },
    { trait_type: "Sub-Type", value: "Frontier" },
    { trait_type: "Activation reward", value: "Free Land Plot on Sarakt" },
  ];

  it("reads Type and Sub-Type", () => {
    expect(findAttributeValue(attributes, "Type")).toBe("Land Plot");
    expect(tokenDisplayType({ attributes })).toBe("Land Plot");
    expect(tokenDisplaySubType({ attributes })).toBe("Frontier");
  });
});