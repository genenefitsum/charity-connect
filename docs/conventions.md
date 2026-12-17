# Conventions

These conventions exist so that, at submission time, every line of implementation can be traced
back to a numbered requirement in the specification (Chapters 1–4).

## Requirement ids

- **FR-xxx** — a functional requirement from Chapter 3.
- **FM-xx** — a functional module (one of the 22) from the design chapter.

Every branch, commit, pull request and test carries the id it relates to.

## Branch names

The branch name carries the requirement it implements:

```
feat/FR-104-confirm-donation
fix/FR-073-callback-signature
chore/scaffold-project
docs/update-conventions
```

Format: `<type>/<FR-id>-<short-slug>` (or `<type>/<short-slug>` for chores/docs with no single
FR). Types follow Conventional Commits: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`,
`build`, `ci`.

## Commits

Conventional Commits, with the **module** as the scope and the FR id in the subject:

```
feat(FM-10): confirm a monetary donation (FR-104)
fix(FM-07): verify callback signature before settling (FR-073)
```

Enforced by the `commit-msg` hook (commitlint with `@commitlint/config-conventional`).

## Pull requests

- The **title states the FR range** the PR implements, e.g.
  `FM-10: confirm monetary donations (FR-104–FR-107)`.
- **One module per branch and per pull request.** Never mix modules.
- Every change arrives by pull request with **one review**. `main` is protected.
- The pull request template (`.github/pull_request_template.md`) must be filled in: FR ids, the
  Chapter 3 table, the tests added and the FR ids in their names, whether a migration is
  included, screenshots for interface changes, and the review checklist (ownership guard,
  validated DTO, audit log entry).

## Tests

Test names begin with the requirement id they verify:

```ts
it('FR-104: confirms a pending donation and issues a receipt', () => {
  /* ... */
});
```

## Database

- **Prisma migrations only.** Never run `prisma db push`. Every schema change ships as a
  committed migration under `apps/api/prisma/migrations/`.
- Columns are snake_case in the database (`@map`), camelCase in the client.

## Code layout

- Shared vocabulary (enums, DTO interfaces, constants) lives in `packages/shared`. It has **no
  runtime dependencies and never imports Prisma** — the database shape must not leak to clients.
- The API is NestJS (`apps/api`), the admin panel is a Next.js static export (`apps/admin`), the
  mobile app is Expo / React Native, Android only (`apps/mobile`).
