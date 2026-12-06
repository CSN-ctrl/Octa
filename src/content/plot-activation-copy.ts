/**
 * Sarakt activation page copy (Wave 1). Docs Messaging, 2026-12-06. DRAFT: not approved for publication.
 * Drop-in for Frontend/Onboarding. Based on release-plan.md and Network Governance review 2026-12-05.
 */

export const ACTIVATION_COPY = {
  intro: {
    title: "Activate your Sarakt plot title",
    tagline: "Link your plot title to your Sarakt account. Activation is optional.",
    plotDescription:
      "Plot title in the fictional Sarakt universe, issued by Octa Investment Group",
    optionalNote:
      "Your NFT stays in your wallet. Activation only links it to your Sarakt account.",
  },

  steps: {
    connectWallet: {
      title: "Connect your wallet",
      body: "Connect the wallet that holds your plot title on Base.",
      cta: "Connect wallet",
    },
    signIn: {
      title: "Sign in with your wallet",
      body: "Sign a message to show the wallet is yours. Signing is not a payment and does not move your NFT.",
      cta: "Sign in",
    },
    ownedItems: {
      title: "Your plot titles",
      body: "Choose the plot title you want to activate.",
      empty: "No plot titles found in this wallet.",
    },
    activate: {
      title: "Activate",
      body: "Link this plot title to your Sarakt account.",
      cta: "Activate plot title",
    },
  },

  success: {
    title: "Plot title activated",
    body: "Your plot title is now linked to your Sarakt account.",
    cta: "Go to my account",
  },

  transferNotice:
    "If this NFT is transferred, the new holder signs in with their wallet and activates it again. The previous holder's activation ends. The permit stays with the plot.",

  states: {
    notConnected: {
      title: "Wallet not connected",
      body: "Connect your wallet to see your plot titles.",
    },
    wrongNetwork: {
      title: "Switch to Base",
      body: "Plot titles are on the Base network. Switch your wallet to Base to continue.",
      cta: "Switch to Base",
    },
    noEligibleNft: {
      title: "No plot title in this wallet",
      body: "This wallet does not hold a Sarakt plot title. Connect a different wallet, or come back once you hold one.",
    },
    alreadyActivated: {
      title: "Already activated",
      body: "This plot title is already linked to your Sarakt account.",
    },
    activating: {
      title: "Activating",
      body: "Linking your plot title. This can take a moment.",
    },
  },

  errors: {
    unauthorized: "You are not signed in. Sign in with your wallet and try again.",
    invalidInput: "Invalid input, or this is not a Land Plot.",
    notOwner: "This wallet does not hold this plot title.",
    alreadyActive: "This plot title is already active.",
    signatureUsed: "This signature was already used. Sign again to continue.",
    challengeExpired: "The sign-in request expired. Start again and sign a new message.",
    notConfigured: "Activation is not configured yet. Please try again later.",
    network: "Network error. Check your connection and try again.",
  },

  safetyNotice:
    "Octa Investment Group support will never ask for your seed phrase, private keys or wallet credentials.",

  legalLinks: {
    lead: "Before you activate, please read our",
    terms: "Terms of Service",
    privacy: "Privacy Policy",
    cookies: "Cookie Policy",
    compliance: "Compliance disclosures",
  },

  eligibilityCheckbox:
    "I confirm that I am legally allowed to use Sarakt where I live, and that I am responsible for keeping my wallet and account credentials safe.",

  certificate: {
    notAvailable: {
      title: "Title certificate not available yet",
      body: "Your plot title is activated. Its title certificate isn't ready yet and will appear here once it is.",
    },
  },

  whatsNext:
    "What's next: your plot is linked to your Sarakt account. Next you can confirm its location and apply for a permit as those steps open.",

  extendArea: "Coming soon",
} as const;

export type ActivationCopy = typeof ACTIVATION_COPY;

/** Footer Legal routes (`src/components/Footer.tsx` legalLinks). */
export const ACTIVATION_LEGAL_HREFS = {
  terms: "/terms",
  privacy: "/privacy",
  cookies: "/cookies",
  compliance: "/compliance",
} as const;

/** UI-only strings not yet in docs draft. */
export const ACTIVATION_PENDING_COPY = {
  seo: {
    activateTitle: "Activate plot title | Sarakt",
    activateDescription:
      "Link your Sarakt plot title to your account. Activation is optional.",
    mineTitle: "My activated plot titles | Sarakt",
    mineDescription: "View plot titles linked to your Sarakt account.",
  },

  myPlotsPageTitle: "My activated plot titles",

  accountSessionRequired:
    "Sign in to your Octa account to load your title list.",

  accountSessionCta: "Sign in",

  viewOnlyBadge: "View only",

  metadataUnavailable: "Title details could not be loaded.",

  inventoryLoading: "Loading plot titles…",

  myPlotsEmpty:
    "No activated Land Plot titles yet. Use the activation page when you are ready.",

  invalidServerResponse: "Unexpected server response. Try again later.",

  landPlotTypeLabel: "Land Plot",
} as const;

/** Wave 1 permit sub-types (display / fixtures only). */
export const WAVE1_PERMIT_SUBTYPES = [
  "Freedman Seal",
  "Artisan Tamga",
  "Bagatur Noble Charter",
] as const;

/** Wave 1 building sub-types (display / fixtures only). */
export const WAVE1_BUILDING_SUBTYPES = [
  "Felt Yurt",
  "Horse Corral",
  "Kurgan Granary",
  "Tannery",
  "Steppe Forge",
  "Bagatur Barracks",
  "Aul Palisade",
  "Caravan Waystation",
] as const;