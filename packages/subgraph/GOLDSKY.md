# Goldsky Deployment Guide

Deploy the Crypto40 subgraph to [Goldsky](https://goldsky.com) for production-ready indexing.

## Why Goldsky?

- **Instant Deployment**: No waiting, deploys in seconds
- **Free Tier**: Generous free tier for development and small projects
- **Multi-chain**: Supports 40+ chains including Arbitrum, Ethereum, Polygon, Base
- **Real-time**: Sub-second indexing latency
- **Mirror**: Can mirror data to your own database (PostgreSQL, etc.)

## Prerequisites

1. Create a Goldsky account at https://app.goldsky.com
2. Install Goldsky CLI:

```bash
npm install -g @goldsky/cli
# or
curl https://goldsky.com | sh
```

## Step 1: Login to Goldsky

```bash
cd packages/subgraph
npm run goldsky:login
# or
goldsky login
```

This will open a browser to authenticate with your Goldsky account.

## Step 2: Configure the Subgraph

Before deploying, update `subgraph.yaml` with your deployed contract address:

```yaml
source:
  address: "0xYOUR_SETTLER_CONTRACT_ADDRESS"
  startBlock: 12345678 # Block where contract was deployed
```

**Supported Networks:**

- `mainnet` - Ethereum Mainnet
- `arbitrum-one` - Arbitrum One
- `arbitrum-sepolia` - Arbitrum Sepolia Testnet
- `polygon` - Polygon Mainnet
- `optimism` - Optimism Mainnet
- `base` - Base Mainnet
- `sepolia` - Ethereum Sepolia Testnet

## Step 3: Build the Subgraph

```bash
# Generate types from schema
npm run codegen

# Build the subgraph
npm run build
```

## Step 4: Deploy to Goldsky

**For Production (Mainnet/Arbitrum One):**

```bash
npm run deploy:goldsky
# or manually:
goldsky subgraph deploy crypto40-settler/1.0.0 --path .
```

**For Testnet (Arbitrum Sepolia):**

```bash
npm run deploy:goldsky:testnet
# or manually:
goldsky subgraph deploy crypto40-settler-testnet/1.0.0 --path .
```

## Step 5: Get Your Subgraph URL

After deployment, Goldsky will provide your GraphQL endpoint:

```
https://api.goldsky.com/api/public/<PROJECT_ID>/subgraphs/crypto40-settler/1.0.0/gn
```

Copy this URL for your frontend configuration.

## Step 6: Configure Frontend

Update your `.env.local` in the crypto40-app:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://api.goldsky.com/api/public/<PROJECT_ID>/subgraphs/crypto40-settler/1.0.0/gn
```

## Useful Commands

| Command                          | Description                  |
| -------------------------------- | ---------------------------- |
| `npm run goldsky:login`          | Authenticate with Goldsky    |
| `npm run goldsky:list`           | List your deployed subgraphs |
| `npm run deploy:goldsky`         | Deploy to production         |
| `npm run deploy:goldsky:testnet` | Deploy testnet version       |
| `npm run goldsky:delete`         | Delete a subgraph version    |

## Versioning

Goldsky uses semver for subgraph versions:

```bash
# Deploy a new version
goldsky subgraph deploy crypto40-settler/1.0.1 --path .

# Deploy a major update
goldsky subgraph deploy crypto40-settler/2.0.0 --path .
```

## Monitoring

1. Go to https://app.goldsky.com
2. Navigate to your subgraph
3. View:
   - Indexing status
   - Query metrics
   - Error logs
   - GraphQL playground

## GraphQL Playground

Test queries directly in the Goldsky dashboard or use:

```
https://api.goldsky.com/api/public/<PROJECT_ID>/subgraphs/crypto40-settler/1.0.0/gn
```

**Example Query:**

```graphql
query {
  orders(first: 10, orderBy: createdAt, orderDirection: desc) {
    id
    orderId
    user
    status
    deposit
    minReceived
    createdAt
  }
  protocolStats(id: "1") {
    totalOrders
    openOrders
    filledOrders
  }
}
```

## Troubleshooting

### Subgraph Not Indexing

1. Check the contract address is correct
2. Verify the startBlock is before any events
3. Check the network matches your deployment

### Query Returns Empty

1. Ensure the subgraph has synced (check dashboard)
2. Verify events are being emitted on-chain
3. Check the user address format (lowercase)

### Deployment Failed

1. Run `npm run codegen` and `npm run build` first
2. Check for TypeScript errors in mappings
3. Ensure ABI matches contract events

## Support

- [Goldsky Documentation](https://docs.goldsky.com)
- [Goldsky Discord](https://discord.gg/goldsky)
- [GraphQL Documentation](https://graphql.org/learn/)

## Quick Reference

```bash
# Full deployment workflow
cd packages/subgraph
npm run goldsky:login           # One-time auth
# Edit subgraph.yaml with contract address
npm run codegen                 # Generate types
npm run build                   # Build subgraph
npm run deploy:goldsky:testnet  # Deploy to testnet
# Test in playground
npm run deploy:goldsky          # Deploy to production
```
