// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title ITokenIndex
 * @author Cryptex Finance
 * @notice Interface for the TokenIndex contract that extends ERC20 with transfer restrictions
 * @dev This interface defines the core functionality for a token that can have transfer restrictions
 *      and includes admin controls for managing transfer permissions
 */
interface ITokenIndex is IERC20 {
  /// @notice Error thrown when attempting to transfer tokens when transfers are not allowed
  error NotTransferable();

  /// @notice Error thrown when a non-admin address attempts to call an admin-only function
  error NotAdmin();

  /// @notice Error thrown when attempting to send tokens to the contract itself
  error CannotSendToContract();

  /// @notice Error thrown when the initial admin is set to a zero address
  error InvalidAdmin(address admin);

  /**
   * @notice Returns the number of decimals used to get its user representation
   * @dev Overrides the standard ERC20 decimals function
   * @return The number of decimals
   */
  function decimals() external view returns (uint8);

  /**
   * @notice Mints tokens to a specified address
   * @dev Only the contract owner can call this function
   * @param _to The address to mint tokens to
   * @param _amount The amount of tokens to mint
   */
  function mint(address _to, uint256 _amount) external;

  /**
   * @notice Burns tokens from a specified address
   * @dev Only the contract owner can call this function
   * @param _from The address to burn tokens from
   * @param _amount The amount of tokens to burn
   */
  function burn(address _from, uint256 _amount) external;

  /**
   * @notice Sets whether tokens are transferable globally
   * @dev Only the admin can call this function
   * @param _transferable True to enable global transfers, false to disable
   */
  function setTransferable(bool _transferable) external;

  /**
   * @notice Transfers tokens to a specified address
   * @dev Overrides the standard ERC20 transfer function with transfer restrictions
   * @param _to The address to transfer tokens to
   * @param _amount The amount of tokens to transfer
   * @return True if the transfer was successful
   */
  function transfer(address _to, uint256 _amount) external returns (bool);

  /**
   * @notice Transfers tokens from one address to another
   * @dev Overrides the standard ERC20 transferFrom function with transfer restrictions
   * @param _from The address to transfer tokens from
   * @param _to The address to transfer tokens to
   * @param _amount The amount of tokens to transfer
   * @return True if the transfer was successful
   */
  function transferFrom(address _from, address _to, uint256 _amount) external returns (bool);

  /**
   * @notice Adds an address to the transfer list, allowing them to transfer tokens
   * @dev Only the admin can call this function
   * @param _user The address to add to the transfer list
   */
  function addToTransferList(address _user) external;

  /**
   * @notice Removes an address from the transfer list, preventing them from transferring tokens
   * @dev Only the admin can call this function
   * @param _user The address to remove from the transfer list
   */
  function removeFromTransferList(address _user) external;
}
