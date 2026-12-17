# 1. Record architecture decisions

- Status: Accepted
- Date: 2027-01-04

## Context

Charity Connect is a final-year project built by six developers over sixteen weeks against a
fixed specification (Chapters 1–4: SRS and system design). Decisions made early — the monorepo
layout, the toolchain, the deployment target — shape the whole build and must be traceable at
submission time. We need a lightweight, durable record of _why_ the architecture is the way it
is, not just _what_ it is.

## Decision

We will keep Architecture Decision Records (ADRs) in `docs/adr/`, one Markdown file per
decision, numbered sequentially (`0001-...`, `0002-...`). Each ADR states its context, the
decision, and the consequences. ADRs are append-only: a decision that is later reversed is
recorded as a new ADR that supersedes the old one, rather than by editing history.

## Consequences

- Reviewers and examiners can read the sequence of decisions in order.
- Significant choices (why npm workspaces and not a task runner, why static export for the
  admin panel, why no Docker) get a durable home instead of living only in chat or commit
  messages.
- Writing an ADR is a small tax on each significant decision; trivial choices do not need one.

## Notes on the initial constraints (for traceability)

The following were fixed before the first line of code and are recorded here so later ADRs can
reference them:

- **No Docker / no containers.** Several developer machines are memory-constrained Windows
  laptops; MySQL is installed natively on each.
- **npm workspaces** as the only monorepo tool (no pnpm/yarn/Turborepo/Nx/Lerna).
- **Node 20 LTS**, pinned via `.nvmrc` and `engines`.
- **TypeScript strict mode** in every workspace.
- **Prisma migrations only** (never `prisma db push`).
- **Production is shared cPanel hosting**: Node app manager + Apache reverse proxy + MySQL over
  a local socket. The admin panel is a static export served from the Apache document root.
