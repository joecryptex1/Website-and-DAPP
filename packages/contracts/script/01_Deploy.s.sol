// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { Script } from "forge-std/Script.sol";
import { TokenIndex } from "../src/TokenIndex.sol";
import { Settler } from "../src/Settler.sol";
import { MockPriceOracle } from "../src/mockups/MockPriceOracle.sol";
import { MockReservesOracle } from "../src/mockups/MockReservesOracle.sol";
import { console } from "forge-std/console.sol";
import { MockERC20 } from "../src/mockups/MockToken.sol";

contract Deploy is Script {
  TokenIndex public tokenIndex;
  Settler public settler;
  MockERC20 public USDC = new MockERC20("USDC", "USDC", 6);
  uint256 public slippageTolerance = 10000;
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
    tokenIndex = new TokenIndex(msg.sender, msg.sender, "Crypto40", "CRYPTO40");

    // Deploy Oracles
    MockPriceOracle tokenPriceOracle = new MockPriceOracle();
    MockReservesOracle proofOfReservesOracle = new MockReservesOracle();

    // Deploy Settler
    settler = new Settler(
      admin,
      guardian,
      tokenIndex,
      USDC,
      tokenPriceOracle,
      proofOfReservesOracle,
      openDeadlineConfig,
      fillDeadlineConfig,
      slippageTolerance
    );
    vm.stopBroadcast();
  }
}
