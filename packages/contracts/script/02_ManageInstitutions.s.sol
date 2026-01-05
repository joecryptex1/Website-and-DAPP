// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { console } from "forge-std/console.sol";
import { Settler } from "../src/Settler.sol";

/**
 * @title ManageInstitutionsScript
 * @notice Script to add or remove institutions from the Settler contract
 * @dev Run with: forge script script/02_ManageInstitutions.s.sol --rpc-url <RPC_URL> --broadcast
 *
 * Environment variables:
 *   SETTLER_ADDRESS - The deployed Settler contract address
 *   INSTITUTION_ADDRESS - Single institution address to add/remove
 *   CUSTODY_ADDRESS - Custody address for the institution (required for adding)
 *
 * For batch operations, modify the arrays in the script directly.
 */
contract ManageInstitutionsScript is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    Settler settler = Settler(settlerAddress);

    console.log("=== MANAGE INSTITUTIONS ===");
    console.log("Settler address:", settlerAddress);
    console.log("Owner:", settler.owner());
    console.log("Caller:", msg.sender);

    vm.startBroadcast();

    // Single institution from environment
    address institution = vm.envOr("INSTITUTION_ADDRESS", address(0));
    address custody = vm.envOr("CUSTODY_ADDRESS", address(0));

    if (institution != address(0) && custody != address(0)) {
      _addInstitution(settler, institution, custody);
    } else if (institution != address(0)) {
      console.log("Warning: CUSTODY_ADDRESS not set, skipping single institution add");
    }

    // Uncomment and modify for batch operations:
    // _addBatchInstitutions(settler);

    vm.stopBroadcast();

    console.log("\n=== OPERATION COMPLETE ===");
  }

  function _addInstitution(Settler settler, address institution, address custody) internal {
    bool alreadyAllowed = settler.allowedInstitutions(institution);

    if (alreadyAllowed) {
      console.log("Institution already allowed:", institution);
      return;
    }

    settler.addInstitution(institution, custody);
    console.log("Added institution:", institution);
    console.log("  Custody:", custody);
  }

  function _removeInstitution(Settler settler, address institution) internal {
    bool isAllowed = settler.allowedInstitutions(institution);

    if (!isAllowed) {
      console.log("Institution not in allowed list:", institution);
      return;
    }

    settler.removeInstitution(institution);
    console.log("Removed institution:", institution);
  }

  /**
   * @notice Add multiple institutions in batch
   * @dev Modify the arrays below with your institution/custody pairs
   */
  function _addBatchInstitutions(Settler settler) internal {
    // Example: Add multiple institutions
    address[] memory institutions = new address[](2);
    address[] memory custodies = new address[](2);

    // Institution 1
    institutions[0] = address(0x1234567890123456789012345678901234567890);
    custodies[0] = address(0x1234567890123456789012345678901234567891);

    // Institution 2
    institutions[1] = address(0x2345678901234567890123456789012345678901);
    custodies[1] = address(0x2345678901234567890123456789012345678902);

    for (uint256 i = 0; i < institutions.length; i++) {
      _addInstitution(settler, institutions[i], custodies[i]);
    }
  }

  /**
   * @notice Remove multiple institutions in batch
   * @dev Modify the array below with institutions to remove
   */
  function _removeBatchInstitutions(Settler settler) internal {
    address[] memory institutions = new address[](1);

    institutions[0] = address(0x1234567890123456789012345678901234567890);

    for (uint256 i = 0; i < institutions.length; i++) {
      _removeInstitution(settler, institutions[i]);
    }
  }
}

/**
 * @title AddSingleInstitution
 * @notice Simplified script to add a single institution
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... INSTITUTION_ADDRESS=0x... CUSTODY_ADDRESS=0x... \
 *   forge script script/02_ManageInstitutions.s.sol:AddSingleInstitution --rpc-url <RPC_URL> --broadcast
 */
contract AddSingleInstitution is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address institution = vm.envAddress("INSTITUTION_ADDRESS");
    address custody = vm.envAddress("CUSTODY_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== ADD INSTITUTION ===");
    console.log("Settler:", settlerAddress);
    console.log("Institution:", institution);
    console.log("Custody:", custody);

    bool alreadyAllowed = settler.allowedInstitutions(institution);
    if (alreadyAllowed) {
      console.log("Status: Already allowed");
      return;
    }

    vm.startBroadcast();
    settler.addInstitution(institution, custody);
    vm.stopBroadcast();

    console.log("Status: Successfully added");
  }
}

/**
 * @title RemoveSingleInstitution
 * @notice Simplified script to remove a single institution
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... INSTITUTION_ADDRESS=0x... \
 *   forge script script/02_ManageInstitutions.s.sol:RemoveSingleInstitution --rpc-url <RPC_URL> --broadcast
 */
contract RemoveSingleInstitution is Script {
  function run() external {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address institution = vm.envAddress("INSTITUTION_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== REMOVE INSTITUTION ===");
    console.log("Settler:", settlerAddress);
    console.log("Institution:", institution);

    bool isAllowed = settler.allowedInstitutions(institution);
    if (!isAllowed) {
      console.log("Status: Not in allowed list");
      return;
    }

    vm.startBroadcast();
    settler.removeInstitution(institution);
    vm.stopBroadcast();

    console.log("Status: Successfully removed");
  }
}

/**
 * @title CheckInstitutionStatus
 * @notice Check if an address is an allowed institution
 * @dev Run with:
 *   SETTLER_ADDRESS=0x... INSTITUTION_ADDRESS=0x... \
 *   forge script script/02_ManageInstitutions.s.sol:CheckInstitutionStatus --rpc-url <RPC_URL>
 */
contract CheckInstitutionStatus is Script {
  function run() external view {
    address settlerAddress = vm.envAddress("SETTLER_ADDRESS");
    address institution = vm.envAddress("INSTITUTION_ADDRESS");

    Settler settler = Settler(settlerAddress);

    console.log("=== CHECK INSTITUTION STATUS ===");
    console.log("Settler:", settlerAddress);
    console.log("Institution:", institution);

    bool isAllowed = settler.allowedInstitutions(institution);
    address custody = settler.institutionToCustody(institution);

    console.log("Is Allowed:", isAllowed);
    if (isAllowed) {
      console.log("Custody:", custody);
    }
  }
}
