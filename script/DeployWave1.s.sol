// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {stdJson} from "forge-std/StdJson.sol";
import "./WaveConfigApplicator.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";
import "../src/contracts/phase1/mocks/MockUSDC6.sol";

/// @notice Tribal Stage Wave 1 deploy + config.
/// @dev Default: Base Sepolia (84532) or Anvil (31337). Mainnet (8453) requires explicit env guard.
contract DeployWave1 is Script {
  using stdJson for string;

  uint256 internal constant BASE_MAINNET = 8453;
  uint256 internal constant BASE_SEPOLIA = 84_532;
  uint256 internal constant ANVIL = 31_337;

  address internal constant DEFAULT_BASE_SEPOLIA_USDC =
    0x036CbD53842c5426634e7929541eC2318f3dCF7e;

  string internal constant MAINNET_CONFIRM_PHRASE = "I_HAVE_OWNER_APPROVAL";
  string internal constant DEFAULT_MAINNET_MANIFEST = "script/config/base-mainnet.json";

  error UnsupportedChain(uint256 chainId);
  error MainnetDeployNotConfirmed();
  error MainnetOwnerMismatch(address expected, address got);
  error MockUsdcForbiddenOnMainnet();
  error MainnetSalesMustStayClosed();

  /// @dev Last collection from `run()` (simulation / broadcast); unset before each run.
  address public deployedCollection;

  function run() external {
    deployedCollection = address(0);
    _requireDeployChain();

    uint256 deployerKey = vm.envUint("PRIVATE_KEY");
    address deployer = vm.addr(deployerKey);

    address owner;
    address reserve;
    address operational;
    address royaltyRecipient;
    address usdcAddr;
    bool useMock;
    string memory configPath;
    string memory manifest;

    if (block.chainid == BASE_MAINNET) {
      if (_envBoolTrue("USE_MOCK_USDC")) revert MockUsdcForbiddenOnMainnet();

      string memory manifestPath = vm.envOr("DEPLOY_MANIFEST", DEFAULT_MAINNET_MANIFEST);
      manifest = vm.readFile(manifestPath);

      address configOwner = manifest.readAddress(".owner");
      owner = vm.envAddress("OWNER");
      if (owner != configOwner) revert MainnetOwnerMismatch(configOwner, owner);

      reserve = manifest.readAddress(".treasuryReserve");
      operational = manifest.readAddress(".treasuryOperational");
      royaltyRecipient = manifest.readAddress(".royaltyRecipient");
      usdcAddr = manifest.readAddress(".usdc");
      useMock = false;
      configPath = manifest.readString(".waveConfigPath");
    } else {
      owner = vm.envOr("OWNER", deployer);
      reserve = vm.envAddress("TREASURY_RESERVE");
      operational = vm.envAddress("TREASURY_OPERATIONAL");
      royaltyRecipient = vm.envAddress("ROYALTY_RECIPIENT");
      useMock = _envBoolTrue("USE_MOCK_USDC");
      usdcAddr = vm.envOr("USDC", DEFAULT_BASE_SEPOLIA_USDC);
      configPath = vm.envOr("WAVE1_CONFIG", string("script/config/wave1.base-sepolia.json"));
    }

    vm.startBroadcast(deployerKey);

    address usdcToken = usdcAddr;
    if (useMock) {
      MockUSDC6 mock = new MockUSDC6();
      usdcToken = address(mock);
      console2.log("MockUSDC6 deployed:", usdcToken);
    }

    SaraktTribalStage721 collection = new SaraktTribalStage721(owner);
    collection.setUsdc(usdcToken);
    collection.setTreasuryRouting(payable(reserve), payable(operational));
    collection.initializeDefaultRoyalty(royaltyRecipient);

    if (block.chainid == BASE_MAINNET) {
      WaveConfigApplicator.applyWaveConfig(configPath, collection, false);
      WaveConfigApplicator.applyAreaExtensionFromJson(manifest, collection);
      if (manifest.readBool(".salesActiveAfterDeploy")) {
        revert MainnetSalesMustStayClosed();
      }
      // salesActive stays false (constructor default); never call toggleSales(true) on 8453
    } else {
      WaveConfigApplicator.applyWaveConfig(configPath, collection, true);
    }

    deployedCollection = address(collection);

    vm.stopBroadcast();

    console2.log("chainId", block.chainid);
    console2.log("SaraktTribalStage721", address(collection));
    if (block.chainid == BASE_MAINNET) {
      console2.log("salesActiveAfterDeploy", false);
    }
    console2.log("USDC", usdcToken);
    console2.log("owner", owner);
    console2.log("waveConfig", configPath);
  }

  function _mainnetDeployConfirmed() internal view returns (bool) {
    try vm.envString("CONFIRM_BASE_MAINNET") returns (string memory v) {
      return keccak256(bytes(v)) == keccak256(bytes(MAINNET_CONFIRM_PHRASE));
    } catch {
      return false;
    }
  }

  function _envBoolTrue(string memory key) internal view returns (bool) {
    try vm.envString(key) returns (string memory v) {
      return keccak256(bytes(v)) == keccak256(bytes("true"));
    } catch {
      return false;
    }
  }

  function _requireDeployChain() internal view {
    uint256 id = block.chainid;
    if (id == BASE_MAINNET) {
      if (!_mainnetDeployConfirmed()) revert MainnetDeployNotConfirmed();
      return;
    }
    if (id == BASE_SEPOLIA || id == ANVIL) {
      return;
    }
    revert UnsupportedChain(id);
  }
}