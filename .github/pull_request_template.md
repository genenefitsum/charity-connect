<!--
  One module per pull request. Never mix modules. See docs/conventions.md.
  The PR title must state the FR range it implements, e.g.
  "FM-10: confirm monetary donations (FR-104–FR-107)".
-->

## What this implements

- **FR ids:** <!-- e.g. FR-104, FR-105 -->
- **Module:** <!-- e.g. FM-10 -->
- **Chapter 3 requirements table:** <!-- which table these FRs come from -->

## Summary

<!-- A short description of the change. -->

## Tests

- **Tests added:** <!-- list the test cases -->
- **FR ids in test names:** <!-- confirm each test name begins with its FR id, e.g.
  it('FR-104: confirms a pending donation and issues a receipt') -->

## Database

- [ ] This change includes a Prisma migration
- [ ] This change does **not** touch the database

## Screenshots

<!-- Required for any interface change (admin or mobile). -->

## Review checklist

- [ ] The ownership guard is applied where the resource is user-owned
- [ ] A validated DTO is used for every request body / query
- [ ] An audit log entry is written where the design requires one
- [ ] One module only; no unrelated changes
- [ ] Branch and commits follow the conventions (FR id in branch, module in commit scope)
