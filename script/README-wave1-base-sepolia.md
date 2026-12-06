# Wave 1 — Base Sepolia test deploy

Plot title in the fictional Sarakt universe, issued by Octa Investment Group.

Wave 1 is a **collectibles** release: land, permit, and building NFTs (USDC `buyWithUSDC` unchanged). Holders may later become eligible for a **free land-plot permit** under separate ops rules — not modeled in this deploy JSON.

One-command Tribal Stage Wave 1 deploy for **Base Sepolia (chain id 84532)**. The script does **not** run from this repo in CI; use a throwaway testnet key on your machine.

## Env vars

| Variable | Required | Description |
|----------|----------|-------------|
| `PRIVATE_KEY` | yes | Deployer (pays gas); not stored in repo |
| `OWNER` | no | Ownable2Step owner (defaults to deployer address) |
| `TREASURY_RESERVE` | yes | 33% USDC routing |
| `TREASURY_OPERATIONAL` | yes | 67% USDC routing |
| `ROYALTY_RECIPIENT` | yes | ERC-2981 default 10% recipient |
| `USDC` | no | Default Circle Base Sepolia USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| `USE_MOCK_USDC` | no | `true` deploys `MockUSDC6` instead of `USDC` |
| `WAVE1_CONFIG` | no | Default `script/config/wave1.base-sepolia.json` |
| `BASE_SEPOLIA_RPC` | yes | JSON-RPC URL (used as `--rpc-url`) |
| `ETHERSCAN_API_KEY` | verify | Basescan / Etherscan v2 API key for `--verify` |

## Config file

| Config | Use |
|--------|-----|
| `script/config/wave1.base-sepolia.json` | **Base Sepolia QA** — list prices are **1/100** of production (e.g. Land **1.08 USDC** vs mainnet **108 USDC**). Same caps and wide serial ranges. |
| `script/config/wave1.base-mainnet.json` | **Production** Wave 1 prices and caps for Base mainnet deploy. |
| `script/config/base-mainnet.json` | Mainnet manifest (`waveConfigPath` → `wave1.base-mainnet.json`, never the Sepolia wave file). |

USDC amounts in JSON use **6 decimals**.

| Type | Wave cap | Sub-type caps (serial ranges stay wide for later waves) |
|------|----------|--------------------------------------------------------|
| Land | 25 | — (108 USDC each) |
| Permits | 25 | Freedman 15, Artisan 8, Bagatur 2 |
| Buildings | 25 | Yurt 7, Corral 5, Granary 4, Tannery 3, Forge 2, Barracks 2, Palisade 1, Waystation 1 |
| Seats | 0 (closed) | — |

Wallet limit **3 per plot type**.

**Area extension (Wave 1 off):** pricing stays **21.60 USDC per 100 m²** step (`pricePerStepUsdc` ≠ 0), but both `wave1.base-sepolia.json` and `base-mainnet.json` set `maxAreaM2 = minAreaM2 = 500`, so minted land starts at 500 m² and every `extendArea` reverts with `AreaCapExceeded`. Later waves can widen the band without zeroing price.

Sepolia QA gross at caps × QA prices = **60.426 USDC** (`Wave1CapGovernanceTest`). Mainnet wave file gross = **6,042.60 USDC** (`Wave1MainnetWaveConfigTest`).

Testnet deploy applies `salesActive: true` from the wave JSON. **Base mainnet (8453)** applies the same wave economics but **never** enables sales at deploy; owner runs `toggleSales(true)` when ready.

## Deploy (broadcast + verify)

```bash
cd /path/to/Octa
export BASE_SEPOLIA_RPC="https://sepolia.base.org"   # or your provider URL
export PRIVATE_KEY="0x..."                          # throwaway testnet only
export OWNER="0x..."                                # optional
export TREASURY_RESERVE="0x..."
export TREASURY_OPERATIONAL="0x..."
export ROYALTY_RECIPIENT="0x..."
export USE_MOCK_USDC=false                          # or true for MockUSDC6
export ETHERSCAN_API_KEY="..."                      # for --verify

forge script script/DeployWave1.s.sol:DeployWave1 \
  --rpc-url "$BASE_SEPOLIA_RPC" \
  --broadcast \
  --verify \
  --chain-id 84532 \
  -vvvv
```

Simulation only (no broadcast):

```bash
forge script script/DeployWave1.s.sol:DeployWave1 \
  --rpc-url "$BASE_SEPOLIA_RPC" \
  --chain-id 84532
```

## Chain guard

`DeployWave1` reverts unless `block.chainid` is **84532** (Base Sepolia) or **31337** (Anvil).

Mainnet **8453** is blocked unless `CONFIRM_BASE_MAINNET=I_HAVE_OWNER_APPROVAL` and `OWNER` matches `script/config/base-mainnet.json`.

## DO NOT RUN without the owner's explicit approval (Base mainnet 8453)

Only run after Octa Investment Group signs off. Requires:

| Variable | Value |
|----------|--------|
| `CONFIRM_BASE_MAINNET` | `I_HAVE_OWNER_APPROVAL` |
| `OWNER` | Must match `owner` in `script/config/base-mainnet.json` (`0x76aF8f7356c2ce9C8824c7C71C3c65130eBDEdaE`) |
| `USE_MOCK_USDC` | Must be **false** (script reverts mock on mainnet) |
| `DEPLOY_MANIFEST` | Optional; default `script/config/base-mainnet.json` |

Native USDC on Base: **`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`** per [Circle USDC contract addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses) (Base mainnet row).

Wave caps/prices: `script/config/wave1.base-mainnet.json` (via manifest `waveConfigPath`).

```bash
export BASE_MAINNET_RPC="https://mainnet.base.org"
export PRIVATE_KEY="0x..."
export CONFIRM_BASE_MAINNET="I_HAVE_OWNER_APPROVAL"
export OWNER="0x76aF8f7356c2ce9C8824c7C71C3c65130eBDEdaE"
export ETHERSCAN_API_KEY="..."

forge script script/DeployWave1.s.sol:DeployWave1 \
  --rpc-url "$BASE_MAINNET_RPC" \
  --broadcast --verify --chain-id 8453 -vvvv
```

Treasury reserve/operational and royalty recipient are read from the manifest (currently the same EOA; `royaltyRecipientStatus` is `pending-confirmation`).

**Sales stay closed on mainnet:** `salesActiveAfterDeploy` in `base-mainnet.json` is `false`. The deploy script never calls `toggleSales(true)` on chain **8453**, even though `wave1.base-sepolia.json` sets `salesActive: true` for testnet. Opening public sales is a **separate owner action** after deploy (e.g. Safe / multisig `toggleSales(true)` when ops are ready).

## After deploy

1. Note `SaraktTribalStage721` and USDC addresses from the log.
2. Set indexer env (`supabase/functions/ingest-base-plot-nft-transfers/env.base-sepolia.example`).
3. Update subgraph placeholder address + `startBlock` when indexing testnet transfers.