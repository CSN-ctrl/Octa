// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Vm} from "forge-std/Vm.sol";
import {stdJson} from "forge-std/StdJson.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";

/// @notice Applies Tribal Stage wave JSON (e.g. script/config/wave1.base-sepolia.json) on-chain.
library WaveConfigApplicator {
  using stdJson for string;

  Vm private constant VM = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

  error WaveConfigInvalid();

  /// @dev Wave 1 disables on-chain extension by setting `maxAreaM2 == minAreaM2` (500); step price stays non-zero.
  function applyAreaExtensionFromJson(string memory json, SaraktTribalStage721 collection) internal {
    collection.setAreaExtensionPricing(
      json.readUint(".areaExtension.pricePerStepUsdc"),
      json.readUint(".areaExtension.stepM2"),
      json.readUint(".areaExtension.maxAreaM2"),
      json.readUint(".areaExtension.minAreaM2")
    );
  }

  function applyWaveConfig(string memory configPath, SaraktTribalStage721 collection) internal {
    applyWaveConfig(configPath, collection, true);
  }

  /// @param applySalesFromConfig When false, skips `toggleSales` (wave JSON `salesActive` ignored).
  function applyWaveConfig(
    string memory configPath,
    SaraktTribalStage721 collection,
    bool applySalesFromConfig
  ) internal {
    string memory json = VM.readFile(configPath);

    bool salesActive = json.readBool(".salesActive");
    uint64 waveStart = uint64(json.readUint(".waveStartTime"));
    uint64 waveEnd = uint64(json.readUint(".waveEndTime"));
    uint256 walletLimit = json.readUint(".perWalletLimit");

    bool bReq = json.readBool(".prerequisites.buildingRequiresLand");
    uint16 bMin = uint16(json.readUint(".prerequisites.buildingMinLand"));
    bool sReq = json.readBool(".prerequisites.seatRequiresLand");
    uint16 sMin = uint16(json.readUint(".prerequisites.seatMinLand"));
    collection.setPrerequisiteConfig(bReq, bMin, sReq, sMin);

    applyAreaExtensionFromJson(json, collection);

    string memory baseUri = json.readString(".metadata.baseUri");
    string memory suffix = json.readString(".metadata.uriSuffix");
    string memory cUri = json.readString(".metadata.contractUri");
    if (bytes(baseUri).length > 0 || bytes(suffix).length > 0) {
      collection.setBaseURI(baseUri, suffix);
    }
    if (bytes(cUri).length > 0) {
      collection.setContractURI(cUri);
    }

    uint256 typeCount = json.readUint(".plotTypeCount");
    for (uint256 t = 0; t < typeCount; t++) {
      string memory base = string.concat(".plotTypes[", VM.toString(t), "]");
      uint8 plotType = uint8(json.readUint(string.concat(base, ".plotType")));
      uint256 typeCap = json.readUint(string.concat(base, ".typeCap"));
      uint32 waveCap = uint32(json.readUint(string.concat(base, ".waveCap")));
      bool waveOpen = json.readBool(string.concat(base, ".waveOpen"));
      uint256 defaultPrice = json.readUint(string.concat(base, ".defaultPriceUsdc"));

      if (typeCap > 0) {
        collection.raiseTypeCap(plotType, typeCap);
      }
      collection.setTypePriceUsdc(plotType, defaultPrice);
      collection.configureSaleWave(plotType, waveStart, waveEnd, waveCap, waveOpen);
      collection.setPerWalletLimit(plotType, walletLimit);

      uint256 subCount = json.readUint(string.concat(base, ".subTypeCount"));
      for (uint256 s = 0; s < subCount; s++) {
        string memory subBase = string.concat(base, ".subTypes[", VM.toString(s), "]");
        uint16 subTypeId = uint16(json.readUint(string.concat(subBase, ".subTypeId")));
        uint256 serialStart = json.readUint(string.concat(subBase, ".serialStart"));
        uint256 serialEnd = json.readUint(string.concat(subBase, ".serialEnd"));
        uint32 cap = uint32(json.readUint(string.concat(subBase, ".cap")));
        uint256 priceUsdc = json.readUint(string.concat(subBase, ".priceUsdc"));
        collection.configureSubType(plotType, subTypeId, serialStart, serialEnd, cap, priceUsdc);
      }
    }

    if (applySalesFromConfig) {
      if (salesActive) {
        collection.toggleSales(true);
      } else {
        collection.toggleSales(false);
      }
    }
  }
}