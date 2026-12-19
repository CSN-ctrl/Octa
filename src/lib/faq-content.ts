import { OFFICIAL_COMPANY_NAME } from "@/lib/company-branding";

export type FaqItem = { question: string; answer: string };

export const PUBLIC_FAQ_ITEMS: FaqItem[] = [
  {
    question: "What does Early Access reservation mean in the current phase?",
    answer:
      "Chaos Star currently operates in a pre-blockchain Early Access phase. Reservations represent priority participation and placement rights for phased access, not a securities offering.",
  },
  {
    question: "Is full blockchain settlement already live?",
    answer:
      "Not yet. Blockchain-integrated settlement and onchain collectible mechanics are planned for later release phases and may evolve with technical and compliance readiness.",
  },
  {
    question: "Why are some routes inaccessible to me?",
    answer:
      "Certain routes are protected by authentication, role requirements, or operational controls. Access restrictions are applied to protect account security, platform integrity, and compliance obligations.",
  },
  {
    question: "How are deposit-related cases handled?",
    answer:
      "Deposit and bookkeeping cases are reviewed through the support channel and require complete context, including transaction identifiers, account details, and supporting evidence.",
  },
  {
    question: "Will support ever ask for private keys or seed phrases?",
    answer:
      `No. ${OFFICIAL_COMPANY_NAME} support will never request private keys, seed phrases, or direct custody credentials.`,
  },
  {
    question: "Where can I review formal policies?",
    answer:
      "Use the Legal section in the footer to review Terms of Service, Privacy Policy, Cookie Policy, and Compliance disclosures.",
  },
];