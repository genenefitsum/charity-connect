# 3. Representing the verification state chart within the four-value enum

- Status: Accepted
- Date: 2027-03-01

## Context

Chapter 4 describes the verification standing of an organization in two places that do not
agree on the number of states.

- The state chart (§4.1.3.1, Figure 4.2) names **six**: Pending, Awaiting documents, Rejected,
  Verified, Suspended and Revalidation due.
- The data dictionary (Table 4.10, `organizations.verification_state`) names **four**: pending,
  verified, suspended, rejected.

The P1 migration built the four-value enum from the data dictionary. The implementation plan
requires a divergence inside the specification to be surfaced, not resolved silently, so it is
recorded here.

## Decision

The four-value enum remains authoritative for storage and for invariant I-1 (only `VERIFIED`
may publish or receive a donation — neither extra chart state is `VERIFIED`, so the gate is
untouched). The two workflow-only states of the chart are represented without new enum values:

- **Awaiting documents** — the organization stays `PENDING`. "Returned for documents" is
  recorded by setting the relevant `verification_documents.review_state` to `REJECTED` with a
  `review_note`, and the applicant resubmits. The admin queue tells a new application from a
  returned one by whether any of its documents carries a review note. A resubmission returns the
  dossier to "new" without any enum change — exactly the chart's "resubmission returns it to
  Pending".
- **Revalidation due** — the organization stays `VERIFIED` until `verified_until` lapses. The
  chart states the lapse "is handled by the same review path as the original application"; the
  scheduled job therefore moves a lapsed organization back to `PENDING` (re-entering review and
  withdrawing it from discovery) and notifies it. FR-029 is Desirable.

## Consequences

- No change to the Table 4.10 enum; the schema still matches the data dictionary exactly.
- The audit log carries the real transition names (`organization.returned_for_documents`,
  `organization.revalidation_due`) even though the stored enum value is `PENDING`, so the full
  six-state history remains reconstructable from the log.
- This divergence between the chart and the dictionary is to be raised with the advisor.
