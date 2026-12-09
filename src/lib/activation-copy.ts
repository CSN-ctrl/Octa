/**
 * Sarakt activation page copy (Wave 1). Docs Messaging, 2026-12-06. DRAFT: not approved.
 * Drop-in for Frontend/Onboarding (PR CSN-ctrl/Octa#30). Keys and states follow
 * /workspace/onboarding/wave1-activation-user-path.md.
 *
 * Final model: the only thing for sale is the collectible. Holding it lets the
 * holder activate a matching plot, permit or building on Sarakt once eligibility
 * conditions are met. Activation is a holder benefit included with the
 * collectible, subject to conditions, at no extra cost. It is not open to
 * non-holders. It is not a sale and not ownership of land.
 *
 * Holding the collectible is checked live on Base at activation, not as a task.
 * If the collectible is transferred, the previous holder's activated item ends
 * and the new holder can activate it. Buildings and permits attach to an
 * activated plot the holder picks.
 *
 * The previous extendArea key has been removed. Do not show an extending-a-plot teaser.
 * Extending a plot is not offered in Wave 1.
 *
 * Do not use: free, reward, prize, earn a plot, get land, Land NFT, plot title,
 * or value / return / guarantee language. No "citizenship" wording.
 */
import { ELIGIBILITY_COPY, ELIGIBILITY_TASKS } from "./eligibility-copy";

/**
 * Activation-terms version id, stored by the backend with each acceptance
 * (type "activation", separate from sale TERMS_VERSION / sale_consents).
 * Bump this id whenever the activation-terms text changes.
 * The final id is set once legal review is done.
 */
export const ACTIVATION_TERMS_VERSION = "wave1-activation-terms-2026-12-06" as const;

export const ACTIVATION_COPY = {
  activationTermsVersion: ACTIVATION_TERMS_VERSION,

  intro: {
    title: "Activate the item included with your collectible",
    tagline:
      "Complete the required tasks, then activate the matching plot, permit or building on Sarakt. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost.",
    collectibleDescription:
      "A digital collectible in the fictional Sarakt universe, issued by Octa Investment Group. This is not a sale of a plot, permit or building, and not ownership of land.",
    optionalNote:
      "Your collectible stays in your wallet. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale, not ownership of land, and it carries no earnings tied to holding.",
  },

  steps: {
    connectWallet: {
      title: "Connect your wallet",
      body: "Connect the wallet that holds your collectible on Base.",
      cta: "Connect wallet",
    },
    signIn: {
      title: "Sign in with your wallet",
      body: "Sign a message to show the wallet is yours. Signing is not a payment and does not move your NFT. We will never ask for your seed phrase.",
      cta: "Sign in",
    },
    ownedItems: {
      title: "Your collectibles",
      body: "Choose the collectible whose matching item you want to activate.",
      empty: "No matching collectible found in this wallet.",
    },
    tasks: {
      title: "Required tasks",
      body: "Complete these tasks to become eligible.",
    },
    activate: {
      title: "Activate",
      body: "Activate the matching item included with your collectible.",
      cta: "Activate",
    },
  },

  taskChecklist: {
    title: "Required tasks",
    progress: "{done} of {total} tasks done",
    notEligible: "Complete the remaining steps to activate the {item} included with your collectible.",
    item: {
      plot: "plot",
      permit: "permit",
      building: "building",
    },
    progressUnavailable: "Task progress isn't available yet.",
    tasks: ELIGIBILITY_TASKS,
  },

  eligibility: ELIGIBILITY_COPY,
  eligibilityCheckbox:
    "I confirm that I am legally allowed to use Sarakt where I live, and that I am responsible for keeping my wallet and account credentials safe.",

  success: {
    title: "Activated",
    body: "Your access licence is active. You can use the matching item in Sarakt. This is not ownership of land and carries no earnings tied to holding.",
    cta: "Go to my account",
  },

  certificate: {
    notAvailable: {
      title: "Certificate not available yet",
      body: "The matching item is activated. Its certificate isn't ready yet and will appear here once it is.",
    },
  },

  whatsNext:
    "What's next: the matching item included with your collectible is activated. You can apply for a permit as that step opens.",

  transferNotice:
    "If this collectible is transferred, the previous holder's activated item ends and the new holder can activate it.",

  activated: {
    title: "Activated",
    body: "Your access licence is active. You can use the matching item in Sarakt. This is not ownership of land and carries no earnings tied to holding. If this collectible is transferred, the previous holder's activated item ends and the new holder can activate it.",
    cta: "Go to my account",
  },

  buildingPicker: {
    label: "Choose which of your activated plots this building goes on",
    title: "Choose which of your activated plots this building goes on",
    body: "A building attaches to one activated plot that you pick.",
    empty: "Activate a plot first",
    emptyBody: "A building can only be attached to an activated plot. Activate a plot first, then come back to attach this building.",
    confirmTitle: "Attach this building?",
    confirmBody: "This building will be attached to the activated plot you selected. You can confirm to continue.",
    confirmCta: "Attach to this plot",
    cancelCta: "Cancel",
  },

  permitPicker: {
    label: "Choose which of your activated plots this permit goes on",
    title: "Choose which of your activated plots this permit goes on",
    body: "A permit attaches to one activated plot that you pick.",
    empty: "Activate a plot first",
    emptyBody: "A permit can only be attached to an activated plot. Activate a plot first, then come back to attach this permit.",
    confirmTitle: "Attach this permit?",
    confirmBody: "This permit will be attached to the activated plot you selected. You can confirm to continue.",
    confirmCta: "Attach to this plot",
    cancelCta: "Cancel",
  },

  avatarPicker: {
    title: "Choose an avatar",
    helper:
      "Pick a Dulo rider preset. Zytherian Shadow Reaper avatars are shown for a later phase and are not selectable. You can't upload your own image.",
    laterPhaseLabel: "Later phase",
    laterPhaseHelper:
      "These avatars are for a later phase and are not selectable now. You can finish profile setup with a Dulo rider avatar.",
    loading: "Loading avatars…",
    empty: "No avatars available just now. Try again shortly.",
    proposedPendingArt: true,
    proposedNote:
      "Preset ids and labels are proposed and pending Art. There is no Art team sign-off yet on the final ids or images.",
    presets: [
      { id: "avatar_dulo_01", label: "Dulo rider 1", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_dulo_02", label: "Dulo rider 2", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_dulo_03", label: "Dulo rider 3", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_dulo_04", label: "Dulo rider 4", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_dulo_05", label: "Dulo rider 5", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_dulo_06", label: "Dulo rider 6", race: "Dulo rider", selectable: true, laterPhase: false },
      { id: "avatar_zytherian_01", label: "Zytherian Shadow Reaper 1", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
      { id: "avatar_zytherian_02", label: "Zytherian Shadow Reaper 2", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
      { id: "avatar_zytherian_03", label: "Zytherian Shadow Reaper 3", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
      { id: "avatar_zytherian_04", label: "Zytherian Shadow Reaper 4", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
      { id: "avatar_zytherian_05", label: "Zytherian Shadow Reaper 5", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
      { id: "avatar_zytherian_06", label: "Zytherian Shadow Reaper 6", race: "Zytherian Shadow Reaper", selectable: false, disabled: true, laterPhase: true, badge: "Later phase" },
    ],
  },

  states: {
    notConnected: {
      title: "Wallet not connected",
      body: "Connect your wallet to see your collectibles.",
    },
    wrongNetwork: {
      title: "Switch to Base",
      body: "Collectibles are on the Base network. Switch your wallet to Base to continue.",
      cta: "Switch to Base",
    },
    noEligibleNft: {
      title: "No matching collectible in this wallet",
      body: "This wallet does not hold a matching Plot, Permit or Building collectible. Connect a different wallet, or come back once you hold one.",
    },
    alreadyActivated: {
      title: "Already activated",
      body: "The matching item for this collectible is already activated for this holder.",
    },
    activating: {
      title: "Activating",
      body: "Activating the item included with your collectible. This can take a moment.",
    },
  },

  errors: {
    unauthorized: "You are not signed in. Sign in with your wallet and try again.",
    invalidInput: "Invalid input, or this NFT is not a Sarakt collectible.",
    notOwner: "This wallet does not hold this collectible.",
    notHoldingCollectible:
      "This wallet no longer holds the matching collectible. Use the wallet that holds it, or wait until you hold it again.",
    ownership_check_unavailable:
      "We couldn't confirm that this wallet holds the collectible on Base just now. Please try again shortly.",
    alreadyActive: "This item is already active.",
    alreadyClaimed: "This item has already been activated for this collectible.",
    tasks_incomplete: "The required tasks are not complete yet.",
    tasksNotComplete: "The required tasks are not complete yet.",
    notEligible: "You are not eligible to activate yet.",
    signatureUsed: "This signature was already used. Sign again to continue.",
    challengeExpired: "The sign-in request expired. Start again and sign a new message.",
    notConfigured: "Activation is not configured yet. Please try again later.",
    network: "Network error. Check your connection and try again.",
  },

  safetyNotice:
    "Octa Investment Group support will never ask for your seed phrase, private keys or wallet credentials.",

  legal: {
    lead: "Before you activate, please read our",
    termsOfSale: "Terms of Sale",
    activationTerms: "Activation terms",
    termsOfUse: "Terms of Use",
    privacy: "Privacy notice",
    cookies: "Cookie Policy",
    compliance: "Compliance disclosures",
    note: "Add working links for the Terms of Sale, activation terms, Terms of Use, privacy notice and controller details before launch, once the legal review is done.",
  },

  legalLinks: {
    lead: "Before you activate, please read our",
    activationTerms: "Activation terms",
    termsOfSale: "Terms of Sale",
    privacy: "Privacy notice",
    cookies: "Cookie Policy",
    compliance: "Compliance disclosures",
  },
} as const;

export type ActivationCopy = typeof ACTIVATION_COPY;
export type ActivationTermsVersion = typeof ACTIVATION_TERMS_VERSION;
