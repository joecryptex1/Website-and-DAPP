// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";
import { IERC20Metadata } from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import { ITokenIndex } from "./interfaces/ITokenIndex.sol";
import { AggregatorV3Interface } from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import { Nonces } from "@openzeppelin/contracts/utils/Nonces.sol";
import { ISettler } from "./interfaces/ISettler.sol";

contract Settler is Ownable, Pausable, Nonces, ISettler {
  enum OrderStatus {
    OPEN,
    FILLING,
    FILLED,
    CANCELLED,
    COMPLETED,
    EXPIRED
  }

  enum OrderType {
    BUY,
    SELL
  }

  struct Order {
    int256 orderId;
    uint256 expectedAmount;
    uint256 nonce;
    uint256 deposit;
    uint256 maxSlippage;
    address user;
    uint32 openDeadline;
    uint32 fillDeadline;
    OrderType orderType;
  }

  address public guardian;
  ITokenIndex public immutable TOKEN;
  IERC20Metadata public immutable USDC_TOKEN;
  AggregatorV3Interface public immutable TOKEN_PRICE_ORACLE;
  AggregatorV3Interface public immutable PROOF_OF_RESERVES_ORACLE;
  uint256 public openDeadlineConfig;
  uint256 public fillDeadlineConfig;
  mapping(address => bool) public allowedInstitutions;
  mapping(address => bool) public allowedMarketMakers;
  mapping(int256 => Order) public orders;
  /// @notice Tracks the used nonces for each address.
  mapping(address => mapping(uint256 => bool)) public usedNonces;
  /// @notice Tracks filled orders and their associated data.
  mapping(int256 orderId => Order filledOrder) public completedOrders;
  /// @notice Tracks the cancelled orders and their associated data.
  mapping(int256 orderId => Order cancelledOrder) public cancelledOrders;
  /// @notice Tracks the status of each order by its ID.
  mapping(int256 orderId => OrderStatus status) public orderStatus;
  /// @notice Tracks the custody address for each institution.
  mapping(address institution => address custody) public institutionToCustody;
  int256 public currentOrderId;

  modifier onlyGuardian() {
    if (msg.sender != guardian) revert OnlyGuardian();
    _;
  }

  modifier onlyAllowedInstitutions() {
    if (!allowedInstitutions[msg.sender]) revert OnlyAllowedInstitutions();
    _;
  }

  modifier onlyAllowedMarketMakers() {
    if (!allowedMarketMakers[msg.sender]) revert OnlyAllowedMarketMakers();
    _;
  }

  modifier notExpired(int256 _orderId) {
    if (
      orderStatus[_orderId] == OrderStatus.EXPIRED ||
      block.timestamp > orders[_orderId].openDeadline ||
      block.timestamp > orders[_orderId].fillDeadline
    ) revert OrderExpired();
    _;
  }

  constructor(
    address _ADMIN,
    address _guardian,
    ITokenIndex _TOKEN,
    IERC20Metadata _USDC_TOKEN,
    AggregatorV3Interface _TOKEN_PRICE_ORACLE,
    AggregatorV3Interface _PROOF_OF_RESERVES_ORACLE,
    uint256 _openDeadlineConfig,
    uint256 _fillDeadlineConfig
  ) Ownable(_ADMIN) {
    guardian = _guardian;
    TOKEN = _TOKEN;
    USDC_TOKEN = _USDC_TOKEN;
    TOKEN_PRICE_ORACLE = _TOKEN_PRICE_ORACLE;
    PROOF_OF_RESERVES_ORACLE = _PROOF_OF_RESERVES_ORACLE;
    openDeadlineConfig = _openDeadlineConfig;
    fillDeadlineConfig = _fillDeadlineConfig;
  }

  function pause() external onlyGuardian {
    _pause();
  }

  function unpause() external onlyGuardian {
    _unpause();
  }

  function setGuardian(address _guardian) external onlyOwner {
    guardian = _guardian;
  }

  function addInstitution(address _institution, address _custody) external onlyOwner {
    allowedInstitutions[_institution] = true;
    institutionToCustody[_institution] = _custody;
  }

  function removeInstitution(address _institution) external onlyOwner {
    allowedInstitutions[_institution] = false;
    delete institutionToCustody[_institution];
  }

  function setMarketMakerStatus(address _marketMaker, bool _allowed) external onlyOwner {
    allowedMarketMakers[_marketMaker] = _allowed;
  }

  function setOpenDeadlineConfig(uint256 _openDeadlineConfig) external onlyOwner {
    openDeadlineConfig = _openDeadlineConfig;
  }

  function setFillDeadlineConfig(uint256 _fillDeadlineConfig) external onlyOwner {
    fillDeadlineConfig = _fillDeadlineConfig;
  }

  function calculateCrypto40Amount(uint256 _amount) public view returns (uint256) {
    // Get oracle price (in USD with oracle decimals)
    (, int256 oraclePrice, , , ) = TOKEN_PRICE_ORACLE.latestRoundData();
    require(oraclePrice > 0, "Invalid oracle price");

    // Calculate CRYPTO40 amount from the input token amount
    // Step 1: Get all decimal configurations
    uint8 crypto40Decimals = TOKEN.decimals();
    uint8 oracleDecimals = TOKEN_PRICE_ORACLE.decimals();
    uint8 inputTokenDecimals = USDC_TOKEN.decimals();

    // Step 2: Calculate the scaling factors
    uint256 inputTokenScaling = 10 ** inputTokenDecimals;
    uint256 crypto40Scaling = 10 ** crypto40Decimals;
    uint256 oracleScaling = 10 ** oracleDecimals;

    // Step 3: Calculate CRYPTO40 amount from input token amount
    // Formula: (_amount * crypto40Scaling * oracleScaling) / (inputTokenScaling * oraclePrice)
    uint256 numerator = _amount * crypto40Scaling * oracleScaling;
    uint256 denominator = inputTokenScaling * uint256(oraclePrice);
    uint256 calculatedCrypto40Amount = numerator / denominator;

    return calculatedCrypto40Amount;
  }

  // in this case as we want USD is a output token
  function calculateUSDAmount(uint256 _crypto40Amount) public view returns (uint256) {
    // Get oracle price (in USD with oracle decimals)
    (, int256 oraclePrice, , , ) = TOKEN_PRICE_ORACLE.latestRoundData();
    require(oraclePrice > 0, "Invalid oracle price");

    // Calculate USD amount (in input token) from the Crypto40 amount
    // Step 1: Get all decimal configurations
    uint8 crypto40Decimals = TOKEN.decimals();
    uint8 oracleDecimals = TOKEN_PRICE_ORACLE.decimals();
    uint8 outputTokenDecimals = USDC_TOKEN.decimals();

    // Step 2: Calculate the scaling factors
    uint256 outputTokenScaling = 10 ** outputTokenDecimals;
    uint256 crypto40Scaling = 10 ** crypto40Decimals;
    uint256 oracleScaling = 10 ** oracleDecimals;

    // Step 3: Calculate USD amount from Crypto40 amount
    // Formula: (_crypto40Amount * inputTokenScaling * oraclePrice) / (crypto40Scaling * oracleScaling)
    uint256 numerator = _crypto40Amount * outputTokenScaling * uint256(oraclePrice);
    uint256 denominator = crypto40Scaling * oracleScaling;
    uint256 calculatedUSDAmount = numerator / denominator;

    return calculatedUSDAmount;
  }

  // Calculate max slippage amount
  function calculateMaxSlippageAmount(uint256 _slippage, uint256 _amount) public pure returns (uint256) {
    // slippage is in basis points, e.g., 1500 = 1.5% so we divide by 100000
    return (_amount * _slippage) / 100000;
  }

  // it might make more sense to have two functions for this instead of trying to do all in create order

  function createOrder(
    uint256 _amount,
    uint256 _orderType,
    uint256 _maxSlippage
  ) external onlyAllowedInstitutions whenNotPaused {
    uint256 expectedAmount;
    // we should add in this order the deviation
    if (_orderType == uint256(OrderType.BUY)) {
      expectedAmount = calculateCrypto40Amount(_amount);
    } else {
      if (TOKEN.balanceOf(msg.sender) < _amount) revert InsufficientBalance();
      expectedAmount = calculateUSDAmount(_amount);
    }
    uint256 nonce = _useNonce(msg.sender);
    currentOrderId++;
    orders[currentOrderId] = Order({
      orderId: currentOrderId,
      expectedAmount: expectedAmount,
      nonce: nonce,
      user: msg.sender,
      deposit: _amount,
      openDeadline: uint32(block.timestamp + openDeadlineConfig),
      fillDeadline: uint32(block.timestamp + fillDeadlineConfig),
      orderType: OrderType(_orderType),
      maxSlippage: _maxSlippage
    });
    usedNonces[msg.sender][nonce] = true;
    orderStatus[currentOrderId] = OrderStatus.OPEN;
    //This can be improved
    if (_orderType == uint256(OrderType.BUY)) {
      IERC20Metadata(USDC_TOKEN).transferFrom(msg.sender, address(this), _amount);
    } else {
      TOKEN.transferFrom(msg.sender, address(this), _amount);
    }

    emit OrderCreated(
      currentOrderId,
      msg.sender,
      nonce,
      expectedAmount,
      _amount,
      uint32(block.timestamp + openDeadlineConfig),
      uint32(block.timestamp + fillDeadlineConfig),
      _orderType,
      _maxSlippage
    );
  }

  function cancelOrder(int256 _orderId) external onlyAllowedInstitutions {
    if (orders[_orderId].user != msg.sender) revert NotOrderOwner();
    if (orderStatus[_orderId] != OrderStatus.OPEN && orderStatus[_orderId] != OrderStatus.EXPIRED)
      revert OrderNotOpenOrExpired();
    cancelledOrders[_orderId] = orders[_orderId];
    orderStatus[_orderId] = OrderStatus.CANCELLED;
    if (orders[_orderId].orderType == OrderType.BUY) {
      IERC20Metadata(USDC_TOKEN).transfer(orders[_orderId].user, orders[_orderId].deposit);
    } else {
      IERC20Metadata(address(TOKEN)).transfer(orders[_orderId].user, orders[_orderId].deposit);
    }
    emit OrderCancelled(_orderId, msg.sender, orders[_orderId].nonce);
  }

  function takeOrder(
    int256 _orderId,
    uint256 _proposedAmount
  ) external onlyAllowedMarketMakers notExpired(_orderId) whenNotPaused {
    if (orderStatus[_orderId] != OrderStatus.OPEN) revert OrderNotOpen();
    orderStatus[_orderId] = OrderStatus.FILLING;
    orders[_orderId].fillDeadline = uint32(block.timestamp + fillDeadlineConfig);
    uint256 maxSlippageAmount = calculateMaxSlippageAmount(
      orders[_orderId].maxSlippage,
      orders[_orderId].expectedAmount
    );
    if (
      _proposedAmount < orders[_orderId].expectedAmount - maxSlippageAmount ||
      _proposedAmount > orders[_orderId].expectedAmount + maxSlippageAmount
    ) revert SlippageTooHigh();
    if (orders[_orderId].orderType == OrderType.BUY) {
      IERC20Metadata(USDC_TOKEN).transfer(institutionToCustody[orders[_orderId].user], orders[_orderId].deposit);
    } else {
      TOKEN.burn(address(this), orders[_orderId].deposit);
    }
    emit OrderTaken(_orderId, msg.sender, orders[_orderId].nonce);
  }

  function completeOrder(int256 _orderId) external onlyAllowedMarketMakers notExpired(_orderId) whenNotPaused {
    if (orderStatus[_orderId] != OrderStatus.FILLED) revert OrderNotFilled();
    orderStatus[_orderId] = OrderStatus.COMPLETED;
    completedOrders[_orderId] = orders[_orderId];
    if (orders[_orderId].orderType == OrderType.BUY) {
      TOKEN.mint(orders[_orderId].user, orders[_orderId].expectedAmount);
    } else {
      IERC20Metadata(USDC_TOKEN).transfer(orders[_orderId].user, orders[_orderId].expectedAmount);
    }
    emit OrderFilled(_orderId, msg.sender, orders[_orderId].nonce);
  }

  function updateOrderStatus(int256 _orderId) external whenNotPaused {
    if (orderStatus[_orderId] != OrderStatus.OPEN && orderStatus[_orderId] != OrderStatus.FILLING) {
      revert OrderNotOpen();
    }

    if (orderStatus[_orderId] == OrderStatus.OPEN && block.timestamp < orders[_orderId].openDeadline) {
      revert OrderNotExpired();
    }

    if (orderStatus[_orderId] == OrderStatus.FILLING && block.timestamp < orders[_orderId].fillDeadline) {
      revert OrderNotExpired();
    }
    orderStatus[_orderId] = OrderStatus.EXPIRED;
  }

  function markOrderAsFilled(int256 _orderId) external onlyOwner {
    if (orderStatus[_orderId] != OrderStatus.FILLING) revert OrderNotFilling();
    orderStatus[_orderId] = OrderStatus.FILLED;
  }
}
