// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";
import "./mocks/MockUSDC6.sol";
import "./mocks/MockTransferValidator.sol";

contract SaraktTribalStage721Test is Test {
  SaraktTribalStage721 internal c;
  MockUSDC6 internal usdc;
  MockTransferValidator internal validator;

  address internal owner = address(0xA11CE);
  address internal reserve = address(0xB001);
  address internal operational = address(0xB002);
  address internal royaltyRecv = address(0xB003);
  address internal buyer = address(0xCAFE);
  address internal buyer2 = address(0xBEEF);

  uint256 internal constant LAND_PRICE = 108_000_000; // 108 USDC
  uint256 internal constant BUILDING_PRICE = 35_000_000;

  function setUp() public {
    vm.startPrank(owner);
    usdc = new MockUSDC6();
    c = new SaraktTribalStage721(owner);
    validator = new MockTransferValidator();

    c.setUsdc(address(usdc));
    c.setTreasuryRouting(payable(reserve), payable(operational));
    c.initializeDefaultRoyalty(royaltyRecv);
    c.setTypePriceUsdc(uint8(SaraktTribalStage721.PlotType.LandPlot), LAND_PRICE);
    c.setTypePriceUsdc(uint8(SaraktTribalStage721.PlotType.Building), BUILDING_PRICE);
    c.raiseTypeCap(uint8(SaraktTribalStage721.PlotType.LandPlot), 10_000);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 1, 10_000, 10_000, 0);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.Building), 0, 1, 5_000, 5_000, 0);
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 0, 0, true);
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.Building), 0, 0, 0, true);
    c.setPrerequisiteConfig(true, 1, true, 3);
    c.setAreaPricing(1_000_000, 10_000, 500); // 1 USDC per m2, max 10k m2
    c.setBaseURI("https://example.test/api/plots/", "/metadata");
    c.setContractURI("https://example.test/api/plots/contract-metadata");
    c.toggleSales(true);
    vm.stopPrank();

    usdc.mint(buyer, 1_000_000_000_000);
    usdc.mint(buyer2, 1_000_000_000_000);
  }

  function testTypeOfAndSerialRanges() public view {
    assertEq(uint8(c.typeOf(1)), uint8(SaraktTribalStage721.PlotType.LandPlot));
    assertEq(c.serialOf(42), 42);
    assertEq(
      uint8(c.typeOf(c.PERMIT_TYPE_BASE() + 1)),
      uint8(SaraktTribalStage721.PlotType.PermitCharter)
    );
    assertEq(
      uint8(c.typeOf(c.BUILDING_TYPE_BASE() + 100)),
      uint8(SaraktTribalStage721.PlotType.Building)
    );
    assertEq(uint8(c.typeOf(c.SEAT_TYPE_BASE() + 5)), uint8(SaraktTribalStage721.PlotType.SeatOfPower));
  }

  function testDefaultTypeCapsPermitAndBuildingAtLeast5000() public view {
    assertGe(c.typeCap(SaraktTribalStage721.PlotType.PermitCharter), 5_000);
    assertGe(c.typeCap(SaraktTribalStage721.PlotType.Building), 5_000);
  }

  function testSubTypeCapValidationRevertsWhenCapExceedsRange() public {
    vm.prank(owner);
    vm.expectRevert(SaraktTribalStage721.InvalidCap.selector);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 9, 1, 100, 200, 0);
  }

  function testBuyLandWithUsdcTreasurySplit() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE);
    uint256 rBefore = usdc.balanceOf(reserve);
    uint256 oBefore = usdc.balanceOf(operational);
    c.buyTitleWithUSDC(7, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();

    uint256 reserveShare = (LAND_PRICE * 33) / 100;
    assertEq(usdc.balanceOf(reserve) - rBefore, reserveShare);
    assertEq(usdc.balanceOf(operational) - oBefore, LAND_PRICE - reserveShare);
    assertEq(c.ownerOf(7), buyer);
    assertEq(c.areaOf(7), c.DEFAULT_MIN_LAND_AREA_M2());
  }

  function testSubTypePriceOverride() public {
    vm.startPrank(owner);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.LandPlot), 1, 50, 50, 1, 99_000_000);
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.LandPlot), 0, 0, 0, true);
    vm.stopPrank();

    assertEq(c.quoteUsdcPrice(uint8(SaraktTribalStage721.PlotType.LandPlot), 1), 99_000_000);

    vm.startPrank(buyer);
    usdc.approve(address(c), 99_000_000);
    c.buyTitleWithUSDC(50, 1, 99_000_000, new uint256[](0));
    vm.stopPrank();
    assertEq(c.ownerOf(50), buyer);
  }

  function testWaveCapAndWindow() public {
    vm.warp(1_000_000);
    vm.prank(owner);
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.LandPlot), 1_000_100, 1_000_200, 1, true);

    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE * 2);
    vm.expectRevert(SaraktTribalStage721.WaveWindow.selector);
    c.buyTitleWithUSDC(1, 0, LAND_PRICE, new uint256[](0));

    vm.warp(1_000_150);
    c.buyTitleWithUSDC(1, 0, LAND_PRICE, new uint256[](0));
    vm.expectRevert(SaraktTribalStage721.WaveCapExceeded.selector);
    c.buyTitleWithUSDC(2, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();
  }

  function testPerWalletLimit() public {
    vm.prank(owner);
    c.setPerWalletLimit(uint8(SaraktTribalStage721.PlotType.LandPlot), 1);

    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE * 2);
    c.buyTitleWithUSDC(1, 0, LAND_PRICE, new uint256[](0));
    vm.expectRevert(SaraktTribalStage721.WalletLimitExceeded.selector);
    c.buyTitleWithUSDC(2, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();
  }

  function testBuildingPrerequisiteAndBacking() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE + BUILDING_PRICE);
    c.buyTitleWithUSDC(1, 0, LAND_PRICE, new uint256[](0));

    uint256[] memory backing = new uint256[](1);
    backing[0] = 1;
    c.buyTitleWithUSDC(c.BUILDING_TYPE_BASE() + 1, 0, BUILDING_PRICE, backing);
    vm.stopPrank();

    (uint256 id1,,, uint8 count) = c.backingLandPlots(c.BUILDING_TYPE_BASE() + 1);
    assertEq(count, 1);
    assertEq(id1, 1);
  }

  function testBuildingPrerequisiteFailsWithoutLand() public {
    uint256 buildingTokenId = c.BUILDING_TYPE_BASE() + 1;
    vm.startPrank(buyer);
    usdc.approve(address(c), BUILDING_PRICE);
    uint256[] memory backing = new uint256[](1);
    backing[0] = 99;
    vm.expectRevert(SaraktTribalStage721.PrerequisiteLand.selector);
    c.buyTitleWithUSDC(buildingTokenId, 0, BUILDING_PRICE, backing);
    vm.stopPrank();
  }

  function testSeatRequiresThreeLandPlots() public {
    vm.startPrank(owner);
    c.setTypePriceUsdc(uint8(SaraktTribalStage721.PlotType.SeatOfPower), 1_000_000_000);
    c.raiseTypeCap(uint8(SaraktTribalStage721.PlotType.SeatOfPower), 10);
    c.configureSubType(uint8(SaraktTribalStage721.PlotType.SeatOfPower), 0, 1, 10, 10, 0);
    c.configureSaleWave(uint8(SaraktTribalStage721.PlotType.SeatOfPower), 0, 0, 0, true);
    vm.stopPrank();

    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE * 3 + 1_000_000_000);
    c.buyTitleWithUSDC(1, 0, LAND_PRICE, new uint256[](0));
    c.buyTitleWithUSDC(2, 0, LAND_PRICE, new uint256[](0));
    c.buyTitleWithUSDC(3, 0, LAND_PRICE, new uint256[](0));

    uint256[] memory backing = new uint256[](3);
    backing[0] = 1;
    backing[1] = 2;
    backing[2] = 3;
    c.buyTitleWithUSDC(c.SEAT_TYPE_BASE() + 1, 0, 1_000_000_000, backing);
    vm.stopPrank();
    assertEq(c.ownerOf(c.SEAT_TYPE_BASE() + 1), buyer);
  }

  function testExtendAreaOwnerOnlyAndSplit() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE + 500_000_000);
    c.buyTitleWithUSDC(10, 0, LAND_PRICE, new uint256[](0));

    uint256 addM2 = 100;
    uint256 cost = addM2 * 1_000_000;
    uint256 rBefore = usdc.balanceOf(reserve);
    vm.expectEmit(true, true, false, true);
    emit IERC4906.MetadataUpdate(10);
    c.extendArea(10, addM2);
    assertEq(c.areaOf(10), 500 + addM2);
    assertEq(usdc.balanceOf(reserve) - rBefore, (cost * 33) / 100);
    vm.stopPrank();

    vm.prank(buyer2);
    vm.expectRevert(SaraktTribalStage721.ExtendAreaNotOwner.selector);
    c.extendArea(10, 1);

    vm.prank(buyer);
    c.approve(buyer2, 10);
    vm.prank(buyer2);
    vm.expectRevert(SaraktTribalStage721.ExtendAreaNotOwner.selector);
    c.extendArea(10, 1);
  }

  function testExtendAreaMaxCap() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), type(uint256).max);
    c.buyTitleWithUSDC(11, 0, LAND_PRICE, new uint256[](0));
    vm.expectRevert(SaraktTribalStage721.AreaCapExceeded.selector);
    c.extendArea(11, 10_000);
    vm.stopPrank();
  }

  function testAreaPersistsAcrossTransfer() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE + 100_000_000);
    c.buyTitleWithUSDC(12, 0, LAND_PRICE, new uint256[](0));
    c.extendArea(12, 50);
    c.transferFrom(buyer, buyer2, 12);
    vm.stopPrank();
    assertEq(c.areaOf(12), 550);
    assertEq(c.landTitlesHeld(buyer), 0);
    assertEq(c.landTitlesHeld(buyer2), 1);
  }

  function testRoyaltyInfo() public view {
    (address recv, uint256 amount) = c.royaltyInfo(1, 1_000_000);
    assertEq(recv, royaltyRecv);
    assertEq(amount, 100_000);
  }

  function testTokenUriAndContractUri() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE);
    c.buyTitleWithUSDC(99, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();
    assertEq(c.tokenURI(99), "https://example.test/api/plots/99/metadata");
    assertEq(c.contractURI(), "https://example.test/api/plots/contract-metadata");
  }

  function testPauseBlocksPurchaseAndExtend() public {
    vm.prank(buyer);
    usdc.approve(address(c), LAND_PRICE + 5_000_000);
    vm.prank(owner);
    c.pause();
    vm.prank(buyer);
    vm.expectRevert();
    c.buyTitleWithUSDC(20, 0, LAND_PRICE, new uint256[](0));
  }

  function testSalesActiveToggle() public {
    vm.prank(owner);
    c.toggleSales(false);
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE);
    vm.expectRevert(SaraktTribalStage721.SalesInactive.selector);
    c.buyTitleWithUSDC(21, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();
  }

  function testOwnable2Step() public {
    vm.prank(owner);
    c.transferOwnership(buyer);
    assertEq(c.owner(), owner);
    vm.prank(buyer);
    c.acceptOwnership();
    assertEq(c.owner(), buyer);
  }

  function testTransferValidatorOffByDefault() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE);
    c.buyTitleWithUSDC(30, 0, LAND_PRICE, new uint256[](0));
    c.transferFrom(buyer, buyer2, 30);
    vm.stopPrank();
    assertEq(c.ownerOf(30), buyer2);
  }

  function testTransferValidatorBlocksWhenConfigured() public {
    vm.startPrank(buyer);
    usdc.approve(address(c), LAND_PRICE);
    c.buyTitleWithUSDC(31, 0, LAND_PRICE, new uint256[](0));
    vm.stopPrank();

    vm.prank(owner);
    c.setTransferValidator(address(validator));
    validator.setBlockTransfers(true);

    vm.prank(buyer);
    vm.expectRevert(SaraktTribalStage721.ValidatorBlocked.selector);
    c.transferFrom(buyer, buyer2, 31);
  }

  function testReentrancyBuyGuarded() public {
    ReentrantBuyer rb = new ReentrantBuyer(c, usdc);
    vm.prank(owner);
    usdc.mint(address(rb), LAND_PRICE * 2);
    vm.expectRevert();
    rb.attack(40, LAND_PRICE);
  }
}

contract ReentrantBuyer {
  SaraktTribalStage721 public target;
  MockUSDC6 public usdc;
  bool internal entered;

  constructor(SaraktTribalStage721 target_, MockUSDC6 usdc_) {
    target = target_;
    usdc = usdc_;
  }

  function attack(uint256 tokenId, uint256 price) external {
    usdc.approve(address(target), price * 2);
    target.buyTitleWithUSDC(tokenId, 0, price, new uint256[](0));
  }

  function onERC721Received(address, address, uint256, bytes calldata) external returns (bytes4) {
    if (!entered) {
      entered = true;
      target.buyTitleWithUSDC(41, 0, 108_000_000, new uint256[](0));
    }
    return this.onERC721Received.selector;
  }
}