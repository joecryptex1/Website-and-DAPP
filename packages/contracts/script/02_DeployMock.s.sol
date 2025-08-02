// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";

contract DeployMockScript is Script {
  function run() external {
    uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
    vm.startBroadcast(deployerPrivateKey);

    // Deploy MockUSDC
    MockERC20 mockUSDC = new MockERC20("USD Coin", "USDC", 6);

    // Mint some initial tokens to the deployer
    mockUSDC.mint(vm.addr(deployerPrivateKey), 1_000_000 * 10 ** 6); // Mint 1M USDC

    vm.stopBroadcast();

    console.log("MockUSDC deployed to:", address(mockUSDC));
  }
}
