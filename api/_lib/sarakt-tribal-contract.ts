import { Contract, JsonRpcProvider } from "ethers";
import { readPlotNftEnv } from "./plot-nft-config";

/** Minimal views aligned with SaraktTribalStage721 (PR #28). */
const VIEW_ABI = [
  "function ownerOf(uint256) view returns (address)",
  "function typeOf(uint256) view returns (uint8)",
  "function serialOf(uint256) view returns (uint256)",
  "function typeBase(uint8) view returns (uint256)",
  "function areaOf(uint256) view returns (uint256)",
  "function landPlotsHeld(address) view returns (uint256)",
  "function subTypeOfToken(uint256) view returns (uint16)",
] as const;

/** Matches Solidity PlotType enum order. */
export const CONTRACT_PLOT_TYPE: Record<number, string> = {
  0: "land_plot",
  1: "permit_charter",
  2: "building",
  3: "seat_of_power",
};

export type ContractReaders = {
  ownerOf: (tokenId: number) => Promise<string | null>;
  areaOf: (tokenId: number) => Promise<number | null>;
  typeOf: (tokenId: number) => Promise<number | null>;
  serialOf: (tokenId: number) => Promise<number | null>;
  subTypeOfToken: (tokenId: number) => Promise<number | null>;
  landPlotsHeld: (wallet: string) => Promise<number | null>;
};

let readersOverride: ContractReaders | null = null;

export function setContractReadersForTests(readers: ContractReaders | null): void {
  readersOverride = readers;
}

function contractBinding() {
  const env = readPlotNftEnv();
  if (!env) return null;
  const provider = new JsonRpcProvider(env.rpcUrl);
  const contract = new Contract(env.contractAddress, VIEW_ABI, provider);
  return contract;
}

export function defaultContractReaders(): ContractReaders | null {
  if (readersOverride) return readersOverride;
  const contract = contractBinding();
  if (!contract) return null;

  return {
    async ownerOf(tokenId) {
      try {
        return ((await contract.ownerOf(tokenId)) as string).toLowerCase();
      } catch {
        return null;
      }
    },
    async areaOf(tokenId) {
      try {
        const v = (await contract.areaOf(tokenId)) as bigint;
        return Number(v);
      } catch {
        return null;
      }
    },
    async typeOf(tokenId) {
      try {
        const v = (await contract.typeOf(tokenId)) as bigint;
        return Number(v);
      } catch {
        return null;
      }
    },
    async serialOf(tokenId) {
      try {
        const v = (await contract.serialOf(tokenId)) as bigint;
        return Number(v);
      } catch {
        return null;
      }
    },
    async subTypeOfToken(tokenId) {
      try {
        const v = (await contract.subTypeOfToken(tokenId)) as bigint;
        return Number(v);
      } catch {
        return null;
      }
    },
    async landPlotsHeld(wallet) {
      try {
        const v = (await contract.landPlotsHeld(wallet)) as bigint;
        return Number(v);
      } catch {
        return null;
      }
    },
  };
}

export async function readTokenOwnerOnChain(tokenId: number): Promise<string | null> {
  const readers = defaultContractReaders();
  if (!readers) return null;
  return readers.ownerOf(tokenId);
}