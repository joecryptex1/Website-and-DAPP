// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

interface ISettler {
  event OrderCreated(
    int256 orderId,
    address user,
    uint256 nonce,
    uint256 minReceived,
    address inputToken,
    uint256 amount,
    uint32 openDeadline,
    uint32 fillDeadline,
    uint256 orderType
  );
  event OrderCancelled(int256 orderId, address user, uint256 nonce);
  event OrderTaken(int256 orderId, address user, uint256 nonce);
  event OrderFilled(int256 orderId, address marketMaker, uint256 nonce);
  error DeviationTooHigh();
  error OnlyGuardian();
  error OnlyAllowedInstitutions();
  error OnlyAllowedMarketMakers();
  error NotOrderOwner();
  error OrderExpired();
  error OrderIsFilling();
  error OrderNotFilled();
  error OrderNotOpen();
  error OrderNotFilling();
  error OrderNotExpired();
  error InsufficientBalance();
  function pause() external;
  function unpause() external;
  function addInstitution(address _institution, address _custody) external;
  function removeInstitution(address _institution) external;
  function setMarketMakerStatus(address _marketMaker, bool _status) external;
  function setOpenDeadlineConfig(uint256 _openDeadlineConfig) external;
  function setFillDeadlineConfig(uint256 _fillDeadlineConfig) external;
  function createOrder(address _inputToken, uint256 _amount, uint256 _orderType) external;
  function cancelOrder(int256 _orderId) external;
  function takeOrder(int256 _orderId) external;
  function completeOrder(int256 _orderId) external;
  function updateOrderStatus(int256 _orderId) external;
}
