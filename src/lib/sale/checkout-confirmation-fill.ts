import { fillPriceTemplate } from "@/lib/sale/checkout-copy";

/**
 * Wave 1 `/checkout` does not render or email confirmation copy yet (backend durable medium TBD).
 * Use this helper when a real purchase receipt is wired up.
 */
export const WAVE1_CHECKOUT_CONFIRMATION_RENDERED_IN_APP = false;

const UNFILLED_TOKEN = /\{[a-z]+\}|\[[a-z_\s,]+\]/i;

export type Wave1PurchaseConfirmationFields = {
  itemName: string;
  priceFormatted: string;
  walletAddress: string;
  purchasedAt: Date;
};

export function shortenWalletForConfirmation(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatPurchaseTimestampEuropeSofia(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function fillWave1PurchaseLine(
  purchaseLineTemplate: string,
  fields: Wave1PurchaseConfirmationFields,
): string {
  const when = formatPurchaseTimestampEuropeSofia(fields.purchasedAt);
  const repl = (text: string, from: string, to: string) => text.split(from).join(to);
  let line = fillPriceTemplate(purchaseLineTemplate, fields.priceFormatted);
  line = repl(line, "[item]", fields.itemName);
  line = repl(line, "[wallet]", shortenWalletForConfirmation(fields.walletAddress));
  line = repl(line, "[date]", when);
  line = repl(line, "[time, Europe/Sofia]", when);
  return line;
}

export function assertNoUnfilledPurchaseTokens(text: string): void {
  if (UNFILLED_TOKEN.test(text)) {
    throw new Error(`Unfilled purchase confirmation token in: ${text}`);
  }
}