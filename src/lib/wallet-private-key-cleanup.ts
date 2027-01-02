/** Legacy and related keys that must never hold wallet private key material. */
export const FORBIDDEN_WALLET_PRIVATE_KEY_STORAGE_KEYS = [
  "chaos_star_wallet_private_key",
  "chaosstar_wallet_private_key",
  "octa_wallet_private_key",
] as const;

/** Legacy browser storage keys removed on load (no longer written). */
export const LEGACY_BROWSER_STORAGE_PURGE_KEYS = ["octavia_universal_wallets"] as const;

/** Remove every localStorage entry whose key starts with one of these prefixes. */
export const LEGACY_LOCAL_STORAGE_PREFIXES = ["balance_fixed_"] as const;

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
    for (const key of LEGACY_BROWSER_STORAGE_PURGE_KEYS) {
      localStorage.removeItem(key);
    }
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (LEGACY_LOCAL_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage may be blocked in strict privacy modes.
  }
}