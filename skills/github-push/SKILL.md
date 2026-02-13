---
name: github-push
description: Push a local git repo to a GitHub repository using a Personal Access Token stored in environment variables or a local .env file. Use when asked to upload/push this repo to GitHub, set up origin, or automate pushing HEAD to a remote branch.
---

# GitHub Push Skill

## Goal

Push the current repo to `zuza-onchain/dapp-ideas` reliably without committing secrets.

## Non-negotiables

- Never write tokens to tracked files.
- Never embed a token in the remote URL (avoid `https://TOKEN@github.com/...`).
- Prefer `git -c http.extraheader=... push ...`.

## Required Inputs (from user/environment)

- `GITHUB_TOKEN` (preferred) or `GITHUB_API_KEY`: GitHub PAT with permission to push to `zuza-onchain/dapp-ideas`.

## Repo Conventions

- Use `scripts/push-to-github.sh` as the canonical push implementation.
- Default target:
  - repo: `https://github.com/zuza-onchain/dapp-ideas.git`
  - branch: `main`

## Procedure

1. Ensure you are in the repo root:

```bash
cd /Users/akshaysp/Zeru/Zuza/dapp-ideas/zuza-stake-ideas
```

2. Ensure a token exists in the environment (preferred) OR in a local `.env` (gitignored).

Environment approach:

```bash
export GITHUB_TOKEN="..."
```

3. Dry-run first (must not mutate):

```bash
GITHUB_TOKEN="$GITHUB_TOKEN" bash scripts/push-to-github.sh --dry-run
```

4. Push:

```bash
corepack yarn push:github
```

## Notes / Troubleshooting

- If `GITHUB_TOKEN` is missing, the script will exit with an explicit error.
- If the remote repo is empty, pushing `HEAD:main` creates `main`.
- If you want to push without staging/committing, use:

```bash
GITHUB_TOKEN="$GITHUB_TOKEN" bash scripts/push-to-github.sh --skip-commit
```
