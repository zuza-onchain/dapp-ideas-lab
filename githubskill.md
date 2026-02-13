# GitHub Push Skill (Agent-Ready)

This doc teaches an agent how to build this repo and push code to GitHub safely and repeatably.

## Target Repo

- Remote: `https://github.com/zuza-onchain/dapp-ideas.git`
- Branch: `main`

## Rules

- Never commit secrets.
- Never embed a token in a URL.
- Use the repo’s helper script so `.env` parsing is safe.

## Required Secret

- `GITHUB_TOKEN` (preferred) or `GITHUB_API_KEY`

Recommended: classic PAT with `repo` scope.

## Where The Script Lives

- Push script: `scripts/push-to-github.sh`
- Yarn wrapper: `package.json` script `push:github`

## Setup (Local)

1. Ensure `.env` exists and is not committed.

- `.env` is gitignored by `/.gitignore`.
- Use `/.env.example` as a template.

2. Put your token in `.env`:

```bash
GITHUB_TOKEN=...      # unquoted is ok
# or
GITHUB_TOKEN="..."    # quoted is also ok
```

Avoid unquoted shell special characters in `.env` values (example):

## Build (This Repo)

From repo root:

```bash
corepack yarn install
corepack yarn next:check-types
corepack yarn next:build
```

If you need an IPFS-static build:

```bash
corepack yarn build:ipfs
```

## Push Workflow

1. Dry run (no changes, no push):

```bash
bash scripts/push-to-github.sh --dry-run
```

2. Push (default behavior):

```bash
corepack yarn push:github
```

Behavior:

- If there are uncommitted changes, the script stages everything and creates a commit with `--no-verify`.
- It then pushes `HEAD` to `main`.

3. Push without creating a commit:

```bash
bash scripts/push-to-github.sh --skip-commit
```

## Troubleshooting

### 403 on git push, but API checks work

Symptom:

- `curl https://api.github.com/repos/zuza-onchain/dapp-ideas` returns `200`
- `git push` returns `403`

Cause:

- Token can read repo metadata but is not authorized for Git write operations.

Fix:

- Use a classic PAT with `repo` scope, or
- Use a fine-grained PAT with repo access to `zuza-onchain/dapp-ideas` and `Contents: read/write`.

### .env parsing errors

If a previous workflow used `source .env`, values like `<title` would break.

This repo’s push script does NOT source `.env`; it only reads `GITHUB_TOKEN` and `GITHUB_API_KEY` safely.

## Security Notes

- If a token is ever pasted into chat or committed, rotate it immediately.
- Keep `.env` local only.
