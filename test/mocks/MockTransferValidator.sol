// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../../src/contracts/phase1/ITransferValidator.sol";

contract MockTransferValidator is ITransferValidator {
  bool public blockTransfers;

  function setBlockTransfers(bool block_) external {
    blockTransfers = block_;
  }

  function validateTransfer(address, address, address, uint256) external view {
    if (blockTransfers) revert("blocked");
  }
}