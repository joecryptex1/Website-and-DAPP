// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import { ITokenIndex } from "./interfaces/ITokenIndex.sol";

/**
 * @title TokenIndex
 * @author Cryptex Finance
 * @notice ERC20 token with transfer restrictions and admin controls
 * @dev This contract extends ERC20 with the ability to restrict transfers globally or per-address.
 *      It includes an admin role for managing transfer permissions and a whitelist system.
 */
contract TokenIndex is ERC20, Ownable, ITokenIndex {
  /// @notice Whether tokens are globally transferable
  bool public transferable;

  /// @notice Address with admin privileges for managing transfer permissions
  address public admin;

  /// @notice Mapping of addresses to their transfer permission status
  mapping(address => bool) public transferList;

  /**
   * @notice Modifier that restricts access to admin-only functions
   * @dev Reverts with NotAdmin error if caller is not the admin
   */
  modifier onlyAdmin() {
    if (msg.sender != admin) revert NotAdmin();
    _;
  }

  /**
   * @notice Constructor for TokenIndex contract
   * @dev Initializes the token with the specified name and symbol, sets up ownership and admin
   * @param _owner The address that will own the contract
   * @param _admin The address that will have admin privileges
   * @param _name The name of the token
   * @param _symbol The symbol of the token
   */
  constructor(
    address _owner,
    address _admin,
    string memory _name,
    string memory _symbol
  ) ERC20(_name, _symbol) Ownable(_owner) {
    transferable = false;
    if (_admin == address(0)) revert InvalidAdmin(_admin);
    admin = _admin;
    transferList[_owner] = true;
  }

  /**
   * @notice Mints tokens to a specified address
   * @dev Only the contract owner can call this function
   * @param _to The address to mint tokens to
   * @param _amount The amount of tokens to mint
   */
  function mint(address _to, uint256 _amount) external onlyOwner {
    _mint(_to, _amount);
  }

  /**
   * @notice Burns tokens from a specified address
   * @dev Only the contract owner can call this function
   * @param _from The address to burn tokens from
   * @param _amount The amount of tokens to burn
   */
  function burn(address _from, uint256 _amount) external onlyOwner {
    _burn(_from, _amount);
  }

  /**
   * @notice Transfers tokens to a specified address
   * @dev Overrides the standard ERC20 transfer function with transfer restrictions.
   *      Transfers are allowed if either the sender or recipient is on the transfer list,
   *      or if global transfers are enabled.
   * @param _to The address to transfer tokens to
   * @param _amount The amount of tokens to transfer
   * @return True if the transfer was successful
   */
  function transfer(address _to, uint256 _amount) public override(ERC20, ITokenIndex) returns (bool) {
    if (!transferList[msg.sender] && !transferList[_to]) {
      if (!transferable) revert NotTransferable();
    }
    if (_to == address(this)) revert CannotSendToContract();
    return super.transfer(_to, _amount);
  }

  /**
   * @notice Transfers tokens from one address to another
   * @dev Overrides the standard ERC20 transferFrom function with transfer restrictions.
   *      Transfers are allowed if either the sender or recipient is on the transfer list,
   *      or if global transfers are enabled.
   * @param _from The address to transfer tokens from
   * @param _to The address to transfer tokens to
   * @param _amount The amount of tokens to transfer
   * @return True if the transfer was successful
   */
  function transferFrom(
    address _from,
    address _to,
    uint256 _amount
  ) public override(ERC20, ITokenIndex) returns (bool) {
    if (!transferList[_from] && !transferList[_to]) {
      if (!transferable) revert NotTransferable();
    }
    if (_to == address(this)) revert CannotSendToContract();
    return super.transferFrom(_from, _to, _amount);
  }

  /**
   * @notice Sets whether tokens are transferable globally
   * @dev Only the admin can call this function. When set to false, only addresses
   *      on the transfer list can send or receive tokens.
   * @param _transferable True to enable global transfers, false to disable
   */
  function setTransferable(bool _transferable) external onlyAdmin {
    transferable = _transferable;
  }

  /**
   * @notice Returns the number of decimals used to get its user representation
   * @dev Overrides the standard ERC20 decimals function
   * @return The number of decimals
   */
  function decimals() public view override(ERC20, ITokenIndex) returns (uint8) {
    return super.decimals();
  }

  /**
   * @notice Adds an address to the transfer list, allowing them to transfer tokens
   * @dev Only the admin can call this function. Addresses on the transfer list can
   *      send and receive tokens even when global transfers are disabled.
   * @param _user The address to add to the transfer list
   */
  function addToTransferList(address _user) external onlyAdmin {
    transferList[_user] = true;
  }

  /**
   * @notice Removes an address from the transfer list, preventing them from transferring tokens
   * @dev Only the admin can call this function. Removed addresses will only be able
   *      to transfer tokens if global transfers are enabled.
   * @param _user The address to remove from the transfer list
   */
  function removeFromTransferList(address _user) external onlyAdmin {
    transferList[_user] = false;
  }
}
