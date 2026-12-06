// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import "../script/DeployWave1.s.sol";
import "../script/WaveConfigApplicator.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";

contract BaseMainnetConfigTest is Test {
  using stdJson for string;

  string internal constant MANIFEST = "script/config/base-mainnet.json";

  function setUp() public {
    vm.setEnv("CONFIRM_BASE_MAINNET", "");
    vm.setEnv("USE_MOCK_USDC", "false");
  }

  address internal constant CONFIG_OWNER =
    0x76aF8f7356c2ce9C8824c7C71C3c65130eBDEdaE;

  address internal constant BASE_MAINNET_USDC =
    0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;

  function testMainnetManifestChainIdAndChecksumAddresses() public view {
    string memory json = vm.readFile(MANIFEST);
    assertEq(json.readUint(".chainId"), 8453);
    assertEq(json.readAddress(".owner"), CONFIG_OWNER);
    assertEq(json.readAddress(".treasuryReserve"), CONFIG_OWNER);
    assertEq(json.readAddress(".treasuryOperational"), CONFIG_OWNER);
    assertEq(json.readAddress(".royaltyRecipient"), CONFIG_OWNER);
    assertEq(json.readAddress(".usdc"), BASE_MAINNET_USDC);
    assertEq(json.readString(".royaltyRecipientStatus"), "pending-confirmation");
    assertFalse(json.readBool(".salesActiveAfterDeploy"));
    assertEq(json.readUint(".areaExtension.maxAreaM2"), 500);
    assertEq(json.readUint(".areaExtension.minAreaM2"), 500);
    assertEq(json.readUint(".areaExtension.pricePerStepUsdc"), 21_600_000);
  }

  function testMainnetDeploySimulationLeavesSalesClosed() public {
    vm.chainId(8453);
    uint256 pk = uint256(0xA11CE);
    address deployerAddr = vm.addr(pk);
    _writeSimMainnetManifest(deployerAddr);

    vm.setEnv("CONFIRM_BASE_MAINNET", "I_HAVE_OWNER_APPROVAL");
    vm.setEnv("PRIVATE_KEY", vm.toString(pk));
    vm.setEnv("OWNER", vm.toString(deployerAddr));
    vm.setEnv("USE_MOCK_USDC", "false");
    vm.setEnv("DEPLOY_MANIFEST", "test/fixtures/base-mainnet-sim.json");

    DeployWave1 waveScript = new DeployWave1();
    waveScript.run();

    SaraktTribalStage721 collection = SaraktTribalStage721(waveScript.deployedCollection());
    assertFalse(collection.salesActive());
    (,, uint32 landWaveCap,,) = collection.saleWave(SaraktTribalStage721.PlotType.LandPlot);
    assertEq(landWaveCap, 25);
  }

  function _writeSimMainnetManifest(address ownerAddr) internal {
    string memory json = string.concat(
      '{"chainId":8453,"owner":"',
      vm.toString(ownerAddr),
      '","treasuryReserve":"',
      vm.toString(ownerAddr),
      '","treasuryOperational":"',
      vm.toString(ownerAddr),
      '","royaltyRecipient":"',
      vm.toString(ownerAddr),
      '","royaltyRecipientStatus":"pending-confirmation","usdc":"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913","waveConfigPath":"script/config/wave1.base-mainnet.json","salesActiveAfterDeploy":false,"areaExtension":{"pricePerStepUsdc":21600000,"stepM2":100,"maxAreaM2":500,"minAreaM2":500}}'
    );
    vm.writeFile("test/fixtures/base-mainnet-sim.json", json);
  }

  function testWaveConfigSkipsSalesActiveWhenNotApplied() public {
    address owner = CONFIG_OWNER;
    vm.startPrank(owner);
    SaraktTribalStage721 collection = new SaraktTribalStage721(owner);
    collection.setUsdc(BASE_MAINNET_USDC);
    WaveConfigApplicator.applyWaveConfig(
      "script/config/wave1.base-sepolia.json",
      collection,
      false
    );
    vm.stopPrank();
    assertFalse(collection.salesActive());
  }

  function testMainnetDeployRevertsWithoutConfirmFlag() public {
    vm.setEnv("CONFIRM_BASE_MAINNET", "");
    vm.chainId(8453);
    DeployWave1 deployer = new DeployWave1();
    vm.expectRevert(DeployWave1.MainnetDeployNotConfirmed.selector);
    deployer.run();
  }

  function testMainnetDeployRejectsMockUsdc() public {
    vm.chainId(8453);
    vm.setEnv("CONFIRM_BASE_MAINNET", "I_HAVE_OWNER_APPROVAL");
    vm.setEnv("PRIVATE_KEY", vm.toString(uint256(0xBEEF)));
    vm.setEnv("OWNER", vm.toString(CONFIG_OWNER));
    vm.setEnv("USE_MOCK_USDC", "true");

    DeployWave1 deployer = new DeployWave1();
    vm.expectRevert(DeployWave1.MockUsdcForbiddenOnMainnet.selector);
    deployer.run();
  }

  function testMainnetDeployRevertsOnOwnerMismatch() public {
    vm.chainId(8453);
    vm.setEnv("CONFIRM_BASE_MAINNET", "I_HAVE_OWNER_APPROVAL");
    vm.setEnv("DEPLOY_MANIFEST", MANIFEST);
    vm.setEnv("PRIVATE_KEY", vm.toString(uint256(0xBEEF)));
    vm.setEnv("OWNER", vm.toString(address(0xDEAD)));
    vm.setEnv("USE_MOCK_USDC", "false");

    DeployWave1 deployer = new DeployWave1();
    vm.expectRevert(
      abi.encodeWithSelector(
        DeployWave1.MainnetOwnerMismatch.selector,
        CONFIG_OWNER,
        address(0xDEAD)
      )
    );
    deployer.run();
  }
}