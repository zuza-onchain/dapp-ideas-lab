#!/usr/bin/env bash
set -euo pipefail

# Deploy ZUZAIdeaStaking to Base mainnet with the canonical ZUZA token address.
#
# Prereqs:
# - Have a deployer configured via DEPLOYER_PRIVATE_KEY_ENCRYPTED (recommended) or __RUNTIME_DEPLOYER_PRIVATE_KEY.
# - Optional: set ALCHEMY_API_KEY / ETHERSCAN_V2_API_KEY if you use those flows.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export ZUZA_TOKEN_ADDRESS="0xD378098b7fBC5db89f450fCC8363385022623B07"

echo "Deploying to Base mainnet..."
echo "ZUZA_TOKEN_ADDRESS=$ZUZA_TOKEN_ADDRESS"

corepack yarn deploy --network base

