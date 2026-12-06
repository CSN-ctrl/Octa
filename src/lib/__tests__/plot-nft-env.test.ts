import { describe, expect, it } from "vitest";
import {
  BASE_MAINNET_CHAIN_ID,
  BASE_SEPOLIA_CHAIN_ID,
  parsePlotNftChainId,
  resolveVitePlotNftChainIdForDefine,
} from "@/lib/plot-nft-env";

describe("plot-nft-env", () => {
  it("parses Base Sepolia and rejects Base mainnet", () => {
    expect(parsePlotNftChainId("84532")).toBe(BASE_SEPOLIA_CHAIN_ID);
    expect(parsePlotNftChainId(String(BASE_MAINNET_CHAIN_ID))).toBe(null);
    expect(parsePlotNftChainId("")).toBe(null);
    expect(parsePlotNftChainId(undefined)).toBe(null);
  });

  it("defaults chain id only for Vercel preview or Vite development when unset", () => {
    expect(
      resolveVitePlotNftChainIdForDefine({
        mode: "production",
        vercelEnv: "production",
      }),
    ).toBeUndefined();

    expect(
      resolveVitePlotNftChainIdForDefine({
        mode: "staging",
        vercelEnv: "production",
      }),
    ).toBeUndefined();

    expect(
      resolveVitePlotNftChainIdForDefine({
        mode: "production",
        vercelEnv: "preview",
      }),
    ).toBe(String(BASE_SEPOLIA_CHAIN_ID));

    expect(
      resolveVitePlotNftChainIdForDefine({
        mode: "development",
        vercelEnv: "production",
      }),
    ).toBe(String(BASE_SEPOLIA_CHAIN_ID));

    expect(
      resolveVitePlotNftChainIdForDefine({
        mode: "production",
        vercelEnv: "production",
        rawEnv: "84532",
      }),
    ).toBe("84532");
  });
});