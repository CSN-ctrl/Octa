import { BrowserProvider, Contract, ethers } from "ethers";
import { SARAKT_TRIBAL_STAGE721_ABI } from "@/contracts/abi/saraktTribalStage721";
import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import { resolveWalletProvider } from "@/lib/node-approve-wallet";

const OWNER_READ_ABI = [
  ...SARAKT_TRIBAL_STAGE721_ABI,
  "function ownerOf(uint256 tokenId) view returns (address)",
] as const;

function plotNftReader(config: PlotNftEnvConfig, provider: BrowserProvider): Contract {
  return new Contract(config.contract, OWNER_READ_ABI, provider);
}

/** Keep only land plot token ids currently held by `connectedAddress` (ownerOf). */
export async function filterLandPlotIdsOwnedByWallet(
  candidateIds: string[],
  config: PlotNftEnvConfig,
  connectedAddress: string,
  walletProvider: unknown,
): Promise<string[]> {
  const normalizedOwner = connectedAddress.toLowerCase();
  const eip1193 = resolveWalletProvider(walletProvider);
  if (!eip1193) return [];

  const reader = plotNftReader(config, new BrowserProvider(eip1193));
  const owned: string[] = [];

  for (const id of candidateIds) {
    try {
      const onChainOwner = (await reader.ownerOf(BigInt(id))) as string;
      if (onChainOwner.toLowerCase() === normalizedOwner) {
        owned.push(id);
      }
    } catch {
      /* unminted or invalid id — not usable as backing */
    }
  }

  return owned;
}