import { describe, expect, it } from "vitest";
import { normalizeSaleItemsResponse } from "@/lib/sale/sale-api";

describe("sale-api", () => {
  it("requires usdc from GET /api/sale/items", () => {
    expect(
      normalizeSaleItemsResponse({
        chainId: "84532",
        contract: "0x1234567890123456789012345678901234567890",
        usdc: "",
        items: [],
      }),
    ).toBeNull();
  });

  it("parses chainId string and addresses", () => {
    const contract = "0x1234567890123456789012345678901234567890";
    const usdc = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";
    const loaded = normalizeSaleItemsResponse({
      chainId: "84532",
      contract,
      usdc,
      items: [],
    });
    expect(loaded?.config.chainId).toBe(84532);
    expect(loaded?.config.contract).toBe(contract);
    expect(loaded?.config.usdc).toBe(usdc);
  });

  it("rejects Base mainnet chain id", () => {
    expect(
      normalizeSaleItemsResponse({
        chainId: "8453",
        contract: "0x1234567890123456789012345678901234567890",
        usdc: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        items: [],
      }),
    ).toBeNull();
  });
});