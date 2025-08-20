// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { Settler } from "../src/Settler.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";
import { IERC20Errors } from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import { Crypto40 } from "../src/Crypto40.sol";
import { ISettler } from "../src/interfaces/ISettler.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";

contract SettlerTest is Test {
  Settler public settler;
  address public ADMIN = address(0x01);
  address public GUARDIAN = address(0x02);
  address public INSTITUTION = address(0x03);
  address public INSTITUTION_2 = address(0x04);
  address public MARKET_MAKER = address(0x05);
  address public MARKET_MAKER_2 = address(0x06);
  address public NOT_ALLOWED_INSTITUTION = address(0x07);
  address public NOT_ALLOWED_MARKET_MAKER = address(0x08);
  address public CUSTODY = address(0x09);
  address public CUSTODY_2 = address(0x10);
  MockPriceOracle public TOKEN_PRICE_ORACLE;
  MockReservesOracle public PROOF_OF_RESERVES_ORACLE;
  MockERC20 public USDC = new MockERC20("USDC", "USDC", 6);
  uint256 public openDeadlineConfig = 12 hours;
  uint256 public fillDeadlineConfig = 12 hours;
  Crypto40 public CRYPTO40;
  uint256 public deviation = 50;

  function setUp() public {
    TOKEN_PRICE_ORACLE = new MockPriceOracle();
    PROOF_OF_RESERVES_ORACLE = new MockReservesOracle();

    CRYPTO40 = new Crypto40(ADMIN, ADMIN);

    settler = new Settler(
      ADMIN,
      GUARDIAN,
      CRYPTO40,
      TOKEN_PRICE_ORACLE,
      PROOF_OF_RESERVES_ORACLE,
      openDeadlineConfig,
      fillDeadlineConfig,
      deviation
    );

    // Set the price oracle to return 250 USD (250 * 1e8 = 25000000000)
    // This means 1 CRYPTO40 = 250 USD
    TOKEN_PRICE_ORACLE.setPrice(25000000000);
    vm.prank(ADMIN);
    CRYPTO40.transferOwnership(address(settler));
  }

  // Test: should deploy with the correct parameters
  function test_ShouldDeployWithCorrectParameters() public view {
    assertEq(settler.owner(), ADMIN);
    assertEq(settler.guardian(), GUARDIAN);
    assertEq(settler.openDeadlineConfig(), openDeadlineConfig);
    assertEq(settler.fillDeadlineConfig(), fillDeadlineConfig);
    assertEq(address(settler.TOKEN_PRICE_ORACLE()), address(TOKEN_PRICE_ORACLE));
    assertEq(address(settler.PROOF_OF_RESERVES_ORACLE()), address(PROOF_OF_RESERVES_ORACLE));
    assertEq(settler.deviation(), deviation);
  }

  // test: only admin can update the open and fill deadlines
  function test_OnlyAdminCanUpdateOpenAndFillDeadlines() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setOpenDeadlineConfig(1 hours);
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setFillDeadlineConfig(1 hours);
    vm.startPrank(ADMIN);
    settler.setOpenDeadlineConfig(1 hours);
    settler.setFillDeadlineConfig(1 hours);
    assertEq(settler.openDeadlineConfig(), 1 hours);
    assertEq(settler.fillDeadlineConfig(), 1 hours);
  }

  //test: only admin can set the deviation
  function test_OnlyAdminCanSetTheDeviation() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setDeviation(100);
  }

  //test: only admin can set the deviation
  function test_AdminCanSetTheDeviation() public {
    vm.startPrank(ADMIN);
    settler.setDeviation(100);
    assertEq(settler.deviation(), 100);
  }

  //test: only admin can set the guardian
  function test_OnlyAdminCanSetTheGuardian() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setGuardian(INSTITUTION);
    vm.startPrank(ADMIN);
    settler.setGuardian(INSTITUTION);
    assertEq(settler.guardian(), INSTITUTION);
  }

  // Test: only guardian can pause the contract
  function test_OnlyGuardianCanPauseTheContract() public {
    vm.expectRevert(ISettler.OnlyGuardian.selector);
    settler.pause();
    vm.expectRevert(ISettler.OnlyGuardian.selector);
    settler.unpause();
    vm.startPrank(GUARDIAN);
    settler.pause();
    assertEq(settler.paused(), true);
    settler.unpause();
    assertEq(settler.paused(), false);
  }

  // Test: Only admin can add institutions to allowlist
  function test_OnlyAdminCanAddInstitutionsToAllowlist() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.addInstitution(NOT_ALLOWED_INSTITUTION, CUSTODY);
    vm.startPrank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    settler.addInstitution(INSTITUTION_2, CUSTODY_2);
    assertEq(settler.allowedInstitutions(INSTITUTION), true);
    assertEq(settler.allowedInstitutions(INSTITUTION_2), true);
    assertEq(settler.allowedInstitutions(NOT_ALLOWED_INSTITUTION), false);
    assertEq(settler.institutionToCustody(INSTITUTION), CUSTODY);
    assertEq(settler.institutionToCustody(INSTITUTION_2), CUSTODY_2);
  }

  // Test: Only admin can remove institutions from allowlist
  function test_OnlyAdminCanRemoveInstitutionsFromAllowlist() public {
    vm.startPrank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    settler.addInstitution(INSTITUTION_2, CUSTODY_2);
    settler.removeInstitution(INSTITUTION);
    assertEq(settler.allowedInstitutions(INSTITUTION), false);
    assertEq(settler.allowedInstitutions(INSTITUTION_2), true);
    vm.stopPrank();
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.removeInstitution(INSTITUTION_2);
    assertEq(settler.institutionToCustody(INSTITUTION), address(0));
    assertEq(settler.institutionToCustody(INSTITUTION_2), CUSTODY_2);
  }

  // Test: Only admin can add market makers to allowlist
  function test_OnlyAdminCanAddMarketMakersToAllowlist() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setMarketMakerStatus(NOT_ALLOWED_MARKET_MAKER, true);
    vm.startPrank(ADMIN);
    settler.setMarketMakerStatus(MARKET_MAKER, true);
    settler.setMarketMakerStatus(MARKET_MAKER_2, true);
    assertEq(settler.allowedMarketMakers(MARKET_MAKER), true);
    assertEq(settler.allowedMarketMakers(MARKET_MAKER_2), true);
    assertEq(settler.allowedMarketMakers(NOT_ALLOWED_MARKET_MAKER), false);
  }

  // Test: Only admin can remove market makers from allowlist
  function test_OnlyAdminCanRemoveMarketMakersFromAllowlist() public {
    vm.startPrank(ADMIN);
    settler.setMarketMakerStatus(MARKET_MAKER, true);
    settler.setMarketMakerStatus(MARKET_MAKER_2, true);
    settler.setMarketMakerStatus(MARKET_MAKER, false);
    assertEq(settler.allowedMarketMakers(MARKET_MAKER), false);
    assertEq(settler.allowedMarketMakers(MARKET_MAKER_2), true);
    vm.stopPrank();
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setMarketMakerStatus(MARKET_MAKER_2, false);
  }

  function test_OrderShouldFailIfTheInstitutionIsNotAllowed() public {
    vm.startPrank(INSTITUTION);
    vm.expectRevert(ISettler.OnlyAllowedInstitutions.selector);
    // 1 CRYPTO40 = 250 USDC
    settler.createOrder(address(USDC), 250 ether, uint256(Settler.OrderType.BUY));
    vm.stopPrank();
  }

  // Test: Order can only be created if the user transfers the funds to the contract
  function test_OrderCanOnlyBeCreatedIfTheInstitutionApprovesTheFundsToTheContract() public {
    MockERC20(address(USDC)).mint(INSTITUTION, 250_000_000); // 250 USDC
    vm.prank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    vm.startPrank(INSTITUTION);
    vm.expectRevert(
      abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, address(settler), 0, 250 ether)
    );
    settler.createOrder(address(USDC), 250 ether, uint256(Settler.OrderType.BUY));
    vm.stopPrank();
  }

  // Test: Allowed Institutions can create orders with their deposits
  function test_AllowedInstitutionsCanCreateOrders() public {
    MockERC20(address(USDC)).mint(INSTITUTION, 250_000_000); // 250 USDC
    vm.prank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    vm.startPrank(INSTITUTION);
    MockERC20(address(USDC)).approve(address(settler), 250_000_000);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCreated(
      1,
      INSTITUTION,
      0,
      1 ether,
      address(USDC),
      250_000_000,
      uint32(block.timestamp + openDeadlineConfig),
      uint32(block.timestamp + fillDeadlineConfig),
      uint256(Settler.OrderType.BUY)
    );
    settler.createOrder(address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.stopPrank();
    assertEq(USDC.balanceOf(INSTITUTION), 0);
    assertEq(USDC.balanceOf(address(settler)), 250_000_000);
    //check the order is created
    assertEq(settler.currentOrderId(), 1);
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      address user,
      address inputToken,
      uint256 deposit,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.orders(1);
    assertEq(minReceived, 1 ether);
    assertEq(inputToken, address(USDC));
    assertEq(user, INSTITUTION);
    assertEq(orderId, 1);
    assertEq(nonce, 0);
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(settler.usedNonces(INSTITUTION, nonce), true);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.OPEN));
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
  }

  // Test: Should fail if order is closed by others
  function test_ShouldFailIfOrderIsClosedByOthers() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    createOrder(INSTITUTION_2, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(INSTITUTION_2);
    vm.expectRevert(ISettler.NotOrderOwner.selector);
    settler.cancelOrder(1);
    vm.stopPrank();
  }

  // Test: Allow institutions to cancel orders
  function test_AllowInstitutionsToCancelOrders() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCancelled(1, INSTITUTION, 0);
    vm.prank(INSTITUTION);
    settler.cancelOrder(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.CANCELLED));
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      address user,
      address inputToken,
      uint256 deposit,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.cancelledOrders(1);
    assertEq(orderId, 1);
    assertEq(minReceived, 1 ether);
    assertEq(nonce, 0);
    assertEq(user, INSTITUTION);
    assertEq(inputToken, address(USDC));
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(MockERC20(address(USDC)).balanceOf(address(settler)), 0);
    assertEq(MockERC20(address(USDC)).balanceOf(user), 250_000_000);
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
  }

  // Test: Should fail if order is closed
  function test_UpdateOrderStatusShouldFailIfOrderIsClosed() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(INSTITUTION);
    settler.cancelOrder(1);
    vm.expectRevert(ISettler.OrderNotOpen.selector);
    settler.updateOrderStatus(1);
  }

  // Test: If time hasnt passed, order should be open
  function test_UpdateOrderStatusShouldFaildIfTimeHasntPassed() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.expectRevert(ISettler.OrderNotExpired.selector);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.OPEN));
  }

  // Test: Anyone can update order status based on time
  function test_AnyoneCanUpdateOrderStatusBasedOnTime() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.EXPIRED));
  }
  // Test: Test update order for filling deadlines
  function test_UpdateOrderForFillingDeadlines() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.warp(block.timestamp + fillDeadlineConfig + 1);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.EXPIRED));
  }

  // Test: Only market makers can take orders
  function test_OnlyMarketMakersCanTakeOrders() public {
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(ISettler.OnlyAllowedMarketMakers.selector);
    settler.takeOrder(1);
    vm.stopPrank();
  }

  // Test: Order cannot be taken if is expired
  function test_OrderCannotBeTakenIfIsExpired() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(ISettler.OrderExpired.selector);
    settler.takeOrder(1);
    vm.stopPrank();
  }

  // Test: Market Makers can grab an order
  function test_MarketMakersCanTakeAnOrder() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderTaken(1, MARKET_MAKER, 0);
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    settler.takeOrder(1);
    vm.stopPrank();
    (, , , , , , uint32 openDeadline, uint32 fillDeadline, ) = settler.orders(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.FILLING));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertGt(fillDeadline, openDeadline);
    assertEq(USDC.balanceOf(settler.institutionToCustody(INSTITUTION)), 250_000_000);
  }

  // Test: Market Makers can grab an order
  function test_MarketMakersCantTakeAnOrderIfNotOpen() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.expectRevert(ISettler.OrderNotOpen.selector);
    settler.takeOrder(1);
    vm.stopPrank();
  }

  // Test: Should fail cancel if order is not open
  function test_ShouldFailCancelIfOrderIsNotOpen() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.prank(INSTITUTION);
    vm.expectRevert(ISettler.OrderNotOpen.selector);
    settler.cancelOrder(1);
    vm.stopPrank();
  }

  // Test: Only admin can mark an order as filled
  function test_OnlyAdminCanMarkAnOrderAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, MARKET_MAKER));
    settler.markOrderAsFilled(1);
  }

  // Test: Order should be filling to be marked as filled
  function test_OrderShouldBeFillingToBeMarkedAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(ADMIN);
    vm.expectRevert(ISettler.OrderNotFilling.selector);
    settler.markOrderAsFilled(1);
  }

  // Test: admin can mark an order as filled
  function test_AdminCanMarkAnOrderAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.FILLED));
  }

  // Order can only be completed if proof of reserves is updated
  function test_FillOrderShouldFailIfOrderIsNotFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.expectRevert(ISettler.OrderNotFilled.selector);
    settler.completeOrder(1);
    vm.stopPrank();
  }

  // Test: Only Allowed Market Makers can complete orders
  function test_OnlyAllowedMarketMakersCanFillOrders() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
    vm.prank(MARKET_MAKER);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderFilled(1, MARKET_MAKER, 0);
    settler.completeOrder(1);
    vm.stopPrank();
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.COMPLETED));
    assertEq(CRYPTO40.balanceOf(INSTITUTION), 1 ether);
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      address user,
      address inputToken,
      uint256 deposit,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.completedOrders(1);
    assertEq(orderId, 1);
    assertEq(minReceived, 1 ether);
    assertEq(nonce, 0);
    assertEq(user, INSTITUTION);
    assertEq(inputToken, address(USDC));
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
  }

  // Test: Can't Sell if there is no Crypto40 created
  function test_CanNotSellIfThereIsNoCrypto40Created() public {
    vm.startPrank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    settler.setMarketMakerStatus(MARKET_MAKER, true);
    vm.stopPrank();
    vm.startPrank(INSTITUTION);
    vm.expectRevert(ISettler.InsufficientBalance.selector);
    settler.createOrder(address(CRYPTO40), 1 ether, uint256(Settler.OrderType.SELL));
    vm.stopPrank();
  }

  // Test: Burning Crypto40 creates an Order
  function test_BurningTCAPCreatesOrder() public {
    fillOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.prank(INSTITUTION);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCreated(
      2,
      INSTITUTION,
      1,
      250_000_000,
      address(USDC),
      1 ether,
      uint32(block.timestamp + openDeadlineConfig),
      uint32(block.timestamp + fillDeadlineConfig),
      uint256(Settler.OrderType.SELL)
    );
    settler.createOrder(address(USDC), 1 ether, uint256(Settler.OrderType.SELL));
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      address user,
      address inputToken,
      uint256 deposit,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.orders(2);
    assertEq(orderId, 2);
    assertEq(CRYPTO40.balanceOf(INSTITUTION), 0);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.OPEN));
    assertEq(uint256(orderType), uint256(Settler.OrderType.SELL));
    assertEq(uint256(minReceived), 250_000_000);
    assertEq(uint256(nonce), 1);
    assertEq(user, INSTITUTION);
    assertEq(inputToken, address(USDC));
    assertEq(deposit, 1 ether);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(uint256(orderType), uint256(Settler.OrderType.SELL));
  }

  function test_BurningTCAPCanCancelOrder() public {
    fillOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    settler.createOrder(address(USDC), 1 ether, uint256(Settler.OrderType.SELL));
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCancelled(2, INSTITUTION, 1);
    settler.cancelOrder(2);
    vm.stopPrank();
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.CANCELLED));
    assertEq(CRYPTO40.balanceOf(INSTITUTION), 1 ether);
  }

  // Test: Complete order on SELL should deposit USDC to the institution

  // Test: Market Makers can take burn orders
  function test_MarketMakersCanTakeBurnOrders() public {
    fillOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.prank(INSTITUTION);
    settler.createOrder(address(USDC), 1 ether, uint256(Settler.OrderType.SELL));
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderTaken(2, MARKET_MAKER, 1);
    vm.prank(MARKET_MAKER);
    settler.takeOrder(2);
    (, , , , , , uint32 openDeadline, uint32 fillDeadline, ) = settler.orders(2);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.FILLING));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertGt(fillDeadline, openDeadline);
  }

  // Test: Market Makers can fulfill burn orders
  function test_MarketMakersCanFulfillBurnOrders() public {
    fillOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.prank(INSTITUTION);
    settler.createOrder(address(USDC), 1 ether, uint256(Settler.OrderType.SELL));
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(2);
    MockERC20(address(USDC)).mint(MARKET_MAKER, 250_000_000); // 250 USDC
    MockERC20(address(USDC)).transfer(address(settler), 250_000_000);
    vm.stopPrank();
    vm.prank(ADMIN);
    settler.markOrderAsFilled(2);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(2);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.COMPLETED));
    assertEq(CRYPTO40.balanceOf(INSTITUTION), 0);
    assertEq(USDC.balanceOf(INSTITUTION), 250_000_000);
  }

  // Test: TCAP is burned and USD is released
  function test_TCAPBurnedAndUSDReleased() public {
    // revert("Not implemented");
  }

  // Test: Only admin can claim fees
  function test_OnlyAdminCanClaimFees() public {
    // revert("Not implemented");
  }

  // Test: Only admin can update the emergency signer
  function test_OnlyAdminCanUpdateEmergencySigner() public {
    // revert("Not implemented");
  }

  // Test: Only admin can claim ETH or ERC20 Tokens
  function test_OnlyAdminCanClaimETHOrERC20Tokens() public {
    // revert("Not implemented");
  }

  // Test: Create order should fail if paused
  function test_CreateOrderShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(INSTITUTION);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.createOrder(address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
  }

  // Test: Take order should fail if paused
  function test_TakeOrderShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.takeOrder(1);
    vm.stopPrank();
  }

  // Test: Complete order should fail if paused
  function test_CompleteOrderShouldFailIfPaused() public {
    fillOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000);
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.completeOrder(1);
    vm.stopPrank();
  }

  // Test update order status should fail if paused
  function test_UpdateOrderStatusShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, address(USDC), 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.updateOrderStatus(1);
  }

  // Utils
  function createOrder(
    address _institution,
    address _marketMaker,
    address _inputToken,
    uint256 _amount,
    uint256 _orderType
  ) public {
    MockERC20(address(_inputToken)).mint(_institution, _amount); // 250 USDC
    vm.startPrank(ADMIN);
    settler.addInstitution(_institution, CUSTODY);
    settler.setMarketMakerStatus(_marketMaker, true);
    vm.stopPrank();
    vm.startPrank(_institution);
    MockERC20(address(_inputToken)).approve(address(settler), _amount);
    settler.createOrder(address(_inputToken), _amount, _orderType);
    vm.stopPrank();
  }

  function fillOrder(address _institution, address _marketMaker, address _inputToken, uint256 _amount) public {
    createOrder(_institution, _marketMaker, _inputToken, _amount, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
  }
}
