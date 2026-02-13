---
name: scaffold-eth-2-builder
description: Build and ship Scaffold-ETH-2 dapps end-to-end with Hardhat contracts, Next.js frontend, deploy scripts, tests, and Base-ready network config. Use when tasks involve create-eth, scaffold-eth-2 architecture, contract/frontend integration, deployment, contract debugging, or using Scaffold-ETH docs.
---

# Scaffold-ETH-2 Builder

Use this workflow for dapp implementation in this repo.

## Core Workflow

1. Bootstrap or verify workspace:
   - `npx create-eth@latest <app-name>`
   - `yarn install`
2. Implement contract in `packages/hardhat/contracts`.
3. Add/update deploy script in `packages/hardhat/deploy`.
4. Add tests in `packages/hardhat/test`.
5. Generate ABIs and deployment files:
   - `yarn deploy --network hardhat`
6. Build UI in `packages/nextjs/app` and consume contract via scaffold hooks.
7. Validate with:
   - `yarn hardhat:test`
   - `yarn next:check-types`

## Required Guardrails

- Use OpenZeppelin primitives for security.
- Validate all user input onchain and in UI.
- Prefer explicit failure messages and custom errors.
- Never assume token decimals; read from token contract.
- For non-refundable staking mechanics, show irreversible burn notices in UI.

## References

- Scaffold-ETH docs (full export): `references/scaffoldeth-llms-full.txt`
