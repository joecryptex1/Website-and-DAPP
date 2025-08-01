# Crypto40 Monorepo

## Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- Git

## Quick Start

### 1. Install

```bash
pnpm install
```

### 2. Development

```bash
# Start the web app
cd apps/crypto40-app
pnpm dev
```

The app will be available at `http://localhost:3000`

### 3. Build for Production

```bash
# Build the web app
cd apps/crypto40-app
pnpm build

# Start production server
pnpm start
```

## Direct Commands (from root)

```bash
# Development
pnpm dev:crypto40

# Build all packages
pnpm build

# Build & run crypto40-app specifically
pnpm --filter crypto40-app build
pnpm --filter crypto40-app start
```

## Project Structure

```
monorepo-v3/
├── apps/
│   └── crypto40-app/          # Next.js web application
├── packages/
│   ├── contracts/             # Smart contracts (Foundry)
│   └── ui/                    # Shared UI components
└── package.json               # Root package.json
```

## Smart Contracts

WiP
