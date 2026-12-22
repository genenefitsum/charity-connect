# 4. Branch sub-accounts are not supported by the data dictionary

- Status: Accepted
- Date: 2027-03-10

## Context

FM-03 (FR-032 to FR-035, all Essential) requires branch sub-accounts: an organization may create
branches beneath a single main account, grant each the right to publish needs, publish
opportunities and confirm donations "in respect of that branch alone", derive a branch's
verification standing from its parent, and deactivate a branch.

The Chapter 4 data dictionary models no branch entity. There is no branches table, no
`parent_id` on `organizations`, and no `branch_id` on `needs`, `volunteer_opportunities` or
`donations`. "In respect of that branch alone" requires every publishable and confirmable record
to carry a branch reference, which the schema does not provide. Implementing branches faithfully
is therefore not a small addition but a change that ripples across at least four tables and the
ownership checks that read them.

## Decision

FR-032 to FR-035 are **deferred**. They are not implemented against an improvised schema, and no
branch columns are invented mid-stream. FM-03 ships the parts the dictionary supports:

- FR-030 — the public profile, for the columned fields (`trade_name`, `about`, `logo_path`;
  the fields without a column — mission, year established, website, social, cover, gallery — are
  likewise deferred, consistent with ADR 0003's note on FR-014/FR-030).
- FR-031 — the settlement account, implemented in FM-22 (`settlement_profiles` / `settlement_channels`).
- FR-036 — profile changes recorded in the audit log.

## Consequences

- An organization that operates from several locations is verified once and publishes under the
  one account; it cannot yet scope a need or a confirmation to a branch. For the Hawassa pilot,
  the two partner organizations each operate from a single location, so the gap does not block
  the acceptance test.
- Adding branches later is a dedicated schema effort (a `branches` table plus nullable
  `branch_id` on `needs`, `volunteer_opportunities` and `donations`, and a branch dimension in
  the ownership guard), to be designed with the advisor rather than retrofitted here.
- This divergence from four Essential requirements is recorded so it is visible at submission,
  not discovered.
