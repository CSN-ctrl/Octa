/** Legacy and related keys that must never hold wallet private key material. */
export const FORBIDDEN_WALLET_PRIVATE_KEY_STORAGE_KEYS = [
  "chaos_star_wallet_private_key",
  "chaosstar_wallet_private_key",
  "octa_wallet_private_key",
] as const;

/**
 * Remove any persisted wallet private key material from browser storage (one-time hygiene on load).
 */
export function purgeWalletPrivateKeysFromBrowserStorage(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of FORBIDDEN_WALLET_PRIVATE_KEY_STORAGE_KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch {
    // Storage may be blocked in strict privacy modes.
  }
}