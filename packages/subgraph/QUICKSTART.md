# Subgraph Quick Start Guide

## What We've Created

The Docker infrastructure for running a local Graph Node has been set up with the following files:

```
packages/subgraph/
├── docker-compose.yml        # Docker services configuration
├── package.json              # NPM scripts for subgraph operations
├── .gitignore               # Ignores data directories and build artifacts
├── test-connection.sh       # Test script to verify setup
├── README.md                # Detailed documentation
└── QUICKSTART.md           # This file
```

## Docker Services

The `docker-compose.yml` includes:

- **Graph Node** - Indexes blockchain events
- **IPFS** - Stores subgraph files
- **PostgreSQL** - Stores indexed data

## Quick Start

### Step 1: Start Docker Services

```bash
cd packages/subgraph
npm run docker:up
```

This starts all three services in detached mode.

### Step 2: Verify Connection

```bash
npm run test:connection
```

This script checks:

- Docker is running
- All containers are up
- Endpoints are accessible
- Anvil is running (if applicable)

### Step 3: View Logs

```bash
npm run docker:logs
```

Press `Ctrl+C` to exit logs.

### Step 4: Stop Services

```bash
npm run docker:down
```

## Available NPM Scripts

| Command                   | Description                           |
| ------------------------- | ------------------------------------- |
| `npm run docker:up`       | Start Docker services                 |
| `npm run docker:down`     | Stop Docker services                  |
| `npm run docker:logs`     | View logs from all services           |
| `npm run docker:clean`    | Stop services and remove all data     |
| `npm run test:connection` | Test infrastructure setup             |
| `npm run codegen`         | Generate TypeScript types from schema |
| `npm run build`           | Build subgraph                        |
| `npm run create:local`    | Create subgraph on local node         |
| `npm run deploy:local`    | Deploy subgraph to local node         |

## Ports Used

| Service    | Port | Purpose              |
| ---------- | ---- | -------------------- |
| Graph Node | 8000 | GraphQL HTTP queries |
| Graph Node | 8001 | GraphQL WebSocket    |
| Graph Node | 8020 | JSON-RPC admin       |
| Graph Node | 8030 | Indexing status      |
| Graph Node | 8040 | Prometheus metrics   |
| IPFS       | 5001 | IPFS API             |
| PostgreSQL | 5432 | Database             |

## Next Steps

After Docker is running:

1. **Create Schema** - Define your data entities in `schema.graphql`
2. **Create Manifest** - Configure events in `subgraph.yaml`
3. **Create Mappings** - Implement event handlers in `src/mapping.ts`
4. **Export ABI** - Add Settler ABI to `abis/Settler.json`
5. **Deploy Contracts** - Deploy to Anvil and note the Settler address
6. **Build & Deploy** - Run codegen, build, create, and deploy

See the full [Integration Guide](../../apps/crypto40-app/SUBGRAPH_INTEGRATION.md) for detailed instructions.

## Troubleshooting

### Port Already in Use

If you get port conflicts, check what's using the port:

```bash
# Check port 8000 (or any other)
lsof -i :8000
```

Kill the process or change the port in `docker-compose.yml`.

### Graph Node Can't Connect to Anvil

Make sure Anvil is running:

```bash
anvil --chain-id 1337 --block-time 2
```

On Linux, you may need to use your machine's IP instead of `host.docker.internal`.

### Services Won't Start

Check Docker logs:

```bash
docker-compose logs
```

Try a clean restart:

```bash
npm run docker:clean
npm run docker:up
```

## Environment Configuration

Update your frontend `.env.local` when ready to connect:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/crypto40-settler
```

## GraphQL Playground

Once deployed, access the playground at:

**http://localhost:8000/subgraphs/name/crypto40-settler/graphql**

Test query:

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

## Support

For issues or questions, check:

- Full [Integration Guide](../../apps/crypto40-app/SUBGRAPH_INTEGRATION.md)
- [README.md](./README.md)
- [The Graph Documentation](https://thegraph.com/docs/)
