/**
 * Minimal ABI for SaraktTribalStage721 primary-sale checkout (Base Sepolia testnet).
 * Source: src/contracts/phase1/SaraktTribalStage721.sol @ cursor/sarakt-tribal-stage-erc721-2d98
 */
export const SARAKT_TRIBAL_STAGE721_ABI = [
  "function buyWithUSDC(uint256 tokenId, uint16 subTypeId, uint256 amount, uint256[] backingPlotIds) external",
  "function quoteUsdcPrice(uint8 plotType, uint16 subTypeId) view returns (uint256)",
  "error AlreadyMinted()",
  "error SalesInactive()",
  "error WaveClosed()",
  "error WaveCapExceeded()",
  "error WaveWindow()",
  "error TypeCapExceeded()",
  "error SubTypeCapExceeded()",
  "error SubTypeInactive()",
  "error SerialOutOfSubTypeRange()",
  "error WalletLimitExceeded()",
  "error PrerequisiteLand()",
  "error InvalidBackingPlots()",
  "error InvalidUsdcAmount()",
  "error NotLandPlot()",
  "error AreaCapExceeded()",
  "error AreaExtensionTooSmall()",
  "error AreaExtensionStepInvalid()",
  "error ExtendAreaNotOwner()",
  "error UsdcNotConfigured()",
  "error TreasuryNotSet()",
  "error ValidatorBlocked()",
  "error EnforcedPause()",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
  "error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)",
] as const;