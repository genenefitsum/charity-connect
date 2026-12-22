# 5. Moderation and governance: what the schema supports and what it does not

- Status: Accepted
- Date: 2027-03-16

## Context

FM-19 and FM-20 name several things the Chapter 4 data dictionary does not model. They are
recorded here so the divergences are visible, and implemented where the schema allows.

## Decisions

**FM-19 (moderation).**

- FR-188 lets "any user, including a guest donor" report a target, but `moderation_reports.reporter_id`
  is a required foreign key to `users`. Reporting therefore **requires an account**; the guest
  case is deferred (it would need a nullable reporter or an anonymous actor).
- FR-188 lists an **opportunity** as a reportable target, but `moderation_reports.target_type`
  (Table 4.38) enumerates only organization, need, post and comment. Opportunity targets are
  deferred to those four.
- The reporter-outcome notice (FR-195) reuses the `ORGANIZATION_DECISION` notification kind, as
  the enum has no moderation-specific kind; the payload carries the outcome.

**FM-20 (governance).**

- FR-197 requires **two administrative roles** (reviewer, senior administrator), but `users.role`
  (Table 4.8) has a single `administrator` value. The distinction is **deferred**; every
  administrator is equal for now. Adding it is a `users.role` change or a separate admin-role
  column, to be designed with the advisor.
- FR-199 reference data covers categories, regions, cities and units. Only **categories** have a
  table (`categories`); regions, cities and units are free-text columns on other tables with no
  reference table. Category maintenance is implemented; the other three are deferred.
- FR-203 (platform **announcement**) has no table and is deferred.
- FR-201 (export) is a client concern over the dashboard figures and is deferred.

## Consequences

- FM-20 ships the governance functions the schema supports: category reference-data maintenance
  (FR-199, categories), a platform dashboard of indicators (FR-200), and a read-only view of the
  append-only audit log (FR-202, which also satisfies "may read but not alter"). FR-198 search is
  provided for organizations (the verification queue) and extended as later phases add the other
  entities.
- Four governance/moderation requirements are partially deferred, recorded here rather than
  silently dropped, to be raised with the advisor.
