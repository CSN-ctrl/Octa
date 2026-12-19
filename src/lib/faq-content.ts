import { OFFICIAL_COMPANY_NAME } from "@/lib/company-branding";

export type FaqItem = { question: string; answer: string };

export const PUBLIC_FAQ_ITEMS: FaqItem[] = [
  {
    question: "What do I get in Wave 1?",
    answer:
      "A digital collectible on Base: a Plot, Permit or Building collectible. Holding it lets you activate a matching item on Sarakt once the eligibility conditions are met. Collectibles give no right to any payout, payment or financial gain.",
  },
  {
    question: "Are collectibles on-chain?",
    answer: "Yes. From Wave 1, collectibles are recorded on-chain on Base.",
  },
  {
    question: "Why are some routes inaccessible to me?",
    answer:
      "Certain routes are protected by authentication, role requirements, or operational controls. Access restrictions are applied to protect account security, platform integrity, and compliance obligations.",
  },
  {
    question: "How are checkout-related cases handled?",
    answer:
      "Checkout and account cases are reviewed through the support channel and require complete context, including transaction identifiers, account details, and supporting evidence.",
  },
  {
    question: "Will support ever ask for private keys or seed phrases?",
    answer: `No. ${OFFICIAL_COMPANY_NAME} support will never request private keys, seed phrases, or direct custody credentials.`,
  },
  {
    question: "Where can I review formal policies?",
    answer:
      "Use the Legal section in the footer to review Terms of Service, Privacy Policy, Cookie Policy, and Compliance disclosures.",
  },
];