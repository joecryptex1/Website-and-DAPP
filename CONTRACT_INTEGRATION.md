# Contract Integration Commands

## Quick Start

```bash
# Build contracts and extract ABIs
pnpm run build:contracts:full

# Start development server
pnpm run dev:crypto40
```

## Commands

### Contract Development

```bash
# Build contracts
pnpm run build:contracts

# Test contracts
pnpm run test:contracts

# Build + extract ABIs
pnpm run build:contracts:full
```

### Frontend Development

```bash
# Start crypto40 app
pnpm run dev:crypto40

# Extract ABIs only
cd apps/crypto40-app && pnpm extract-abi
```

## Environment Setup

Create `apps/crypto40-app/.env.local`:

```bash
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_CRYPTO40_ADDRESS=0x...
NEXT_PUBLIC_SETTLER_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_NAME=arbitrum-sepolia
NEXT_PUBLIC_CHAIN_ID=421614
```

## Usage

### Contract Hooks

```typescript
import { useCrypto40Contract } from "@/hooks/useContract";

const { balance, transferTokens } = useCrypto40Contract();
```

### ABI Files

Generated in `apps/crypto40-app/src/lib/abis/`:

- `crypto40.ts` - Crypto40 contract ABI
- `settler.ts` - Settler contract ABI
- `index.ts` - Export index
