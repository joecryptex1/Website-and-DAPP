// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { Settler } from "../src/Settler.sol";
import { ISettler } from "../src/interfaces/ISettler.sol";
import { IERC20Metadata } from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

/**
 * @title MarketMakerFlow
 * @notice Scripts for the complete market maker order flow
 *
 * Order Flow:
 *   1. User creates order (createOrder) - handled by frontend
 *   2. Market maker takes order (takeOrder)
 *   3. Admin marks order as filled (markOrderAsFilled)
 *
 * Environment variables:
 *   SETTLER_ADDRESS - The deployed Settler contract address
 *   ORDER_ID - The order ID to operate on
 *   PROPOSED_AMOUNT - Amount proposed by market maker (for takeOrder)
 *   MARKET_MAKER_ADDRESS - Market maker address (for status management)
 */

// ============================================
// MARKET MAKER MANAGEMENT (Owner only)
// ============================================

/**
 * @title AddMarketMaker
 * @notice Add a market maker to the allowed list
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... MARKET_MAKER_ADDRESS=0x... \
 *   forge script script/03_MarketMakerFlow.s.sol:AddMarketMaker --rpc-url <RPC_URL> --broadcast
 */
contract AddMarketMaker is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address marketMaker = vm.envAddress("MARKET_MAKER_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== ADD MARKET MAKER ===");
    console.log("Settler:", settlerAddress);
    console.log("Market Maker:", marketMaker);

    bool alreadyAllowed = settler.allowedMarketMakers(marketMaker);
    if (alreadyAllowed) {
      console.log("Status: Already allowed");
      return;
    }

    vm.startBroadcast();
    settler.setMarketMakerStatus(marketMaker, true);
    vm.stopBroadcast();

    console.log("Status: Successfully added");
  }
}

/**
 * @title RemoveMarketMaker
 * @notice Remove a market maker from the allowed list
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... MARKET_MAKER_ADDRESS=0x... \
 *   forge script script/03_MarketMakerFlow.s.sol:RemoveMarketMaker --rpc-url <RPC_URL> --broadcast
 */
contract RemoveMarketMaker is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address marketMaker = vm.envAddress("MARKET_MAKER_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== REMOVE MARKET MAKER ===");
    console.log("Settler:", settlerAddress);
    console.log("Market Maker:", marketMaker);

    bool isAllowed = settler.allowedMarketMakers(marketMaker);
    if (!isAllowed) {
      console.log("Status: Not in allowed list");
      return;
    }

    vm.startBroadcast();
    settler.setMarketMakerStatus(marketMaker, false);
    vm.stopBroadcast();

    console.log("Status: Successfully removed");
  }
}

// ============================================
// ORDER OPERATIONS
// ============================================

/**
 * @title TakeOrder
 * @notice Market maker takes an open order
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... ORDER_ID=1 PROPOSED_AMOUNT=1000000000000000000 \
 *   forge script script/03_MarketMakerFlow.s.sol:TakeOrder --rpc-url <RPC_URL> --broadcast
 */
contract TakeOrder is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    int256 orderId = vm.envInt("ORDER_ID");
    uint256 proposedAmount = vm.envUint("PROPOSED_AMOUNT");

    Settler settler = Settler(settlerAddress);

    console.log("=== TAKE ORDER ===");
    console.log("Settler:", settlerAddress);
    console.log("Order ID:", uint256(orderId));
    console.log("Proposed Amount:", proposedAmount);

    // Check order status
    ISettler.OrderStatus status = settler.orderStatus(orderId);
    console.log("Current Status:", uint8(status));

    if (status != ISettler.OrderStatus.OPEN) {
      console.log("Error: Order is not OPEN");
      return;
    }

    // Check if caller is allowed market maker
    bool isAllowed = settler.allowedMarketMakers(msg.sender);
    console.log("Caller is allowed MM:", isAllowed);

    if (!isAllowed) {
      console.log("Error: Caller is not an allowed market maker");
      return;
    }

    vm.startBroadcast();
    settler.takeOrder(orderId, proposedAmount);
    vm.stopBroadcast();

    console.log("Status: Order taken successfully");
  }
}

/**
 * @title MarkOrderAsFilled
 * @notice Admin marks an order as filled (completes the order)
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... ORDER_ID=1 \
 *   forge script script/03_MarketMakerFlow.s.sol:MarkOrderAsFilled --rpc-url <RPC_URL> --broadcast
 */
contract MarkOrderAsFilled is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    int256 orderId = vm.envInt("ORDER_ID");

    Settler settler = Settler(settlerAddress);

    console.log("=== MARK ORDER AS FILLED ===");
    console.log("Settler:", settlerAddress);
    console.log("Order ID:", uint256(orderId));

    // Check order status
    ISettler.OrderStatus status = settler.orderStatus(orderId);
    console.log("Current Status:", uint8(status));

    if (status != ISettler.OrderStatus.TAKEN) {
      console.log("Error: Order is not TAKEN (status:", uint8(status), ")");
      return;
    }

    // Check if caller is owner
    address owner = settler.owner();
    console.log("Contract Owner:", owner);
    console.log("Caller:", msg.sender);

    vm.startBroadcast();
    settler.markOrderAsFilled(orderId);
    vm.stopBroadcast();

    console.log("Status: Order marked as filled");
  }
}

// ============================================
// VIEW HELPERS
// ============================================

/**
 * @title CheckOrderStatus
 * @notice View the current status of an order
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... ORDER_ID=1 \
 *   forge script script/03_MarketMakerFlow.s.sol:CheckOrderStatus --rpc-url <RPC_URL>
 */
contract CheckOrderStatus is Script {
  function run() external view {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    int256 orderId = vm.envInt("ORDER_ID");

    Settler settler = Settler(settlerAddress);

    console.log("=== ORDER STATUS ===");
    console.log("Settler:", settlerAddress);
    console.log("Order ID:", uint256(orderId));

    ISettler.OrderStatus status = settler.orderStatus(orderId);
    (
      , // orderId
      uint256 expectedAmount,
      uint256 nonce,
      uint256 deposit,
      uint256 maxSlippage,
      address user,
      uint32 openDeadline,
      uint32 fillDeadline,

    ) = settler.orders(orderId); // orderType - skip to avoid type issues

    console.log("\n--- Order Details ---");
    console.log("Status:", _statusToString(status));
    console.log("User:", user);
    console.log("Nonce:", nonce);
    console.log("Deposit:", deposit);
    console.log("Expected Amount:", expectedAmount);
    console.log("Max Slippage:", maxSlippage);
    console.log("Open Deadline:", openDeadline);
    console.log("Fill Deadline:", fillDeadline);
  }

  function _statusToString(ISettler.OrderStatus status) internal pure returns (string memory) {
    if (status == ISettler.OrderStatus.OPEN) return "OPEN";
    if (status == ISettler.OrderStatus.TAKEN) return "TAKEN";
    if (status == ISettler.OrderStatus.COMPLETED) return "COMPLETED";
    if (status == ISettler.OrderStatus.CANCELLED) return "CANCELLED";
    return "UNKNOWN";
  }
}

/**
 * @title CheckMarketMakerStatus
 * @notice Check if an address is an allowed market maker
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... MARKET_MAKER_ADDRESS=0x... \
 *   forge script script/03_MarketMakerFlow.s.sol:CheckMarketMakerStatus --rpc-url <RPC_URL>
 */
contract CheckMarketMakerStatus is Script {
  function run() external view {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address marketMaker = vm.envAddress("MARKET_MAKER_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== MARKET MAKER STATUS ===");
    console.log("Settler:", settlerAddress);
    console.log("Market Maker:", marketMaker);

    bool isAllowed = settler.allowedMarketMakers(marketMaker);
    console.log("Is Allowed:", isAllowed);
  }
}

/**
 * @title ListOpenOrders
 * @notice List all open orders (scans from order 0 to current)
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... \
 *   forge script script/03_MarketMakerFlow.s.sol:ListOpenOrders --rpc-url <RPC_URL>
 */
contract ListOpenOrders is Script {
  function run() external view {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    Settler settler = Settler(settlerAddress);

    console.log("=== OPEN ORDERS ===");
    console.log("Settler:", settlerAddress);

    int256 currentOrderId = settler.currentOrderId();
    console.log("Total Orders Created:", uint256(currentOrderId));
    console.log("");

    uint256 openCount = 0;
    for (int256 i = 0; i < currentOrderId; i++) {
      ISettler.OrderStatus status = settler.orderStatus(i);
      if (status == ISettler.OrderStatus.OPEN) {
        (
          , // orderId
          uint256 expectedAmount,
          , // nonce
          uint256 deposit,
          , // maxSlippage
          address user,
          , // openDeadline
          , // fillDeadline

        ) = settler.orders(i); // orderType - skipped

        console.log("---");
        console.log("Order ID:", uint256(i));
        console.log("  User:", user);
        console.log("  Deposit:", deposit);
        console.log("  Expected:", expectedAmount);
        openCount++;
      }
    }

    console.log("");
    console.log("Total Open Orders:", openCount);
  }
}
