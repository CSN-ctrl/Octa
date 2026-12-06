import { getCurrentChainId } from "@/lib/wallet";

/** Base Sepolia — sole payment chain for Sarakt Wave 1 checkout in this PR. */
export const BASE_SEPOLIA_CHAIN_ID = 84532;

const BASE_SEPOLIA_HEX = "0x14a34";

const BASE_SEPOLIA_PARAMS = {
  chainId: BASE_SEPOLIA_HEX,
  chainName: "Base Sepolia",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: ["https://sepolia.base.org"],
  blockExplorerUrls: ["https://sepolia.basescan.org"],
} as const;

type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

export function baseSepoliaTxUrl(txHash: string): string {
  return `https://sepolia.basescan.org/tx/${txHash}`;
}

export async function ensureBaseSepoliaChain(provider: Eip1193 | null | undefined): Promise<boolean> {
  const walletProvider = provider ?? (typeof window !== "undefined" ? (window as any).ethereum : null);
  if (!walletProvider?.request) return false;

  const current = await getCurrentChainId(walletProvider);
  if (current === BASE_SEPOLIA_CHAIN_ID) return true;

  try {
    await walletProvider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BASE_SEPOLIA_HEX }],
    });
    return true;
  } catch (switchErr: unknown) {
    const code = (switchErr as { code?: number })?.code;
    if (code === 4902) {
      try {
        await walletProvider.request({
          method: "wallet_addEthereumChain",
          params: [BASE_SEPOLIA_PARAMS],
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function isBaseSepoliaChainId(chainId: number | null | undefined): boolean {
  return chainId === BASE_SEPOLIA_CHAIN_ID;
}