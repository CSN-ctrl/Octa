import { itemQuoteNeedsRefresh, type ItemQuotesMap } from "@/lib/sale/checkout-item-quotes";

export function listItemKeysNeedingQuoteRefresh(
  itemKeys: string[],
  map: ItemQuotesMap,
  nowMs = Date.now(),
): string[] {
  return itemKeys.filter((key) => itemQuoteNeedsRefresh(map[key], nowMs));
}