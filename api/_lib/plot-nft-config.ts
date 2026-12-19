import { readTokenOwnerOnChain, setContractReadersForTests } from "./sarakt-tribal-contract";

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

export type OwnerOfReader = (tokenId: number) => Promise<string | null>;

/** @deprecated use setContractReadersForTests */
export function setOwnerOfReaderForTests(reader: OwnerOfReader | null): void {
  if (!reader) {
    setContractReadersForTests(null);
    return;
  }
  setContractReadersForTests({
    ownerOf: reader,
    areaOf: async () => null,
    typeOf: async () => null,
    serialOf: async () => null,
    subTypeOfToken: async () => null,
    landPlotsHeld: async () => null,
  });
}

export async function readLandPlotOwnerOnChain(tokenId: number): Promise<string | null> {
  return readTokenOwnerOnChain(tokenId);
}