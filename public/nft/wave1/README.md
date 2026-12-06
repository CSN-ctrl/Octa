# Sarakt Tribal Stage — Wave 1 NFT art drop-in

Frontend (or design) drops PNG/WebP assets into this folder. Filenames must match `manifest.json` → `files` values.

## Manifest keys

| Key | Asset file (default) |
|-----|----------------------|
| `land` | `land.png` |
| `permit.freedman_seal` | `permit-freedman-seal.png` |
| `permit.artisan_tamga` | `permit-artisan-tamga.png` |
| `permit.bagatur_noble_charter` | `permit-bagatur-noble-charter.png` |
| `building.felt_yurt` … `building.caravan_waystation` | `building-*.png` |
| `collection.logo` | `collection-logo.png` |
| `collection.banner` | `collection-banner.png` |
| `collection.featured` | `collection-featured.png` |

Update `manifest.json` if you change filenames. Marketing copy for OpenSea lives under `copy` (scanned by governance tests).

## Overrides

- `NFT_IMAGE_BASE_URL` — optional absolute CDN origin (no trailing slash). URLs become `{NFT_IMAGE_BASE_URL}/nft/wave1/{file}`.
- Without override, the API uses same-origin paths `{publicBasePath}/{file}` (e.g. `/nft/wave1/land.png`).
- Missing files fall back to `/plot-preview.png`.

Remote authoring path used by Frontend: `/workspace/sarakt-nft-art/wave1/` — sync committed assets here before deploy.

## Wave 1 sale scope (checkout)

`GET /api/sale/items` reads **`remaining`**, **`waveOpen`**, prices, and serial ranges from the Tribal Stage contract (`saleWave`, `subTypeConfigs`, `typeCap` / `typeMinted`). Off-chain reference for the **reduced** Wave 1 layout (25 land / 25 permits / 25 buildings; seats closed) lives in `shared/sarakt-tribal-wave1-sale-target.json` until Node Infra reconfigures testnet/mainnet on-chain (legacy deploys may still show 250-scale caps).