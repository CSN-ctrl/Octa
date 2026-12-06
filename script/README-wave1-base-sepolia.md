# Wave 1 — Base Sepolia test deploy

Plot title in the fictional Sarakt universe, issued by Octa Investment Group.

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

`script/config/wave1.base-sepolia.json` — Wave 1 caps, USDC prices (6 decimals), wallet limits, area-extension step pricing, wave window (open-now defaults). Nothing is hard-coded in the contract.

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

## After deploy

1. Note `SaraktTribalStage721` and USDC addresses from the log.
2. Set indexer env (`supabase/functions/ingest-base-plot-nft-transfers/env.base-sepolia.example`).
3. Update subgraph placeholder address + `startBlock` when indexing testnet transfers.