// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import "../script/WaveConfigApplicator.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";
import "../src/contracts/phase1/mocks/MockUSDC6.sol";

/// @notice Wave 1 cap economics + owner/non-owner cap governance (serial ranges stay wide for later waves).
contract Wave1CapGovernanceTest is Test {
  using stdJson for string;

  string internal constant CONFIG = "script/config/wave1.base-sepolia.json";
  uint256 internal constant WAVE1_GROSS_USDC_6DP = 6_042_600_000;

  SaraktTribalStage721 internal c;
  MockUSDC6 internal usdc;
  address internal owner = address(0xA11CE);
  address internal buyer = address(0xCAFE);
  address internal stranger = address(0xDEAD);

  function setUp() public {
    vm.startPrank(owner);
    usdc = new MockUSDC6();
    c = new SaraktTribalStage721(owner);
    c.setUsdc(address(usdc));
    c.setTreasuryRouting(payable(owner), payable(owner));
    c.initializeDefaultRoyalty(owner);
    WaveConfigApplicator.applyWaveConfig(CONFIG, c);
    vm.stopPrank();

    usdc.mint(buyer, 10_000_000_000_000);
  }

  function testWave1GrossAtWaveCapsEquals6042Point60Usdc() public view {
    string memory json = vm.readFile(CONFIG);
    uint256 total;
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
    assertEq(total, WAVE1_GROSS_USDC_6DP);
  }

  function testOwnerCanRaiseWaveAndSubTypeCapsWithoutChangingSerialRanges() public {
    vm.startPrank(owner);
    (,, uint32 landWaveCap,,) = c.saleWave(SaraktTribalStage721.PlotType.LandPlot);
    assertEq(landWaveCap, 25);

    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 0, 50, true);
    (uint256 serialStart, uint256 serialEnd, uint32 cap,,,) =
      c.subTypeConfigs(c.subTypeKey(0, 0));
    assertEq(serialStart, 1);
    assertEq(serialEnd, 250);
    assertEq(cap, 25);

    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 1, 250, 50, 0);
    (serialStart, serialEnd, cap,,,) = c.subTypeConfigs(c.subTypeKey(0, 0));
    assertEq(serialStart, 1);
    assertEq(serialEnd, 250);
    assertEq(cap, 50);

    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.PermitCharter), 0, 0, 40, true);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.PermitCharter), 0, 1, 150, 30, 16_200_000);
    (serialStart, serialEnd, cap,,,) = c.subTypeConfigs(c.subTypeKey(1, 0));
    assertEq(serialEnd, 150);
    assertEq(cap, 30);
    vm.stopPrank();
  }

  function testLoweringSubTypeCapBelowMintedRevertsCapBelowMinted() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), 108_000_000);
    c.buyWithUSDC(1, 0, 108_000_000, new uint256[](0));
    vm.stopPrank();

    vm.startPrank(owner);
    vm.expectRevert(SaraktTribalStage721.CapBelowMinted.selector);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 1, 250, 0, 0);
    vm.stopPrank();
  }

  function testNonOwnerCannotChangeCaps() public {
    vm.startPrank(stranger);
    vm.expectRevert();
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 0, 99, true);

    vm.expectRevert();
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 1, 250, 99, 0);

    vm.expectRevert();
    c.raiseTypeCap(uint8(SaraktTribalStage721.PlotType.LandPlot), 999_999);
    vm.stopPrank();
  }
}