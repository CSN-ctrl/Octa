import { getNetworkByChainId } from "@/lib/networks";
import { getCurrentChainId } from "@/lib/wallet";
import { getPlotNftChainId } from "@/config/plot-nft-activation";

export {
  personalSignRawMessage,
  resolveWalletProvider,
} from "@/lib/node-approve-wallet";

type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

export async function ensurePlotNftChain(
  provider: Eip1193 | null | undefined,
  chainId = getPlotNftChainId(),
): Promise<boolean> {
  const walletProvider =
    provider ??
    (typeof window !== "undefined"
      ? (window as unknown as { ethereum?: Eip1193 }).ethereum
      : null);
  if (!walletProvider?.request) return false;

  const current = await getCurrentChainId(walletProvider);
  if (current === chainId) return true;

  const chainIdHex = `0x${chainId.toString(16)}`;
  try {
    await walletProvider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
    return true;
  } catch (switchErr: unknown) {
    const code = (switchErr as { code?: number })?.code;
    if (code !== 4902) return false;

    const network = getNetworkByChainId(chainId);
    if (!network) return false;

    try {
      await walletProvider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: chainIdHex,
            chainName: network.name,
            nativeCurrency: {
              name: "Ether",
              symbol: "ETH",
              decimals: 18,
            },
            rpcUrls: network.rpcUrl ? [network.rpcUrl] : [],
            blockExplorerUrls: [network.explorer],
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }
}