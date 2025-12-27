# Crypto40 Subgraph

This package contains the subgraph for indexing Crypto40 Settler contract events.

## Project Structure

```
packages/subgraph/
├── schema.graphql      # GraphQL schema (Order, ProtocolStats entities)
├── subgraph.yaml       # Subgraph manifest configuration
├── src/
│   └── mapping.ts      # Event handlers for Settler contract
├── abis/
│   └── Settler.json    # Contract ABI
├── docker-compose.yml  # Local Graph Node setup
└── GOLDSKY.md          # Goldsky deployment guide
```

## Deployment Options

| Provider    | Best For                                 | Setup Time |
| ----------- | ---------------------------------------- | ---------- |
| **Goldsky** | Production, fastest setup                | 2 minutes  |
| **Alchemy** | Production with existing Alchemy account | 5 minutes  |
| **Local**   | Development and testing                  | 10 minutes |

---

## Option 1: Deploy to Goldsky (Recommended)

Goldsky is the fastest way to deploy a production subgraph.

### Quick Deploy

```bash
# Install Goldsky CLI
npm install -g @goldsky/cli

# Login (one-time)
goldsky login

# Configure contract address in subgraph.yaml, then:
npm install
npm run codegen
npm run build
npm run deploy:goldsky:testnet  # For testnet
# or
npm run deploy:goldsky          # For mainnet
```

See [GOLDSKY.md](./GOLDSKY.md) for detailed instructions.

---

## Option 2: Deploy Locally (Development)

### 1. Start Docker Services

```bash
npm run docker:up
```

Wait ~30 seconds, then check logs:

```bash
npm run docker:logs
```

### 2. Prerequisites

- **Anvil running** on port 8545:
  ```bash
  anvil --chain-id 1337 --block-time 2
  ```
- **Contracts deployed** to Anvil
- **Graph CLI installed**:
  ```bash
  npm install -g @graphprotocol/graph-cli
  ```

### 3. Configure & Deploy

```bash
# Update subgraph.yaml with your Settler contract address
npm install
npm run codegen
npm run build
npm run create:local
npm run deploy:local
```

### 4. Test GraphQL Playground

Visit: http://localhost:8000/subgraphs/name/crypto40-settler/graphql

---

## Frontend Configuration

Update your frontend `.env.local`:

**For Goldsky:**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=https://api.goldsky.com/api/public/<PROJECT_ID>/subgraphs/crypto40-settler/1.0.0/gn
```

**For Local Development:**

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/crypto40-settler
```

---

## Available Commands

| Command                          | Description                           |
| -------------------------------- | ------------------------------------- |
| `npm run codegen`                | Generate TypeScript types from schema |
| `npm run build`                  | Build the subgraph                    |
| `npm run deploy:goldsky`         | Deploy to Goldsky (production)        |
| `npm run deploy:goldsky:testnet` | Deploy to Goldsky (testnet)           |
| `npm run deploy:local`           | Deploy to local Graph Node            |
| `npm run docker:up`              | Start local Docker services           |
| `npm run docker:down`            | Stop Docker services                  |
| `npm run docker:logs`            | View Docker logs                      |
| `npm run docker:clean`           | Clean restart Docker                  |
| `npm run test:connection`        | Verify Docker setup is working        |

---

## Ports Reference

| Service    | Port | Purpose              |
| ---------- | ---- | -------------------- |
| Graph Node | 8000 | GraphQL HTTP queries |
| Graph Node | 8001 | GraphQL WebSocket    |
| Graph Node | 8020 | JSON-RPC admin       |
| Graph Node | 8030 | Indexing status      |
| Graph Node | 8040 | Prometheus metrics   |
| IPFS       | 5001 | IPFS API             |
| PostgreSQL | 5432 | Database             |

---

## Example Query

```graphql
query {
  orders(first: 10, orderBy: createdAt, orderDirection: desc) {
    id
    orderId
    user
    status
    deposit
    minReceived
    inputToken
    createdAt
  }
  protocolStats(id: "1") {
    totalOrders
    openOrders
    filledOrders
    cancelledOrders
  }
}
```

---

## Troubleshooting

### Graph Node can't connect to Anvil

- Ensure Anvil is running on port 8545
- Check `host.docker.internal` works (Mac/Windows)
- On Linux, use your machine's IP address instead

### No events being indexed

- Verify contract address in `subgraph.yaml` matches deployed address
- Check `startBlock` is 0 or before your first transaction
- Ensure events are being emitted (check Anvil logs)
