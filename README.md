# Zuza Labs: Stake-to-Rank Dapp Ideas

Zuza Labs is a simple onchain queue for dapp ideas where **stake determines priority**.

- Submitters **burn** a required amount of `$ZUZA` to post an idea.
- Anyone can **burn more** `$ZUZA` to support an idea.
- Ideas are **ranked by total burned stake** (highest first) in the UI.
- An admin wallet can mark ideas as **Completed** by attaching a GitHub URL and a live domain.

This repo is a Yarn workspace based on Scaffold-ETH 2:

- Smart contracts + deploy/test tooling: `packages/hardhat`
- Next.js app (UI): `packages/nextjs`

## How It Works (Contract)

Contract name: `ZUZAIdeaStaking` in `packages/hardhat/contracts/YourContract.sol`.

Core behavior:

- **Burn mechanism:** uses `ERC20.transferFrom(sender, 0x...dEaD, amount)`. The contract does not custody funds.
- **Submission fee:** `requiredStakeForNextProposal()` starts at `baseProposalStake`, increases by `proposalStakeStep` per proposal, and decreases by `proposalStakeStep` per completed proposal (clamped to the base).
- **Support stake:** `stakeOnProposal(proposalId, amount)` burns any positive amount and increases `totalStake`. Each wallet counts once toward `backerCount`.
- **Completion:** `submitProjectLinks(...)` can only be called by a hardcoded `ADMIN_WALLET` and moves an idea to completed with links.

Important constants (hardcoded):

- Burn address: `0x000000000000000000000000000000000000dEaD`
- Admin wallet: `0x84B95b11b36c52Dd5A14827A55e8c1D94A377F66`

## Requirements

- Node `>= 20.18.3`
- `corepack` enabled (recommended) for Yarn 3

## Local Development

Install deps:

```bash
corepack yarn install
```

Terminal 1: start a local chain:

```bash
corepack yarn chain
```

Terminal 2: deploy contracts:

```bash
corepack yarn deploy
```

Notes:

- Local deployments automatically deploy `MockZuzaToken` and mint test `$ZUZA` to local accounts (see `packages/hardhat/deploy/00_deploy_your_contract.ts`).
- Deploying also regenerates the frontend contract metadata at `packages/nextjs/contracts/deployedContracts.ts`.

Terminal 3: start the UI:

```bash
corepack yarn start
```

Open `http://localhost:3000`.

## Tests

```bash
corepack yarn test
```

## UI Notes

The main UI lives in `packages/nextjs/app/page.tsx`.

- It reads proposals via `getAllProposals()` and sorts by `totalStake` (descending) to render the ranking.
- Submitting/supporting an idea is a 2-step flow: `approve()` then call the staking function (the contract burns via `transferFrom`).
- Admin-only completion is gated in the UI by comparing the connected wallet to the hardcoded admin address.

## Configuration

Optional frontend env vars (local: `packages/nextjs/.env.local`, hosting: provider env settings):

- `NEXT_PUBLIC_ALCHEMY_API_KEY` (RPC provider for supported networks)
- `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` (WalletConnect)
- `NEXT_PUBLIC_PRODUCTION=true` (production mode: hide debug routes/UI, default to Base)
- `NEXT_PUBLIC_BASE_STAKING_CONTRACT_ADDRESS=0x...` (Base mainnet `ZUZAIdeaStaking` address for the frontend)
- `NEXT_PUBLIC_BASE_ZUZA_TOKEN_ADDRESS=0x...` (optional fallback token address for Base; contract value is preferred)

Static IPFS build toggles:

- `NEXT_PUBLIC_IPFS_BUILD=true` (used by `yarn build:ipfs`)

## Base Mainnet Deploy

The Next.js app targets `hardhat` and `base` by default (see `packages/nextjs/scaffold.config.ts`).

To deploy `ZUZAIdeaStaking` to Base mainnet:

1. Provide a deployer key via one of:
   - `__RUNTIME_DEPLOYER_PRIVATE_KEY=0x...` (plaintext), or
   - `DEPLOYER_PRIVATE_KEY_ENCRYPTED=...` (generated/imported via the Hardhat account scripts)
2. Provide the ZUZA token address (defaults to Base mainnet ZUZA):
   - `ZUZA_TOKEN_ADDRESS=0xD378098b7fBC5db89f450fCC8363385022623B07`

Then run:

```bash
corepack yarn deploy --network base
```

Build only (no upload):

```bash
corepack yarn build:ipfs
```

## Repo Push Helper (GitHub)

If you’re using the included helper script to push this repo to `zuza-onchain/dapp-ideas`, set `GITHUB_TOKEN` in `.env` (see `.env.example`) and run:

```bash
corepack yarn push:github
```

Dry run:

```bash
bash scripts/push-to-github.sh --dry-run
```

## Safety Notes

- Submitting/supporting an idea **burns** tokens. There is no unstake/withdraw flow.
- The admin wallet is hardcoded and can mark ideas completed by attaching links.
- Treat this as experimental: review `packages/hardhat/contracts/YourContract.sol` before using with real funds.

### Common errors

- `Permission denied ... 403` during `git push`:
  - Token can read the repo but lacks Git write permissions (common with mis-scoped fine-grained PATs).
  - Fix by using a classic PAT with `repo` scope or a fine-grained PAT with `Contents: read/write`.
- `.env: line N: ... No such file or directory`:
  - Your `.env` contains shell-special characters like `<` without quotes.


## Documentation

Visit our [docs](https://docs.scaffoldeth.io) to learn how to start building with Scaffold-ETH 2.

To know more about its features, check out our [website](https://scaffoldeth.io).

## Contributing to Scaffold-ETH 2

We welcome contributions to Scaffold-ETH 2!

Please see [CONTRIBUTING.MD](https://github.com/scaffold-eth/scaffold-eth-2/blob/main/CONTRIBUTING.md) for more information and guidelines for contributing to Scaffold-ETH 2.
