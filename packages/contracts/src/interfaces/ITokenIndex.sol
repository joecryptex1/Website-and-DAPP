// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface ITokenIndex is IERC20 {
  error NotTransferable();
  error NotAdmin();
  function decimals() external view returns (uint8);
  function mint(address _to, uint256 _amount) external;
  function burn(address _from, uint256 _amount) external;
  function setTransferable(bool _transferable) external;
  function transfer(address _to, uint256 _amount) external returns (bool);
  function transferFrom(address _from, address _to, uint256 _amount) external returns (bool);
  function addToTransferList(address _user) external;
  function removeFromTransferList(address _user) external;
}
