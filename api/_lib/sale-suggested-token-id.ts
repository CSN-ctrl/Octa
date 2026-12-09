import { tokenIdFromSerial, type SaraktTokenKind } from "./sarakt-tribal-token-catalog";

const LOWEST_ID_POOL = 8;

/** Random choice among the lowest free serials in range (collision mitigation). */
export function pickSuggestedTokenId(
  kind: SaraktTokenKind,
  serialStart: number,
  serialEnd: number,
  mintedSerials: Set<number>,
): string | null {
  if (serialEnd < serialStart) return null;
  const free: number[] = [];
  for (let serial = serialStart; serial <= serialEnd; serial += 1) {
    if (!mintedSerials.has(serial)) free.push(serial);
    if (free.length >= LOWEST_ID_POOL) break;
  }
  if (free.length === 0) return null;
  const serial = free[Math.floor(Math.random() * free.length)] ?? free[0];
  const tokenId = tokenIdFromSerial(kind, serial);
  return tokenId == null ? null : String(tokenId);
}