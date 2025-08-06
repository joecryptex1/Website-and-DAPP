// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";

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

    vm.stopBroadcast();

    console.log("MockUSDC deployed to:", address(mockUSDC));
  }
}
