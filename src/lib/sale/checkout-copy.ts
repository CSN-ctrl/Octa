/**
 * Sarakt Wave 1 checkout copy (sarakt.com). Docs Messaging, 2026-12-06. DRAFT: not approved.
 * Drop-in for Frontend (PR CSN-ctrl/Octa#31). Plain strings; {placeholders} are filled by the UI.
 * Price labels use the format "{price} USDC on Base". Fill {price} from WAVE1_PRICES.usdc.
 *
 * Final model (Georgi, relayed by the CEO): this checkout sells digital collectibles
 * only (Plot, Permit and Building collectibles). It is not a sale of land, plots,
 * permits or buildings. Holding a collectible lets the holder activate a matching
 * in-world item once eligibility conditions are met. Activation is a holder benefit
 * included with the collectible, subject to conditions, at no extra cost. It is not
 * open to non-holders.
 *
 * Do not use: free, reward, prize, earn a plot, get land, Land NFT, or
 * value / return / guarantee language.
 *
 * The two Art. 16(m) boxes must be separate, unticked by default, and required before payment.
 * Accepting the Terms of Sale does not count as ticking them.
 * Seller: Georgi as a private person. Payment in USDC on Base via this checkout.
 */
import { ELIGIBILITY_COPY, ELIGIBILITY_TASKS } from "./eligibility-copy";

/**
 * Terms version id sent with consent as termsVersion.
 * Bump this id whenever terms-of-sale.md changes.
 * The final id is set once legal review is done.
 */
export const TERMS_VERSION = "wave1-terms-draft-2026-12-06b" as const;

/**
 * Seller line shown under the Terms of Sale on checkout.
 * Placeholders are filled after legal review. Don't invent personal data.
 * Wording matches terms-of-sale.md §1.
 * Network Governance notes that if Georgi is a trader, this line must not imply
 * a consumer-to-consumer sale — counsel to confirm.
 */
export const CHECKOUT_SELLER_LINE =
  "Seller: Georgi [Seller full legal name], a private person, [Seller address], [Seller email].";

/**
 * One-line holder-benefit note under the order / price.
 * Formerly CHECKOUT_REWARD_NOTE.
 */
export const CHECKOUT_BENEFIT_NOTE =
  "Holding this collectible lets you activate a matching plot, permit or building on Sarakt once the eligibility conditions are met. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost.";

/** Own line: what happens to an activated item if the collectible is transferred. */
export const CHECKOUT_TRANSFER_LINE =
  "If you transfer this collectible, your activated item ends and the new holder can activate it.";


/**
 * Wave 1 list prices, confirmed against release-plan.md and the CEO's relayed figures.
 * Euro amounts match the CEO's list. USDC amounts are taken only where
 * release-plan.md already states them. Do not compute an exchange rate here.
 * The plan notes that its USDC figures use €1 = 1.08 USDC and should be
 * rechecked at launch. Checkout fills {price} from the usdc field.
 */
export type Wave1Price = {
  label: string;
  eur: number;
  /** USDC from release-plan.md, or null if that document has no USDC figure. */
  usdc: number | null;
};

export const WAVE1_PRICES = {
  plot: { label: "Plot collectible", eur: 100, usdc: 108 },
  "permit.freedman_seal": { label: "Freedman Seal", eur: 15, usdc: 16.2 },
  "permit.artisan_tamga": { label: "Artisan Tamga", eur: 35, usdc: 37.8 },
  "permit.bagatur_noble_charter": { label: "Bagatur Noble Charter", eur: 75, usdc: 81 },
  "building.felt_yurt": { label: "Felt Yurt", eur: 35, usdc: 37.8 },
  "building.horse_corral": { label: "Horse Corral", eur: 55, usdc: 59.4 },
  "building.kurgan_granary": { label: "Kurgan Granary", eur: 85, usdc: 91.8 },
  "building.tannery": { label: "Tannery", eur: 115, usdc: 124.2 },
  "building.steppe_forge": { label: "Steppe Forge", eur: 150, usdc: 162 },
  "building.bagatur_barracks": { label: "Bagatur Barracks", eur: 210, usdc: 226.8 },
  "building.aul_palisade": { label: "Aul Palisade", eur: 240, usdc: 259.2 },
  "building.caravan_waystation": { label: "Caravan Waystation", eur: 275, usdc: 297 },
} as const satisfies Record<string, Wave1Price>;

export type Wave1PriceKey = keyof typeof WAVE1_PRICES;

export const CHECKOUT_COPY = {
  sellerDisclosure:
    "You're buying from Georgi [Seller full legal name].",
  sellerLine: CHECKOUT_SELLER_LINE,
  termsVersion: TERMS_VERSION,

  orderSummary: {
    title: "Order summary",
    itemLabel: "Collectible",
    typeLabel: "Type",
    typeValues: {
      plot: "Plot collectible",
      permit: "Permit collectible",
      building: "Building collectible",
    },
    quantityLabel: "Quantity",
    priceLabel: "Price",
    networkLabel: "Network",
    networkValue: "Base",
    totalLabel: "Total",
  },

  price: {
    label: "Price",
    amount: "{price} USDC on Base",
  },

  benefitNote: CHECKOUT_BENEFIT_NOTE,
  transferLine: CHECKOUT_TRANSFER_LINE,

  termsLink: {
    label: "Terms of Sale",
    prefix: "This purchase is governed by the",
    suffix: ".",
  },

  preContract: {
    title: "Information about this purchase",
    intro:
      "Please read this information before you pay. It is also in the Terms of Sale.",
    sellerLabel: "Seller",
    sellerValue: CHECKOUT_SELLER_LINE,
    characteristicsLabel: "What you are buying",
    characteristicsBody:
      "A digital collectible NFT on Base, including its artwork and attributes, as described on the listing. This is the only thing for sale. It is not a sale of a plot, permit or building, and not ownership of land. The price is the price shown below, in USDC on Base.",
    benefitLabel: "Holder benefit",
    benefitBody: CHECKOUT_BENEFIT_NOTE,
    transferLabel: "If you transfer this collectible",
    transferBody: CHECKOUT_TRANSFER_LINE,
    priceLabel: "Price",
    totalCostLabel: "Total cost",
    totalCostBody:
      "{price} USDC on Base, plus any network (gas) fee your wallet pays on Base. We do not control the network fee.",
    paymentLabel: "Payment",
    paymentBody: "You pay in USDC on Base from your own wallet, through this checkout on sarakt.com.",
    deliveryLabel: "Delivery",
    deliveryBody:
      "After payment is confirmed, the collectible NFT is minted and delivered to the wallet that completed checkout, when the transaction is confirmed on Base.",
    withdrawalLabel: "Right of withdrawal",
    withdrawalBody:
      "EU consumers normally have 14 days to withdraw. If you tick both boxes below, you agree to immediate delivery and acknowledge that you lose that right once the collectible NFT is delivered. A \"Withdraw from contract here\" function is available if the right still applies.",
    modelFormLabel: "Model withdrawal form",
    modelFormBody:
      "If the right of withdrawal still applies, you can use the \"Withdraw from contract here\" function, or write to the Seller using the model form in the Terms of Sale.",
    privacyLabel: "Privacy notice",
    privacyLinkLabel: "Privacy notice",
    emailLabel: "Email address",
    emailHelper:
      "We use this to send your contract confirmation, including the withdrawal statements, on a durable medium.",
    tasksLabel: "Required tasks to become eligible to activate",
    tasksNote:
      "The five required tasks are listed below. Holding the matching collectible is checked when you activate, not as a task. Activation is not open to non-holders.",
    tasks: ELIGIBILITY_TASKS,
  },

  buyerCountry: {
    label: "Country of residence",
    helper: "We need this for VAT.",
    required: "Select your country of residence to continue.",
  },

  waivers: {
    intro:
      "Tick both boxes yourself before you pay. They are not ticked for you. Accepting the Terms of Sale does not count as ticking them.",
    consent: {
      label: "Consent to immediate delivery",
      text: "I expressly agree that the Seller starts delivering the NFT to my wallet immediately, before the 14-day withdrawal period has ended.",
    },
    acknowledgement: {
      label: "Acknowledgement",
      text: "I acknowledge that, once the NFT has been delivered to my wallet, I lose my right to withdraw from this purchase.",
    },
  },

  pay: {
    cta: "Pay {price} USDC",
    disabledCta: "Pay {price} USDC",
    disabledHelper:
      "The Pay button stays off until you tick both boxes. They confirm immediate delivery and that you lose the 14-day right of withdrawal once the NFT is delivered to your wallet.",
  },

  states: {
    pending: {
      title: "Payment pending",
      body: "Confirm the payment in your wallet. This can take a moment. Don't close this page.",
    },
    success: {
      title: "Payment complete",
      body: "The collectible NFT is being delivered to your wallet on Base. A confirmation of this contract, including the two boxes you ticked, will be sent to you.",
      cta: "View my items",
    },
    failed: {
      title: "Payment failed",
      body: "The payment did not complete. No NFT was delivered. You can try again. If USDC left your wallet, contact support with the transaction details.",
      cta: "Try again",
    },
  },

  withdraw: {
    label: "Withdraw from contract here",
    title: "Withdraw from this contract",
    intro:
      "Use this function if you still have the right to withdraw from your purchase. If you ticked both boxes before payment and the NFT has been delivered, you have usually lost the 14-day right of withdrawal. This function stays available in case that waiver is not valid, or the right still applies for another reason.",
    steps:
      "1. Identify the purchase. 2. Confirm that you want to withdraw. 3. If you are asked to send the NFT back, you will be given the Seller's wallet address. 4. If the right applies, we refund the price in USDC without undue delay, and within 14 days of your withdrawal notice.",
    purchaseLabel: "Purchase",
    confirmCta: "Confirm withdrawal",
    successTitle: "Withdrawal notice received",
    successBody:
      "We have received your withdrawal notice. If the right applies, we will refund the price in USDC without undue delay, and within 14 days of this notice. [Any instructions for sending the NFT back will appear here.]",
    notAvailableTitle: "Withdrawal may not apply",
    notAvailableBody:
      "Our records show that you agreed to immediate delivery and that the NFT has been delivered, so the 14-day right of withdrawal may no longer apply. If you think the right still applies, you can still send a notice. This does not limit any other right you have under mandatory consumer law.",
  },

  /**
   * Docs bundle for durable-medium confirmation (email / receipt). Not rendered or sent by
   * Wave 1 `/checkout` UI — see `WAVE1_CHECKOUT_CONFIRMATION_RENDERED_IN_APP` in
   * `checkout-confirmation-fill.ts`. Use `fillWave1PurchaseLine()` when wiring backend email.
   */
  confirmation: {
    title: "Confirmation of your Sarakt purchase",
    intro:
      "This is your confirmation of the contract and of the withdrawal statements you gave before payment. Keep this message.",
    sellerLine: CHECKOUT_SELLER_LINE,
    purchaseLine:
      "You bought a digital collectible ([item]) for {price} USDC on Base, delivered to wallet [wallet], on [date] [time, Europe/Sofia]. This is not a sale of a plot, permit or building, and not ownership of land.",
    benefitLine: CHECKOUT_BENEFIT_NOTE,
    transferLine: CHECKOUT_TRANSFER_LINE,
    termsLine: "This purchase is governed by the Terms of Sale.",
    termsVersionLine: "Terms version: wave1-terms-draft-2026-12-06b",
    waiverHeading: "Right of withdrawal — statements you gave",
    waiverIntro:
      "Before payment, you ticked two separate boxes. You gave prior express consent, and you acknowledged that you lose the 14-day right of withdrawal once the NFT is delivered. The boxes were not ticked for you.",
    consentRepeat:
      "You stated: \"I expressly agree that the Seller starts delivering the NFT to my wallet immediately, before the 14-day withdrawal period has ended.\"",
    acknowledgementRepeat:
      "You stated: \"I acknowledge that, once the NFT has been delivered to my wallet, I lose my right to withdraw from this purchase.\"",
    deliveredLine:
      "Once the NFT has been delivered to your wallet, you have lost the 14-day right of withdrawal for this purchase. This does not limit any other right you have under mandatory consumer law, including if the NFT does not match its description.",
    contactLine: "Questions: [Seller email]. Support: [support contact].",
  },

  /** Same as `confirmation` — docs / backend only for Wave 1 frontend. */
  confirmationEmail: {
    subject: "Your Sarakt purchase: confirmation of contract and withdrawal statements",
    heading: "Confirmation of your Sarakt purchase",
    intro:
      "This email is your confirmation, on a durable medium, of the contract and of the withdrawal statements you gave before payment. Keep this email.",
    sellerLine: CHECKOUT_SELLER_LINE,
    purchaseLine:
      "You bought a digital collectible ([item]) for {price} USDC on Base, delivered to wallet [wallet], on [date] [time, Europe/Sofia]. This is not a sale of a plot, permit or building, and not ownership of land.",
    benefitLine: CHECKOUT_BENEFIT_NOTE,
    transferLine: CHECKOUT_TRANSFER_LINE,
    termsLine: "This purchase is governed by the Terms of Sale.",
    termsVersionLine: "Terms version: wave1-terms-draft-2026-12-06b",
    waiverHeading: "Right of withdrawal — statements you gave",
    waiverIntro:
      "Before payment, you ticked two separate boxes. You gave prior express consent, and you acknowledged that you lose the 14-day right of withdrawal once the NFT is delivered. The boxes were not ticked for you.",
    consentRepeat:
      "You stated: \"I expressly agree that the Seller starts delivering the NFT to my wallet immediately, before the 14-day withdrawal period has ended.\"",
    acknowledgementRepeat:
      "You stated: \"I acknowledge that, once the NFT has been delivered to my wallet, I lose my right to withdraw from this purchase.\"",
    deliveredLine:
      "Once the NFT has been delivered to your wallet, you have lost the 14-day right of withdrawal for this purchase. This does not limit any other right you have under mandatory consumer law, including if the NFT does not match its description.",
    withdrawLine:
      "If the right of withdrawal still applies, use \"Withdraw from contract here\" on sarakt.com, or write to the Seller.",
    contactLine: "Questions: [Seller email]. Support: [support contact].",
  },

  vatNote:
    "The price shown is the price you pay, in USDC on Base, for the collectible. The Seller is not registered for VAT for Wave 1, under the Bulgarian small-enterprise exemption [legal citation to be confirmed by counsel].",

  eligibility: ELIGIBILITY_COPY,
} as const;

export type CheckoutCopy = typeof CHECKOUT_COPY;
export type TermsVersion = typeof TERMS_VERSION;

/** Operational UI strings (not in docs bundle). */
export const CHECKOUT_UI = {
  seoTitle: "Sarakt Wave 1 collectible checkout | Sarakt",
  seoDescription:
    "Testnet checkout for Sarakt Wave 1 digital collectibles on Base Sepolia. Holder benefits and activation are separate from this purchase.",
  pageTitle: "Sarakt Wave 1 collectible checkout",
  pageLead:
    "Purchase Wave 1 digital collectibles on Base Sepolia (testnet). Activation on Sarakt is a separate holder benefit after eligibility conditions are met.",
  testnetBadge: "Base Sepolia testnet",
  saleUnavailable: "Sale not available yet",
  saleUnavailableDetail: "Checkout is not configured on this environment. Please check back soon.",
  notYetOnSale: "Not yet on sale",
  notYetOnSaleDetail:
    "Checkout is paused until seller details in the Terms of Sale are finalized.",
  connectWallet: "Connect your wallet",
  safetyNotice:
    "Octa Investment Group support will never ask for your seed phrase, private keys or wallet credentials.",
  signInTitle: "Sign in to your Sarakt account",
  signInBody: "An account session is required to record sale consent before payment.",
  signInCta: "Sign in",
  pickCollectibleTitle: "Choose a collectible",
  catalogLoading: "Loading Wave 1 collectibles…",
  soldOut: "Unavailable",
  waveClosed: "Unavailable",
  termsPath: "/terms",
  privacyPath: "/privacy",
  wrongNetworkTitle: "Switch to Base Sepolia",
  wrongNetworkBody: "This checkout uses Base Sepolia (testnet). Switch your wallet network to continue.",
  switchNetworkCta: "Switch network",
  consentSubmit: "Confirm consent",
  backingTitle: "Plot collectible required",
  backingBody:
    "Minting this building collectible requires a Plot collectible held by your connected wallet (on-chain rule). Select a token id below.",
  backingEmpty:
    "No Plot collectibles in your connected wallet are available as backing. Transfer a Plot collectible to this wallet, or connect the wallet that holds one.",
  backingTokenLabel: "Plot collectible #",
  walletVerifyStepTitle: "Verify your wallet",
  walletLinkTitle: "Verify your wallet",
  walletLinkBody:
    "Checkout consent is recorded only for wallets verified on your Sarakt account. Sign a short message with your connected wallet to link it.",
  walletLinkCta: "Verify this wallet",
  walletLinkBusy: "Waiting for wallet signature…",
  walletLinkSuccess: "Wallet verified for your account",
  walletVerificationUnavailable:
    "Wallet verification isn't available yet. Pay stays disabled until the wallet-link API is deployed.",
  myItemsPath: "/plots/mine",
  connectedWalletPrefix: "Connected:",
  signedInLabel: "Signed in to Sarakt",
  catalogErrorTitle: "Could not load catalog",
  retryCta: "Retry",
  remainingSuffix: "remaining",
  selectCollectiblePrompt: "Select a collectible to continue.",
  paymentCardTitle: "Payment",
  paymentCardLead: "USDC on Base Sepolia (testnet). Never share your seed phrase.",
  approvingUsdc: "Approving USDC…",
  purchasingCollectible: "Purchasing collectible…",
  processing: "Processing…",
  approveTxLabel: "Approve",
  purchaseTxLabel: "Purchase",
  tokenIdLabel: "Collectible token ID:",
  consentRecorded: "Consent recorded",
  loadingBackingCollectibles: "Loading your Plot collectibles…",
  catalogPriceNote:
    "Catalog amounts are estimates until your wallet is connected and an on-chain quote succeeds.",
  catalogEstimateLabel: "(catalog estimate)",
  quoteLoading: "Fetching on-chain USDC price…",
  quoteFailed: "Could not fetch on-chain USDC price. Pay stays disabled until the quote succeeds.",
  quoteRefreshing: "On-chain price expired. Refreshing quote…",
  signedInRequired: "Sign in to your Sarakt account",
  payNeverShareSeed: "Never share your seed phrase or private keys.",
  switchNetworkFailed: "Could not switch to Base Sepolia. Try manually in your wallet.",
  insufficientUsdc: "Insufficient USDC in your wallet for this purchase.",
  remainingUnavailable: "Unavailable",
  traitsHeading: "Collectible traits",
} as const;

export const PRICE_TOKEN = "{price}" as const;

export function fillPriceTemplate(template: string, priceFormatted: string): string {
  return template.split(PRICE_TOKEN).join(priceFormatted);
}

export function payButtonLabel(priceFormatted: string, enabled: boolean): string {
  const template = enabled ? CHECKOUT_COPY.pay.cta : CHECKOUT_COPY.pay.disabledCta;
  return fillPriceTemplate(template, priceFormatted);
}

/** Walk a copy tree and return every string value containing `{price}`. */
export function collectCopyStringsWithPrice(root: unknown): string[] {
  const out: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") {
      if (value.includes(PRICE_TOKEN)) out.push(value);
      return;
    }
    if (value && typeof value === "object") {
      for (const child of Object.values(value)) walk(child);
    }
  };
  walk(root);
  return out;
}