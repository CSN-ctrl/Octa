import { describe, expect, it } from "vitest";
import { computeSaleRemaining, computeWaveOpen } from "../build-sale-items";
import { wave1SaleTarget } from "../wave1-sale-target";

describe("build sale items (on-chain remaining)", () => {
  it("uses min of wave, sub-type, and type caps", () => {
    const wave = { startTime: 0, endTime: 0, cap: 25, minted: 20, open: true };
    const subType = {
      serialStart: 1,
      serialEnd: 15,
      cap: 15,
      minted: 10,
      priceUsdc: 0n,
      active: true,
    };
    const typeSupply = { cap: 999999, minted: 20 };
    expect(computeSaleRemaining(wave, subType, typeSupply)).toBe(5);
  });

  it("matches Wave 1 target freedman remainder from chain-shaped fixture", () => {
    const row = wave1SaleTarget().subTypes.find((r) => r.subtypeKey === "freedman_seal");
    expect(row).toBeDefined();
    const wave = { startTime: 0, endTime: 0, cap: 25, minted: 0, open: true };
    const subType = {
      serialStart: row!.serialStart,
      serialEnd: row!.serialEnd,
      cap: row!.cap,
      minted: 5,
      priceUsdc: 16200000n,
      active: true,
    };
    expect(computeSaleRemaining(wave, subType, { cap: 999999, minted: 5 })).toBe(10);
  });

  it("waveOpen false when sales inactive or wave closed", () => {
    const wave = { startTime: 0, endTime: 0, cap: 25, minted: 0, open: false };
    const subType = {
      serialStart: 1,
      serialEnd: 25,
      cap: 25,
      minted: 0,
      priceUsdc: 0n,
      active: true,
    };
    expect(
      computeWaveOpen(false, wave, subType, { cap: 0, minted: 0 }, 1_700_000_000, false),
    ).toBe(false);
    expect(
      computeWaveOpen(true, wave, subType, { cap: 0, minted: 0 }, 1_700_000_000, false),
    ).toBe(false);
  });
});