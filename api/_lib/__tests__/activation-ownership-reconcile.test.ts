import { afterEach, describe, expect, it, vi } from "vitest";
import { reconcileLandActivationOwnership } from "../activation-ownership-reconcile";
import * as tokenOwnership from "../token-ownership";
import * as plotNftConfig from "../plot-nft-config";

describe("reconcileLandActivationOwnership", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("deactivates when live owner does not match activation wallet", async () => {
    vi.spyOn(tokenOwnership, "readLiveTokenOwner").mockResolvedValue({
      ok: true,
      owner: "0xnewowner00000000000000000000000000000001",
    });
    vi.spyOn(plotNftConfig, "readPlotNftEnv").mockReturnValue({
      chainId: "84532",
      rpcUrl: "http://localhost",
      contractAddress: "0x568c850757082d3f6e756cd9b86e042e036b7269",
    });

    const rpc = vi.fn().mockResolvedValue({ data: 1, error: null });
    const admin = { rpc };

    const result = await reconcileLandActivationOwnership(
      admin as never,
      42,
      "0xoldowner0000000000000000000000000000000001",
    );

    expect(result).toEqual({ status: "deactivated_mismatch" });
    expect(rpc).toHaveBeenCalledWith("end_platform_activations_for_token_transfer", {
      p_chain_id: "84532",
      p_contract: "0x568c850757082d3f6e756cd9b86e042e036b7269",
      p_token_id: 42,
      p_reason: "ownership_mismatch",
    });
  });

  it("returns ownership_check_unavailable when RPC read fails", async () => {
    vi.spyOn(tokenOwnership, "readLiveTokenOwner").mockResolvedValue({
      ok: false,
      error: "ownership_check_unavailable",
    });

    const admin = { rpc: vi.fn() };
    const result = await reconcileLandActivationOwnership(admin as never, 1, "0xabc");
    expect(result).toEqual({ status: "ownership_check_unavailable" });
    expect(admin.rpc).not.toHaveBeenCalled();
  });
});