// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { Crypto40 } from "../src/Crypto40.sol";
import { Settler } from "../src/Settler.sol";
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

    address admin = msg.sender;
    address guardian = msg.sender;
    uint256 openDeadlineConfig = 12 hours;
    uint256 fillDeadlineConfig = 12 hours;
    uint256 deviation = 50;

    //Deploy Crypto40
    Crypto40 crypto40 = new Crypto40(admin, guardian);

    // Deploy MockUSDC
    MockERC20 mockUSDC = new MockERC20("USD Coin", "USDC", 6);

    // Mint some initial tokens to the deployer
    mockUSDC.mint(admin, 1_000_000 * 10 ** 6);

    // Deploy MockPriceOracle
    MockPriceOracle mockPriceOracle = new MockPriceOracle();

    // Deploy MockReservesOracle
    MockReservesOracle mockReservesOracle = new MockReservesOracle();

    // Deploy Settler
    Settler settler = new Settler(
      admin,
      guardian,
      crypto40,
      mockPriceOracle,
      mockReservesOracle,
      openDeadlineConfig,
      fillDeadlineConfig,
      deviation
    );

    vm.stopBroadcast();

    console.log("Crypto40 deployed to:", address(crypto40));
    console.log("MockUSDC deployed to:", address(mockUSDC));
    console.log("MockPriceOracle deployed to:", address(mockPriceOracle));
    console.log("MockReservesOracle deployed to:", address(mockReservesOracle));
    console.log("Settler deployed to:", address(settler));

    console.log("\n=== DEPLOYMENT SUMMARY ===");
    console.log("Crypto40:", address(crypto40));
    console.log("MockUSDC:", address(mockUSDC));
    console.log("MockPriceOracle:", address(mockPriceOracle));
    console.log("MockReservesOracle:", address(mockReservesOracle));
    console.log("Settler:", address(settler));
    console.log("\nAdd these to your .env.local:");
    console.log("NEXT_PUBLIC_CRYPTO40_ADDRESS=", address(crypto40));
    console.log("NEXT_PUBLIC_SETTLER_ADDRESS=", address(settler));
    console.log("NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS=", address(mockPriceOracle));
    console.log("NEXT_PUBLIC_USDC_ADDRESS=", address(mockUSDC));
  }
}
