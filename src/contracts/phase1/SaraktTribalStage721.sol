// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "lib/openzeppelin-contracts/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "lib/openzeppelin-contracts/contracts/access/Ownable2Step.sol";
import "lib/openzeppelin-contracts/contracts/utils/Pausable.sol";
import "lib/openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol";
import "lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol";
import "lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";
import "lib/openzeppelin-contracts/contracts/interfaces/IERC4906.sol";
import "lib/openzeppelin-contracts/contracts/interfaces/IERC165.sol";
import "lib/openzeppelin-contracts/contracts/utils/Strings.sol";
import "./IPlotPurchaseSink.sol";
import "./ITransferValidator.sol";

/// @title Sarakt Tribal Stage (ERC-721)
/// @notice Plot title in the fictional Sarakt universe, issued by Octa Investment Group.
///         Each token is a unique numbered plot conveying a licence and in-platform access rights
///         per separate platform terms — not real-world property, equity, or a financial product.
/// @dev Tribal Stage primary sale on Base (chain id 8453). USDC settlement only.
contract SaraktTribalStage721 is
  ERC721Royalty,
  Ownable2Step,
  Pausable,
  ReentrancyGuard,
  IERC4906
{
  using SafeERC20 for IERC20;
  using Strings for uint256;

  bytes4 private constant ERC4906_INTERFACE_ID = bytes4(0x49064906);

  // ─── ID scheme (shared with off-chain metadata services) ───────────────────

  uint256 public constant LAND_TYPE_BASE = 0;
  uint256 public constant PERMIT_TYPE_BASE = 1_000_000;
  uint256 public constant BUILDING_TYPE_BASE = 2_000_000;
  uint256 public constant SEAT_TYPE_BASE = 3_000_000;
  uint256 public constant MAX_SERIAL_PER_TYPE = 999_999;

  uint256 public constant DEFAULT_MIN_LAND_AREA_M2 = 500;
  uint256 public constant DEFAULT_PERMIT_TYPE_CAP = 5_000;
  uint256 public constant DEFAULT_BUILDING_TYPE_CAP = 5_000;

  uint256 public constant ROYALTY_BPS = 1_000; // 10% of sale price (ERC-2981)
  uint256 public constant ROYALTY_DENOMINATOR = 10_000;
  uint256 public constant RESERVE_BPS = 33;
  uint256 public constant TREASURY_DENOMINATOR = 100;

  enum PlotType {
    LandPlot,
    PermitCharter,
    Building,
    SeatOfPower
  }

  struct SaleWave {
    uint64 startTime;
    uint64 endTime;
    uint32 cap;
    uint32 minted;
    bool open;
  }

  struct SubTypeConfig {
    uint256 serialStart;
    uint256 serialEnd;
    uint32 cap;
    uint32 minted;
    uint256 priceUsdc;
    bool active;
  }

  struct PrerequisiteConfig {
    bool buildingRequiresLand;
    uint16 buildingMinLand;
    bool seatRequiresLand;
    uint16 seatMinLand;
  }

  struct BackingRecord {
    uint256 id1;
    uint256 id2;
    uint256 id3;
    uint8 count;
  }

  IERC20 public usdc;
  bool public salesActive;

  address payable public reserveTreasury;
  address payable public operationalTreasury;
  address public plotRegistrar;
  address public transferValidator;

  string private _baseTokenURI;
  string private _uriSuffix;
  string private _contractMetadataURI;

  uint256 public minLandAreaM2;
  uint256 public areaPricePerStepUsdc;
  uint256 public areaExtensionStepM2;
  uint256 public maxLandAreaM2;

  mapping(PlotType => uint256) public typeCap;
  mapping(PlotType => uint256) public typeMinted;
  mapping(PlotType => uint256) public typePriceUsdc;
  mapping(PlotType => SaleWave) public saleWave;
  mapping(PlotType => uint256) public perWalletLimit;
  mapping(address => mapping(PlotType => uint256)) public walletPurchased;

  mapping(bytes32 => SubTypeConfig) public subTypeConfigs;
  mapping(uint256 => uint16) public subTypeOfToken;
  mapping(uint256 => uint256) public areaOf;
  mapping(uint256 => BackingRecord) public backingLandPlots;

  mapping(address => uint256) public landPlotsHeld;

  PrerequisiteConfig public prerequisiteConfig;

  // ─── Events ────────────────────────────────────────────────────────────────

  event PlotTokenPurchased(
    uint256 indexed tokenId,
    address indexed buyer,
    uint8 plotType,
    uint16 subTypeId,
    uint256 priceUsdc,
    uint256 backingCount
  );
  event BackingLandPlotsRecorded(uint256 indexed tokenId, uint256 id1, uint256 id2, uint256 id3);
  event AreaExtended(uint256 indexed tokenId, address indexed owner, uint256 addedM2, uint256 newAreaM2, uint256 usdcPaid);
  event TreasuryRouted(address indexed token, uint256 reserveAmount, uint256 operationalAmount);
  event SaleWaveUpdated(uint8 indexed plotType, uint64 startTime, uint64 endTime, uint32 cap, bool open);
  event SubTypeConfigUpdated(uint8 indexed plotType, uint16 indexed subTypeId, uint256 serialStart, uint256 serialEnd, uint32 cap);
  event TypeCapRaised(uint8 indexed plotType, uint256 newCap);
  event PrerequisiteConfigUpdated(bool buildingRequiresLand, uint16 buildingMinLand, bool seatRequiresLand, uint16 seatMinLand);
  event TransferValidatorUpdated(address indexed validator);
  event BaseURIUpdated(string baseURI, string uriSuffix);
  event ContractURIUpdated(string uri);
  event UsdcTokenUpdated(address indexed token);
  event UsdcPriceUpdated(uint8 indexed plotType, uint256 priceUsdc);
  event AreaExtensionPricingUpdated(uint256 pricePerStepUsdc, uint256 stepM2, uint256 maxAreaM2, uint256 minAreaM2);

  // ─── Errors ────────────────────────────────────────────────────────────────

  error InvalidTokenId();
  error AlreadyMinted();
  error SalesInactive();
  error WaveClosed();
  error WaveCapExceeded();
  error WaveWindow();
  error TypeCapExceeded();
  error SubTypeCapExceeded();
  error SubTypeInactive();
  error SerialOutOfSubTypeRange();
  error WalletLimitExceeded();
  error PrerequisiteLand();
  error InvalidBackingPlots();
  error InvalidUsdcAmount();
  error TreasuryNotSet();
  error UsdcNotConfigured();
  error NotLandPlot();
  error AreaCapExceeded();
  error AreaExtensionTooSmall();
  error AreaExtensionStepInvalid();
  error ExtendAreaNotOwner();
  error InvalidCap();
  error CapBelowMinted();
  error ValidatorBlocked();

  constructor(address initialOwner) ERC721("Sarakt Tribal Stage", "SRAKTSTG") Ownable(initialOwner) {
    minLandAreaM2 = DEFAULT_MIN_LAND_AREA_M2;
    maxLandAreaM2 = type(uint256).max;

    typeCap[PlotType.PermitCharter] = DEFAULT_PERMIT_TYPE_CAP;
    typeCap[PlotType.Building] = DEFAULT_BUILDING_TYPE_CAP;
  }

  function supportsInterface(bytes4 interfaceId) public view override(ERC721Royalty, IERC165) returns (bool) {
    return interfaceId == ERC4906_INTERFACE_ID || super.supportsInterface(interfaceId);
  }

  // ─── Views ─────────────────────────────────────────────────────────────────

  /// @notice Resolves collection segment for `tokenId` (`tokenId = typeBase + serial`, serial 1..999999).
  function typeOf(uint256 tokenId) public pure returns (PlotType) {
    if (tokenId >= SEAT_TYPE_BASE) return PlotType.SeatOfPower;
    if (tokenId >= BUILDING_TYPE_BASE) return PlotType.Building;
    if (tokenId >= PERMIT_TYPE_BASE) return PlotType.PermitCharter;
    if (tokenId >= 1 && tokenId <= MAX_SERIAL_PER_TYPE) return PlotType.LandPlot;
    revert InvalidTokenId();
  }

  function typeBase(PlotType plotType) public pure returns (uint256) {
    if (plotType == PlotType.LandPlot) return LAND_TYPE_BASE;
    if (plotType == PlotType.PermitCharter) return PERMIT_TYPE_BASE;
    if (plotType == PlotType.Building) return BUILDING_TYPE_BASE;
    if (plotType == PlotType.SeatOfPower) return SEAT_TYPE_BASE;
    revert InvalidTokenId();
  }

  function serialOf(uint256 tokenId) public pure returns (uint256 serial) {
    PlotType t = typeOf(tokenId);
    uint256 base = typeBase(t);
    serial = tokenId - base;
    if (serial < 1 || serial > MAX_SERIAL_PER_TYPE) revert InvalidTokenId();
  }

  function subTypeKey(uint8 plotType, uint16 subTypeId) public pure returns (bytes32) {
    return keccak256(abi.encodePacked(plotType, subTypeId));
  }

  function quoteUsdcPrice(uint8 plotType, uint16 subTypeId) public view returns (uint256) {
    bytes32 key = subTypeKey(plotType, subTypeId);
    SubTypeConfig storage st = subTypeConfigs[key];
    if (st.active && st.priceUsdc > 0) return st.priceUsdc;
    return typePriceUsdc[PlotType(plotType)];
  }

  function contractURI() external view returns (string memory) {
    return _contractMetadataURI;
  }

  function tokenURI(uint256 tokenId) public view override returns (string memory) {
    _requireOwned(tokenId);
    if (bytes(_baseTokenURI).length == 0) return "";
    return string.concat(_baseTokenURI, tokenId.toString(), _uriSuffix);
  }

  function backingPlotIds(uint256 tokenId) external view returns (uint256[] memory ids) {
    BackingRecord storage b = backingLandPlots[tokenId];
    ids = new uint256[](b.count);
    if (b.count > 0) ids[0] = b.id1;
    if (b.count > 1) ids[1] = b.id2;
    if (b.count > 2) ids[2] = b.id3;
  }

  // ─── Primary sale ──────────────────────────────────────────────────────────

  /// @notice Acquire a plot token with USDC during an open Tribal Stage wave.
  /// @param tokenId `typeBase + serial` per collection id scheme.
  /// @param subTypeId Sub-type within the collection segment (configured by issuer).
  /// @param amount USDC the buyer permits this contract to pull (must be >= quoted price).
  /// @param backingPlotIds_ Land plot token ids referenced for building/seat prerequisite binding.
  function buyWithUSDC(
    uint256 tokenId,
    uint16 subTypeId,
    uint256 amount,
    uint256[] calldata backingPlotIds_
  ) external nonReentrant whenNotPaused {
    if (!salesActive) revert SalesInactive();
    if (address(usdc) == address(0)) revert UsdcNotConfigured();

    PlotType plotType = typeOf(tokenId);
    uint256 serial = serialOf(tokenId);
    if (_ownerOf(tokenId) != address(0)) revert AlreadyMinted();

    _requireWaveOpen(plotType);
    _requireSubType(tokenId, plotType, serial, subTypeId);
    _requireWalletLimit(msg.sender, plotType);
    _requirePrerequisites(msg.sender, plotType, backingPlotIds_);

    uint256 price = quoteUsdcPrice(uint8(plotType), subTypeId);
    if (price == 0 || amount < price) revert InvalidUsdcAmount();

    if (typeCap[plotType] == 0 || typeMinted[plotType] + 1 > typeCap[plotType]) revert TypeCapExceeded();

    _chargeAndSplitUsdc(msg.sender, price, amount);

    bytes32 key = subTypeKey(uint8(plotType), subTypeId);
    SubTypeConfig storage st = subTypeConfigs[key];
    if (st.active) {
      st.minted++;
    }

    typeMinted[plotType]++;
    saleWave[plotType].minted++;
    walletPurchased[msg.sender][plotType]++;
    subTypeOfToken[tokenId] = subTypeId;

    if (plotType == PlotType.LandPlot) {
      areaOf[tokenId] = minLandAreaM2;
    }

    _recordBacking(tokenId, backingPlotIds_);
    _notifyRegistrar(tokenId, msg.sender, price);
    _safeMint(msg.sender, tokenId);

    emit PlotTokenPurchased(tokenId, msg.sender, uint8(plotType), subTypeId, price, backingPlotIds_.length);
    emit MetadataUpdate(tokenId);
  }

  /// @notice Increase on-chain area (m²) for a land plot token; paid in USDC. Only the current owner may call.
  /// @dev Approved operators cannot extend area — only `ownerOf(tokenId)`.
  function extendArea(uint256 tokenId, uint256 addedM2) external nonReentrant whenNotPaused {
    if (typeOf(tokenId) != PlotType.LandPlot) revert NotLandPlot();
    if (ownerOf(tokenId) != msg.sender) revert ExtendAreaNotOwner();
    if (addedM2 == 0) revert AreaExtensionTooSmall();
    if (areaPricePerStepUsdc == 0 || areaExtensionStepM2 == 0) revert UsdcNotConfigured();
    if (addedM2 % areaExtensionStepM2 != 0) revert AreaExtensionStepInvalid();

    uint256 newArea = areaOf[tokenId] + addedM2;
    if (newArea > maxLandAreaM2) revert AreaCapExceeded();

    uint256 cost = (addedM2 / areaExtensionStepM2) * areaPricePerStepUsdc;
    usdc.safeTransferFrom(msg.sender, address(this), cost);
    _splitUsdcHeld(cost);

    areaOf[tokenId] = newArea;
    emit AreaExtended(tokenId, msg.sender, addedM2, newArea, cost);
    emit MetadataUpdate(tokenId);
  }

  // ─── Owner configuration ───────────────────────────────────────────────────

  function setUsdc(address token) external onlyOwner {
    require(token != address(0), "token=0");
    usdc = IERC20(token);
    emit UsdcTokenUpdated(token);
  }

  function setTreasuryRouting(address payable reserveAddr, address payable operationalAddr) external onlyOwner {
    require(reserveAddr != address(0) && operationalAddr != address(0), "treasury=0");
    reserveTreasury = reserveAddr;
    operationalTreasury = operationalAddr;
  }

  function setDefaultRoyalty(address receiver, uint96 feeNumerator) external onlyOwner {
    _setDefaultRoyalty(receiver, feeNumerator);
  }

  function initializeDefaultRoyalty(address receiver) external onlyOwner {
    _setDefaultRoyalty(receiver, uint96(ROYALTY_BPS));
  }

  function setPlotRegistrar(address registrar) external onlyOwner {
    plotRegistrar = registrar;
  }

  function setTransferValidator(address validator) external onlyOwner {
    transferValidator = validator;
    emit TransferValidatorUpdated(validator);
  }

  function toggleSales(bool active) external onlyOwner {
    salesActive = active;
  }

  function pause() external onlyOwner {
    _pause();
  }

  function unpause() external onlyOwner {
    _unpause();
  }

  function raiseTypeCap(uint8 plotType, uint256 newCap) external onlyOwner {
    if (newCap < typeMinted[PlotType(plotType)]) revert CapBelowMinted();
    typeCap[PlotType(plotType)] = newCap;
    emit TypeCapRaised(plotType, newCap);
  }

  function setTypePriceUsdc(uint8 plotType, uint256 price) external onlyOwner {
    typePriceUsdc[PlotType(plotType)] = price;
    emit UsdcPriceUpdated(plotType, price);
  }

  function configureSubType(
    uint8 plotType,
    uint16 subTypeId,
    uint256 serialStart,
    uint256 serialEnd,
    uint32 cap,
    uint256 priceUsdc
  ) external onlyOwner {
    if (serialStart < 1 || serialEnd > MAX_SERIAL_PER_TYPE || serialStart > serialEnd) revert InvalidTokenId();
    if (cap > serialEnd - serialStart + 1) revert InvalidCap();

    bytes32 key = subTypeKey(plotType, subTypeId);
    SubTypeConfig storage st = subTypeConfigs[key];
    if (st.minted > cap) revert CapBelowMinted();

    st.serialStart = serialStart;
    st.serialEnd = serialEnd;
    st.cap = cap;
    st.priceUsdc = priceUsdc;
    st.active = true;

    emit SubTypeConfigUpdated(plotType, subTypeId, serialStart, serialEnd, cap);
  }

  function configureSaleWave(
    uint8 plotType,
    uint64 startTime,
    uint64 endTime,
    uint32 cap,
    bool open
  ) external onlyOwner {
    SaleWave storage w = saleWave[PlotType(plotType)];
    w.startTime = startTime;
    w.endTime = endTime;
    w.cap = cap;
    w.open = open;
    emit SaleWaveUpdated(plotType, startTime, endTime, cap, open);
  }

  function setPerWalletLimit(uint8 plotType, uint256 limit) external onlyOwner {
    perWalletLimit[PlotType(plotType)] = limit;
  }

  function setPrerequisiteConfig(
    bool buildingRequiresLand,
    uint16 buildingMinLand,
    bool seatRequiresLand,
    uint16 seatMinLand
  ) external onlyOwner {
    prerequisiteConfig = PrerequisiteConfig({
      buildingRequiresLand: buildingRequiresLand,
      buildingMinLand: buildingMinLand,
      seatRequiresLand: seatRequiresLand,
      seatMinLand: seatMinLand
    });
    emit PrerequisiteConfigUpdated(buildingRequiresLand, buildingMinLand, seatRequiresLand, seatMinLand);
  }

  function setAreaExtensionPricing(
    uint256 pricePerStepUsdc,
    uint256 extensionStepM2,
    uint256 maxAreaM2,
    uint256 minAreaM2_
  ) external onlyOwner {
    require(extensionStepM2 > 0, "step=0");
    areaPricePerStepUsdc = pricePerStepUsdc;
    areaExtensionStepM2 = extensionStepM2;
    maxLandAreaM2 = maxAreaM2;
    minLandAreaM2 = minAreaM2_;
    emit AreaExtensionPricingUpdated(pricePerStepUsdc, extensionStepM2, maxAreaM2, minAreaM2_);
  }

  function setBaseURI(string calldata baseURI_, string calldata suffix_) external onlyOwner {
    _baseTokenURI = baseURI_;
    _uriSuffix = suffix_;
    emit BaseURIUpdated(baseURI_, suffix_);
    emit BatchMetadataUpdate(1, type(uint256).max);
  }

  function setContractURI(string calldata uri) external onlyOwner {
    _contractMetadataURI = uri;
    emit ContractURIUpdated(uri);
  }

  function emitMetadataUpdate(uint256 tokenId) external onlyOwner {
    _requireOwned(tokenId);
    emit MetadataUpdate(tokenId);
  }

  // ─── Internal ──────────────────────────────────────────────────────────────

  function _baseURI() internal view override returns (string memory) {
    return _baseTokenURI;
  }

  function _update(address to, uint256 tokenId, address auth) internal override returns (address from) {
    from = super._update(to, tokenId, auth);

    if (from != address(0) && to != address(0) && transferValidator != address(0)) {
      try ITransferValidator(transferValidator).validateTransfer(auth, from, to, tokenId) {} catch {
        revert ValidatorBlocked();
      }
    }

    if (typeOf(tokenId) == PlotType.LandPlot) {
      if (from != address(0)) {
        unchecked {
          landPlotsHeld[from]--;
        }
      }
      if (to != address(0)) {
        landPlotsHeld[to]++;
      }
    }
  }

  function _requireWaveOpen(PlotType plotType) internal view {
    SaleWave storage w = saleWave[plotType];
    if (!w.open) revert WaveClosed();
    uint64 t = uint64(block.timestamp);
    if (w.startTime != 0 && t < w.startTime) revert WaveWindow();
    if (w.endTime != 0 && t > w.endTime) revert WaveWindow();
    if (w.cap != 0 && w.minted >= w.cap) revert WaveCapExceeded();
  }

  function _requireSubType(uint256 tokenId, PlotType plotType, uint256 serial, uint16 subTypeId) internal view {
    bytes32 key = subTypeKey(uint8(plotType), subTypeId);
    SubTypeConfig storage st = subTypeConfigs[key];
    if (!st.active) revert SubTypeInactive();
    if (serial < st.serialStart || serial > st.serialEnd) revert SerialOutOfSubTypeRange();
    if (st.minted >= st.cap) revert SubTypeCapExceeded();
    tokenId; // silence unused if optimizations change
  }

  function _requireWalletLimit(address buyer, PlotType plotType) internal view {
    uint256 limit = perWalletLimit[plotType];
    if (limit == 0) return;
    if (walletPurchased[buyer][plotType] >= limit) revert WalletLimitExceeded();
  }

  function _requirePrerequisites(
    address buyer,
    PlotType plotType,
    uint256[] calldata backingPlotIds_
  ) internal view {
    PrerequisiteConfig storage p = prerequisiteConfig;
    if (plotType == PlotType.Building && p.buildingRequiresLand) {
      if (landPlotsHeld[buyer] < p.buildingMinLand) revert PrerequisiteLand();
      if (backingPlotIds_.length < 1) revert InvalidBackingPlots();
      _assertBuyerOwnsLandPlots(buyer, backingPlotIds_, 1);
    }
    if (plotType == PlotType.SeatOfPower && p.seatRequiresLand) {
      if (landPlotsHeld[buyer] < p.seatMinLand) revert PrerequisiteLand();
      if (backingPlotIds_.length < p.seatMinLand) revert InvalidBackingPlots();
      _assertBuyerOwnsLandPlots(buyer, backingPlotIds_, p.seatMinLand);
    }
  }

  function _assertBuyerOwnsLandPlots(address buyer, uint256[] calldata ids, uint256 needed) internal view {
    uint256 validated;
    for (uint256 i = 0; i < ids.length && validated < needed; i++) {
      uint256 id = ids[i];
      if (typeOf(id) != PlotType.LandPlot) revert InvalidBackingPlots();
      if (ownerOf(id) != buyer) revert InvalidBackingPlots();
      validated++;
    }
    if (validated < needed) revert InvalidBackingPlots();
  }

  function _recordBacking(uint256 tokenId, uint256[] calldata ids) internal {
    if (ids.length == 0) return;
    BackingRecord storage b = backingLandPlots[tokenId];
    b.count = uint8(ids.length > 3 ? 3 : ids.length);
    if (b.count > 0) b.id1 = ids[0];
    if (b.count > 1) b.id2 = ids[1];
    if (b.count > 2) b.id3 = ids[2];
    emit BackingLandPlotsRecorded(tokenId, b.id1, b.id2, b.id3);
  }

  function _chargeAndSplitUsdc(address buyer, uint256 price, uint256 amount) internal {
    usdc.safeTransferFrom(buyer, address(this), amount);
    if (amount > price) {
      usdc.safeTransfer(buyer, amount - price);
    }
    _splitUsdcHeld(price);
  }

  function _splitUsdcHeld(uint256 amount) internal {
    if (reserveTreasury == address(0) || operationalTreasury == address(0)) revert TreasuryNotSet();
    uint256 reserveAmount = (amount * RESERVE_BPS) / TREASURY_DENOMINATOR;
    uint256 operationalAmount = amount - reserveAmount;
    usdc.safeTransfer(reserveTreasury, reserveAmount);
    usdc.safeTransfer(operationalTreasury, operationalAmount);
    emit TreasuryRouted(address(usdc), reserveAmount, operationalAmount);
  }

  function _notifyRegistrar(uint256 tokenId, address buyer, uint256 amount) internal {
    if (plotRegistrar == address(0)) return;
    IPlotPurchaseSink(plotRegistrar).registerPlotPurchase(tokenId, buyer, amount, address(usdc));
  }
}