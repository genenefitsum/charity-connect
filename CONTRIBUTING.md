# Contributing to Charity Connect

Welcome. This repository is built by six developers over sixteen weeks against a fixed
specification. The rules below keep the work traceable to the specification and keep the
monorepo buildable on every developer's machine (including memory-constrained Windows laptops).

## Prerequisites

- **Node 20 LTS.** The version is pinned in `.nvmrc` and `engines`. Use `nvm use` (macOS/Linux)
  or install Node 20 from nodejs.org (Windows).
- **MySQL 8**, installed natively and running locally. **No Docker** — do not add it.
- npm 10+ (ships with Node 20).

## First-time setup

```
npm ci
npm run build -w packages/shared
npm run setup
```

`npm run setup` copies `.env.example` to `.env` (if absent), generates the Prisma client,
applies migrations, and seeds the administrator account. Edit `.env` with real values first if
the defaults do not match your local MySQL.

## Day-to-day

```
npm run dev:api      # NestJS API on http://localhost:3000/api/v1
npm run dev:admin    # Next.js admin panel on http://localhost:3001
npm run dev:mobile   # Expo (Android) dev server
```

Quality gates (run before pushing; CI runs the same):

```
npm run lint
npm run typecheck
npm run test
```

## Workflow

1. Branch from `main`. Branch names carry the FR id: `feat/FR-104-confirm-donation`.
   **One module per branch.**
2. Commit with Conventional Commits, module as scope, FR id in the subject:
   `feat(FM-10): confirm a monetary donation (FR-104)`. The `commit-msg` hook enforces this.
3. Name tests after their requirement: `it('FR-104: ...')`.
4. Open a pull request whose title states the FR range. Fill in the template completely.
5. One review is required. `main` is protected; it only changes via pull request.

See [docs/conventions.md](docs/conventions.md) for the full rules and
[docs/adr/](docs/adr/) for architecture decisions.

## Database changes

Prisma **migrations only**. Never run `prisma db push`. Create a migration with
`npm run prisma:migrate -w apps/api` and commit the generated folder under
`apps/api/prisma/migrations/`.

## What not to add

Docker or any container tooling; pnpm, yarn, Turborepo, Nx or Lerna; a second Prisma model
before the schema prompt; iOS configuration for the mobile app; a committed `.env`.
