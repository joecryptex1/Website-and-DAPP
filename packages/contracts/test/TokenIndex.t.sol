// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { TokenIndex } from "../src/TokenIndex.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ITokenIndex } from "../src/interfaces/ITokenIndex.sol";

contract TokenIndexTest is Test {
  TokenIndex public tokenIndex;
  address public OWNER = address(0x01);
  address public USER = address(0x02);
  address public USER2 = address(0x03);
  address public ADMIN = address(0x04);

  function setUp() public {
    tokenIndex = new TokenIndex(OWNER, ADMIN, "Crypto40", "CRYPTO40");
  }

  function test_constructor() public view {
    assertEq(tokenIndex.owner(), OWNER);
    assertEq(tokenIndex.name(), "Crypto40");
    assertEq(tokenIndex.symbol(), "CRYPTO40");
    assertEq(tokenIndex.decimals(), 18);
    assertEq(tokenIndex.totalSupply(), 0);
    assertEq(tokenIndex.admin(), ADMIN);
    assertEq(tokenIndex.transferable(), false);
    assertEq(tokenIndex.transferList(OWNER), true);
  }

  function test_InitialAdminCannotBeZeroAddress() public {
    vm.expectRevert(abi.encodeWithSelector(ITokenIndex.InvalidAdmin.selector, address(0)));
    new TokenIndex(OWNER, address(0), "Crypto40", "CRYPTO40");
  }

  function test_onlyOwnerCanMint() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    tokenIndex.mint(USER, 1000);
  }

  function test_mint() public {
    vm.startPrank(OWNER);
    tokenIndex.mint(OWNER, 1000);
    assertEq(tokenIndex.balanceOf(OWNER), 1000);
    vm.stopPrank();
  }

  function test_onlyOwnerCanBurn() public {
    vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
    tokenIndex.burn(USER, 1000);
  }

  function test_burn() public {
    vm.startPrank(OWNER);
    tokenIndex.mint(OWNER, 1000);
    tokenIndex.burn(OWNER, 1000);
    vm.stopPrank();
    assertEq(tokenIndex.transferable(), false);
  }

  function test_tokenCanNotBeTransferred() public {
    vm.prank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.expectRevert(ITokenIndex.NotTransferable.selector);
    vm.prank(USER);
    tokenIndex.transfer(USER2, 1000);
  }

  function test_tokenscanNotBeTransferredFrom() public {
    vm.prank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.prank(USER);
    tokenIndex.approve(USER2, 1000);
    vm.prank(USER2);
    vm.expectRevert(ITokenIndex.NotTransferable.selector);
    tokenIndex.transferFrom(USER, USER2, 1000);
    vm.stopPrank();
  }

  function test_defaultOwnerCanTransfer() public {
    vm.prank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.prank(USER);
    tokenIndex.approve(OWNER, 1000);
    vm.prank(OWNER);
    tokenIndex.transferFrom(USER, OWNER, 1000);
    assertEq(tokenIndex.balanceOf(USER), 0);
    assertEq(tokenIndex.balanceOf(OWNER), 1000);
  }

  function test_onlyAdminCanSetTransferable() public {
    vm.expectRevert(abi.encodeWithSelector(ITokenIndex.NotAdmin.selector, address(this)));
    tokenIndex.setTransferable(true);
  }

  function test_adminCanEnableTransfer() public {
    vm.prank(OWNER);
    tokenIndex.mint(ADMIN, 1000);
    vm.startPrank(ADMIN);
    tokenIndex.setTransferable(true);
    assertEq(tokenIndex.transferable(), true);
    tokenIndex.transfer(USER, 1000);
    vm.stopPrank();
    assertEq(tokenIndex.balanceOf(USER), 1000);
    assertEq(tokenIndex.balanceOf(ADMIN), 0);
    vm.prank(USER);
    tokenIndex.approve(USER2, 1000);
    vm.prank(USER2);
    tokenIndex.transferFrom(USER, USER2, 1000);
    assertEq(tokenIndex.balanceOf(USER2), 1000);
    assertEq(tokenIndex.balanceOf(USER), 0);
    assertEq(tokenIndex.allowance(USER, USER2), 0);
  }

  function test_ownerCanDisableTransfer() public {
    vm.startPrank(ADMIN);
    tokenIndex.setTransferable(false);
    vm.stopPrank();
    assertEq(tokenIndex.transferable(), false);
  }

  function test_onlyAdminCanAddtoTransferList() public {
    vm.expectRevert(abi.encodeWithSelector(ITokenIndex.NotAdmin.selector, address(this)));
    tokenIndex.addToTransferList(USER);
  }

  function test_adminCanAddtoTransferList() public {
    vm.prank(ADMIN);
    tokenIndex.addToTransferList(USER);
    assertEq(tokenIndex.transferList(USER), true);
    vm.prank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.startPrank(USER);
    tokenIndex.transfer(USER2, 500);
    assertEq(tokenIndex.balanceOf(USER2), 500);
    tokenIndex.approve(USER, 500);
    tokenIndex.transferFrom(USER, USER2, 500);
    assertEq(tokenIndex.balanceOf(USER2), 1000);
    vm.stopPrank();
    vm.startPrank(USER2);
    tokenIndex.transfer(USER, 500);
    assertEq(tokenIndex.balanceOf(USER), 500);
    tokenIndex.approve(USER2, 500);
    tokenIndex.transferFrom(USER2, USER, 500);
    assertEq(tokenIndex.balanceOf(USER), 1000);
    vm.stopPrank();
  }

  function test_onlyAdminCanRemovefromTransferList() public {
    vm.expectRevert(abi.encodeWithSelector(ITokenIndex.NotAdmin.selector, address(this)));
    tokenIndex.removeFromTransferList(USER);
  }

  function test_adminCanRemovefromTransferList() public {
    vm.prank(ADMIN);
    tokenIndex.addToTransferList(USER);
    vm.prank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.startPrank(USER);
    tokenIndex.transfer(USER2, 500);
    assertEq(tokenIndex.balanceOf(USER2), 500);
    tokenIndex.approve(USER, 500);
    tokenIndex.transferFrom(USER, USER2, 500);
    assertEq(tokenIndex.balanceOf(USER2), 1000);
    vm.stopPrank();
    vm.prank(ADMIN);
    tokenIndex.removeFromTransferList(USER);
    assertEq(tokenIndex.transferList(USER), false);
    vm.startPrank(USER);
    vm.expectRevert(ITokenIndex.NotTransferable.selector);
    tokenIndex.transfer(USER2, 500);
    tokenIndex.approve(USER2, 500);
    vm.expectRevert(ITokenIndex.NotTransferable.selector);
    tokenIndex.transferFrom(USER, USER2, 500);
    vm.stopPrank();
  }

  function test_revertWhenTokenIndexIsSentToContract() public {
    // Mint tokens to a user
    vm.startPrank(OWNER);
    tokenIndex.mint(USER, 1000);
    vm.stopPrank();

    // Enable transfers so we can attempt to send tokens
    vm.prank(ADMIN);
    tokenIndex.setTransferable(true);

    // Attempt to send tokens to the contract itself
    vm.startPrank(USER);
    vm.expectRevert(ITokenIndex.CannotSendToContract.selector);
    tokenIndex.transfer(address(tokenIndex), 100);
    vm.stopPrank();
  }
}
