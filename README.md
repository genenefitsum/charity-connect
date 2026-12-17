# Charity Connect

A bilingual (Amharic / English) Android platform that connects donors with verified charitable
organizations in Ethiopia. Donors give money, goods or volunteer time; the receiving
organization confirms what it actually received. **The platform never holds funds.**

Final-year Computer Science project, Hawassa University.

> This repository is currently **scaffolding**. The 22 functional modules and the full 32-table
> schema described in the specification (Chapters 1–4) are implemented in later phases. Only the
> project skeleton, one `User` model, and a health endpoint exist today.

## Monorepo layout

```
charity-connect/
├── apps/
│   ├── api/        NestJS REST API (apps/api)
│   ├── admin/      Next.js administration panel, static export (apps/admin)
│   └── mobile/     Expo / React Native Android app (apps/mobile)
├── packages/
│   └── shared/     enums, DTO interfaces, constants (no runtime deps, no Prisma)
├── scripts/        cross-platform Node helper scripts
└── docs/           conventions and architecture decision records
```

Managed with **npm workspaces**. No Docker, no other monorepo tooling.

## Requirements

- Node **20 LTS** (see `.nvmrc`)
- MySQL **8**, installed natively and running locally (no Docker)

## Quick start

```
npm ci
npm run build -w packages/shared
npm run setup        # creates .env, runs prisma generate + migrate dev + seed
npm run dev:api      # http://localhost:3000/api/v1
```

Verify it is up:

```
curl http://localhost:3000/api/v1/health
```

## Scripts

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run setup`      | Create `.env`, generate Prisma client, migrate, seed |
| `npm run dev:api`    | Run the API in watch mode                            |
| `npm run dev:admin`  | Run the admin panel                                  |
| `npm run dev:mobile` | Run the Expo dev server (Android)                    |
| `npm run lint`       | Lint every workspace                                 |
| `npm run typecheck`  | Type-check every workspace                           |
| `npm run test`       | Run tests                                            |
| `npm run build`      | Build every workspace                                |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/conventions.md](docs/conventions.md). In short:
one module per branch, FR id in the branch name, Conventional Commits with the module as scope,
pull request with one review, `main` protected.
