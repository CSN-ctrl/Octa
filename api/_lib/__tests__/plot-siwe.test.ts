import { Wallet } from "ethers";
import { describe, expect, it } from "vitest";
import { DOCUMENTED_SIWE_TEST_VECTOR } from "../node-siwe";
import { preparePlotSiweMessage, verifyPlotActivateSiwe } from "../plot-siwe";

describe("plot activation SIWE", () => {
  it("round-trips challenge verification", async () => {
    const wallet = new Wallet(DOCUMENTED_SIWE_TEST_VECTOR.privateKey);
    const params = {
      plotId: 42,
      walletAddress: wallet.address,
      nonce: "abc123def456abc123def456abc123de",
      issuedAt: "2026-06-01T12:00:00.000Z",
      expirationTime: "2026-06-01T12:10:00.000Z",
      joinDomain: "https://www.sarakt.com",
      chainId: "8453",
    };
    const message = preparePlotSiweMessage(params);
    const signature = await wallet.signMessage(message);
    const verified = await verifyPlotActivateSiwe(
      message,
      signature,
      params,
      new Date("2026-06-01T12:01:00.000Z"),
    );
    expect(verified).toEqual({ ok: true, address: wallet.address.toLowerCase() });
  });
});