// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../script/WaveConfigApplicator.sol";
import "../script/DeployWave1.s.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";
import "../src/contracts/phase1/mocks/MockUSDC6.sol";

contract Wave1BaseSepoliaConfigTest is Test {
  string internal constant CONFIG = "script/config/wave1.base-sepolia.json";

  SaraktTribalStage721 internal c;
  MockUSDC6 internal usdc;
  address internal owner = address(0xA11CE);
  address internal buyer = address(0xCAFE);

  function setUp() public {
    vm.setEnv("CONFIRM_BASE_MAINNET", "");
    vm.setEnv("USE_MOCK_USDC", "false");
    vm.startPrank(owner);
    usdc = new MockUSDC6();
    c = new SaraktTribalStage721(owner);
    c.setUsdc(address(usdc));
    c.setTreasuryRouting(payable(owner), payable(owner));
    c.initializeDefaultRoyalty(owner);
    WaveConfigApplicator.applyWaveConfig(CONFIG, c);
    vm.stopPrank();

    usdc.mint(buyer, 1_000_000_000_000);
  }

  function testWave1LandPriceAndCap() public view {
    (,, uint32 cap,, bool open) = c.saleWave(SaraktTribalStage721.PlotType.LandPlot);
    assertEq(cap, 25);
    assertTrue(open);
    assertEq(c.quoteUsdcPrice(0, 0), 1_080_000);
    assertEq(c.perWalletLimit(SaraktTribalStage721.PlotType.LandPlot), 3);
    (,, uint32 landSubCap,,,) = c.subTypeConfigs(c.subTypeKey(0, 0));
    assertEq(landSubCap, 25);
  }

  function testWave1PermitSubTypeCapsAndPrices() public view {
    assertEq(c.quoteUsdcPrice(1, 0), 162_000);
    assertEq(c.quoteUsdcPrice(1, 1), 378_000);
    assertEq(c.quoteUsdcPrice(1, 2), 810_000);
    (,, uint32 cap,,,) = c.subTypeConfigs(c.subTypeKey(1, 0));
    assertEq(cap, 15);
    (,, cap,,,) = c.subTypeConfigs(c.subTypeKey(1, 1));
    assertEq(cap, 8);
    (,, cap,,,) = c.subTypeConfigs(c.subTypeKey(1, 2));
    assertEq(cap, 2);
  }

  function testWave1BuildingSubTypePrices() public view {
    assertEq(c.quoteUsdcPrice(2, 0), 378_000);
    assertEq(c.quoteUsdcPrice(2, 1), 594_000);
    assertEq(c.quoteUsdcPrice(2, 2), 918_000);
    assertEq(c.quoteUsdcPrice(2, 3), 1_242_000);
    assertEq(c.quoteUsdcPrice(2, 4), 1_620_000);
    assertEq(c.quoteUsdcPrice(2, 5), 2_268_000);
    assertEq(c.quoteUsdcPrice(2, 6), 2_592_000);
    assertEq(c.quoteUsdcPrice(2, 7), 2_970_000);
    (,, uint32 cap,,,) = c.subTypeConfigs(c.subTypeKey(2, 0));
    assertEq(cap, 7);
    (,, cap,,,) = c.subTypeConfigs(c.subTypeKey(2, 1));
    assertEq(cap, 5);
    (,, cap,,,) = c.subTypeConfigs(c.subTypeKey(2, 7));
    assertEq(cap, 1);
  }

  function testWave1SeatsClosed() public {
    uint256 seatTokenId = c.SEAT_TYPE_BASE() + 1;
    (,, uint32 cap,, bool open) = c.saleWave(SaraktTribalStage721.PlotType.SeatOfPower);
    assertEq(cap, 0);
    assertFalse(open);

    vm.startPrank(buyer);
    usdc.approve(address(c), 1_000_000);
    vm.expectRevert(SaraktTribalStage721.WaveClosed.selector);
    c.buyWithUSDC(seatTokenId, 0, 1_000_000, new uint256[](0));
    vm.stopPrank();
  }

  function testWave1AreaExtensionPricingSetButDisabledForWave1() public {
    assertEq(c.areaExtensionStepM2(), 100);
    assertEq(c.areaPricePerStepUsdc(), 21_600_000);
    assertEq(c.maxLandAreaM2(), 500);
    assertEq(c.minLandAreaM2(), 500);

    vm.startPrank(buyer);
    usdc.approve(address(c), 500_000_000);
    c.buyWithUSDC(5, 0, 1_080_000, new uint256[](0));
    assertEq(c.areaOf(5), 500);
    vm.expectRevert(SaraktTribalStage721.AreaCapExceeded.selector);
    c.extendArea(5, 100);
    vm.stopPrank();
  }

  function testWave1LandPermitBuildingWaveCapsAre25() public view {
    (,, uint32 landCap,,) = c.saleWave(SaraktTribalStage721.PlotType.LandPlot);
    (,, uint32 permitCap,,) = c.saleWave(SaraktTribalStage721.PlotType.PermitCharter);
    (,, uint32 buildingCap,,) = c.saleWave(SaraktTribalStage721.PlotType.Building);
    assertEq(landCap, 25);
    assertEq(permitCap, 25);
    assertEq(buildingCap, 25);
  }

  function testWave1WalletLimitThreePerType() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), 1_080_000 * 4);
    c.buyWithUSDC(1, 0, 1_080_000, new uint256[](0));
    c.buyWithUSDC(2, 0, 1_080_000, new uint256[](0));
    c.buyWithUSDC(3, 0, 1_080_000, new uint256[](0));
    vm.expectRevert(SaraktTribalStage721.WalletLimitExceeded.selector);
    c.buyWithUSDC(4, 0, 1_080_000, new uint256[](0));
    vm.stopPrank();
  }

  function testWave1BuildingPrerequisiteStillOn() public {
    uint256 buildingTokenId = c.BUILDING_TYPE_BASE() + 1;
    vm.startPrank(buyer);
    usdc.approve(address(c), 378_000);
    vm.expectRevert(SaraktTribalStage721.PrerequisiteLand.selector);
    c.buyWithUSDC(buildingTokenId, 0, 378_000, new uint256[](0));
    vm.stopPrank();
  }

  function testDeployScriptRejectsBaseMainnetWithoutApproval() public {
    vm.chainId(8453);
    vm.setEnv("CONFIRM_BASE_MAINNET", "");
    DeployWave1 deployer = new DeployWave1();
    vm.expectRevert(DeployWave1.MainnetDeployNotConfirmed.selector);
    deployer.run();
  }

  function testDeployScriptAcceptsBaseSepoliaChainWithEnv() public {
    vm.chainId(84_532);
    uint256 pk = 0xA11CE;
    address deployerAddr = vm.addr(pk);
    vm.setEnv("CONFIRM_BASE_MAINNET", "");
    vm.setEnv("PRIVATE_KEY", vm.toString(pk));
    vm.setEnv("OWNER", vm.toString(deployerAddr));
    vm.setEnv("TREASURY_RESERVE", vm.toString(owner));
    vm.setEnv("TREASURY_OPERATIONAL", vm.toString(owner));
    vm.setEnv("ROYALTY_RECIPIENT", vm.toString(owner));
    vm.setEnv("USE_MOCK_USDC", "true");

    DeployWave1 waveScript = new DeployWave1();
    waveScript.run();
  }
}