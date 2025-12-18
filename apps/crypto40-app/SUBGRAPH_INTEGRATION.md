# Subgraph Integration Guide

## Overview

This document outlines the implementation plan for integrating a subgraph (using **Alchemy Subgraphs**) for order data retrieval in the Crypto40 application.

### Quick Start: Alchemy vs The Graph

This guide supports both **Alchemy Subgraphs** (recommended) and **The Graph**. The core implementation is identical (schema, mappings, queries), with only the following differences:

| Aspect          | Alchemy Subgraphs                                 | The Graph                                     |
| --------------- | ------------------------------------------------- | --------------------------------------------- |
| **Endpoint**    | `https://subgraph.satsuma-prod.com/{API_KEY}/...` | `https://api.thegraph.com/subgraphs/name/...` |
| **Deployment**  | Alchemy Dashboard or CLI                          | Graph Studio or CLI                           |
| **Cost**        | Free tier available, no GRT needed                | Requires GRT tokens for queries               |
| **Performance** | Faster indexing, lower latency                    | Standard performance                          |
| **Setup**       | Easier, integrated with Alchemy                   | More configuration required                   |

**Recommendation**: Use Alchemy Subgraphs for easier setup and better performance.

## Current Implementation

The application currently uses the `NEXT_PUBLIC_DEMO_MODE` environment variable to determine the data source for orders:

- **Demo Mode (`NEXT_PUBLIC_DEMO_MODE=true`)**: Fetches orders from the PostgreSQL database via the Next.js API routes
- **Production Mode (`NEXT_PUBLIC_DEMO_MODE=false`)**: Will fetch orders from The Graph subgraph (to be implemented)

## Quick Reference: Required Environment Variables

You only need **2 environment variables** in your `.env.local`:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=<your-subgraph-query-url>
```

**That's it!** No separate API key variable needed.

### Environment Examples by Setup:

**Local Development (Anvil + Graph Node):**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/crypto40-settler
```

**Alchemy Subgraphs (Production/Testnet):**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://subgraph.satsuma-prod.com/abc123def456/cryptex/crypto40-settler/api
```

**The Graph (Production/Testnet):**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://api.thegraph.com/subgraphs/name/your-username/crypto40-subgraph
```

**Database Mode (Demo/Testing):**

```env
NEXT_PUBLIC_DEMO_MODE=true
# NEXT_PUBLIC_SUBGRAPH_URL not needed
```

## Architecture

### Files Structure

```
src/
├── utils/
│   └── orderDataSource.ts          # Data source abstraction layer
├── hooks/
│   └── useUserOrders.ts             # Hook for fetching user orders
└── components/
    └── Dashboard.tsx                # Main dashboard component
```

### Data Flow

```
Dashboard Component
    ↓
useUserOrders Hook
    ↓
fetchOrders() [orderDataSource.ts]
    ↓
    ├─→ fetchOrdersFromDatabase() [Demo Mode]
    └─→ fetchOrdersFromSubgraph() [Production Mode]
```

## Subgraph Implementation Plan

### 1. Prerequisites

- [ ] Deploy smart contracts with event emissions
- [ ] Choose subgraph provider: **Alchemy Subgraphs** (recommended) or The Graph
- [ ] Create subgraph schema
- [ ] Deploy subgraph

**Why Alchemy Subgraphs?**

- Faster indexing and query performance
- More reliable infrastructure
- Easier deployment and management
- Better developer experience with integrated dashboard
- No need for GRT tokens for queries

### 2. Smart Contract Events

The Settler contract emits the following events for order tracking:

```solidity
/// @notice Emitted when a new order is created
/// @param orderId Unique identifier for the order
/// @param user Address of the order creator
/// @param nonce Nonce used for the order
/// @param expectedAmount Expected amount of tokens to be received
/// @param amount Amount of tokens deposited
/// @param openDeadline Deadline for order to be taken
/// @param fillDeadline Deadline for order to be filled
/// @param orderType Type of order (0=BUY, 1=SELL)
/// @param maxSlippage Maximum acceptable slippage in basis points
event OrderCreated(
  int256 orderId,
  address user,
  uint256 nonce,
  uint256 expectedAmount,
  uint256 amount,
  uint32 openDeadline,
  uint32 fillDeadline,
  uint256 orderType,
  uint256 maxSlippage
);

/// @notice Emitted when an order is cancelled
/// @param orderId Unique identifier for the order
/// @param user Address of the order creator
/// @param nonce Nonce used for the order
event OrderCancelled(int256 orderId, address user, uint256 nonce);

/// @notice Emitted when an order is taken by a market maker
/// @param orderId Unique identifier for the order
/// @param user Address of the market maker who took the order
/// @param nonce Nonce used for the order
event OrderTaken(int256 orderId, address user, uint256 nonce);

/// @notice Emitted when an order is filled and completed
/// @param orderId Unique identifier for the order
/// @param marketMaker Address of the market maker who filled the order
/// @param nonce Nonce used for the order
event OrderFilled(int256 orderId, address marketMaker, uint256 nonce);
```

### 3. Subgraph Schema

Create a `schema.graphql` file in your subgraph project:

```graphql
type Order @entity {
  id: ID! # orderId as string
  orderId: BigInt! # int256 orderId
  user: Bytes! # Address of order creator
  nonce: BigInt! # Nonce used for the order
  status: OrderStatus! # Current order status
  type: OrderType! # 0=BUY, 1=SELL
  amount: BigInt! # Amount of tokens deposited
  expectedAmount: BigInt! # Expected amount to be received
  openDeadline: BigInt! # Deadline for order to be taken
  fillDeadline: BigInt! # Deadline for order to be filled
  maxSlippage: BigInt! # Maximum acceptable slippage (basis points)
  marketMaker: Bytes # Address of market maker (null until taken)
  transactionHash: Bytes! # Transaction hash where order was created
  blockNumber: BigInt! # Block number where order was created
  blockTimestamp: BigInt! # Block timestamp
  createdAt: BigInt! # Timestamp when order was created
  updatedAt: BigInt! # Timestamp when order was last updated
  takenAt: BigInt # Timestamp when order was taken
  filledAt: BigInt # Timestamp when order was filled
  cancelledAt: BigInt # Timestamp when order was cancelled
}

enum OrderStatus {
  OPEN # Order created and waiting
  TAKEN # Order taken by market maker
  FILLED # Order filled and completed
  CANCELLED # Order cancelled by user
  EXPIRED # Order expired (past deadline)
}

enum OrderType {
  BUY # Buy order (0)
  SELL # Sell order (1)
}
```

### 4. Subgraph Mappings

Create event handlers in your subgraph mappings:

```typescript
import { Order } from "../generated/schema";
import { OrderCreated, OrderCancelled, OrderTaken, OrderFilled } from "../generated/Settler/Settler";
import { BigInt } from "@graphprotocol/graph-ts";

export function handleOrderCreated(event: OrderCreated): void {
  // Use orderId as the entity ID (convert int256 to string)
  let order = new Order(event.params.orderId.toString());

  order.orderId = event.params.orderId;
  order.user = event.params.user;
  order.nonce = event.params.nonce;
  order.status = "OPEN";

  // Map orderType: 0=BUY, 1=SELL
  order.type = event.params.orderType.equals(BigInt.fromI32(0)) ? "BUY" : "SELL";

  order.amount = event.params.amount;
  order.expectedAmount = event.params.expectedAmount;
  order.openDeadline = BigInt.fromI32(event.params.openDeadline);
  order.fillDeadline = BigInt.fromI32(event.params.fillDeadline);
  order.maxSlippage = event.params.maxSlippage;

  // Transaction metadata
  order.transactionHash = event.transaction.hash;
  order.blockNumber = event.block.number;
  order.blockTimestamp = event.block.timestamp;
  order.createdAt = event.block.timestamp;
  order.updatedAt = event.block.timestamp;

  order.save();
}

export function handleOrderCancelled(event: OrderCancelled): void {
  let order = Order.load(event.params.orderId.toString());

  if (order) {
    order.status = "CANCELLED";
    order.updatedAt = event.block.timestamp;
    order.cancelledAt = event.block.timestamp;
    order.save();
  }
}

export function handleOrderTaken(event: OrderTaken): void {
  let order = Order.load(event.params.orderId.toString());

  if (order) {
    order.status = "TAKEN";
    order.marketMaker = event.params.user; // The user param is the market maker
    order.updatedAt = event.block.timestamp;
    order.takenAt = event.block.timestamp;
    order.save();
  }
}

export function handleOrderFilled(event: OrderFilled): void {
  let order = Order.load(event.params.orderId.toString());

  if (order) {
    order.status = "FILLED";
    order.marketMaker = event.params.marketMaker;
    order.updatedAt = event.block.timestamp;
    order.filledAt = event.block.timestamp;
    order.save();
  }
}
```

**Note on Order Expiration:**

The Settler contract does not emit a specific `OrderExpired` event. The `EXPIRED` status is handled through the `updateOrderStatus()` function which must be called manually. There are two approaches to handle this in your subgraph:

1. **Frontend Handling**: Check deadlines in the frontend and display orders as expired when `fillDeadline` has passed
2. **Subgraph Time-Travel Queries**: Use block timestamp comparisons in GraphQL queries to filter expired orders

Example GraphQL query with expiration logic:

```graphql
query GetUserOrders($userAddress: Bytes!, $currentTime: BigInt!) {
  orders(
    where: {
      user: $userAddress
      status_in: [OPEN, TAKEN]
      fillDeadline_lt: $currentTime # Orders past deadline
    }
  ) {
    id
    status
    fillDeadline
    # ... other fields
  }
}
```

### 5. Subgraph Manifest Configuration

Create a `subgraph.yaml` file to configure your subgraph:

```yaml
specVersion: 0.0.5
schema:
  file: ./schema.graphql
dataSources:
  - kind: ethereum
    name: Settler
    network: arbitrum-sepolia # Change to your target network
    source:
      address: "0xYourSettlerContractAddress" # Replace with actual deployed address
      abi: Settler
      startBlock: 0 # Replace with the block where your contract was deployed
    mapping:
      kind: ethereum/events
      apiVersion: 0.0.7
      language: wasm/assemblyscript
      entities:
        - Order
      abis:
        - name: Settler
          file: ./abis/Settler.json
      eventHandlers:
        - event: OrderCreated(int256,address,uint256,uint256,uint256,uint32,uint32,uint256,uint256)
          handler: handleOrderCreated
        - event: OrderCancelled(int256,address,uint256)
          handler: handleOrderCancelled
        - event: OrderTaken(int256,address,uint256)
          handler: handleOrderTaken
        - event: OrderFilled(int256,address,uint256)
          handler: handleOrderFilled
      file: ./src/mapping.ts
```

**Important Configuration Notes:**

1. **Network**: Update to your deployment network
   - Alchemy Subgraphs: `mainnet`, `arbitrum-one`, `arbitrum-sepolia`, `polygon`, `optimism`, `base`
   - The Graph: Same network names as above
2. **Contract Address**: Replace with your deployed Settler contract address
3. **Start Block**: Set to the block number where your contract was deployed for faster indexing
4. **ABI File**: Ensure your Settler contract ABI is exported to `./abis/Settler.json`

**Alchemy Subgraphs Specific Notes:**

- Alchemy Subgraphs supports the same schema and mappings as The Graph
- Deploy via Alchemy dashboard or CLI: `npm install -g @alchemyplatform/subgraph-cli`
- Better performance for high-throughput dApps
- Real-time indexing with lower latency

### 6. Frontend Implementation

#### Step 1: Install GraphQL Client

```bash
npm install @apollo/client graphql
# or
pnpm add @apollo/client graphql
```

#### Step 2: Update Environment Variables

Add to your `.env.local`:

**For Alchemy Subgraphs:**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://subgraph.satsuma-prod.com/{YOUR_API_KEY}/your-org/crypto40-settler/api
```

**For The Graph:**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://api.thegraph.com/subgraphs/name/your-username/crypto40-subgraph
```

**Important Notes:**

1. **No Separate API Key Variable Needed**: The Alchemy subgraph URL already includes authentication credentials in the URL itself. You don't need a separate `ALCHEMY_API_KEY` environment variable.

2. **Getting Your Subgraph URL**:
   - After deploying your subgraph in the Alchemy dashboard
   - Go to the subgraph's details page
   - Copy the **Query URL** (it will look like the format above with your specific API key embedded)
   - This URL is different from your regular Alchemy RPC API key

3. **URL Format Breakdown**:

   ```
   https://subgraph.satsuma-prod.com/
     {YOUR_API_KEY}/              ← Auto-generated authentication key
     {YOUR_ORG}/                  ← Your organization name
     {SUBGRAPH_NAME}/             ← Your subgraph name (e.g., crypto40-settler)
     api                          ← GraphQL endpoint
   ```

4. **Security**: Since the API key is in the URL, treat `NEXT_PUBLIC_SUBGRAPH_URL` as sensitive. However, `NEXT_PUBLIC_*` variables are exposed to the browser, which is expected for client-side GraphQL queries.

**Example**:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://subgraph.satsuma-prod.com/abc123def456/cryptex/crypto40-settler/api
```

#### Step 3: Implement GraphQL Query

Update `src/utils/orderDataSource.ts`:

```typescript
import { ApolloClient, InMemoryCache, gql } from "@apollo/client";

const GET_USER_ORDERS = gql`
  query GetUserOrders($userAddress: Bytes!) {
    orders(where: { user: $userAddress }, orderBy: createdAt, orderDirection: desc) {
      id
      orderId
      user
      nonce
      status
      type
      amount
      expectedAmount
      openDeadline
      fillDeadline
      maxSlippage
      marketMaker
      transactionHash
      blockNumber
      blockTimestamp
      createdAt
      updatedAt
      takenAt
      filledAt
      cancelledAt
    }
  }
`;

export const fetchOrdersFromSubgraph = async (userAddress: string): Promise<UserOrder[]> => {
  const client = new ApolloClient({
    uri: process.env.NEXT_PUBLIC_SUBGRAPH_URL,
    cache: new InMemoryCache(),
  });

  try {
    const { data } = await client.query({
      query: GET_USER_ORDERS,
      variables: { userAddress: userAddress.toLowerCase() },
    });

    return data.orders.map((order: any) => ({
      id: order.id,
      orderId: order.orderId.toString(),
      user: order.user,
      nonce: order.nonce.toString(),
      status: order.status,
      type: order.type,
      amount: order.amount.toString(),
      expectedAmount: order.expectedAmount.toString(),
      openDeadline: Number(order.openDeadline),
      fillDeadline: Number(order.fillDeadline),
      maxSlippage: order.maxSlippage.toString(),
      marketMaker: order.marketMaker || null,
      transactionHash: order.transactionHash,
      blockNumber: order.blockNumber.toString(),
      blockTimestamp: new Date(Number(order.blockTimestamp) * 1000).toISOString(),
      createdAt: new Date(Number(order.createdAt) * 1000).toISOString(),
      updatedAt: new Date(Number(order.updatedAt) * 1000).toISOString(),
      takenAt: order.takenAt ? new Date(Number(order.takenAt) * 1000).toISOString() : null,
      filledAt: order.filledAt ? new Date(Number(order.filledAt) * 1000).toISOString() : null,
      cancelledAt: order.cancelledAt ? new Date(Number(order.cancelledAt) * 1000).toISOString() : null,
    }));
  } catch (error) {
    console.error("Error fetching orders from subgraph:", error);
    throw error;
  }
};
```

### 7. Deploying to Alchemy Subgraphs

#### Step 1: Set Up Alchemy Account

1. Go to [Alchemy Dashboard](https://dashboard.alchemy.com/)
2. Create a new app or use existing app
3. Navigate to the "Subgraphs" section
4. Click "Create New Subgraph"

#### Step 2: Install Required Tools

Install The Graph CLI (required for building subgraphs):

```bash
npm install -g @graphprotocol/graph-cli
# or
pnpm add -g @graphprotocol/graph-cli
```

Optionally install Alchemy Subgraph CLI for easier deployment:

```bash
npm install -g @alchemyplatform/subgraph-cli
# or
pnpm add -g @alchemyplatform/subgraph-cli
```

**Note**: The Graph CLI is required even for Alchemy Subgraphs because it's used for `graph codegen` and `graph build` commands.

#### Step 3: Project Structure

Organize your subgraph project:

```
crypto40-subgraph/
├── package.json
├── schema.graphql
├── subgraph.yaml
├── src/
│   └── mapping.ts
├── abis/
│   └── Settler.json
└── generated/
    └── (auto-generated files)
```

**Recommended `package.json` scripts:**

```json
{
  "name": "crypto40-subgraph",
  "version": "1.0.0",
  "scripts": {
    "codegen": "graph codegen",
    "build": "graph build",
    "deploy": "graph deploy --studio crypto40-settler",
    "deploy:alchemy": "alchemy subgraphs deploy --name crypto40-settler --network arbitrum-sepolia"
  },
  "devDependencies": {
    "@graphprotocol/graph-cli": "^0.56.0",
    "@graphprotocol/graph-ts": "^0.31.0"
  }
}
```

#### Step 4: Generate Types

```bash
graph codegen
```

#### Step 5: Build Subgraph

```bash
graph build
```

#### Step 6: Deploy to Alchemy

**Option 1: Via Alchemy Dashboard**

1. Upload your `subgraph.yaml`, `schema.graphql`, and compiled files
2. Configure network and contract address
3. Click "Deploy"

**Option 2: Via CLI**

```bash
# Authenticate
alchemy subgraphs auth YOUR_API_KEY

# Deploy
alchemy subgraphs deploy \
  --name crypto40-settler \
  --network arbitrum-sepolia \
  --path ./
```

#### Step 7: Monitor Deployment & Get Your Query URL

- Check sync status in Alchemy dashboard
- View indexing progress and any errors
- Test queries in the GraphQL playground

**Get Your Subgraph Query URL:**

1. In Alchemy dashboard, go to your deployed subgraph
2. Look for the **"Query URL"** or **"GraphQL Endpoint"** section
3. Copy the full URL - it will look like this:
   ```
   https://subgraph.satsuma-prod.com/{YOUR_API_KEY}/{YOUR_ORG}/crypto40-settler/api
   ```
4. Use this exact URL for your `NEXT_PUBLIC_SUBGRAPH_URL` environment variable

**Important**:

- This URL contains embedded authentication - no separate API key needed
- This is NOT the same as your Alchemy RPC API key
- Keep this URL secure but remember it will be exposed in the browser (frontend queries)

### 8. Local Development with Anvil + Graph Node

For local development and testing, you can deploy contracts to Anvil and run a local Graph Node to index events.

#### Prerequisites

1. **Foundry** (includes Anvil): Already installed for your contracts
2. **Docker & Docker Compose**: For running Graph Node locally
3. **Graph CLI**: `npm install -g @graphprotocol/graph-cli`

#### Step 1: Start Anvil

In one terminal, start Anvil with a fixed chain ID:

```bash
anvil --chain-id 1337 --block-time 2
```

**Important**: Note the private keys Anvil provides - you'll use these for deployment.

#### Step 2: Deploy Contracts to Anvil

From your contracts directory:

```bash
cd packages/contracts

# Deploy using Foundry scripts
forge script script/01_Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast --private-key <anvil-private-key>
```

Note the deployed Settler contract address - you'll need it for the subgraph.

#### Step 3: Set Up Local Graph Node

Create a `docker-compose.yml` in your subgraph project:

```yaml
version: "3"
services:
  graph-node:
    image: graphprotocol/graph-node
    ports:
      - "8000:8000"
      - "8001:8001"
      - "8020:8020"
      - "8030:8030"
      - "8040:8040"
    depends_on:
      - ipfs
      - postgres
    extra_hosts:
      - host.docker.internal:host-gateway
    environment:
      postgres_host: postgres
      postgres_user: graph-node
      postgres_pass: let-me-in
      postgres_db: graph-node
      ipfs: "ipfs:5001"
      ethereum: "anvil:http://host.docker.internal:8545"
      GRAPH_LOG: info
  ipfs:
    image: ipfs/go-ipfs:v0.10.0
    ports:
      - "5001:5001"
    volumes:
      - ./data/ipfs:/data/ipfs
  postgres:
    image: postgres
    ports:
      - "5432:5432"
    command: ["postgres", "-cshared_preload_libraries=pg_stat_statements"]
    environment:
      POSTGRES_USER: graph-node
      POSTGRES_PASSWORD: let-me-in
      POSTGRES_DB: graph-node
      PGDATA: "/data/postgres"
    volumes:
      - ./data/postgres:/var/lib/postgresql/data
```

#### Step 4: Update Subgraph Configuration for Local

Update your `subgraph.yaml` for local development:

```yaml
specVersion: 0.0.5
schema:
  file: ./schema.graphql
dataSources:
  - kind: ethereum
    name: Settler
    network: anvil # Changed from arbitrum-sepolia
    source:
      address: "0xYourDeployedSettlerAddress" # From Step 2
      abi: Settler
      startBlock: 0
    mapping:
      kind: ethereum/events
      apiVersion: 0.0.7
      language: wasm/assemblyscript
      entities:
        - Order
      abis:
        - name: Settler
          file: ./abis/Settler.json
      eventHandlers:
        - event: OrderCreated(int256,address,uint256,uint256,uint256,uint32,uint32,uint256,uint256)
          handler: handleOrderCreated
        - event: OrderCancelled(int256,address,uint256)
          handler: handleOrderCancelled
        - event: OrderTaken(int256,address,uint256)
          handler: handleOrderTaken
        - event: OrderFilled(int256,address,uint256)
          handler: handleOrderFilled
      file: ./src/mapping.ts
```

#### Step 5: Start Graph Node

In your subgraph project directory:

```bash
# Start Graph Node and dependencies
docker-compose up -d

# Wait for services to be ready (about 30 seconds)
docker-compose logs -f graph-node
```

#### Step 6: Create and Deploy Subgraph Locally

```bash
# Generate types
npm run codegen

# Build subgraph
npm run build

# Create subgraph locally
graph create --node http://localhost:8020/ crypto40-settler

# Deploy to local node
graph deploy --node http://localhost:8020/ --ipfs http://localhost:5001 crypto40-settler
```

#### Step 7: Configure Frontend for Local Development

Update your `.env.local`:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/crypto40-settler
```

#### Step 8: Test the Full Flow

1. **Create an order** using your frontend or a script
2. **Check Graph Node logs**: `docker-compose logs -f graph-node`
3. **Query the subgraph**: Visit http://localhost:8000/subgraphs/name/crypto40-settler/graphql
4. **Verify in frontend**: Your orders should appear!

#### Useful Local Development Commands

```bash
# View Graph Node logs
docker-compose logs -f graph-node

# View all logs
docker-compose logs -f

# Stop services
docker-compose down

# Clean restart (removes data)
docker-compose down -v
rm -rf data/
docker-compose up -d

# Redeploy subgraph after changes
npm run codegen && npm run build
graph deploy --node http://localhost:8020/ --ipfs http://localhost:5001 crypto40-settler
```

#### GraphQL Playground

Access the GraphQL Playground at:

- **Local**: http://localhost:8000/subgraphs/name/crypto40-settler/graphql

Try this test query:

```graphql
query {
  orders(first: 5, orderBy: createdAt, orderDirection: desc) {
    id
    orderId
    user
    status
    type
    amount
    expectedAmount
    createdAt
  }
}
```

#### Troubleshooting Local Setup

**Graph Node can't connect to Anvil:**

- Ensure Anvil is running on port 8545
- Check `host.docker.internal` works on your system (Mac/Windows)
- On Linux, use `--network host` in docker-compose or use your IP address

**No events being indexed:**

- Verify contract address in `subgraph.yaml` matches deployed address
- Check `startBlock` is 0 or before your first transaction
- Ensure events are actually being emitted (check Anvil logs)

**Port conflicts:**

- Graph Node uses ports 8000, 8001, 8020, 8030, 8040
- IPFS uses port 5001
- Postgres uses port 5432
- Change ports in docker-compose.yml if needed

#### Benefits of Local Development

1. ✅ **Fast iteration** - instant deployment, no testnet gas
2. ✅ **Full control** - restart blockchain anytime
3. ✅ **No external dependencies** - work offline
4. ✅ **Test edge cases** - time travel, account manipulation
5. ✅ **Free** - no testnet faucets or API keys needed

### 9. Testing

#### Test Database Mode

```bash
NEXT_PUBLIC_DEMO_MODE=true npm run dev
```

#### Test Subgraph Mode

```bash
NEXT_PUBLIC_DEMO_MODE=false npm run dev
```

### 10. Deployment Checklist

#### Local Development Checklist (Anvil + Graph Node)

- [ ] Docker and Docker Compose installed
- [ ] Anvil running on port 8545
- [ ] Contracts deployed to Anvil
- [ ] Settler contract address noted
- [ ] Graph Node docker-compose.yml created
- [ ] Graph Node services running (`docker-compose up -d`)
- [ ] Subgraph configured with `network: anvil`
- [ ] Subgraph created and deployed locally
- [ ] Frontend configured with `http://localhost:8000/subgraphs/...`
- [ ] Test order created and indexed successfully

#### Smart Contract Checklist (Testnet/Mainnet)

- [ ] Smart contracts deployed and verified
- [ ] Events are being emitted correctly
- [ ] Contract address recorded for subgraph configuration

#### Alchemy Subgraphs Checklist

- [ ] Alchemy account created and API key obtained
- [ ] Subgraph project created in Alchemy dashboard
- [ ] `schema.graphql` and `subgraph.yaml` configured correctly
- [ ] Contract ABI exported to `./abis/Settler.json`
- [ ] Subgraph built successfully (`graph build`)
- [ ] Subgraph deployed to Alchemy
- [ ] Subgraph is syncing correctly (check dashboard)
- [ ] GraphQL playground tested with sample queries
- [ ] Subgraph API URL copied from Alchemy dashboard

#### Frontend Integration Checklist

- [ ] `@apollo/client` and `graphql` packages installed
- [ ] `NEXT_PUBLIC_SUBGRAPH_URL` configured with Alchemy endpoint
- [ ] `NEXT_PUBLIC_DEMO_MODE` set to `false` in production
- [ ] `fetchOrdersFromSubgraph()` function implemented
- [ ] Test order creation and verify event emission
- [ ] Test order retrieval from subgraph
- [ ] Test all order status transitions (OPEN → TAKEN → FILLED)
- [ ] Monitor subgraph sync status and query performance

## Example Queries

### Get All Active Orders for a User

```graphql
query GetActiveOrders($userAddress: Bytes!) {
  orders(where: { user: $userAddress, status_in: [OPEN, TAKEN] }, orderBy: createdAt, orderDirection: desc) {
    id
    orderId
    status
    type
    amount
    expectedAmount
    openDeadline
    fillDeadline
    maxSlippage
    createdAt
  }
}
```

### Get Order History with Status Filtering

```graphql
query GetOrderHistory($userAddress: Bytes!, $status: OrderStatus!) {
  orders(where: { user: $userAddress, status: $status }, orderBy: updatedAt, orderDirection: desc, first: 100) {
    id
    orderId
    status
    type
    amount
    expectedAmount
    marketMaker
    createdAt
    updatedAt
    filledAt
    cancelledAt
  }
}
```

### Get Recent Market Maker Activity

```graphql
query GetMarketMakerOrders($marketMakerAddress: Bytes!) {
  orders(
    where: { marketMaker: $marketMakerAddress, status_in: [TAKEN, FILLED] }
    orderBy: takenAt
    orderDirection: desc
    first: 50
  ) {
    id
    orderId
    user
    status
    type
    amount
    expectedAmount
    takenAt
    filledAt
  }
}
```

### Get Order Statistics

```graphql
query GetOrderStats {
  # Total open orders
  openOrders: orders(where: { status: OPEN }) {
    id
  }

  # Total filled orders
  filledOrders: orders(where: { status: FILLED }) {
    id
    amount
  }

  # Recent activity
  recentOrders: orders(orderBy: createdAt, orderDirection: desc, first: 10) {
    id
    orderId
    status
    type
    createdAt
  }
}
```

## Benefits of Using Subgraph

1. **Decentralization**: Data is indexed and served from a decentralized network
2. **Performance**: Optimized queries for blockchain data
3. **Real-time**: Automatic updates as new blocks are added
4. **Reliability**: No single point of failure
5. **Scalability**: Handles complex queries efficiently
6. **Cost-effective**: Reduces load on your own infrastructure

## Additional Resources

### Alchemy Subgraphs

- [Alchemy Subgraphs Documentation](https://docs.alchemy.com/docs/subgraphs)
- [Alchemy Dashboard](https://dashboard.alchemy.com/)
- [Alchemy Subgraphs CLI](https://www.npmjs.com/package/@alchemyplatform/subgraph-cli)

### The Graph (Alternative)

- [The Graph Documentation](https://thegraph.com/docs/)
- [Subgraph Studio](https://thegraph.com/studio/)

### GraphQL & Frontend

- [Apollo Client Documentation](https://www.apollographql.com/docs/react/)
- [GraphQL Best Practices](https://graphql.org/learn/best-practices/)

## Support

For questions or issues with the subgraph integration:

### Alchemy Support

- [Alchemy Discord](https://discord.gg/alchemy)
- [Alchemy Support Tickets](https://dashboard.alchemy.com/)
- [Alchemy Documentation](https://docs.alchemy.com/)

### The Graph Support

- [The Graph Discord](https://discord.gg/graphprotocol)

### Project Support

- Project repository issues
- Development team Slack/Discord
