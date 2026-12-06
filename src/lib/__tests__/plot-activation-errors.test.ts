import { describe, expect, it } from "vitest";
import { PlotActivationApiError } from "@/lib/plot-activation-api";
import { resolvePlotActivationError } from "@/lib/plot-activation-errors";
import { ACTIVATION_COPY } from "@/content/plot-activation-copy";

describe("resolvePlotActivationError", () => {
  it("maps unauthorized", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(401, "unauthorized"))).toMatchObject({
      phase: "unauthorized",
      description: ACTIVATION_COPY.errors.unauthorized,
    });
  });

  it("maps invalid_input", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(400, "invalid_input"))).toMatchObject({
      phase: "invalid_input",
      description: ACTIVATION_COPY.errors.invalidInput,
    });
  });

  it("maps not_owner", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(409, "not_owner"))).toMatchObject({
      phase: "not_owner",
      description: ACTIVATION_COPY.errors.notOwner,
    });
  });

  it("maps already_active", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(409, "already_active"))).toMatchObject({
      phase: "already_active",
      description: ACTIVATION_COPY.errors.alreadyActive,
    });
  });

  it("maps nonce_used to signatureUsed copy", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(409, "nonce_used"))).toMatchObject({
      phase: "nonce_used",
      description: ACTIVATION_COPY.errors.signatureUsed,
    });
  });

  it("maps challenge_expired", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(410, "challenge_expired"))).toMatchObject({
      phase: "challenge_expired",
      description: ACTIVATION_COPY.errors.challengeExpired,
    });
  });

  it("maps plot_nft_unconfigured to notConfigured copy", () => {
    expect(
      resolvePlotActivationError(new PlotActivationApiError(503, "plot_nft_unconfigured")),
    ).toMatchObject({
      phase: "plot_nft_unconfigured",
      description: ACTIVATION_COPY.errors.notConfigured,
    });
  });

  it("maps network_error", () => {
    expect(resolvePlotActivationError(new PlotActivationApiError(0, "network_error"))).toMatchObject({
      phase: "network",
      description: ACTIVATION_COPY.errors.network,
    });
  });
});