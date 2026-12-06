import { ethers } from "ethers";
import { describe, expect, it } from "vitest";
import { SARAKT_TRIBAL_STAGE721_ABI } from "@/contracts/abi/saraktTribalStage721";
import {
  decodeSaleContractRevert,
  friendlySaleContractErrorName,
  isAlreadyMintedError,
} from "@/lib/sale/sale-errors";

const iface = new ethers.Interface([...SARAKT_TRIBAL_STAGE721_ABI]);

describe("sale-errors", () => {
  it("maps known custom error names to friendly copy", () => {
    expect(friendlySaleContractErrorName("WalletLimitExceeded")).toMatch(/maximum/);
    expect(friendlySaleContractErrorName("PrerequisiteLand")).toMatch(/Land Plot collectible/);
  });

  it("decodes custom revert data", () => {
    const data = iface.encodeErrorResult("SalesInactive", []);
    expect(decodeSaleContractRevert(data)).toMatch(/not active/i);
  });

  it("decodes EnforcedPause and ERC20 allowance errors", () => {
    const pause = iface.encodeErrorResult("EnforcedPause", []);
    expect(decodeSaleContractRevert(pause)).toMatch(/paused/i);
    const allowance = iface.encodeErrorResult("ERC20InsufficientAllowance", [
      "0x0000000000000000000000000000000000000001",
      0n,
      1n,
    ]);
    expect(decodeSaleContractRevert(allowance)).toMatch(/allowance/i);
  });

  it("detects AlreadyMinted from revert data", () => {
    const data = iface.encodeErrorResult("AlreadyMinted", []);
    expect(isAlreadyMintedError({ data })).toBe(true);
    expect(decodeSaleContractRevert(data)).toMatch(/Someone else just bought/i);
  });
});