/**
 * Sarakt activation page copy (Wave 1). Single drop-in module for Docs Messaging.
 * DRAFT: not approved for publication. Replace this file wholesale when docs ships updates.
 */

export const ACTIVATION_COPY = {
  intro: {
    title: "Activate on Sarakt",
    tagline:
      "Sarakt collectibles can unlock a free matching plot, permit or building on Sarakt. Complete the required tasks, then activate. Activation is optional.",
    collectibleDescription:
      "Collectible in the fictional Sarakt universe, issued by Octa Investment Group",
    optionalNote:
      "Your NFT stays in your wallet. Activation links your collectible to your Sarakt account.",
  },

  steps: {
    connectWallet: {
      title: "Connect your wallet",
      body: "Connect the wallet that holds your collectible on Base.",
      cta: "Connect wallet",
    },
    signIn: {
      title: "Sign in with your wallet",
      body: "Sign a message to show the wallet is yours. Signing is not a payment and does not move your NFT.",
      cta: "Sign in",
    },
    ownedItems: {
      title: "Your collectibles",
      body: "Choose your collectible to activate on Sarakt.",
      empty: "No collectibles found in this wallet.",
    },
    activate: {
      title: "Activate",
      body: "Activate your free matching item on Sarakt and link it to your account.",
      cta: "Activate on Sarakt",
    },
  },

  success: {
    title: "Activated on Sarakt",
    body: "Your collectible is now linked to your Sarakt account.",
    cta: "Go to my account",
  },

  transferNotice:
    "If this NFT is transferred, the new holder signs in with their wallet and activates it again. The previous holder's activation ends.",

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
      title: "No collectible in this wallet",
      body: "This wallet does not hold a Sarakt collectible. Connect a different wallet, or come back once you hold one.",
    },
    alreadyActivated: {
      title: "Already activated",
      body: "This collectible is already linked to your Sarakt account.",
    },
    activating: {
      title: "Activating",
      body: "Linking your collectible. This can take a moment.",
    },
  },

  errors: {
    unauthorized: "You are not signed in. Sign in with your wallet and try again.",
    invalidInput: "Invalid input, or this NFT is not a Sarakt collectible.",
    notOwner: "This wallet does not hold this collectible.",
    alreadyActive: "This collectible is already activated on Sarakt.",
    alreadyActivated: "This collectible is already activated on Sarakt.",
    plotNotActivated: "Activate a plot first, then attach this item to that plot.",
    ownershipCheckUnavailable:
      "We couldn't check your wallet right now, please try again.",
    signatureUsed: "This signature was already used. Sign again to continue.",
    challengeExpired: "The sign-in request expired. Start again and sign a new message.",
    notConfigured: "Activation is not configured yet. Please try again later.",
    network: "Network error. Check your connection and try again.",
    tasksIncomplete: "Complete the remaining required tasks first.",
    walletNotLinked:
      "Link this wallet to your Sarakt account before activating. Complete wallet verification below, then try again.",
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
      body: "Your collectible is activated. Its title certificate is not ready yet and will appear here once it is.",
    },
  },

  whatsNext:
    "What's next: your item is linked to your Sarakt account. You can apply for a permit as that step opens.",

  walletLink: {
    errors: {
      invalidSignature: "Wallet signature could not be verified. Sign the message again.",
      domainMismatch: "This sign-in message does not match the expected site. Try again from sarakt.com.",
      chainMismatch: "Your wallet signed for a different network. Switch to the configured network and try again.",
      nonceExpiredOrUsed:
        "That sign-in request expired or was already used. Sign again with a fresh message.",
      addressLinkedToOtherUser:
        "This wallet is already linked to another Sarakt account. Connect a different wallet.",
    },
  },

  tasks: {
    sectionTitle: "Activation tasks",
    sectionBody: "Complete these tasks for this wallet to unlock activation.",
    unavailable: "Task progress is not available yet.",
    progressRequired: "{completed} of {total} required tasks done",
    requiredLabel: "Required",
    optionalLabel: "Optional",
    statusDone: "Done",
    statusNotDone: "Not done",
    verificationAuto: "Checked automatically",
    verificationManual: "Reviewed by the team",
    notEligibleYet:
      "Complete the remaining required tasks to activate your free plot, permit or building.",
  },

  /** DRAFT — Docs Messaging will replace flow / walkthrough / quiz copy. */
  flow: {
    stepLabels: {
      account: "Account",
      wallet: "Wallet",
      walkthrough: "Walkthrough & quiz",
      profile: "Profile",
      items: "My items",
      terms: "Terms",
      activate: "Activate",
      done: "Done",
    },
    account: {
      title: "Account and email",
      body: "Sign in and verify your email so we can link activation to your Sarakt account.",
      verifyTitle: "Verify your email",
      verifyBody: "Check your inbox for the verification link, then return here.",
      resendCta: "Resend verification email",
      resendSuccess: "Verification email sent.",
      signedInAs: "Signed in",
    },
    walkthrough: {
      title: "Sarakt activation walkthrough",
      body: "DRAFT: Short overview of collectibles, tasks, and what activation does (no map, citizenship, or node steps in Wave 1).",
      section1Title: "DRAFT: Your collectible",
      section1Body: "DRAFT: Collectibles stay in your wallet until you complete tasks and activate the free matching item on Sarakt.",
      section2Title: "DRAFT: Tasks",
      section2Body: "DRAFT: The server tracks required tasks; activation unlocks only when every required task is complete.",
      section3Title: "DRAFT: After activation",
      section3Body: "DRAFT: Your account links to the activated item; permits and buildings follow Sarakt rules on attach.",
      quizTitle: "Activation quiz",
      quizBody: "DRAFT: Answer three questions to confirm you understand the fictional nature of Sarakt access.",
      quizUnavailable: "The quiz is not available yet. You can continue when onboarding enables it.",
      quizSubmitCta: "Submit answers",
      quizRetry: "DRAFT: Some answers were not correct. Review the walkthrough and try again.",
    },
    profile: {
      title: "Your Sarakt profile",
      body: "DRAFT: Choose how you appear after activation. All fields are required.",
      displayNameLabel: "Display name",
      raceLabel: "Race",
      avatarLabel: "Avatar URL",
      saveCta: "Save profile",
      unavailable: "Profile setup is not available yet. You can continue when onboarding enables it.",
    },
    items: {
      title: "My collectibles",
      body: "Items in this wallet (type and sub-type only).",
      activationRewardLabel: "Activation reward",
    },
    terms: {
      title: "Activation terms",
      body: "DRAFT: Acceptance for Sarakt activation only — not a sale or purchase consent.",
      acceptCta: "Accept and continue",
      unavailable: "Activation terms recording is not available yet.",
      defaultVersion: "draft",
    },
    activate: {
      pickCollectible: "Choose a collectible to activate",
      pickPlotForBuilding: "Attach to an activated plot",
      activatePlotFirst: "Activate a plot first",
      buildingNeedsPlot: "Buildings must attach to a plot you have already activated on Sarakt.",
    },
    nav: {
      back: "Back",
      continue: "Continue",
      signIn: "Sign in",
    },
  },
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
    activateTitle: "Activate on Sarakt",
    activateDescription:
      "Complete tasks and link your Sarakt collectible to your account. Activation is optional.",
    mineTitle: "My activated collectibles | Sarakt",
    mineDescription: "View collectibles linked to your Sarakt account.",
  },

  myPlotsPageTitle: "My activated collectibles",

  accountSessionRequired: "Sign in to your Octa account to load your collectible list.",

  accountSessionCta: "Sign in",

  metadataUnavailable: "Collectible details could not be loaded.",

  inventoryLoading: "Loading collectibles…",

  myPlotsEmpty: "No activated collectibles yet. Use the activation page when you are ready.",

  invalidServerResponse: "Unexpected server response. Try again later.",

  activatableCollectibleTypes: ["Land Plot", "Permit", "Building"] as const,

  walletLinkUnavailable:
    "Wallet link is not available yet. The server must expose wallet sign-in endpoints before this step can complete.",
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