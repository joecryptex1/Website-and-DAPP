// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/**
 * @title ISettler
 * @author Cryptex Finance
 * @notice Interface for the Settler contract that handles order creation, execution, and settlement
 * @dev This interface defines the core functionality for the Settler contract
 */
interface ISettler {
  /// @notice Enum representing the possible states of an order
  /// @dev Orders progress through these states: OPEN -> TAKEN -> COMPLETED or CANCELLED/EXPIRED
  enum OrderStatus {
    OPEN, /// @notice Order is open and can be taken by market makers
    TAKEN, /// @notice Order has been taken and is being filled
    CANCELLED, /// @notice Order was cancelled by the user
    COMPLETED, /// @notice Order has been completed and settled
    EXPIRED
  } /// @notice Order has expired due to deadline

  /// @notice Emitted when the guardian is updated
  /// @param guardian Address of the new guardian
  event GuardianUpdated(address guardian);

  /// @notice Emitted when an institution is added to the allowed list
  /// @param institution Address of the institution
  /// @param custody Address of the custody
  event InstitutionAdded(address institution, address custody);

  /// @notice Emitted when an institution is removed from the allowed list
  /// @param institution Address of the institution
  event InstitutionRemoved(address institution);

  /// @notice Emitted when a market maker is added to the allowed list
  /// @param marketMaker Address of the market maker
  event MarketMakerAdded(address marketMaker);

  /// @notice Emitted when a market maker is removed from the allowed list
  /// @param marketMaker Address of the market maker
  event MarketMakerRemoved(address marketMaker);

  /// @notice Emitted when the slippage tolerance is set
  /// @param slippageTolerance New slippage tolerance in basis points
  event SlippageToleranceSet(uint256 slippageTolerance);

  /// @notice Emitted when the open deadline configuration is set
  /// @param openDeadlineConfig New open deadline in seconds
  event OpenDeadlineConfigSet(uint256 openDeadlineConfig);

  /// @notice Emitted when the fill deadline configuration is set
  /// @param fillDeadlineConfig New fill deadline in seconds
  event FillDeadlineConfigSet(uint256 fillDeadlineConfig);

  /// @notice Emitted when a new order is created
  /// @param orderId Unique identifier for the order
  /// @param user Address of the order creator
  /// @param nonce Nonce used for the order
  /// @param expectedAmount Expected amount of tokens to be received
  /// @param amount Amount of tokens deposited
  /// @param openDeadline Deadline for order to be taken
  /// @param fillDeadline Deadline for order to be filled
  /// @param orderType Type of order (0=BUY, 1=SELL)
  /// @param maxSlippage Maximum acceptable slippage in basis points
  event OrderCreated(
    int256 orderId,
    address user,
    uint256 nonce,
    uint256 expectedAmount,
    uint256 amount,
    uint32 openDeadline,
    uint32 fillDeadline,
    uint256 orderType,
    uint256 maxSlippage
  );

  /// @notice Emitted when an order is cancelled
  /// @param orderId Unique identifier for the order
  /// @param user Address of the order creator
  /// @param nonce Nonce used for the order
  event OrderCancelled(int256 orderId, address user, uint256 nonce);

  /// @notice Emitted when an order is taken by a market maker
  /// @param orderId Unique identifier for the order
  /// @param marketMaker Address of the market maker who took the order
  /// @param nonce Nonce used for the order
  event OrderTaken(int256 orderId, address marketMaker, uint256 nonce);

  /// @notice Emitted when an order is filled and completed
  /// @param orderId Unique identifier for the order
  /// @param marketMaker Address of the market maker who filled the order
  /// @param nonce Nonce used for the order
  event OrderFilled(int256 orderId, address marketMaker, uint256 nonce);

  /// @notice Emitted when updateOrderStatus is called
  /// @param orderId Unique identifier for the order
  /// @param status New status of the order
  event OrderStatusUpdated(int256 orderId, OrderStatus status);

  /// @notice Error thrown when slippage exceeds the maximum allowed amount
  error SlippageTooHigh();

  /// @notice Error thrown when caller is not the guardian
  error OnlyGuardian();

  /// @notice Error thrown when caller is not an allowed institution
  error OnlyAllowedInstitutions();

  /// @notice Error thrown when caller is not an allowed market maker
  error OnlyAllowedMarketMakers();

  /// @notice Error thrown when caller is not the owner of the order
  error NotOrderOwner();

  /// @notice Error thrown when an order has expired
  error OrderExpired();

  /// @notice Error thrown when an order is already taken
  error OrderIsTaken();

  /// @notice Error thrown when an order has not been filled yet
  error OrderNotFilled();

  /// @notice Error thrown when an order is not open
  error OrderNotOpen();

  /// @notice Error thrown when an order is not open or expired
  error OrderNotOpenOrExpired();

  /// @notice Error thrown when an order is not taken yet
  error OrderNotTaken();

  /// @notice Error thrown when an order has not expired yet
  error OrderNotExpired();

  /// @notice Error thrown when there is insufficient balance for the operation
  error InsufficientBalance();

  /// @notice Error thrown when the initial guardian is set to a zero address
  error InvalidGuardian(address guardian);

  /// @notice Error thrown when an institution is set to a zero address
  error InvalidInstitution(address institution);

  /// @notice Error thrown when a custody is set to a zero address
  error InvalidCustody(address custody);

  /// @notice Error thrown when a market maker is set to a zero address
  error InvalidMarketMaker(address marketMaker);

  /// @notice Pauses the contract, preventing most operations
  function pause() external;

  /// @notice Unpauses the contract, allowing normal operations to resume
  function unpause() external;

  /// @notice Adds an institution to the allowed list
  /// @param _institution The institution address to add
  /// @param _custody The custody address for the institution
  function addInstitution(address _institution, address _custody) external;

  /// @notice Removes an institution from the allowed list
  /// @param _institution The institution address to remove
  function removeInstitution(address _institution) external;

  /// @notice Adds a market maker to the allowed list
  /// @param _marketMaker The market maker address to add
  function addMarketMaker(address _marketMaker) external;

  /// @notice Removes a market maker from the allowed list
  /// @param _marketMaker The market maker address to remove
  function removeMarketMaker(address _marketMaker) external;

  /// @notice Creates a new order for buying or selling Index tokens
  /// @param _amount The amount of tokens to trade
  /// @param _orderType 0 for BUY, 1 for SELL
  /// @param _maxSlippage Maximum acceptable slippage in basis points
  function createOrder(uint256 _amount, uint256 _orderType, uint256 _maxSlippage) external;

  /// @notice Cancels an existing order and returns the deposited tokens
  /// @param _orderId The ID of the order to cancel
  function cancelOrder(int256 _orderId) external;

  /// @notice Takes an existing order and begins the filling process
  /// @param _orderId The ID of the order to take
  /// @param _proposedAmount The amount proposed by the market maker
  function takeOrder(int256 _orderId, uint256 _proposedAmount) external;

  /// @notice Updates the status of an order to EXPIRED if deadlines have passed
  /// @param _orderId The ID of the order to update
  function updateOrderStatus(int256 _orderId) external;

  /// @notice Marks an order as filled and completes it by the owner
  /// @param _orderId The ID of the order to mark as filled and complete
  function markOrderAsFilled(int256 _orderId) external;
}
