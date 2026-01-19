// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { TokenIndex } from "../src/TokenIndex.sol";
import { Settler } from "../src/Settler.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";

contract Deploy is Script {
  function run() external {
    if (block.chainid == 1) {
      console.log("Script aborted: mainnet detected");
      return;
    }

    vm.startBroadcast();

    // Configuration
    address admin = 0x9af97130bA837A354FC72920B282Ca08d4175FEC;
    address guardian = msg.sender;
    uint256 openDeadlineConfig = 12 hours;
    uint256 fillDeadlineConfig = 12 hours;
    uint256 slippageTolerance = 10000;

    // Deploy Crypto40 TokenIndex
    TokenIndex tokenIndex = new TokenIndex(admin, guardian, "Crypto40", "CRYPTO40");

    // Deploy MockUSDC
    MockERC20 mockUSDC = new MockERC20("USD Coin", "USDC", 6);

    // Mint initial USDC to admin
    mockUSDC.mint(admin, 1_000_000 * 10 ** 6);

    // Deploy Oracles
    MockPriceOracle mockPriceOracle = new MockPriceOracle();
    MockReservesOracle mockReservesOracle = new MockReservesOracle();

    // Deploy Settler
    Settler settler = new Settler(
      admin,
      guardian,
      tokenIndex,
      mockUSDC,
      mockPriceOracle,
      mockReservesOracle,
      openDeadlineConfig,
      fillDeadlineConfig,
      slippageTolerance
    );

    vm.stopBroadcast();

    // Deployment Summary
    console.log("\n=== DEPLOYMENT SUMMARY ===");
    console.log("Admin:", admin);
    console.log("Guardian:", guardian);
    console.log("\nContracts:");
    console.log("TokenIndex (Crypto40):", address(tokenIndex));
    console.log("MockUSDC:", address(mockUSDC));
    console.log("MockPriceOracle:", address(mockPriceOracle));
    console.log("MockReservesOracle:", address(mockReservesOracle));
    console.log("Settler:", address(settler));
    console.log("\nAdd these to your .env:");
    console.log("NEXT_PUBLIC_CRYPTO40_ADDRESS=", address(tokenIndex));
    console.log("NEXT_PUBLIC_SETTLER_ADDRESS=", address(settler));
    console.log("NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS=", address(mockPriceOracle));
    console.log("NEXT_PUBLIC_USDC_ADDRESS=", address(mockUSDC));
  }
}
