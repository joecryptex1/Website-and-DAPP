// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";
import { IERC20Metadata } from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import { ITokenIndex } from "./interfaces/ITokenIndex.sol";
import { AggregatorV3Interface } from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import { Nonces } from "@openzeppelin/contracts/utils/Nonces.sol";
import { ISettler } from "./interfaces/ISettler.sol";

/// @title Settler Contract
/// @notice Handles order creation, execution, and settlement for Index tokens
/// @dev This contract manages the lifecycle of buy/sell orders with slippage protection and oracle-based pricing
/// @author Cryptex Finance
contract Settler is Ownable, Pausable, Nonces, ISettler {
  /// @notice Enum representing the possible states of an order
  /// @dev Orders progress through these states: OPEN -> FILLING -> FILLED -> COMPLETED or CANCELLED/EXPIRED
  enum OrderStatus {
    OPEN, /// @notice Order is open and can be taken by market makers
    FILLING, /// @notice Order has been taken and is being filled
    FILLED, /// @notice Order has been filled by market maker
    CANCELLED, /// @notice Order was cancelled by the user
    COMPLETED, /// @notice Order has been completed and settled
    EXPIRED
  } /// @notice Order has expired due to deadline

  /// @notice Enum representing the type of order
  enum OrderType {
    BUY, /// @notice Order to buy tokens with USDC
    SELL
  } /// @notice Order to sell tokens for USDC

  /// @notice Struct containing all order information
  /// @dev This struct stores all the necessary data for order management and execution
  struct Order {
    int256 orderId; /// @notice Unique identifier for the order
    uint256 expectedAmount; /// @notice Expected amount of tokens to be received
    uint256 nonce; /// @notice Nonce used for order creation
    uint256 deposit; /// @notice Amount of tokens deposited for the order
    uint256 maxSlippage; /// @notice Maximum acceptable slippage in basis points
    address user; /// @notice Address of the order creator
    uint32 openDeadline; /// @notice Deadline for the order to be taken
    uint32 fillDeadline; /// @notice Deadline for the order to be filled
    OrderType orderType; /// @notice Type of the order (BUY or SELL)
  }

  /// @notice Address of the guardian who can pause/unpause the contract
  address public guardian;

  /// @notice Reference to the Index token contract
  ITokenIndex public immutable TOKEN;

  /// @notice Reference to the USDC token contract
  IERC20Metadata public immutable USDC_TOKEN;

  /// @notice Chainlink oracle for Index token price
  AggregatorV3Interface public immutable TOKEN_PRICE_ORACLE;

  /// @notice Chainlink oracle for proof of reserves
  AggregatorV3Interface public immutable PROOF_OF_RESERVES_ORACLE;

  /// @notice Configuration for open deadline in seconds
  uint256 public openDeadlineConfig;

  /// @notice Configuration for fill deadline in seconds
  uint256 public fillDeadlineConfig;

  /// @notice Configuration for slippage tolerance in basis points
  uint256 public slippageTolerance;

  /// @notice Mapping of allowed institutions that can create orders
  mapping(address => bool) public allowedInstitutions;

  /// @notice Mapping of allowed market makers that can take orders
  mapping(address => bool) public allowedMarketMakers;

  /// @notice Mapping of all orders by order ID
  mapping(int256 => Order) public orders;

  /// @notice Tracks the used nonces for each address to prevent replay attacks
  mapping(address => mapping(uint256 => bool)) public usedNonces; // do we need this?

  /// @notice Tracks completed orders and their associated data
  mapping(int256 orderId => Order filledOrder) public completedOrders;

  /// @notice Tracks cancelled orders and their associated data
  mapping(int256 orderId => Order cancelledOrder) public cancelledOrders;

  /// @notice Tracks the status of each order by its ID
  mapping(int256 orderId => OrderStatus status) public orderStatus;

  /// @notice Tracks the custody address for each institution
  mapping(address institution => address custody) public institutionToCustody;

  /// @notice Current order ID counter, increments for each new order
  int256 public currentOrderId;

  /// @notice Restricts access to guardian address only
  /// @dev Reverts if caller is not the guardian
  modifier onlyGuardian() {
    if (msg.sender != guardian) revert OnlyGuardian();
    _;
  }

  /// @notice Restricts access to allowed institutions only
  /// @dev Reverts if caller is not an allowed institution
  modifier onlyAllowedInstitutions() {
    if (!allowedInstitutions[msg.sender]) revert OnlyAllowedInstitutions();
    _;
  }

  /// @notice Restricts access to allowed market makers only
  /// @dev Reverts if caller is not an allowed market maker
  modifier onlyAllowedMarketMakers() {
    if (!allowedMarketMakers[msg.sender]) revert OnlyAllowedMarketMakers();
    _;
  }

  /// @notice Ensures the order has not expired
  /// @dev Reverts if order is expired or past its deadlines
  /// @param _orderId The ID of the order to check
  modifier notExpired(int256 _orderId) {
    if (
      orderStatus[_orderId] == OrderStatus.EXPIRED ||
      block.timestamp > orders[_orderId].openDeadline ||
      block.timestamp > orders[_orderId].fillDeadline
    ) revert OrderExpired();
    _;
  }

  /// @notice Initializes the Settler contract with required dependencies
  /// @param _owner Address of the contract owner
  /// @param _guardian Address of the guardian who can pause/unpause the contract
  /// @param _TOKEN Reference to the Index token contract
  /// @param _USDC_TOKEN Reference to the USDC token contract
  /// @param _TOKEN_PRICE_ORACLE Chainlink oracle for Index token price
  /// @param _PROOF_OF_RESERVES_ORACLE Chainlink oracle for proof of reserves
  /// @param _openDeadlineConfig Configuration for open deadline in seconds
  /// @param _fillDeadlineConfig Configuration for fill deadline in seconds
  /// @param _slippageTolerance Configuration for slippage tolerance in basis points
  constructor(
    address _owner,
    address _guardian,
    ITokenIndex _TOKEN,
    IERC20Metadata _USDC_TOKEN,
    AggregatorV3Interface _TOKEN_PRICE_ORACLE,
    AggregatorV3Interface _PROOF_OF_RESERVES_ORACLE,
    uint256 _openDeadlineConfig,
    uint256 _fillDeadlineConfig,
    uint256 _slippageTolerance
  ) Ownable(_owner) {
    if (_guardian == address(0)) revert InvalidGuardian(_guardian);
    guardian = _guardian;
    TOKEN = _TOKEN;
    USDC_TOKEN = _USDC_TOKEN;
    TOKEN_PRICE_ORACLE = _TOKEN_PRICE_ORACLE;
    PROOF_OF_RESERVES_ORACLE = _PROOF_OF_RESERVES_ORACLE;
    openDeadlineConfig = _openDeadlineConfig;
    fillDeadlineConfig = _fillDeadlineConfig;
    slippageTolerance = _slippageTolerance;
  }

  /// @notice Pauses the contract, preventing most operations
  /// @dev Only callable by the guardian, affects all functions with whenNotPaused modifier
  function pause() external onlyGuardian {
    _pause();
  }

  /// @notice Unpauses the contract, allowing normal operations to resume
  /// @dev Only callable by the guardian
  function unpause() external onlyGuardian {
    _unpause();
  }

  /// @notice Sets the guardian address
  /// @dev Only callable by the contract owner
  /// @param _guardian The new guardian address
  function setGuardian(address _guardian) external onlyOwner {
    guardian = _guardian;
  }

  /// @notice Adds an institution to the allowed list
  /// @dev Only callable by the contract owner, sets both institution and custody addresses
  /// @param _institution The institution address to add
  /// @param _custody The custody address for the institution
  function addInstitution(address _institution, address _custody) external onlyOwner {
    if (_institution == address(0)) revert InvalidInstitution(_institution);
    if (_custody == address(0)) revert InvalidCustody(_custody);
    allowedInstitutions[_institution] = true;
    institutionToCustody[_institution] = _custody;
  }

  /// @notice Removes an institution from the allowed list
  /// @dev Only callable by the contract owner, removes both institution and custody mappings
  /// @param _institution The institution address to remove
  function removeInstitution(address _institution) external onlyOwner {
    allowedInstitutions[_institution] = false;
    delete institutionToCustody[_institution];
  }

  /// @notice Sets the market maker status for an address
  /// @dev Only callable by the contract owner
  /// @param _marketMaker The market maker address to update
  /// @param _allowed Whether the market maker is allowed to take orders
  function setMarketMakerStatus(address _marketMaker, bool _allowed) external onlyOwner {
    if (_marketMaker == address(0)) revert InvalidMarketMaker(_marketMaker);
    allowedMarketMakers[_marketMaker] = _allowed;
  }

  /// @notice Sets the open deadline configuration
  /// @dev Only callable by the contract owner
  /// @param _openDeadlineConfig The new open deadline in seconds
  function setOpenDeadlineConfig(uint256 _openDeadlineConfig) external onlyOwner {
    openDeadlineConfig = _openDeadlineConfig;
  }

  /// @notice Sets the fill deadline configuration
  /// @dev Only callable by the contract owner
  /// @param _fillDeadlineConfig The new fill deadline in seconds
  function setFillDeadlineConfig(uint256 _fillDeadlineConfig) external onlyOwner {
    fillDeadlineConfig = _fillDeadlineConfig;
  }

  /// @notice Sets the slippage tolerance
  /// @dev Only callable by the contract owner
  /// @param _slippageTolerance The new slippage tolerance in basis points
  function setSlippageTolerance(uint256 _slippageTolerance) external onlyOwner {
    slippageTolerance = _slippageTolerance;
  }

  /// @notice Calculates the amount of Index tokens that can be bought with a given USDC amount
  /// @dev Uses the Chainlink oracle price to determine the conversion rate
  /// @param _amount The amount of USDC to convert
  /// @return The amount of Index tokens that can be bought
  function calculateIndexAmount(uint256 _amount) public view returns (uint256) {
    // Get oracle price (in USD with oracle decimals)
    (, int256 oraclePrice, , , ) = TOKEN_PRICE_ORACLE.latestRoundData();
    require(oraclePrice > 0, "Invalid oracle price");

    // Calculate Index amount from the input token amount
    // Step 1: Get all decimal configurations
    uint8 indexDecimals = TOKEN.decimals();
    uint8 oracleDecimals = TOKEN_PRICE_ORACLE.decimals();
    uint8 inputTokenDecimals = USDC_TOKEN.decimals();

    // Step 2: Calculate the scaling factors
    uint256 inputTokenScaling = 10 ** inputTokenDecimals;
    uint256 indexScaling = 10 ** indexDecimals;
    uint256 oracleScaling = 10 ** oracleDecimals;

    // Step 3: Calculate Index amount from input token amount
    // Formula: (_amount * indexScaling * oracleScaling) / (inputTokenScaling * oraclePrice)
    uint256 numerator = _amount * indexScaling * oracleScaling;
    uint256 denominator = inputTokenScaling * uint256(oraclePrice);
    uint256 calculatedIndexAmount = numerator / denominator;

    return calculatedIndexAmount;
  }

  /// @notice Calculates the amount of USDC that can be received for a given Index amount
  /// @dev Uses the Chainlink oracle price to determine the conversion rate
  /// @param _indexAmount The amount of Index tokens to convert
  /// @return The amount of USDC that can be received
  function calculateUSDAmount(uint256 _indexAmount) public view returns (uint256) {
    // Get oracle price (in USD with oracle decimals)
    (, int256 oraclePrice, , , ) = TOKEN_PRICE_ORACLE.latestRoundData();
    require(oraclePrice > 0, "Invalid oracle price");

    // Calculate USD amount (in input token) from the Crypto40 amount
    // Step 1: Get all decimal configurations
    uint8 indexDecimals = TOKEN.decimals();
    uint8 oracleDecimals = TOKEN_PRICE_ORACLE.decimals();
    uint8 outputTokenDecimals = USDC_TOKEN.decimals();

    // Step 2: Calculate the scaling factors
    uint256 outputTokenScaling = 10 ** outputTokenDecimals;
    uint256 indexScaling = 10 ** indexDecimals;
    uint256 oracleScaling = 10 ** oracleDecimals;

    // Step 3: Calculate USD amount from Crypto40 amount
    // Formula: (_indexAmount * inputTokenScaling * oraclePrice) / (indexScaling * oracleScaling)
    uint256 numerator = _indexAmount * outputTokenScaling * uint256(oraclePrice);
    uint256 denominator = indexScaling * oracleScaling;
    uint256 calculatedUSDAmount = numerator / denominator;

    return calculatedUSDAmount;
  }

  /// @notice Calculates the maximum slippage amount based on slippage percentage and amount
  /// @dev Slippage is in basis points (e.g., 1500 = 1.5%)
  /// @param _slippage The slippage percentage in basis points
  /// @param _amount The base amount to calculate slippage from
  /// @return The maximum slippage amount
  function calculateMaxSlippageAmount(uint256 _slippage, uint256 _amount) public pure returns (uint256) {
    // slippage is in basis points, e.g., 1500 = 1.5% so we divide by 100000
    return (_amount * _slippage) / 100000;
  }

  /// @notice Creates a new order for buying or selling Index tokens
  /// @dev Calculates expected amounts based on oracle prices and handles token transfers
  /// @param _amount The amount of tokens to trade
  /// @param _orderType 0 for BUY, 1 for SELL
  /// @param _maxSlippage Maximum acceptable slippage in basis points
  function createOrder(
    uint256 _amount,
    uint256 _orderType,
    uint256 _maxSlippage
  ) external onlyAllowedInstitutions whenNotPaused {
    if (_maxSlippage > slippageTolerance) revert SlippageTooHigh();
    uint256 expectedAmount;
    if (_orderType == uint256(OrderType.BUY)) {
      expectedAmount = calculateIndexAmount(_amount);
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

  /// @notice Cancels an existing order and returns the deposited tokens
  /// @dev Only the order owner can cancel their own order
  /// @param _orderId The ID of the order to cancel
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

  /// @notice Takes an existing order and begins the filling process
  /// @dev Only allowed market makers can take orders, checks slippage tolerance
  /// @param _orderId The ID of the order to take
  /// @param _proposedAmount The amount proposed by the market maker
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

  /// @notice Completes a filled order and settles the tokens
  /// @dev Only allowed market makers can complete orders, mints/burns tokens as needed
  /// @param _orderId The ID of the order to complete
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

  /// @notice Updates the status of an order to EXPIRED if deadlines have passed
  /// @dev Can be called by anyone to update expired orders
  /// @param _orderId The ID of the order to update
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

  /// @notice Marks an order as filled by the owner
  /// @dev Only callable by the contract owner, used to transition orders from FILLING to FILLED
  /// @param _orderId The ID of the order to mark as filled
  function markOrderAsFilled(int256 _orderId) external onlyOwner {
    if (orderStatus[_orderId] != OrderStatus.FILLING) revert OrderNotFilling();
    orderStatus[_orderId] = OrderStatus.FILLED;
  }
}
