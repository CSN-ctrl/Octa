# Third-party notices

## Onyro Tools (MIT)

Portions of the Sarakt Prime surface vegetation pipeline use geometry generated offline with the **Onyro Tools** botany and alien-sheet engines.

- **Source:** https://github.com/Onyro/onyro-tools  
- **License:** MIT (see `vendor/onyro-botany/LICENSE`, `vendor/onyro-hybrid-petal-fungus/LICENSE`, and `vendor/onyro-hybrid-bulb-lantern/LICENSE`)  
- **Credit:** Anthony Kyriazis / Onyro — see `vendor/onyro-botany/CREDITS.md`  
- **Vendored code:** `vendor/onyro-botany/`, `vendor/onyro-hybrid-petal-fungus/`, `vendor/onyro-hybrid-bulb-lantern/` (copied via `node take.mjs` from upstream)  
- **Baked runtime assets:** `public/models/sarakt-world/onyro/` produced by `node scripts/bake-onyro-plants.mjs`  
- **Runtime:** WebGL `MeshStandardMaterial` in Octa; no WebGPU / TSL dependency in the client bundle.