/**
 * Sarakt Wave 1 checkout copy (sarakt.com). Docs Messaging, 2026-12-06. DRAFT: not approved.
 * Drop-in for Frontend (PR CSN-ctrl/Octa#31). Plain strings; {placeholders} and [price] are filled by the UI.
 * The two Art. 16(m) boxes must be separate, unticked by default, and required before payment.
 * Accepting the Terms of Sale does not count as ticking them.
 * Decision (relayed by Sarakt CEO as Georgi's, 2026-12-06): Georgi sells as a private person,
 * not VAT-registered for Wave 1; primary sales go through the mint-on-purchase contract via
 * this checkout, in USDC on Base.
 */

/**
 * Terms version id sent with consent as termsVersion.
 * Bump this id whenever terms-of-sale.md changes.
 * The final id is set once legal review is done.
 */
export const TERMS_VERSION = "wave1-terms-draft-2026-12-06b" as const;

/** @deprecated Use TERMS_VERSION — kept for existing imports. */
export const CHECKOUT_TERMS_VERSION = TERMS_VERSION;

/**
 * Seller line shown under the Terms of Sale on checkout.
 * Placeholders are filled after legal review. Don't invent personal data.
 * Wording matches terms-of-sale.md §1.
 */
export const CHECKOUT_SELLER_LINE =
  "Seller: Georgi [Seller full legal name], a private person, [Seller address], [Seller email].";

export const CHECKOUT_COPY = {
  sellerDisclosure:
    "You're buying from Georgi [Seller full legal name] as a private seller.",
  sellerLine: CHECKOUT_SELLER_LINE,
  termsVersion: TERMS_VERSION,

  orderSummary: {
    title: "Order summary",
    itemLabel: "Item",
    typeLabel: "Type",
    quantityLabel: "Quantity",
    priceLabel: "Price",
    networkLabel: "Network",
    networkValue: "Base",
    totalLabel: "Total",
  },

  price: {
    label: "Price",
    amount: "[price] USDC on Base",
  },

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
      "A digital collectible NFT on Base. Holders may become eligible for a free Sarakt platform plot, permit or building after completing required tasks. This is not part of the purchase. The price is the price shown below, in USDC on Base.",
    priceLabel: "Price",
    totalCostLabel: "Total cost",
    totalCostBody:
      "[price] USDC on Base, plus any network (gas) fee your wallet pays on Base. We do not control the network fee.",
    paymentLabel: "Payment",
    paymentBody: "You pay in USDC on Base from your own wallet, through this checkout on sarakt.com.",
    deliveryLabel: "Delivery",
    deliveryBody:
      "After payment is confirmed, the NFT is minted and delivered to the wallet that completed checkout, when the transaction is confirmed on Base.",
    withdrawalLabel: "Right of withdrawal",
    withdrawalBody:
      "EU consumers normally have 14 days to withdraw. If you tick both boxes below, you agree to immediate delivery and acknowledge that you lose that right once the NFT is delivered. A \"Withdraw from contract here\" function is available if the right still applies.",
    modelFormLabel: "Model withdrawal form",
    modelFormBody:
      "If the right of withdrawal still applies, you can use the \"Withdraw from contract here\" function, or write to the Seller using the model form in the Terms of Sale.",
    privacyLabel: "Privacy notice",
    privacyLinkLabel: "Privacy notice",
    emailLabel: "Email address",
    emailHelper:
      "We use this to send your contract confirmation, including the withdrawal statements, on a durable medium.",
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
    cta: "Pay [price] USDC",
    disabledCta: "Pay [price] USDC",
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
      body: "The NFT is being delivered to your wallet on Base. A confirmation of this contract, including the two boxes you ticked, will be sent to you.",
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

  confirmation: {
    title: "Confirmation of your Sarakt purchase",
    intro:
      "This is your confirmation of the contract and of the withdrawal statements you gave before payment. Keep this message.",
    sellerLine: CHECKOUT_SELLER_LINE,
    purchaseLine:
      "You bought [item] for [price] USDC on Base, delivered to wallet [wallet], on [date] [time, Europe/Sofia].",
    termsLine: "This purchase is governed by the Terms of Sale.",
    termsVersionLine: `Terms version: ${TERMS_VERSION}`,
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

  confirmationEmail: {
    subject: "Your Sarakt purchase: confirmation of contract and withdrawal statements",
    heading: "Confirmation of your Sarakt purchase",
    intro:
      "This email is your confirmation, on a durable medium, of the contract and of the withdrawal statements you gave before payment. Keep this email.",
    sellerLine: CHECKOUT_SELLER_LINE,
    purchaseLine:
      "You bought [item] for [price] USDC on Base, delivered to wallet [wallet], on [date] [time, Europe/Sofia].",
    termsLine: "This purchase is governed by the Terms of Sale.",
    termsVersionLine: `Terms version: ${TERMS_VERSION}`,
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
    "The price shown is the price you pay, in USDC on Base. The Seller is not registered for VAT for Wave 1, under the Bulgarian small-enterprise exemption [legal citation to be confirmed by counsel].",
} as const;

export type CheckoutCopy = typeof CHECKOUT_COPY;
export type TermsVersion = typeof TERMS_VERSION;

/** Operational UI strings (not in docs bundle). Collectible-model checkout. */
export const CHECKOUT_UI = {
  seoTitle: "Sarakt Wave 1 collectible checkout | Sarakt",
  seoDescription:
    "Testnet checkout for Sarakt Wave 1 digital collectibles on Base Sepolia. Collectibles are separate from platform activation rewards on Sarakt.",
  pageTitle: "Sarakt Wave 1 collectible checkout",
  pageLead:
    "Purchase Wave 1 digital collectibles on Base Sepolia (testnet). Collectibles are separate from in-world activation on Sarakt.",
  collectibleEligibility:
    "Holders may become eligible for a free Sarakt platform plot, permit or building after completing required tasks. This is not part of the purchase.",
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
  backingTitle: "Land Plot collectible required",
  backingBody:
    "Minting this building collectible requires a Land Plot collectible owned by your connected wallet (on-chain rule). Select a token id below.",
  backingEmpty:
    "No Land Plot collectibles in your connected wallet are available as backing. Transfer a Land Plot collectible to this wallet, or connect the wallet that holds one.",
  backingTokenLabel: "Land Plot collectible #",
  walletVerifyStepTitle: "Verify your wallet",
  walletLinkTitle: "Verify your wallet",
  walletLinkBody:
    "Checkout consent is recorded only for wallets verified on your Sarakt account. Sign a short message with your connected wallet to link it—no plot purchase or activation required.",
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
  loadingBackingCollectibles: "Loading your Land Plot collectibles…",
  catalogPriceNote: "Prices are in USDC (6 decimals) on Base Sepolia.",
  signedInRequired: "Sign in to your Sarakt account",
  payNeverShareSeed: "Never share your seed phrase or private keys.",
  switchNetworkFailed: "Could not switch to Base Sepolia. Try manually in your wallet.",
  insufficientUsdc: "Insufficient USDC in your wallet for this purchase.",
  remainingUnavailable: "Unavailable",
  traitsHeading: "Collectible traits",
} as const;

export function payButtonLabel(priceFormatted: string, enabled: boolean): string {
  const template = enabled ? CHECKOUT_COPY.pay.cta : CHECKOUT_COPY.pay.disabledCta;
  return template.replace("[price]", priceFormatted);
}

export function fillPriceTemplate(template: string, priceFormatted: string): string {
  return template.replace("[price]", priceFormatted);
}