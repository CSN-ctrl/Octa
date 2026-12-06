import { ACTIVATION_COPY, ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import { PlotActivationApiError } from "@/lib/plot-activation-api";

export type PlotActivationErrorPhase =
  | "unauthorized"
  | "invalid_input"
  | "not_owner"
  | "already_active"
  | "nonce_used"
  | "challenge_expired"
  | "plot_nft_unconfigured"
  | "network"
  | "invalid_response"
  | "generic";

export type PlotActivationErrorUi = {
  phase: PlotActivationErrorPhase;
  title: string;
  description: string;
  action?: "sign_in" | "check_plot_id" | "retry_challenge" | "switch_wallet" | "try_later" | "retry";
};

export function resolvePlotActivationError(err: unknown): PlotActivationErrorUi {
  if (!(err instanceof PlotActivationApiError)) {
    return {
      phase: "generic",
      title: "",
      description: ACTIVATION_COPY.errors.network,
      action: "retry",
    };
  }

  if (err.code === "network_error" || err.status === 0) {
    return {
      phase: "network",
      title: "",
      description: ACTIVATION_COPY.errors.network,
      action: "retry",
    };
  }

  if (err.code === "invalid_json" || err.code === "invalid_response") {
    return {
      phase: "invalid_response",
      title: "",
      description: ACTIVATION_PENDING_COPY.invalidServerResponse,
      action: "retry",
    };
  }

  switch (err.code) {
    case "unauthorized":
      return {
        phase: "unauthorized",
        title: "",
        description: ACTIVATION_COPY.errors.unauthorized,
        action: "sign_in",
      };
    case "invalid_input":
      return {
        phase: "invalid_input",
        title: "",
        description: ACTIVATION_COPY.errors.invalidInput,
        action: "check_plot_id",
      };
    case "not_owner":
      return {
        phase: "not_owner",
        title: "",
        description: ACTIVATION_COPY.errors.notOwner,
        action: "switch_wallet",
      };
    case "already_active":
      return {
        phase: "already_active",
        title: ACTIVATION_COPY.states.alreadyActivated.title,
        description: ACTIVATION_COPY.errors.alreadyActive,
        action: "retry",
      };
    case "nonce_used":
      return {
        phase: "nonce_used",
        title: "",
        description: ACTIVATION_COPY.errors.signatureUsed,
        action: "retry_challenge",
      };
    case "challenge_expired":
      return {
        phase: "challenge_expired",
        title: "",
        description: ACTIVATION_COPY.errors.challengeExpired,
        action: "retry_challenge",
      };
    case "plot_nft_unconfigured":
      return {
        phase: "plot_nft_unconfigured",
        title: "",
        description: ACTIVATION_COPY.errors.notConfigured,
        action: "try_later",
      };
    default:
      return {
        phase: "generic",
        title: "",
        description: err.message || ACTIVATION_PENDING_COPY.invalidServerResponse,
        action: "retry",
      };
  }
}