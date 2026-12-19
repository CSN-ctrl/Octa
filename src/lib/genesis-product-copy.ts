/** Centralized Genesis product copy — Wave 1 (Sprint 1 compliance pack). */

import { getDepositNetworkId } from "@/config/blockchain-profile";
import { depositAssetSymbol, isAvaxDepositNetwork } from "@/lib/networks";
import type { PermitApplicationRecord } from "@/lib/permits-api-contract";
import { labelForPermitType } from "@/lib/permit-types";

export const GENESIS_PLOTS_TOTAL = 25;
export const EXPAT_TEMP_UNITS_TOTAL = 100;
export const BASIC_RESIDENTIAL_PLOT_CAP = 5_000;
/** @deprecated use BASIC_RESIDENTIAL_PLOT_CAP */
export const BASIC_RESIDENTIAL_OWNER_CAP = BASIC_RESIDENTIAL_PLOT_CAP;

/** Internal reference only — do not surface issuer/seller strings in Wave 1 UI. */
export const ORG_NAME = "Octa Investment Group";

export const BASIC_RESIDENTIAL_PRIZE_HEADLINE = "Included for the first 5,000 plots sold";
export const BASIC_RESIDENTIAL_PRIZE_DETAIL_ONE =
  "One basic residential unit per qualifying plot, once the plot's permit is approved";
export const BASIC_RESIDENTIAL_PRIZE_DETAIL_TWO =
  "Counted per plot, not per owner. Plots #1–5,000 qualify after permit approval";
export const BASIC_RESIDENTIAL_PRIZE_LIMITATION =
  "Limited to the first 5,000 plots sold with an approved residential permit";

export const EXPAT_PATH_LOCKED_TITLE = "Expat path: not open yet";

/** How It Works section (Pioneers /ilo strip and docs overview). */
export const HOW_IT_WORKS_COPY = {
  badge: "How It Works",
  title: "How Sarakt works",
  intro:
    "Sarakt is the Genesis world of Chaos Star Universe. Wave 1 offers 25 Plot, 25 Permit and 25 Building collectibles, recorded on-chain on Base. Holding one lets you activate a matching item on Sarakt: a holder benefit included with the collectible, subject to conditions, at no extra cost.",
  steps: {
    connect: {
      title: "Connect your wallet",
      body: "Sign up with email and connect an EVM wallet that supports Base.",
    },
    buyPlot: {
      title: "Get a Plot collectible",
      body: "Choose a Plot collectible and pay in USDC on Base at checkout on sarakt.com.",
    },
    applyPermit: {
      title: "Activate and attach",
      body: "Once the eligibility conditions are met, activate your plot. Permits and buildings attach to an activated plot you choose.",
    },
    build: {
      title: "Build",
      body: "Build according to your approved permit status.",
    },
  },
} as const;

/** Wave 1 collectibles (How It Works prizes strip — no award mechanics). */
export const PRIZES_COPY = {
  sectionTitle: "Wave 1 collectibles",
  sectionIntro:
    "Plot, Permit and Building collectibles. Holding one lets you activate a matching item on Sarakt once the eligibility conditions are met.",
} as const;

/** Per-plot basic unit claim UI (legacy server flows). */
export const BASIC_UNIT_COPY = {
  claimable: {
    title: "Basic residential unit available",
    body: "This plot is among the first 5,000 plots and has an approved residential permit, so it qualifies for one basic residential unit.",
    cta: "Claim basic unit",
  },
  claimed: {
    title: "Basic unit claimed",
    body: "One basic residential unit is assigned to this plot.",
  },
  notEligible: {
    body: "Basic residential units are limited to the first 5,000 plots with an approved residential permit.",
  },
} as const;

/** Expat path, locked (gate = server expat_open). */
export const EXPAT_LOCKED_COPY = {
  banner: "Expat path: not open yet. Opening details will be announced on sarakt.com.",
  title: EXPAT_PATH_LOCKED_TITLE,
  body: "The Expat path opens after all Genesis collectibles in Wave 1 are spoken for. Until owners build, the government rents out temporary living and work units to Expats (up to 100).",
  progress: "{plotsSold} of 25 Wave 1 Plot collectibles accounted for",
  cta: "Get notified when it opens",
} as const;

/** Expat path, open (ExpatTemporaryUnitsPanel). */
export const EXPAT_OPEN_COPY = {
  banner: "The Expat path is open. Government temporary units are available to rent (up to 100).",
  cta: "Rent a temporary unit",
} as const;

/** Apply-for-permit step states. Use formatPermitCopy() to fill placeholders. */
export const PERMIT_STEP_COPY = {
  locationNeeded: {
    title: "Confirm your plot location",
    body: "Your permit can't be approved until the plot's location is confirmed. Check the location and confirm it to continue.",
    cta: "Confirm location",
  },
  ready: {
    title: "Apply for a permit",
    body: "Your location is confirmed. Submit a permit application. Approval assigns your plot's status.",
    cta: "Apply for permit",
  },
  pending: {
    title: "Permit application pending",
    body: "Your application is under review. Your plot's status will be assigned when it is approved.",
    cta: "View application",
  },
  approved: {
    title: "Permit approved: {permitType}",
    body: "Your plot is approved with {permitType} status. You can build what this status allows.",
    cta: "Start building",
  },
  approvedBasicUnit: {
    title: "Permit approved: {permitType}",
    body: "Your plot is approved with {permitType} status. This plot is one of the first 5,000 and includes one basic residential unit.",
    cta: "View basic unit",
  },
  rejected: {
    title: "Permit not approved",
    body: "Your permit application for this plot was not approved. Reason: {rejectionReason}",
    bodyNoReason: "Your permit application for this plot was not approved.",
    cta: "View plot",
  },
} as const;

export type PermitStepState = keyof typeof PERMIT_STEP_COPY;

export function formatPermitCopy(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

export function formatExpatProgressCopy(plotsSold: number): string {
  return formatPermitCopy(EXPAT_LOCKED_COPY.progress, {
    plotsSold: plotsSold.toLocaleString(),
  });
}

export function rejectedPermitMessage(rejectionReason: string | null | undefined): string {
  const copy = PERMIT_STEP_COPY.rejected;
  if (rejectionReason?.trim()) {
    return formatPermitCopy(copy.body, { rejectionReason: rejectionReason.trim() });
  }
  return copy.bodyNoReason;
}

export function permitTypeLabelForCopy(type: string | null | undefined): string {
  return labelForPermitType(type);
}

export function permitStatusLabelFromCopy(permit: PermitApplicationRecord): string {
  if (permit.status === "rejected") {
    return PERMIT_STEP_COPY.rejected.title;
  }
  if (!permit.location_confirmed && permit.status === "pending") {
    return PERMIT_STEP_COPY.locationNeeded.title;
  }
  if (permit.status === "pending") {
    return PERMIT_STEP_COPY.pending.title;
  }
  if (permit.status === "approved") {
    const permitType = permitTypeLabelForCopy(permit.assigned_type ?? permit.requested_type);
    const inBasicCap =
      permit.plot_id >= 1 &&
      permit.plot_id <= BASIC_RESIDENTIAL_PLOT_CAP &&
      (permit.assigned_type === "residential" || permit.requested_type === "residential");
    const template = inBasicCap ? PERMIT_STEP_COPY.approvedBasicUnit.title : PERMIT_STEP_COPY.approved.title;
    return formatPermitCopy(template, { permitType });
  }
  return permit.status;
}

/** Primary CTA on /ilo (Pioneers hero). */
export function getIloDepositButtonLabel(networkId: string = getDepositNetworkId()): string {
  if (isAvaxDepositNetwork(networkId)) {
    return "Deposit test AVAX";
  }
  return `Deposit ${depositAssetSymbol(networkId)}`;
}

/** Secondary helper under /ilo deposit CTA; Fuji only. */
export function getIloDepositHelperLine(networkId: string = getDepositNetworkId()): string | null {
  if (!isAvaxDepositNetwork(networkId)) {
    return null;
  }
  return "On Fuji testnet, deposits are in test AVAX and convert to xBGL through the treasury. Test AVAX has no real-world value.";
}

/** Step 1 title on /ilo how-it-works strip. */
export function getIloDepositStepTitle(_networkId: string = getDepositNetworkId()): string {
  return HOW_IT_WORKS_COPY.steps.connect.title;
}

/** Step 1 body on /ilo how-it-works strip. */
export function getIloDepositStepDescription(_networkId: string = getDepositNetworkId()): string {
  return HOW_IT_WORKS_COPY.steps.connect.body;
}

/** Invest page hero — fund line (network-aware). */
export function getPersonalFundPaymentsLine(networkId: string = getDepositNetworkId()): string {
  if (isAvaxDepositNetwork(networkId)) {
    return getIloDepositHelperLine(networkId)!;
  }
  return `Deposits in ${depositAssetSymbol(networkId)} are converted to xBGL by the treasury and held in your account balance.`;
}

/** Invest page feature bullet title. */
export function getDirectDepositFeatureTitle(networkId: string = getDepositNetworkId()): string {
  if (isAvaxDepositNetwork(networkId)) {
    return "Direct test AVAX deposit";
  }
  return `Direct ${depositAssetSymbol(networkId)} deposit`;
}

/** Invest / deposit CTAs (non-Fuji uses USDC via depositAssetSymbol). */
export function getDepositCtaLabel(networkId: string = getDepositNetworkId()): string {
  return getIloDepositButtonLabel(networkId);
}

/** @deprecated Prefer BASIC_UNIT_COPY in per-plot UI. */
export function basicResidentialPlotStatusMessage(
  row: {
    plot_id: number;
    sale_rank: number;
    approved_residential_permit: boolean;
    eligible: boolean;
    claimed?: boolean;
  },
  cap = BASIC_RESIDENTIAL_PLOT_CAP,
): string {
  if (row.claimed) {
    return BASIC_UNIT_COPY.claimed.body;
  }
  if (row.eligible) {
    return BASIC_UNIT_COPY.claimable.body;
  }
  if (row.sale_rank > cap) {
    return BASIC_UNIT_COPY.notEligible.body;
  }
  if (row.sale_rank >= 1 && row.sale_rank <= cap && !row.approved_residential_permit) {
    return `${BASIC_UNIT_COPY.notEligible.body} Confirm location and apply for a residential permit for plot #${row.plot_id}.`;
  }
  return `Plot #${row.plot_id} — eligibility pending sale rank from the server.`;
}

export const WAVE1_USDC_CHECKOUT_INTRO =
  "Wave 1 purchases are paid in USDC on Base at checkout on sarakt.com.";

export const HOMEPAGE_SEO = {
  title: "Sarakt | Chaos Star Universe Genesis World",
  description:
    "Sarakt is the Genesis world of Chaos Star Universe. Collect Wave 1 Plot, Permit and Building NFTs on Base and activate them in an open virtual world.",
  h1: "Enter Sarakt, the Genesis world of Chaos Star Universe",
  summary:
    "An open virtual world. Collect a Wave 1 Plot, Permit or Building collectible on Base and activate it as a holder benefit.",
  loadingScene: "Loading the Sarakt universe…",
} as const;