# Cryptex Finance Contracts

This repository contains the smart contracts for the Cryptex Finance protocol, a decentralized index token system with institutional-grade order management and settlement capabilities.

## Overview

The Cryptex Finance protocol consists of two main contracts:

1. **TokenIndex** - An ERC20 token with transfer restrictions and admin controls
2. **Settler** - An order management and settlement system for institutional trading

## Contracts

### TokenIndex

The `TokenIndex` contract is an ERC20 token implementation with advanced transfer restrictions and administrative controls. It's designed for institutional use where token transfers need to be carefully managed.

#### Key Features

- **Transfer Restrictions**: Global and per-address transfer controls
- **Admin Controls**: Dedicated admin role for managing transfer permissions
- **Whitelist System**: Address-based transfer allowlist
- **Self-Protection**: Prevents tokens from being sent to the contract itself

#### Core Functions

- `mint(address _to, uint256 _amount)` - Mint tokens (owner only)
- `burn(address _from, uint256 _amount)` - Burn tokens (owner only)
- `setTransferable(bool _transferable)` - Enable/disable global transfers (admin only)
- `addToTransferList(address _user)` - Add address to transfer whitelist (admin only)
- `removeFromTransferList(address _user)` - Remove address from transfer whitelist (admin only)
- `transfer()` / `transferFrom()` - Overridden ERC20 functions with transfer restrictions

#### Access Control

- **Owner**: Can mint/burn tokens and manage ownership, this is the Settler Contract
- **Admin**: Can manage transfer permissions and whitelist
- **Users**: Can transfer tokens based on current restrictions

### Settler

The `Settler` contract manages the complete lifecycle of buy/sell orders for Index tokens, providing institutional-grade order management with slippage protection and oracle-based pricing.

#### Key Features

- **Order Management**: Complete lifecycle from creation to settlement
- **Slippage Protection**: Configurable slippage tolerance with oracle validation
- **Deadline Management**: Separate deadlines for order taking and filling
- **Institutional Controls**: Restricted access for institutions and market makers
- **Oracle Integration**: Chainlink price feeds for token pricing and proof of reserves
- **Pausable Operations**: Emergency pause functionality for security

#### Order Lifecycle

1. **OPEN** - Order is created and available for market makers
2. **FILLING** - Order has been taken by a market maker
3. **FILLED** - Order has been filled by the market maker
4. **COMPLETED** - Order has been settled and completed
5. **CANCELLED** - Order was cancelled by the institution
6. **EXPIRED** - Order expired due to deadline

#### Core Functions

- `createOrder()` - Create new buy/sell orders (institutions only)
- `takeOrder()` - Take an open order (market makers only)
- `fillOrder()` - Fill a taken order (market makers only)
- `completeOrder()` - Complete order settlement (market makers only)
- `cancelOrder()` - Cancel an order (institution only)
- `updateOrderStatus()` - Update order status based on deadlines (anyone)

#### Access Control

- **Owner**: Contract ownership and configuration management
- **Guardian**: Emergency pause/unpause functionality
- **Institutions**: Can create and cancel orders
- **Market Makers**: Can take, fill, and complete orders
- **Public**: Can update order status based on time

## Usage

### Dependencies

To install all Foundry (forge) dependencies used in this repo, run:

```sh
forge install
```

This contract suite depends on:

- **OpenZeppelin**: Access control, pausable functionality, and ERC20 implementation
- **Chainlink**: Price oracles for token pricing and proof of reserves
- **Foundry**: Development and testing framework

## Testing

All smart contract tests are written in Solidity and run using [Foundry (forge)](https://book.getfoundry.sh/). To execute all tests:

```sh
forge test
```

The contracts include comprehensive test suites covering:

- **TokenIndex Tests**:
  - Constructor validation
  - Access control enforcement
  - Transfer restrictions
  - Admin functions
  - ETH and self-transfer protection

- **Settler Tests**:
  - Order creation and management
  - Market maker operations
  - Slippage validation
  - Deadline enforcement
  - Access control
  - Emergency functions

## Deployment

Work in Progress

## License

MIT License - see LICENSE file for details.
