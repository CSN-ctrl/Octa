// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";

/// @notice Locks production Wave 1 economics in `script/config/wave1.base-mainnet.json`.
contract Wave1MainnetWaveConfigTest is Test {
  using stdJson for string;

  string internal constant MANIFEST = "script/config/base-mainnet.json";
  string internal constant WAVE_MAINNET = "script/config/wave1.base-mainnet.json";
  string internal constant WAVE_SEPOLIA = "script/config/wave1.base-sepolia.json";

  uint256 internal constant GROSS_MAINNET_6DP = 6_042_600_000;

  function testMainnetManifestPointsAtMainnetWaveNotSepolia() public view {
    string memory manifest = vm.readFile(MANIFEST);
    string memory path = manifest.readString(".waveConfigPath");
    assertEq(path, WAVE_MAINNET);
    assertTrue(keccak256(bytes(path)) != keccak256(bytes(WAVE_SEPOLIA)));
  }

  function testMainnetWaveFileProductionPricesAndCaps() public view {
    string memory json = vm.readFile(WAVE_MAINNET);

    assertEq(json.readUint(".perWalletLimit"), 3);
    assertEq(json.readUint(".areaExtension.pricePerStepUsdc"), 21_600_000);
    assertEq(json.readUint(".areaExtension.maxAreaM2"), 500);
    assertEq(json.readUint(".areaExtension.minAreaM2"), 500);

    _assertWaveCap(json, 0, 25);
    _assertWaveCap(json, 1, 25);
    _assertWaveCap(json, 2, 25);

    _assertLand(json, 108_000_000, 25);
    _assertPermit(json, 0, 15, 16_200_000);
    _assertPermit(json, 1, 8, 37_800_000);
    _assertPermit(json, 2, 2, 81_000_000);
    _assertBuilding(json, 0, 7, 37_800_000);
    _assertBuilding(json, 1, 5, 59_400_000);
    _assertBuilding(json, 2, 4, 91_800_000);
    _assertBuilding(json, 3, 3, 124_200_000);
    _assertBuilding(json, 4, 2, 162_000_000);
    _assertBuilding(json, 5, 2, 226_800_000);
    _assertBuilding(json, 6, 1, 259_200_000);
    _assertBuilding(json, 7, 1, 297_000_000);

    assertEq(_grossFromJson(json), GROSS_MAINNET_6DP);
  }

  function _assertWaveCap(string memory json, uint256 typeIndex, uint256 expected) internal view {
    string memory base = string.concat(".plotTypes[", vm.toString(typeIndex), "]");
    assertEq(json.readUint(string.concat(base, ".waveCap")), expected);
  }

  function _assertLand(string memory json, uint256 price6dp, uint256 subCap) internal view {
    string memory base = ".plotTypes[0]";
    assertEq(json.readUint(string.concat(base, ".defaultPriceUsdc")), price6dp);
    assertEq(json.readUint(string.concat(base, ".subTypes[0].cap")), subCap);
    assertEq(json.readUint(string.concat(base, ".subTypes[0].serialEnd")), 250);
  }

  function _assertPermit(string memory json, uint256 subIndex, uint256 cap, uint256 price) internal view {
    string memory sub =
      string.concat(".plotTypes[1].subTypes[", vm.toString(subIndex), "]");
    assertEq(json.readUint(string.concat(sub, ".cap")), cap);
    assertEq(json.readUint(string.concat(sub, ".priceUsdc")), price);
  }

  function _assertBuilding(string memory json, uint256 subIndex, uint256 cap, uint256 price) internal view {
    string memory sub =
      string.concat(".plotTypes[2].subTypes[", vm.toString(subIndex), "]");
    assertEq(json.readUint(string.concat(sub, ".cap")), cap);
    assertEq(json.readUint(string.concat(sub, ".priceUsdc")), price);
  }

  function _grossFromJson(string memory json) internal view returns (uint256 total) {
    uint256 typeCount = json.readUint(".plotTypeCount");
    for (uint256 t = 0; t < typeCount; t++) {
      string memory base = string.concat(".plotTypes[", vm.toString(t), "]");
      uint256 subCount = json.readUint(string.concat(base, ".subTypeCount"));
      uint256 defaultPrice = json.readUint(string.concat(base, ".defaultPriceUsdc"));
      if (subCount == 0) continue;
      for (uint256 s = 0; s < subCount; s++) {
        string memory sub = string.concat(base, ".subTypes[", vm.toString(s), "]");
        uint256 cap = json.readUint(string.concat(sub, ".cap"));
        uint256 price = json.readUint(string.concat(sub, ".priceUsdc"));
        if (price == 0) price = defaultPrice;
        total += cap * price;
      }
    }
  }
}