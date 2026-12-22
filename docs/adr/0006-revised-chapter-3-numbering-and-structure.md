# 6. The revised Chapter 3 renumbers the requirements and restructures the modules

- Status: Accepted
- Date: 2027-03-22

## Context

Work to the end of P3 was built against the requirement numbering and module list in
`docs/IMPLEMENTATION_PLAN.md`, which drew on an earlier Chapter 3. A revised Chapter 3
(`Charity_Connect_Chapter_3_Revised.docx`) is now the source of truth, and the plan's own rule
holds: where the plan and the specification disagree, the specification wins (plan §Intro). The
revised chapter differs from the plan in two structural ways, not only in wording.

**The FR numbers are shifted.** The revised chapter runs FR-001 to about FR-197 with no gaps at
the module boundaries the plan assumed. Discovery, which the plan and the P4 branch name call
FR-037 to FR-043, is **FR-034 to FR-040** in the revised chapter; following is **FR-041 to
FR-045**, not FR-044 to FR-055. The numbering is different throughout, so a commit message or a
test naming an old FR id no longer points at the requirement it claims.

**The module list is different.** The revised chapter has **21 modules**, the codebase has 22.
The differences that touch later work:

| Revised Chapter 3                                                   | Codebase module folder(s)                      |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| FM-03 Organization Profile, Branches **and Settlement Arrangement** | `organization-profile` + separate `settlement` |
| FM-07 **Campaign Management and Monitoring** (new)                  | no folder                                      |
| FM-10 **Donations Received in Person** (new)                        | no folder                                      |
| FM-17 **Impact Reporting and Community Feed** (merged)              | separate `impact-reporting` + `community-feed` |
| (no standalone language/calendar module)                            | `locale` (was plan FM-21)                      |

The revised chapter also folds the personalised **ordering** rules into the interface
(non-functional) requirements, and places the personalised **feed** itself in FM-04 Discovery
(FR-040), leaving FM-05 with only the declaring of an interest and its consequences.

## Decisions

1. **The revised Chapter 3 is authoritative for all new work.** New commits, tests and code
   comments cite revised FR ids. The requirement-to-test matrix is rebuilt from the revised
   numbering before submission.

2. **Prior commits are not rewritten.** P2 and P3 shipped against the old numbering; rewriting
   that history is high-risk for no functional gain. The mapping from old to revised ids is
   recorded with the advisor, and the matrix reconciles them. This divergence is named here
   rather than hidden.

3. **The folder structure is kept as it is for now.** Re-foldering mid-project (merging
   `settlement` into `organization-profile`, `community-feed` into `impact-reporting`) is pure
   risk during P4. The folders stay; each cites the revised module it serves. Merging is a
   documentation-time concern, raised with the advisor, not a P4 code change.

4. **The two new modules are flagged, not built silently.** FM-07 Campaign Management and FM-10
   Donations Received in Person have no schema and no folder. They are future work, to be scoped
   with the advisor; they are not invented here.

## Consequences

- FM-05 following (FR-041 to FR-043) is built to the revised chapter: a registered donor follows
  an **organization** or a **cause category**, lists each, and ceases to follow at any time.
  The revised chapter names **no alert level** and **no following of other donors**; the schema
  (`follows.alert_level`, `FollowSubjectType.DONOR`) retains that capacity from the old design
  but the API does not expose it. The two Desirable items — dismissing a suggestion (FR-044) and
  switching off personalised ordering (FR-045) — ship only if P4 is on time.
- The personalised feed (FR-040) belongs to FM-04 Discovery in the revised chapter but depends on
  the follows FM-05 owns. It is served from the discovery surface, reading followed subject ids
  through the following service, so neither module reaches into the other's table.
- Four structural differences are recorded here rather than resolved unilaterally, to be settled
  with the advisor.
