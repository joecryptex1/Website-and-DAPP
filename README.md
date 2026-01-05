# Crypto40 Monorepo

## Prerequisites

- Node.js 20.18.2+
- pnpm 9.9.0+ (recommended) or npm
- Git

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Development

**🚨 Important:** Always use the root-level command for development to ensure shared packages are built first.

```bash
# ✅ Recommended: Run from root (builds UI package first)
pnpm dev:crypto40

# ❌ Don't run from app directory directly (missing UI build)
cd apps/crypto40-app && pnpm dev
```

The app will be available at `http://localhost:3000`

### 3. Build for Production

```bash
# Build all packages
pnpm build

# Or build & run crypto40-app specifically
pnpm --filter crypto40-app build
pnpm --filter crypto40-app start
```

## Direct Commands (from root)

```bash
# Development
pnpm dev:crypto40              # Build UI + start crypto40-app

# Building
pnpm build                     # Build all packages
pnpm --filter @cryptex/ui build    # Build UI package only
pnpm --filter crypto40-app build   # Build app only

# Linting
pnpm run lint:ts               # Lint all TypeScript
pnpm run lint:ts:fix           # Lint + auto-fix
pnpm run lint:sol              # Lint Solidity contracts

# Formatting
pnpm run prettier             # Check formatting
pnpm run prettier:fix         # Fix formatting
```

## Project Structure

```
monorepo-v3/
├── apps/
│   └── crypto40-app/          # Next.js web application
│       ├── src/
│       │   ├── components/    # App-specific components
│       │   ├── hooks/         # Custom React hooks
│       │   ├── contexts/      # React contexts
│       │   └── utils/         # Utility functions
│       └── package.json       # App dependencies only
├── packages/
│   ├── contracts/             # Smart contracts (Foundry)
│   └── ui/                    # Shared UI components
│       ├── src/components/    # Reusable components (Button, Card, Modal)
│       ├── dist/             # Built files (gitignored)
│       └── package.json      # UI package config
├── eslint.config.js          # Centralized ESLint config
├── pnpm-workspace.yaml       # Workspace configuration
└── package.json              # Root dependencies & scripts
```

### Workspace Dependencies

The crypto40-app imports from the UI package:

```typescript
import { Button, Card, Modal } from "@cryptex/ui";
```

This requires the UI package to be built before the app can run.

## Local Blockchain

Start a local Anvil blockchain for development:

```bash
anvil --gas-price 0 --block-base-fee-per-gas 0
```

This starts a local Ethereum node with no gas fees for easier testing.

## Smart Contracts

# From the root directory:

pnpm run build:contracts # Compile contracts
pnpm run test:contracts # Run contract tests

# From packages/contracts directory:

forge build # Compile contracts
forge test # Run tests
forge script # Run deployment scripts
