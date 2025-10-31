# Mock Contracts Deployment Guide

## Overview

This guide will help you deploy the MockPriceOracle and MockReservesOracle contracts to your local development environment or testnet.

## Prerequisites

- Foundry installed and configured
- Access to a local Anvil instance or testnet
- Environment variables configured

## Step 0: Configure env var

```bash
# Navigate to the contracts package
cd packages/contracts

#Create a new file, called .env and add the following (can be left blank, value only required for prod deploy):
ETHERSCAN_API_KEY=
```

## Step 1: Deploy Mock Contracts

### Using Foundry Script (Recommended)

```bash
# Navigate to the contracts package
cd packages/contracts

# Deploy all mock contracts using the script
forge script script/01_DeployMock.s.sol --private-key <PRIVATE-KEY> --rpc-url http://localhost:8545 --broadcast
```

### Using Foundry Create (Alternative)

```bash
# Navigate to the contracts package
cd packages/contracts

# Deploy MockPriceOracle
forge create MockPriceOracle \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast

# Deploy MockReservesOracle
forge create MockReservesOracle \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast
```

### Using Hardhat (Alternative)

```bash
# Navigate to the contracts package
cd packages/contracts

# Install dependencies if needed
npm install

# Deploy using hardhat
npx hardhat run scripts/deploy-mock.js --network localhost
```

## Step 2: Update Environment Variables

After deployment, add the contract addresses to your `.env.local` file:

```bash
# Price Oracle for Crypto40
NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS=0x... # Replace with actual address

# Reserves Oracle for Crypto40
NEXT_PUBLIC_CRYPTO40_RESERVES_ORACLE_ADDRESS=0x... # Replace with actual address

# Chain Configuration
NEXT_PUBLIC_CHAIN_NAME=anvil # or arbitrum-sepolia for staging
NEXT_PUBLIC_CHAIN_ID=31337 # or 421614 for arbitrum-sepolia
```

## Step 3: Verify Deployment

### Check Contract Functions

```bash
# Read the current price
cast call <ORACLE_ADDRESS> "getLatestRoundData()" --rpc-url http://localhost:8545

# Read decimals
cast call <ORACLE_ADDRESS> "decimals()" --rpc-url http://localhost:8545

# Set a new price (for testing)
cast send <ORACLE_ADDRESS> "setPrice(int256)" 25000000000 --rpc-url http://localhost:8545 --private-key <PRIVATE_KEY>
```

## Step 4: Configure Demo Environment

### Add USDC Holdings

For testing purposes, you can use the `add-usdc-holdings` script to add USDC holdings to user accounts in the demo environment. This will add 10,000 to the user holdings in the database for the given address:

```bash
# Navigate to the crypto40-app directory
cd apps/crypto40-app

# Run the script with a user address
pnpm run add-usdc-holdings <USER_ADDRESS>
```

Note: This script only works in the demo environment and modifies the local database. The amount should be provided with the appropriate number of decimals (6 for USDC).

### Mint Test Tokens

For testing purposes, you can mint tokens to any wallet address using the cast send command:

```bash
# Mint tokens to a wallet address
cast send <TOKEN_CONTRACT_ADDRESS> "mint(address,uint256)" <RECIPIENT_WALLET_ADDRESS> <AMOUNT> --rpc-url http://localhost:8545 --private-key <TOKEN_DEPLOYER_PRIVATE_KEY>

# Example:
cast send 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 "mint(address,uint256)" 0xC13f18c0C179152cAC1d6952967d695A8F49C6C6 1000000000000 --rpc-url http://localhost:8545 --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

Parameters:

- `<TOKEN_CONTRACT_ADDRESS>`: The address of the token contract you want to mint from
- `<RECIPIENT_WALLET_ADDRESS>`: The wallet address that will receive the tokens
- `<AMOUNT>`: The amount of tokens to mint (include appropriate decimals)
- `<TOKEN_DEPLOYER_PRIVATE_KEY>`: The private key of the account that deployed the token contract

## Step 5: Test the Integration

1. Start your Next.js application
2. Connect your wallet to the local network
3. Navigate to the IssueForm component
4. Verify that the oracle price is displayed above the input field
5. Check that the price updates when you modify the oracle contract

## Troubleshooting

### Common Issues

1. **Contract not found**: Ensure the contract address is correct and the contract is deployed
2. **Price not loading**: Check that the oracle address is set in environment variables
3. **Network mismatch**: Ensure your wallet is connected to the correct network
4. **ABI errors**: Verify that the contract ABI matches the deployed contract

### Debug Commands

```bash
# Check contract code at address
cast code <ORACLE_ADDRESS> --rpc-url http://localhost:8545

# Read contract storage
cast storage <ORACLE_ADDRESS> 0 --rpc-url http://localhost:8545

# Check transaction status
cast tx <TX_HASH> --rpc-url http://localhost:8545
```

## Next Steps

After successful deployment and testing:

1. **Production**: Deploy to Arbitrum mainnet with real oracle addresses
2. **Staging**: Deploy to Arbitrum Sepolia testnet
3. **Integration**: Connect to real Chainlink price feeds
4. **Monitoring**: Add price monitoring and alerts

## Support

If you encounter issues:

1. Check the contract deployment logs
2. Verify environment variable configuration
3. Ensure network connectivity
4. Review the contract ABI compatibility
