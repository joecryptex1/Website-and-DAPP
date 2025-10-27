// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { Settler } from "../src/Settler.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";
import { IERC20Errors } from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import { TokenIndex } from "../src/TokenIndex.sol";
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
  uint256 public slippageTolerance = 10000;
  TokenIndex public TOKEN_INDEX;

  function setUp() public {
    TOKEN_PRICE_ORACLE = new MockPriceOracle();
    PROOF_OF_RESERVES_ORACLE = new MockReservesOracle();

    TOKEN_INDEX = new TokenIndex(ADMIN, ADMIN, "Crypto40", "CRYPTO40");

    settler = new Settler(
      ADMIN,
      GUARDIAN,
      TOKEN_INDEX,
      USDC,
      TOKEN_PRICE_ORACLE,
      PROOF_OF_RESERVES_ORACLE,
      openDeadlineConfig,
      fillDeadlineConfig,
      slippageTolerance
    );

    // Set the price oracle to return 250 USD (250 * 1e8 = 25000000000)
    // This means 1 TOKEN_INDEX = 250 USD
    TOKEN_PRICE_ORACLE.setPrice(25000000000);
    vm.startPrank(ADMIN);
    TOKEN_INDEX.transferOwnership(address(settler));
    TOKEN_INDEX.addToTransferList(address(settler));
    vm.stopPrank();
  }

  // Test: should deploy with the correct parameters
  function test_ShouldDeployWithCorrectParameters() public view {
    assertEq(settler.owner(), ADMIN);
    assertEq(settler.guardian(), GUARDIAN);
    assertEq(address(settler.TOKEN()), address(TOKEN_INDEX));
    assertEq(address(settler.USDC_TOKEN()), address(USDC));
    assertEq(settler.openDeadlineConfig(), openDeadlineConfig);
    assertEq(settler.fillDeadlineConfig(), fillDeadlineConfig);
    assertEq(address(settler.TOKEN_PRICE_ORACLE()), address(TOKEN_PRICE_ORACLE));
    assertEq(address(settler.PROOF_OF_RESERVES_ORACLE()), address(PROOF_OF_RESERVES_ORACLE));
    assertEq(settler.slippageTolerance(), slippageTolerance);
  }

  // Test: Initial guardian cannot be a zero address
  function test_InitialGuardianCannotBeZeroAddress() public {
    vm.expectRevert(abi.encodeWithSelector(ISettler.InvalidGuardian.selector, address(0)));
    new Settler(
      ADMIN,
      address(0),
      TOKEN_INDEX,
      USDC,
      TOKEN_PRICE_ORACLE,
      PROOF_OF_RESERVES_ORACLE,
      openDeadlineConfig,
      fillDeadlineConfig,
      slippageTolerance
    );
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

  // test: only admin can update the slippage tolerance
  function test_OnlyAdminCanUpdateSlippageTolerance() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    settler.setSlippageTolerance(10000);
    vm.startPrank(ADMIN);
    settler.setSlippageTolerance(5000);
    assertEq(settler.slippageTolerance(), 5000);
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

  // Test: Institutions and custodial addresses cannot be a zero address
  function test_InstitutionsAndCustodialAddressesCannotBeZeroAddress() public {
    vm.startPrank(ADMIN);
    vm.expectRevert(abi.encodeWithSelector(ISettler.InvalidInstitution.selector, address(0)));
    settler.addInstitution(address(0), CUSTODY);
    vm.expectRevert(abi.encodeWithSelector(ISettler.InvalidCustody.selector, address(0)));
    settler.addInstitution(INSTITUTION, address(0));
    vm.stopPrank();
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

  // Test: Market makers cannot be a zero address
  function test_MarketMakersCannotBeZeroAddress() public {
    vm.prank(ADMIN);
    vm.expectRevert(abi.encodeWithSelector(ISettler.InvalidMarketMaker.selector, address(0)));
    settler.setMarketMakerStatus(address(0), true);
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
    // 1 TOKEN_INDEX = 250 USDC
    settler.createOrder(250 ether, uint256(Settler.OrderType.BUY), 1500);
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
    settler.createOrder(250 ether, uint256(Settler.OrderType.BUY), 1500);
    vm.stopPrank();
  }

  // Test: Order can't be created if slippage is higer than slippage tolerance
  function test_OrderCantBeCreatedIfSlippageIsHigerThanMaxSlippage() public {
    MockERC20(address(USDC)).mint(INSTITUTION, 250_000_000); // 250 USDC
    vm.prank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    vm.startPrank(INSTITUTION);
    MockERC20(address(USDC)).approve(address(settler), 250_000_000);
    vm.expectRevert(ISettler.SlippageTooHigh.selector);
    settler.createOrder(250_000_000, uint256(Settler.OrderType.BUY), 10001);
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
      250_000_000,
      uint32(block.timestamp + openDeadlineConfig),
      uint32(block.timestamp + fillDeadlineConfig),
      uint256(Settler.OrderType.BUY),
      1500
    );
    settler.createOrder(250_000_000, uint256(Settler.OrderType.BUY), 1500);
    vm.stopPrank();
    assertEq(USDC.balanceOf(INSTITUTION), 0);
    assertEq(USDC.balanceOf(address(settler)), 250_000_000);
    //check the order is created
    assertEq(settler.currentOrderId(), 1);
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      uint256 deposit,
      uint256 maxSlippage,
      address user,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.orders(1);
    assertEq(minReceived, 1 ether);
    assertEq(user, INSTITUTION);
    assertEq(orderId, 1);
    assertEq(nonce, 0);
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(settler.usedNonces(INSTITUTION, nonce), true);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.OPEN));
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
    assertEq(maxSlippage, 1500);
  }

  // Test: Should fail if order is closed by others
  function test_ShouldFailIfOrderIsClosedByOthers() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    createOrder(INSTITUTION_2, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(INSTITUTION_2);
    vm.expectRevert(ISettler.NotOrderOwner.selector);
    settler.cancelOrder(1);
    vm.stopPrank();
  }

  // Test: Allow institutions to cancel orders
  function test_AllowInstitutionsToCancelOrders() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCancelled(1, INSTITUTION, 0);
    vm.prank(INSTITUTION);
    settler.cancelOrder(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.CANCELLED));
    (
      int256 orderId,
      uint256 minReceived,
      uint256 nonce,
      uint256 deposit,
      uint256 maxSlippage,
      address user,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.cancelledOrders(1);
    assertEq(orderId, 1);
    assertEq(minReceived, 1 ether);
    assertEq(nonce, 0);
    assertEq(user, INSTITUTION);
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(MockERC20(address(USDC)).balanceOf(address(settler)), 0);
    assertEq(MockERC20(address(USDC)).balanceOf(user), 250_000_000);
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
    assertEq(maxSlippage, 1500);
  }

  // Test: Should fail if order is closed
  function test_UpdateOrderStatusShouldFailIfOrderIsClosed() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(INSTITUTION);
    settler.cancelOrder(1);
    vm.expectRevert(ISettler.OrderNotOpen.selector);
    settler.updateOrderStatus(1);
  }

  // Test: If time hasnt passed, order should be open
  function test_UpdateOrderStatusShouldFaildIfTimeHasntPassed() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.expectRevert(ISettler.OrderNotExpired.selector);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.OPEN));
  }

  // Test: Anyone can update order status based on time
  function test_AnyoneCanUpdateOrderStatusBasedOnTime() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.EXPIRED));
  }

  // Test: Test update order for filling deadlines
  function test_UpdateOrderForFillingDeadlines() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.warp(block.timestamp + fillDeadlineConfig + 1);
    settler.updateOrderStatus(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.EXPIRED));
  }

  // Test: An expired BUY order should be able to be cancelled
  function test_AnExpiredBUYOrderShouldBeAbleToBeCancelled() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    settler.updateOrderStatus(1);
    vm.prank(INSTITUTION);
    settler.cancelOrder(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.CANCELLED));
    assertEq(USDC.balanceOf(INSTITUTION), 250_000_000);
  }

  // Test: An expired SELL order should be able to be cancelled
  function test_AnExpiredSELLOrderShouldBeAbleToBeCancelled() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    createOrder(INSTITUTION, MARKET_MAKER, 1 ether, uint256(Settler.OrderType.SELL));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    settler.updateOrderStatus(2);
    vm.prank(INSTITUTION);
    settler.cancelOrder(2);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.CANCELLED));
    assertEq(TOKEN_INDEX.balanceOf(INSTITUTION), 1 ether);
    assertEq(USDC.balanceOf(INSTITUTION), 0);
  }

  // Test: Only market makers can take orders
  function test_OnlyMarketMakersCanTakeOrders() public {
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(ISettler.OnlyAllowedMarketMakers.selector);
    settler.takeOrder(1, 1 ether);
    vm.stopPrank();
  }

  // Test: Order cannot be taken if is expired
  function test_OrderCannotBeTakenIfIsExpired() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.warp(block.timestamp + openDeadlineConfig + 1);
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(ISettler.OrderExpired.selector);
    settler.takeOrder(1, 1 ether);
    vm.stopPrank();
  }

  // Test: Market Makers can't take an order if it's outside slippage
  function test_MarketMakersCantTakeAnOrderIfOutsideSlippage() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(ISettler.SlippageTooHigh.selector);
    settler.takeOrder(1, 0.95 ether);
    vm.stopPrank();
  }

  // Test: Market Makers can take an order if is inside slippage
  function test_MarketMakersCanTakeAnOrderIfInsideSlippage() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderTaken(1, MARKET_MAKER, 0);
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    settler.takeOrder(1, 1 ether);
    vm.stopPrank();
    (, , , , , , uint32 openDeadline, uint32 fillDeadline, ) = settler.orders(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.FILLING));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertGt(fillDeadline, openDeadline);
    assertEq(USDC.balanceOf(settler.institutionToCustody(INSTITUTION)), 250_000_000);
  }

  // Test: Market Makers can't take an order if it's not open
  function test_MarketMakersCantTakeAnOrderIfNotOpen() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.expectRevert(ISettler.OrderNotOpen.selector);
    settler.takeOrder(1, 1 ether);
    vm.stopPrank();
  }

  // Test: Should fail cancel if order is not open
  function test_ShouldFailCancelIfOrderIsNotOpen() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.prank(INSTITUTION);
    vm.expectRevert(ISettler.OrderNotOpenOrExpired.selector);
    settler.cancelOrder(1);
    vm.stopPrank();
  }

  // Test: Only admin can mark an order as filled
  function test_OnlyAdminCanMarkAnOrderAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, MARKET_MAKER));
    settler.markOrderAsFilled(1);
  }

  // Test: Order should be filling to be marked as filled
  function test_OrderShouldBeFillingToBeMarkedAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(ADMIN);
    vm.expectRevert(ISettler.OrderNotFilling.selector);
    settler.markOrderAsFilled(1);
  }

  // Test: admin can mark an order as filled
  function test_AdminCanMarkAnOrderAsFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.FILLED));
  }

  // Order can only be completed if proof of reserves is updated
  function test_FillOrderShouldFailIfOrderIsNotFilled() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.expectRevert(ISettler.OrderNotFilled.selector);
    settler.completeOrder(1);
    vm.stopPrank();
  }

  // Test: Only Allowed Market Makers can complete orders
  function test_OnlyAllowedMarketMakersCanFillOrders() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
    vm.prank(MARKET_MAKER);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderFilled(1, MARKET_MAKER, 0);
    settler.completeOrder(1);
    vm.stopPrank();
    assertEq(uint256(settler.orderStatus(1)), uint256(Settler.OrderStatus.COMPLETED));
    assertEq(TOKEN_INDEX.balanceOf(INSTITUTION), 1 ether);
    (
      int256 orderId,
      uint256 expectedAmount,
      uint256 nonce,
      uint256 deposit,
      uint256 maxSlippage,
      address user,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.completedOrders(1);
    assertEq(orderId, 1);
    assertEq(expectedAmount, 1 ether);
    assertEq(nonce, 0);
    assertEq(user, INSTITUTION);
    assertEq(deposit, 250_000_000);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(uint256(orderType), uint256(Settler.OrderType.BUY));
    assertEq(maxSlippage, 1500);
  }

  // Test: Can't Sell if there is insufficient balance
  function test_CanNotSellIfThereIsInsufficientBalance() public {
    vm.startPrank(ADMIN);
    settler.addInstitution(INSTITUTION, CUSTODY);
    settler.setMarketMakerStatus(MARKET_MAKER, true);
    vm.stopPrank();
    vm.startPrank(INSTITUTION);
    vm.expectRevert(ISettler.InsufficientBalance.selector);
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    vm.stopPrank();
  }

  // Test: Burn Order can only be created if the user transfers the funds to the contract
  function test_BurnOrderCanOnlyBeCreatedIfTheInstitutionApprovesTheFundsToTheContract() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    vm.expectRevert(
      abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, address(settler), 0, 1 ether)
    );
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    vm.stopPrank();
  }

  // Test: Burning Sell Order
  function test_SellOrder() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    MockERC20(address(TOKEN_INDEX)).approve(address(settler), 1 ether);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCreated(
      2,
      INSTITUTION,
      1,
      250_000_000,
      1 ether,
      uint32(block.timestamp + openDeadlineConfig),
      uint32(block.timestamp + fillDeadlineConfig),
      uint256(Settler.OrderType.SELL),
      1500
    );
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    (
      int256 orderId,
      uint256 expectedAmount,
      uint256 nonce,
      uint256 deposit,
      uint256 maxSlippage,
      address user,
      uint32 openDeadline,
      uint32 fillDeadline,
      Settler.OrderType orderType
    ) = settler.orders(2);
    vm.stopPrank();
    assertEq(orderId, 2);
    assertEq(TOKEN_INDEX.balanceOf(INSTITUTION), 0);
    assertEq(TOKEN_INDEX.balanceOf(address(settler)), 1 ether);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.OPEN));
    assertEq(uint256(orderType), uint256(Settler.OrderType.SELL));
    assertEq(uint256(expectedAmount), 250_000_000);
    assertEq(uint256(nonce), 1);
    assertEq(user, INSTITUTION);
    assertEq(deposit, 1 ether);
    assertEq(openDeadline, uint32(block.timestamp + openDeadlineConfig));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertEq(uint256(orderType), uint256(Settler.OrderType.SELL));
    assertEq(maxSlippage, 1500);
  }

  function test_SellOrderCanBeCancelled() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    MockERC20(address(TOKEN_INDEX)).approve(address(settler), 1 ether);
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderCancelled(2, INSTITUTION, 1);
    settler.cancelOrder(2);
    vm.stopPrank();
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.CANCELLED));
    assertEq(TOKEN_INDEX.balanceOf(INSTITUTION), 1 ether);
    assertEq(TOKEN_INDEX.balanceOf(address(settler)), 0);
  }

  // Test: Market Makers can take Sell Orders
  function test_MarketMakersCanTakeSellOrders() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    MockERC20(address(TOKEN_INDEX)).approve(address(settler), 1 ether);
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    vm.stopPrank();
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    vm.expectEmit(true, true, true, true);
    emit ISettler.OrderTaken(2, MARKET_MAKER, 1);
    vm.prank(MARKET_MAKER);
    settler.takeOrder(2, 250_000_000);
    (, , , , , , uint32 openDeadline, uint32 fillDeadline, ) = settler.orders(2);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.FILLING));
    assertEq(fillDeadline, uint32(block.timestamp + fillDeadlineConfig));
    assertGt(fillDeadline, openDeadline);
    assertEq(TOKEN_INDEX.balanceOf(address(settler)), 0); // TOKEN_INDEX should burn on take order
  }

  // Test: Market Makers can fulfill Sell Orders
  function test_MarketMakersCanFulfillSellOrders() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(1);
    vm.startPrank(INSTITUTION);
    MockERC20(address(TOKEN_INDEX)).approve(address(settler), 1 ether);
    settler.createOrder(1 ether, uint256(Settler.OrderType.SELL), 1500);
    vm.stopPrank();
    vm.warp(block.timestamp + 1 hours); // 1 hour after order is created
    vm.startPrank(MARKET_MAKER);
    settler.takeOrder(2, 250_000_000);
    MockERC20(address(USDC)).mint(MARKET_MAKER, 250_000_000); // 250 USDC
    MockERC20(address(USDC)).transfer(address(settler), 250_000_000);
    vm.stopPrank();
    vm.prank(ADMIN);
    settler.markOrderAsFilled(2);
    vm.prank(MARKET_MAKER);
    settler.completeOrder(2);
    assertEq(uint256(settler.orderStatus(2)), uint256(Settler.OrderStatus.COMPLETED));
    assertEq(TOKEN_INDEX.balanceOf(INSTITUTION), 0);
    assertEq(USDC.balanceOf(INSTITUTION), 250_000_000);
  }

  // Test: Create order should fail if paused
  function test_CreateOrderShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(INSTITUTION);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.createOrder(250_000_000, uint256(Settler.OrderType.BUY), 1500);
  }

  // Test: Take order should fail if paused
  function test_TakeOrderShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.takeOrder(1, 1 ether);
    vm.stopPrank();
  }

  // Test: Complete order should fail if paused
  function test_CompleteOrderShouldFailIfPaused() public {
    fillOrder(INSTITUTION, MARKET_MAKER, 250_000_000);
    vm.prank(GUARDIAN);
    settler.pause();
    vm.startPrank(MARKET_MAKER);
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.completeOrder(1);
    vm.stopPrank();
  }

  // Test update order status should fail if paused
  function test_UpdateOrderStatusShouldFailIfPaused() public {
    createOrder(INSTITUTION, MARKET_MAKER, 250_000_000, uint256(Settler.OrderType.BUY));
    vm.prank(GUARDIAN);
    settler.pause();
    vm.expectRevert(Pausable.EnforcedPause.selector);
    settler.updateOrderStatus(1);
  }

  // Utils
  function createOrder(address _institution, address _marketMaker, uint256 _amount, uint256 _orderType) public {
    if (_orderType == uint256(Settler.OrderType.BUY)) {
      MockERC20(address(USDC)).mint(_institution, _amount); // 250 USDC
      vm.prank(_institution);
      MockERC20(address(USDC)).approve(address(settler), _amount);
    } else {
      vm.prank(_institution);
      MockERC20(address(TOKEN_INDEX)).approve(address(settler), _amount);
    }
    vm.startPrank(ADMIN);
    settler.addInstitution(_institution, CUSTODY);
    settler.setMarketMakerStatus(_marketMaker, true);
    vm.stopPrank();
    vm.startPrank(_institution);

    settler.createOrder(_amount, _orderType, 1500);
    vm.stopPrank();
  }

  function fillOrder(address _institution, address _marketMaker, uint256 _amount) public {
    createOrder(_institution, _marketMaker, _amount, uint256(Settler.OrderType.BUY));
    vm.prank(MARKET_MAKER);
    settler.takeOrder(1, 1 ether);
    vm.prank(ADMIN);
    settler.markOrderAsFilled(1);
  }
}

// Mark and complete an order could be done in one function
