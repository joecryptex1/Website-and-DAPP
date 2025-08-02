#!/bin/bash

# Setup script for Solidity development environment
echo "Setting up Solidity development environment..."

# Check if solc-select is installed
if ! command -v solc-select &> /dev/null; then
    echo "Installing solc-select..."
    pip3 install solc-select
    export PATH="/Users/benjamin/Library/Python/3.9/bin:$PATH"
fi

# Install Solidity 0.8.29 if not already installed
if ! solc-select versions | grep -q "0.8.29"; then
    echo "Installing Solidity 0.8.29..."
    solc-select install 0.8.29
fi

# Set Solidity 0.8.29 as active version
echo "Setting Solidity 0.8.29 as active version..."
solc-select use 0.8.29

# Install dependencies
echo "Installing Foundry dependencies..."
forge install

# Build contracts
echo "Building contracts..."
forge build

echo "Setup complete! You can now use:"
echo "  - forge build    # to compile contracts"
echo "  - forge test     # to run tests"
echo "  - forge script   # to run deployment scripts" 