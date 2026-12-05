// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Optional transfer hook compatible with enforced-royalty validators (e.g. ERC-721C).
/// @dev When `transferValidator` is zero, the collection skips validation. Set a non-zero
///      validator address later without redeploying the collection contract.
interface ITransferValidator {
  function validateTransfer(
    address caller,
    address from,
    address to,
    uint256 tokenId
  ) external view;
}