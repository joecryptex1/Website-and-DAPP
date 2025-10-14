// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { Script } from "forge-std/Script.sol";
import { Crypto40 } from "../src/Crypto40.sol";
import { Settler } from "../src/Settler.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";
import { console } from "forge-std/console.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";

contract Deploy is Script {
  Crypto40 public crypto40;
  Settler public settler;
  MockERC20 public USDC = new MockERC20("USDC", "USDC", 6);
  function run() public {
    if (block.chainid == 1) {
      console.log("Script aborted: mainnet detected");
      return;
    }
    vm.startBroadcast();
    address admin = msg.sender;
    address guardian = msg.sender;
    uint256 openDeadlineConfig = 12 hours;
    uint256 fillDeadlineConfig = 12 hours;

    // Deploy Crypto40
    crypto40 = new Crypto40(msg.sender, msg.sender);

    // Deploy Oracles
    MockPriceOracle tokenPriceOracle = new MockPriceOracle();
    MockReservesOracle proofOfReservesOracle = new MockReservesOracle();

    // Deploy Settler
    settler = new Settler(
      admin,
      guardian,
      crypto40,
      USDC,
      tokenPriceOracle,
      proofOfReservesOracle,
      openDeadlineConfig,
      fillDeadlineConfig
    );
    vm.stopBroadcast();
  }
}
