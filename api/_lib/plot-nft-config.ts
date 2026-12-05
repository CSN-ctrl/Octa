import { Contract, JsonRpcProvider } from "ethers";

export type PlotNftEnv = {
  chainId: string;
  rpcUrl: string;
  contractAddress: `0x${string}`;
};

export function readPlotNftEnv(): PlotNftEnv | null {
  const chainId = process.env.PLOT_NFT_CHAIN_ID?.trim();
  const rpcUrl = process.env.PLOT_NFT_RPC_URL?.trim();
  const contractAddress = process.env.PLOT_NFT_CONTRACT_ADDRESS?.trim() as `0x${string}` | undefined;
  if (!chainId || !rpcUrl || !contractAddress) return null;
  return { chainId, rpcUrl, contractAddress };
}

export function plotNftImageBaseUrl(): string | null {
  const raw = process.env.PLOT_NFT_IMAGE_BASE_URL?.trim();
  return raw ? raw.replace(/\/$/, "") : null;
}

const LAND_PLOT_IMAGE_FALLBACK = "/plot-preview.png";

export function resolveTokenImageUrl(tokenId: number): string {
  const baseUrl = plotNftImageBaseUrl();
  if (baseUrl) {
    return `${baseUrl}/${tokenId}.png`;
  }
  return LAND_PLOT_IMAGE_FALLBACK;
}

export function resolveContractImageUrl(): string {
  const baseUrl = plotNftImageBaseUrl();
  if (baseUrl) {
    return `${baseUrl}/contract.png`;
  }
  return LAND_PLOT_IMAGE_FALLBACK;
}

const ownerOfAbi = ["function ownerOf(uint256) view returns (address)"];

export type OwnerOfReader = (tokenId: number) => Promise<string | null>;

let ownerOfReaderOverride: OwnerOfReader | null = null;

export function setOwnerOfReaderForTests(reader: OwnerOfReader | null): void {
  ownerOfReaderOverride = reader;
}

export async function readLandPlotOwnerOnChain(tokenId: number): Promise<string | null> {
  if (ownerOfReaderOverride) {
    return ownerOfReaderOverride(tokenId);
  }
  const env = readPlotNftEnv();
  if (!env) return null;
  const provider = new JsonRpcProvider(env.rpcUrl);
  const contract = new Contract(env.contractAddress, ownerOfAbi, provider);
  try {
    const owner = (await contract.ownerOf(tokenId)) as string;
    return owner.toLowerCase();
  } catch {
    return null;
  }
}