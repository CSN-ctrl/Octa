/**
 * Re-exports Docs Messaging modules and app-only routing / SEO constants.
 * Production UI copy: `src/lib/activation-copy.ts` + `src/lib/eligibility-copy.ts`.
 */

export {
  ACTIVATION_COPY,
  ACTIVATION_TERMS_VERSION,
  type ActivationCopy,
  type ActivationTermsVersion,
} from "@/lib/activation-copy";

export { ELIGIBILITY_COPY, ELIGIBILITY_TASKS, type EligibilityCopy } from "@/lib/eligibility-copy";

/** Footer legal routes for activation disclosures. */
export const ACTIVATION_LEGAL_HREFS = {
  termsOfSale: "/terms",
  activationTerms: "/terms",
  privacy: "/privacy",
  cookies: "/cookies",
  compliance: "/compliance",
} as const;

/** Non–user-facing or route/meta strings (not part of Docs drop-in modules). */
export const ACTIVATION_PENDING_COPY = {
  seo: {
    activateTitle: "Activate the item included with your collectible",
    activateDescription:
      "Complete required tasks to activate the matching plot, permit or building on Sarakt. Holder benefit included with the collectible.",
    mineTitle: "My activated items | Sarakt",
    mineDescription: "View items activated on Sarakt for collectibles you hold.",
  },

  myPlotsPageTitle: "My activated items",

  accountSessionRequired: "Sign in to your Octa account to continue activation.",

  accountSessionCta: "Sign in",

  metadataUnavailable: "Collectible details could not be loaded.",

  inventoryLoading: "Loading collectibles…",

  myPlotsEmpty: "No activated items yet. Use the activation page when you are ready.",

  invalidServerResponse: "Unexpected server response. Try again later.",

  activatableCollectibleTypes: ["Land Plot", "Permit", "Building"] as const,

  walletLinkUnavailable:
    "Wallet verification isn't available yet. Try again when the server enables wallet link.",

  termsVersionMismatch:
    "Activation terms were updated. Refresh this page, review the latest activation terms, and accept again.",

  walletNotLinked:
    "Link this wallet to your Sarakt account before activating. Complete wallet verification below, then try again.",

  profileOptionsUnavailable:
    "Profile options aren't available right now. Try again later.",

  profileInvalidInput:
    "Enter a display name and choose from the available race and avatar options.",

  profileChoiceNoLongerAvailable:
    "That option is no longer available. Pick again from the list.",

  profileSavedChoiceDisabled:
    "Your saved profile choice is no longer available. Select a new option.",
} as const;

/** Wave 1 permit sub-types (tests / fixtures only). */
export const WAVE1_PERMIT_SUBTYPES = [
  "Freedman Seal",
  "Artisan Tamga",
  "Bagatur Noble Charter",
] as const;

/** Wave 1 building sub-types (tests / fixtures only). */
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