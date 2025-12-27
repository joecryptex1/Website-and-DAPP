#!/bin/bash

# Color codes for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "==========================================="
echo "Testing Crypto40 Subgraph Infrastructure"
echo "==========================================="
echo ""

# Check if Docker is running
echo -n "1. Checking Docker... "
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}✗ Docker is not running${NC}"
    echo "   Please start Docker and try again"
    exit 1
fi
echo -e "${GREEN}✓${NC}"

# Check if docker-compose is available
echo -n "2. Checking docker-compose... "
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}✗ docker-compose not found${NC}"
    echo "   Please install docker-compose"
    exit 1
fi
echo -e "${GREEN}✓${NC}"

# Check if containers are running
echo -n "3. Checking Graph Node containers... "
GRAPH_NODE_RUNNING=$(docker-compose ps -q graph-node 2>/dev/null)
if [ -z "$GRAPH_NODE_RUNNING" ]; then
    echo -e "${YELLOW}⚠ Not running${NC}"
    echo "   Run 'npm run docker:up' to start services"
else
    echo -e "${GREEN}✓${NC}"
fi

echo -n "4. Checking IPFS... "
IPFS_RUNNING=$(docker-compose ps -q ipfs 2>/dev/null)
if [ -z "$IPFS_RUNNING" ]; then
    echo -e "${YELLOW}⚠ Not running${NC}"
else
    echo -e "${GREEN}✓${NC}"
fi

echo -n "5. Checking PostgreSQL... "
POSTGRES_RUNNING=$(docker-compose ps -q postgres 2>/dev/null)
if [ -z "$POSTGRES_RUNNING" ]; then
    echo -e "${YELLOW}⚠ Not running${NC}"
else
    echo -e "${GREEN}✓${NC}"
fi

# Check if Anvil is running
echo -n "6. Checking Anvil (localhost:8545)... "
if curl -s -X POST -H "Content-Type: application/json" \
    --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
    http://localhost:8545 > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${YELLOW}⚠ Not running${NC}"
    echo "   Start Anvil with: anvil --chain-id 1337 --block-time 2"
fi

# Check Graph Node endpoints
if [ -n "$GRAPH_NODE_RUNNING" ]; then
    echo ""
    echo "Testing Graph Node endpoints:"
    
    echo -n "   - GraphQL HTTP (8000)... "
    if curl -s http://localhost:8000 > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC}"
    else
        echo -e "${RED}✗${NC}"
    fi
    
    echo -n "   - JSON-RPC Admin (8020)... "
    if curl -s http://localhost:8020 > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC}"
    else
        echo -e "${RED}✗${NC}"
    fi
    
    echo -n "   - IPFS (5001)... "
    if curl -s http://localhost:5001/api/v0/version > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC}"
    else
        echo -e "${RED}✗${NC}"
    fi
fi

echo ""
echo "==========================================="
echo "Summary"
echo "==========================================="

if [ -n "$GRAPH_NODE_RUNNING" ] && [ -n "$IPFS_RUNNING" ] && [ -n "$POSTGRES_RUNNING" ]; then
    echo -e "${GREEN}✓ Docker services are running${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Deploy contracts to Anvil (if not already done)"
    echo "2. Create schema.graphql and subgraph.yaml"
    echo "3. Run: npm run codegen && npm run build"
    echo "4. Run: npm run create:local"
    echo "5. Run: npm run deploy:local"
    echo ""
    echo "GraphQL Playground will be available at:"
    echo "http://localhost:8000/subgraphs/name/crypto40-settler/graphql"
else
    echo -e "${YELLOW}⚠ Some services need to be started${NC}"
    echo ""
    echo "To start all services:"
    echo "  npm run docker:up"
    echo ""
    echo "To view logs:"
    echo "  npm run docker:logs"
fi

echo ""

