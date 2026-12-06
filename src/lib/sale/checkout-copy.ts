import { ACTIVATION_COPY } from "@/lib/activation-copy";

export const CHECKOUT_TERMS_VERSION = "sarakt-wave1-terms-draft-2026-12-06";

export const CHECKOUT_COPY = {
  pageTitle: "Sarakt Wave 1 checkout",
  pageLead:
    "Acquire plot titles, permits and buildings in the fictional Sarakt universe, issued by Octa Investment Group. Testnet only.",
  testnetBadge: "Base Sepolia testnet",
  saleUnavailable: "Sale not available yet",
  saleUnavailableDetail: "Wave 1 checkout is not configured on this environment. Please check back soon.",
  connectWallet: "Connect your wallet",
  safetyNotice: ACTIVATION_COPY.safetyNotice,
  signInTitle: "Sign in to your Sarakt account",
  signInBody: "An account session is required to record sale consent before payment.",
  signInCta: "Sign in",
  pickItemTitle: "Choose an item",
  buildingsNeedPlot:
    "This building item requires a plot title you already hold in your wallet. Pick one below.",
  noLandPlots:
    "No plot titles found for this wallet. You need at least one plot title before you can buy a building item.",
  consentTitle: "Consent and terms",
  termsLinkLabel: "Terms of Sale",
  termsPath: "/terms",
  termsAcceptLabel:
    "I have read and accept the Sarakt Wave 1 Terms of Sale that apply to this purchase.",
  waiverExpress:
    "I expressly agree that the Seller starts delivering the NFT to my wallet immediately, before the 14-day withdrawal period has ended.",
  waiverAck:
    "I acknowledge that, once the NFT has been delivered to my wallet, I lose my right to withdraw from this purchase.",
  consentSubmit: "Confirm consent",
  payCta: "Pay with USDC",
  wrongNetworkTitle: "Switch to Base Sepolia",
  wrongNetworkBody: "Wave 1 checkout uses Base Sepolia (testnet). Switch your wallet network to continue.",
  switchNetworkCta: "Switch network",
  soldOut: "Sold out",
  waveClosed: "Wave closed",
  activateLandCta: "Activate plot title",
  activateLandPath: "/plots/activate",
  walletLinkTitle: "Verify your wallet",
  walletLinkBody:
    "Checkout consent is recorded only for wallets verified on your Sarakt account. Connect this wallet, sign in to Sarakt, then complete wallet sign-in on the plot activation page so we can link it to your account.",
  walletLinkCta: "Open plot activation",
} as const;

/** Seller block — placeholders until legal confirms canonical copy. */
export const CHECKOUT_SELLER_LINE =
  // TODO(docs): pending canonical copy — seller legal name, address and contact email.
  "Seller: [Seller full legal name], a private person ([contact email])";