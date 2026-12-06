// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "./WaveConfigApplicator.sol";
import "../src/contracts/phase1/SaraktTribalStage721.sol";
import "../src/contracts/phase1/mocks/MockUSDC6.sol";

/// @notice Tribal Stage Wave 1 deploy + config for Base Sepolia (84532) or local Anvil (31337).
contract DeployWave1 is Script {
  uint256 internal constant BASE_SEPOLIA = 84_532;
  uint256 internal constant ANVIL = 31_337;

  address internal constant DEFAULT_BASE_SEPOLIA_USDC =
    0x036CbD53842c5426634e7929541eC2318f3dCF7e;

  error UnsupportedChain(uint256 chainId);

  function run() external {
    _requireDeployChain();

    uint256 deployerKey = vm.envUint("PRIVATE_KEY");
    address owner = vm.envOr("OWNER", vm.addr(deployerKey));
    address reserve = vm.envAddress("TREASURY_RESERVE");
    address operational = vm.envAddress("TREASURY_OPERATIONAL");
    address royaltyRecipient = vm.envAddress("ROYALTY_RECIPIENT");

    bool useMock = vm.envOr("USE_MOCK_USDC", false);
    address usdcAddr = vm.envOr("USDC", DEFAULT_BASE_SEPOLIA_USDC);

    string memory configPath =
      vm.envOr("WAVE1_CONFIG", string("script/config/wave1.base-sepolia.json"));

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

    WaveConfigApplicator.applyWaveConfig(configPath, collection);

    vm.stopBroadcast();

    console2.log("chainId", block.chainid);
    console2.log("SaraktTribalStage721", address(collection));
    console2.log("USDC", usdcToken);
    console2.log("owner", owner);
    console2.log("waveConfig", configPath);
  }

  function _requireDeployChain() internal view {
    uint256 id = block.chainid;
    if (id != BASE_SEPOLIA && id != ANVIL) {
      revert UnsupportedChain(id);
    }
  }
}