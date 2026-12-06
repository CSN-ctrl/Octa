import { Contract, JsonRpcProvider, keccak256, solidityPacked } from "ethers";
import { readPlotNftEnv } from "./plot-nft-config";

const SALE_READ_ABI = [
  "function usdc() view returns (address)",
  "function salesActive() view returns (bool)",
  "function saleWave(uint8) view returns (uint64 startTime, uint64 endTime, uint32 cap, uint32 minted, bool open)",
  "function typeCap(uint8) view returns (uint256)",
  "function typeMinted(uint8) view returns (uint256)",
  "function quoteUsdcPrice(uint8 plotType, uint16 subTypeId) view returns (uint256)",
  "function subTypeConfigs(bytes32) view returns (uint256 serialStart, uint256 serialEnd, uint32 cap, uint32 minted, uint256 priceUsdc, bool active)",
] as const;

export type TypeSupplyOnChain = {
  cap: number;
  minted: number;
};

export type SubTypeOnChain = {
  serialStart: number;
  serialEnd: number;
  cap: number;
  minted: number;
  priceUsdc: bigint;
  active: boolean;
};

export type SaleWaveOnChain = {
  startTime: number;
  endTime: number;
  cap: number;
  minted: number;
  open: boolean;
};

export type SaleChainSnapshot = {
  chainId: string;
  contract: string;
  usdc: string;
  salesActive: boolean;
  fetchedAt: number;
  getWave: (plotType: number) => Promise<SaleWaveOnChain>;
  getTypeSupply: (plotType: number) => Promise<TypeSupplyOnChain>;
  getSubType: (plotType: number, subTypeId: number) => Promise<SubTypeOnChain>;
  quotePrice: (plotType: number, subTypeId: number) => Promise<bigint>;
};

const CACHE_TTL_MS = 15_000;
let cached: { key: string; expires: number; snapshot: SaleChainSnapshot } | null = null;

export function subTypeConfigKey(plotType: number, subTypeId: number): string {
  return keccak256(solidityPacked(["uint8", "uint16"], [plotType, subTypeId]));
}

function binding() {
  const env = readPlotNftEnv();
  if (!env) return null;
  const provider = new JsonRpcProvider(env.rpcUrl);
  const contract = new Contract(env.contractAddress, SALE_READ_ABI, provider);
  return { env, contract };
}

async function readSubType(
  contract: Contract,
  plotType: number,
  subTypeId: number,
): Promise<SubTypeOnChain> {
  const key = subTypeConfigKey(plotType, subTypeId);
  const row = (await contract.subTypeConfigs(key)) as [
    bigint,
    bigint,
    number,
    number,
    bigint,
    boolean,
  ];
  return {
    serialStart: Number(row[0]),
    serialEnd: Number(row[1]),
    cap: Number(row[2]),
    minted: Number(row[3]),
    priceUsdc: row[4],
    active: row[5],
  };
}

async function readTypeSupply(contract: Contract, plotType: number): Promise<TypeSupplyOnChain> {
  const [cap, minted] = (await Promise.all([
    contract.typeCap(plotType),
    contract.typeMinted(plotType),
  ])) as [bigint, bigint];
  return { cap: Number(cap), minted: Number(minted) };
}

async function readWave(contract: Contract, plotType: number): Promise<SaleWaveOnChain> {
  const row = (await contract.saleWave(plotType)) as [bigint, bigint, number, number, boolean];
  return {
    startTime: Number(row[0]),
    endTime: Number(row[1]),
    cap: Number(row[2]),
    minted: Number(row[3]),
    open: row[4],
  };
}

export async function getSaleChainSnapshot(): Promise<SaleChainSnapshot | null> {
  const bind = binding();
  if (!bind) return null;
  const { env, contract } = bind;
  const cacheKey = `${env.chainId}:${env.contractAddress}`;
  const now = Date.now();
  if (cached && cached.key === cacheKey && cached.expires > now) {
    return cached.snapshot;
  }

  const [usdcAddr, salesActive] = (await Promise.all([
    contract.usdc(),
    contract.salesActive(),
  ])) as [string, boolean];

  const snapshot: SaleChainSnapshot = {
    chainId: env.chainId,
    contract: env.contractAddress,
    usdc: usdcAddr.toLowerCase(),
    salesActive,
    fetchedAt: now,
    async getWave(plotType) {
      return readWave(contract, plotType);
    },
    async getTypeSupply(plotType) {
      return readTypeSupply(contract, plotType);
    },
    async getSubType(plotType, subTypeId) {
      return readSubType(contract, plotType, subTypeId);
    },
    async quotePrice(plotType, subTypeId) {
      return (await contract.quoteUsdcPrice(plotType, subTypeId)) as bigint;
    },
  };

  cached = { key: cacheKey, expires: now + CACHE_TTL_MS, snapshot };
  return snapshot;
}

export function clearSaleChainSnapshotCacheForTests(): void {
  cached = null;
}