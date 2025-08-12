// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";

contract DeployMockScript is Script {
  function run() external {
    if (block.chainid == 1) {
      console.log("Script aborted: mainnet detected");
      return;
    }
    vm.startBroadcast();

    // Deploy MockUSDC
    MockERC20 mockUSDC = new MockERC20("USD Coin", "USDC", 6);

    // Mint some initial tokens to the deployer
    mockUSDC.mint(msg.sender, 1_000_000 * 10 ** 6);

    // Deploy MockPriceOracle
    MockPriceOracle mockPriceOracle = new MockPriceOracle();

    // Deploy MockReservesOracle
    MockReservesOracle mockReservesOracle = new MockReservesOracle();

    vm.stopBroadcast();

    console.log("MockUSDC deployed to:", address(mockUSDC));
    console.log("MockPriceOracle deployed to:", address(mockPriceOracle));
    console.log("MockReservesOracle deployed to:", address(mockReservesOracle));

    console.log("\n=== DEPLOYMENT SUMMARY ===");
    console.log("MockUSDC:", address(mockUSDC));
    console.log("MockPriceOracle:", address(mockPriceOracle));
    console.log("MockReservesOracle:", address(mockReservesOracle));
    console.log("\nAdd these to your .env.local:");
    console.log("NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS=", address(mockPriceOracle));
    console.log("NEXT_PUBLIC_CRYPTO40_RESERVES_ORACLE_ADDRESS=", address(mockReservesOracle));
  }
}
