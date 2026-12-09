import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import { PlotActivationApiError } from "@/lib/plot-activation-api";

export type PlotActivationErrorPhase =
  | "unauthorized"
  | "invalid_input"
  | "not_owner"
  | "already_active"
  | "nonce_used"
  | "challenge_expired"
  | "tasks_incomplete"
  | "plot_not_activated"
  | "ownership_check_unavailable"
  | "plot_nft_unconfigured"
  | "wallet_not_linked"
  | "network"
  | "invalid_response"
  | "generic";

export type PlotActivationErrorUi = {
  phase: PlotActivationErrorPhase;
  title: string;
  description: string;
  action?: "sign_in" | "check_plot_id" | "retry_challenge" | "switch_wallet" | "try_later" | "retry";
  blockRetry?: boolean;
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
    case "already_activated":
      return {
        phase: "already_active",
        title: ACTIVATION_COPY.states.alreadyActivated.title,
        description: ACTIVATION_COPY.errors.alreadyClaimed,
        action: "retry",
      };
    case "plot_not_activated":
      return {
        phase: "plot_not_activated",
        title: "",
        description: ACTIVATION_COPY.buildingPicker.emptyBody,
        action: "retry",
      };
    case "ownership_check_unavailable":
      return {
        phase: "ownership_check_unavailable",
        title: "",
        description: ACTIVATION_COPY.errors.ownership_check_unavailable,
        action: "try_later",
        blockRetry: true,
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
    case "tasks_incomplete":
      return {
        phase: "tasks_incomplete",
        title: "",
        description: ACTIVATION_COPY.errors.tasks_incomplete,
        action: "retry",
      };
    case "wallet_not_linked":
      return {
        phase: "wallet_not_linked",
        title: "",
        description: ACTIVATION_PENDING_COPY.walletNotLinked,
        action: "retry_challenge",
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