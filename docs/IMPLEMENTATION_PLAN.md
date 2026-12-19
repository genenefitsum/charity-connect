# Charity Connect: Implementation Plan

Reference document for implementation. Commit this at `docs/IMPLEMENTATION_PLAN.md`.

**Source of truth is the project documentation** (`Charity_Connect_Final_Project_Documentation.docx`,
Chapters 1 to 4). This plan sequences that specification; it does not replace it. Where this
document and the specification disagree, the specification wins and this document is wrong.
Stop and say so rather than resolving the conflict yourself.

---

## How to use this document

Before starting any phase:

1. Read **§1 Invariants** and **§2 Architecture rules**. Re-read them at the start of every
   phase, not once.
2. Read the phase section in **§5**. It names the modules, the requirement range, the tables,
   the endpoints, the screens and the exit criteria.
3. Open the specification at the Chapter 3 table named for that module (Table 3.1 is FM-01,
   Table 3.2 is FM-02, and so on) and work from the numbered requirements, not from this summary.
4. Work one module per branch. Never mix modules in one pull request.

Within a phase, **every Essential requirement ships. Desirable requirements ship only if the
phase is on time.** The split is marked per module below. Of 223 requirements, 174 are Essential
and 49 are Desirable.

---

## 0. Project facts

|                |                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| System         | Charity Connect: Android platform connecting donors with verified charitable organizations in Ethiopia  |
| Donation forms | Money, goods, volunteer time. All three confirmed by the receiving organization.                        |
| Requirements   | 223 functional (FR-001 to FR-223) across 22 modules (FM-01 to FM-22); about 40 non-functional           |
| Use cases      | UC-01 to UC-12 (Chapter 3, Tables 3.29 to 3.40)                                                         |
| Database       | MySQL 8, InnoDB, utf8mb4, 32 tables (Chapter 4, Tables 4.8 to 4.39)                                     |
| API            | NestJS, REST, prefix `/api/v1`                                                                          |
| Admin panel    | Next.js, **static export**, client-side fetching only                                                   |
| Mobile         | React Native via Expo, Android only                                                                     |
| Hosting        | Shared cPanel (Node application manager, Apache reverse proxy, MySQL over local socket). No containers. |
| Team           | Six developers, three pairs                                                                             |
| Window         | 11 January to 21 May 2027, defence 24 May to 4 June                                                     |

---

## 1. Invariants

These hold in every phase. A pull request that breaks one is rejected regardless of what it
implements. They are the claims the whole platform rests on, and each is cheap to enforce at
the start and expensive to retrofit.

**I-1 Verification gate.** Only an organization whose `verification_state` is `VERIFIED` may
publish a need or an opportunity, or receive a donation. Enforce this in one place, at the
boundary of the publishing and donation services. Do not scatter the check.

**I-2 Confirmed, never promised.** Every public progress figure counts only donations in state
`CONFIRMED`. That covers `needs.confirmed_amount`, `need_items.quantity_confirmed`,
`donor_profiles.total_confirmed_amount`, `donor_profiles.total_confirmed_hours` and
`donation_circles.raised_amount`. A pledge never moves a progress bar.

**I-3 One transition, four effects.** Only the transition into `CONFIRMED` issues the receipt,
recomputes the need total, updates the donor totals and raises the donor notification. All four
happen in the same database transaction as the state change. No other code path causes any of them.

**I-4 The platform holds no funds.** No endpoint, table, job or balance anywhere. Money moves
from the donor to the organization directly, or through the provider into the organization's
own sub-account. This is a legal constraint (Chapter 3, C-02), not a design preference.

**I-5 Ownership is re-read, never asserted.** Every endpoint that acts on an object re-reads
that object from the database and compares its owning organization or donor against the
identity in the token. An identifier supplied in the path or body is never proof of ownership.

**I-6 Unknown properties are rejected.** `ValidationPipe` with `forbidNonWhitelisted: true`.
An extra property returns 400. It is never silently dropped.

**I-7 The audit log is append-only.** Every change to the standing of an organization, the state
of a donation, or the role of an account writes a row to `audit_log` with actor, before value,
after value, address and time. No code path updates or deletes a row there.

**I-8 Anonymity is a view concern.** `is_anonymous` withholds the donor name from public lists
and leaderboards. The donor and the receiving organization always see the attribution. Never
store a donation without its donor.

**I-9 Received, not pledged.** For goods, progress moves by `quantity_received`, entered by the
organization. Never by `quantity_pledged`.

**I-10 Callbacks are idempotent.** `payment_transactions.provider_reference` carries a unique
constraint. A callback replayed by the provider or by an attacker must be harmless. Verify the
signature, match an open transaction, then insert.

**I-11 Derived columns are maintained inline.** The four denormalised columns listed in
Chapter 4 Table 4.41 are updated in the same transaction as the change that affects them, never
by a separate job. A nightly reconciliation recomputes all four and reports disagreement.

**I-12 Amharic first.** `am-ET` is the default locale. No user-facing string is hard-coded in a
component. Every string resolves through the resource layer in both languages.

---

## 2. Architecture rules

Chapter 4 §4.1 is authoritative. In short:

- **Four layers, calls go downward only.** Presentation holds no rule of the domain. The
  application layer holds every rule. Data access is reached only from the application layer.
  Nothing skips a layer.
- **One module per functional module.** Each carries its own controller, service and repository.
  A module reads the tables it owns directly (Chapter 4 Table 4.2 states the ownership) and
  reaches another subsystem's tables only through that subsystem's service interface.
- **No business logic in a controller.** Controllers validate shape and delegate.
- **`packages/shared` has no runtime dependencies and no Prisma imports.** Clients receive
  hand-written DTO types and enums. The database shape never leaks.
- **The admin panel is a static export.** No server components that fetch, no route handlers,
  no middleware. All data arrives from the API in the browser.
- **Migrations only.** Never `prisma db push` on a shared branch.

---

## 3. Conventions

Recorded in full at `docs/conventions.md`. The ones that matter most here:

- Branch: `feat/FR-104-confirm-donation`
- Commit: `feat(FM-10): confirm a monetary donation (FR-104)`
- Test name begins with the requirement: `it('FR-104: confirms a pending donation and issues a receipt')`
- Pull request title states the FR range

The traceability is not bureaucracy. At submission the testing chapter is written from the test
output, and the advisor can see that the 223 requirements were implemented rather than taking
your word for it.

---

## 4. Phase map

Phases follow the schedule approved in Chapter 1, Table 1.3. Do not reschedule without
updating that table.

| Phase | Window (2027)   | Theme                                                                                       |
| ----- | --------------- | ------------------------------------------------------------------------------------------- |
| P0    | 11 Jan to 2 Feb | Preparation: repository, hosting, provider test account                                     |
| P1    | 3 to 12 Feb     | Schema, migrations, seed, API skeleton                                                      |
| P2    | 15 to 26 Feb    | Authentication, JWT, roles, guards                                                          |
| P3    | 1 to 19 Mar     | Organization side: verification, profiles, needs, updates, admin panel                      |
| P4    | 22 Mar to 9 Apr | Donor side: discovery, search, following, feed, bilingual interface                         |
| P5    | 12 to 30 Apr    | Donation and participation: money, goods, confirmation, records, volunteering, certificates |
| P6    | 3 to 12 May     | Unit, integration, security and workflow testing                                            |
| P7    | 10 to 17 May    | Pilot and user acceptance testing in Hawassa                                                |
| P8    | 13 to 21 May    | Final fixes and documentation; submission 21 May                                            |

### A note on three modules

Chapter 1 Table 1.3 does not name FM-17 (sharing), FM-18 (notifications) or FM-19 (moderation)
in any window. They are specified in Chapter 3 and have to be built. This plan places them as
follows, inside existing windows rather than by extending the schedule:

- **FM-18 notifications** begins in P3, because the FM-22 follow-up reminders depend on it. In-app
  and electronic mail in P3; push and digest in P5.
- **FM-19 moderation** sits in P3, because the administration panel is being built then anyway.
- **FM-17 sharing** sits in P4, alongside the community feed.

Raise this with your advisor so the Gantt and the plan agree.

---

## 5. Phases in detail

### P0: Preparation (11 Jan to 2 Feb)

**Goal.** Every developer can run the whole stack, and the production host is known to work.

**Work.**

- Scaffold the repository per `docs/scaffold-prompt.md`.
- Confirm the Node version the cPanel application manager offers and pin to it everywhere.
- Buy the hosting plan. Create the production and staging accounts and the two MySQL databases.
- **Deploy the health endpoint to the real host in week two.** Not at the end. Shared hosting
  has its own problems (the application manager, the Apache proxy, the MySQL socket, file
  permissions outside the document root) and they cost a day now or a week in May.
- Request the payment provider test account. Record in `docs/adr/` what live keys require
  (business licence, taxpayer identification number, memorandum of association) and that the
  team is unlikely to obtain them.
- Agree the branch, commit and review conventions with all six developers.

**Exit criteria.**

- `npm ci && npm run setup && npm run test` succeeds on every developer machine, Windows included.
- CI is green on a pull request.
- `GET https://<host>/api/v1/health` returns 200 from the production account.
- Provider test credentials are in hand, or the blocker is recorded.

---

### P1: Schema, migrations, seed (3 to 12 Feb)

**Goal.** The whole database exists, migrates cleanly, and is seeded with data the team can work against.

**Tables: all 32.** Build them in the four groups of Chapter 4 §4.4.2, in this order, because
later groups carry foreign keys into earlier ones:

1. Accounts and organizations: `users`, `donor_profiles`, `organizations`, `organization_staff`,
   `verification_documents`, `settlement_profiles`, `settlement_channels`
2. Needs and donations: `categories`, `needs`, `need_items`, `donations`, `monetary_details`,
   `pledge_lines`, `payment_transactions`, `recurring_donations`, `receipts`
3. Volunteering and published content: `volunteer_opportunities`, `volunteer_applications`,
   `volunteer_hour_logs`, `certificates`, `posts`, `post_media`, `comments`
4. Engagement, notification and governance: `follows`, `donation_circles`, `circle_memberships`,
   `dedications`, `share_cards`, `notification_preferences`, `notifications`,
   `moderation_reports`, `audit_log`

**Rules for this phase.**

- Transcribe each table from its data dictionary entry (Chapter 4, Tables 4.8 to 4.39). Column
  names, types, nullability and keys are already decided. Do not improvise.
- Identifiers are `CHAR(36)` generated by the application, not the database. The single
  exception is `audit_log.id`, which is `BIGINT` because the order of its rows is meaningful.
- Money is `DECIMAL(12,2)`. Never a floating point type.
- Foreign keys default to `ON DELETE RESTRICT`. The exceptions are the composed relationships
  (Chapter 4 Figures 4.7 and 4.8 show them as filled diamonds), where dependents are removed
  with their owner.
- Declare the indexes of Chapter 4 Table 4.42. Do not add others yet.
- One migration per group, four in total, each reviewed before the next.

**Seed.** Idempotent, and rich enough that nobody hand-builds data: the full category list, one
administrator, three organizations (one `VERIFIED`, one `PENDING` with documents, one
`SUSPENDED`), one of each settlement mode, five donors, six needs across states, donations in
every state of Figure 4.3, two volunteer opportunities with applications and logged hours, and
a few posts.

**API skeleton.** Empty module folders for all 22 modules with their controller, service and
repository files, so nobody invents a different shape in week six. `PrismaService`, the
exception filter, the response interceptor, and the audit log writer as a reusable service.

**Exit criteria.**

- `prisma migrate reset && prisma migrate deploy && prisma db seed` succeeds from empty.
- CI runs the migrations against a clean MySQL service container.
- Every table in Chapter 4 §4.4.2 exists with the specified columns. Diff it and check.
- Round-trip test: write and read one row in every table.

**Watch out.** This is the phase where the whole project goes wrong quietly. A column type that
disagrees with the specification costs an hour now and a migration plus a code change in April.
Review the schema as a team before merging.

---

### P2: Authentication and authorisation (15 to 26 Feb)

**Goal.** The security spine exists and every later module inherits it for free.

**Modules.** FM-01 Account Registration and Authentication, FR-001 to FR-013 (12 Essential,
1 Desirable). Parts of FM-20 (administrator accounts) and FM-21 (account locale).

**Build.**

- Registration by telephone number: number entered, one-time code sent, code verified within
  its validity, account created. Chapter 4 §4.2.1.1 describes the four steps.
- Argon2id digests. The pass phrase is never written to storage, a log or a response.
- Short-lived access token and revocable refresh token bound to the device. Revoke on sign-out,
  pass phrase change and suspension.
- Increasing delay then temporary lock on repeated failures, per number and per address.
- **`@Roles()` decorator and `RolesGuard`** reading the role claim.
- **`OwnershipGuard` as a single reusable decorator.** This is the highest-leverage code in the
  project. It re-reads the target row and compares the owning organization or donor against the
  token (invariant I-5). Twenty-two modules will use it. If each writes its own, one will be wrong.
- `AuditLogService`, used from here onwards.
- Global `ValidationPipe` with `forbidNonWhitelisted: true` (invariant I-6).

**Endpoints.** `POST /auth/register`, `POST /auth/verify-code`, `POST /auth/login`,
`POST /auth/refresh`, `POST /auth/logout`, `GET /me`, `PATCH /me`, `POST /auth/change-password`.

**Screens.** Mobile: register, enter code, sign in, profile. Admin: sign in.

**Tests.** End to end for each endpoint. Explicitly: a donor token is refused on an
administrator endpoint; an organization member is refused on another organization's object;
an unknown property returns 400; a revoked refresh token is refused.

**Exit criteria.** All four roles can sign in. The two guards are proven by failing tests that
assert refusal. Every sign-in and role change appears in `audit_log`.

---

### P3: Organization side (1 to 19 Mar)

**Goal.** A real organization can be verified, publish a need and post an update. This is the
first phase that produces something worth showing to Rehoboth and Netsanet.

**Modules.**

| Module                                             | Requirements             | Essential / Desirable |
| -------------------------------------------------- | ------------------------ | --------------------- |
| FM-02 Organization Registration and Verification   | FR-014 to FR-029         | 15 / 1                |
| FM-03 Organization Profile and Branch Sub-accounts | FR-030 to FR-036         | 6 / 1                 |
| FM-06 Needs Management                             | FR-056 to FR-065         | 9 / 1                 |
| FM-15 Impact Reporting                             | FR-147 to FR-154         | 5 / 3                 |
| FM-19 Reporting, Complaints and Moderation         | FR-188 to FR-195         | 8 / 0                 |
| FM-20 Administration and Platform Governance       | FR-196 to FR-203         | 6 / 2                 |
| FM-22 (settlement configuration only)              | FR-214 to FR-216         | part of 10 / 0        |
| FM-18 (in-app and electronic mail only)            | part of FR-175 to FR-187 | part of 9 / 4         |

**Use cases.** UC-01 Register Organization Account, UC-02 Verify an Organization,
UC-08 Publish an Impact Update, UC-09 Report Content or Submit a Complaint.

**State charts to implement exactly.** Figure 4.2 (organization verification) and Figure 4.4
(need lifecycle). Every state and every transition. Write a test per transition.

**Build in this order.**

1. Organization registration and document upload. Files are type-checked by content, size
   limited, renamed, and written **outside the Apache document root**. Retrieval goes through
   an endpoint applying the same two levels of authorisation as any other read (Chapter 4 §4.2.1.3).
2. Administration panel: verification queue, dossier review, the four decisions (verify, request
   documents, reject, suspend), each writing a reason and an audit row.
3. Verification expiry and the move to `RevalidationDue`, as a scheduled job.
4. Organization profile and branch sub-accounts.
5. Settlement profile configuration: mode, declared channels, follow-up window. No donation flow yet.
6. Needs publication, editing, early closure, expiry. Progress stays at zero; nothing donates yet.
7. Impact updates and progress updates, bound to a need where applicable.
8. Moderation queue and the disposal of concerns.
9. Notifications, in-app and electronic mail only.

**Exit criteria.**

- An organization registers, uploads four documents, is verified by an administrator, publishes
  a need, and posts an update. End to end, on the deployed staging host.
- Invariant I-1 holds: a `PENDING` or `SUSPENDED` organization cannot publish. Test it.
- Legal documents are unreachable by guessing a URL. Test it.
- Every verification decision appears in `audit_log` with a reason.

---

### P4: Donor side (22 Mar to 9 Apr)

**Goal.** A donor can find an organization and a need, in Amharic.

**Modules.**

| Module                                     | Requirements     | Essential / Desirable |
| ------------------------------------------ | ---------------- | --------------------- |
| FM-04 Discovery and Search                 | FR-037 to FR-043 | 6 / 1                 |
| FM-05 Following and Personalised Discovery | FR-044 to FR-055 | 9 / 3                 |
| FM-16 Community Feed                       | FR-155 to FR-160 | 5 / 1                 |
| FM-17 Sharing and Amplification            | FR-161 to FR-174 | 10 / 4                |
| FM-21 Language, Calendar and Accessibility | FR-204 to FR-213 | 6 / 4                 |

**Use case.** UC-10 Share a Need and Resolve the Link.

**Build.**

- Guest browsing with no account. Sign-in is demanded only at an action that requires one.
- Discovery feed: verified organizations and open needs, ordered by place and declared
  preference. The organization card shows the **date to which verification runs**, not a badge
  alone. A date is checkable; a badge is not.
- Search and filters by category, place, organization and need type. Note constraint C-08:
  full text search in Amharic is limited, so plan for prefix and trigram matching and say in
  the documentation what it cannot do.
- Following organizations, donors and categories, with alert levels.
- Community feed of posts from followed subjects.
- Share card generation (server side), deep links, and the public share preview page. The
  preview page is a third, read-only client and must render without the application installed.
- Bilingual resource layer, Ethiopian calendar conversion, text scaling, and the rule that no
  control conveys meaning by colour alone (Chapter 4 §4.5.2.4).

**Exit criteria.**

- Every screen renders correctly in Amharic with no hard-coded string.
- A shared link opens the need in the application if installed, and the preview page otherwise.
- The feed loads on a mid-range handset over a throttled connection without a blank screen.

---

### P5: Donation and participation (12 to 30 Apr)

**Goal.** The system does what it exists to do. This is the heaviest phase: nine modules.
Start it with the full team on the donation spine, then split.

**Modules.**

| Module                                            | Requirements     | Essential / Desirable | Priority        |
| ------------------------------------------------- | ---------------- | --------------------- | --------------- |
| FM-22 Settlement Modes and Confirmation Follow-up | FR-217 to FR-223 | 10 / 0                | First           |
| FM-07 Monetary Donation                           | FR-066 to FR-084 | 13 / 6                | First           |
| FM-10 Confirmation, Acknowledgement and Receipts  | FR-104 to FR-112 | 9 / 0                 | First           |
| FM-08 Goods Pledging                              | FR-085 to FR-094 | 10 / 0                | Second          |
| FM-11 Donation History and Records Wallet         | FR-113 to FR-124 | 6 / 6                 | Second          |
| FM-12 Volunteer Opportunity Management            | FR-125 to FR-129 | 4 / 1                 | Third           |
| FM-13 Volunteer Application and Participation     | FR-130 to FR-140 | 11 / 0                | Third           |
| FM-14 Digital Volunteer Certificate               | FR-141 to FR-146 | 5 / 1                 | Third           |
| FM-09 Donation Circles                            | FR-095 to FR-103 | 0 / 9                 | Last, cut first |
| FM-18 (push and digest)                           | remainder        |                       | Third           |

**Use cases.** UC-03, UC-04, UC-05, UC-06, UC-07, UC-11, UC-12.

**Build recorded settlement before direct settlement.** This is the most important sequencing
decision in the project. Live payment keys require a business licence, a taxpayer identification
number and a memorandum of association, which a student team is unlikely to hold, so direct
settlement may never leave the provider's test mode. Recorded settlement needs no third party
at all: the donor pays the organization through its declared channel, enters the reference, and
the organization confirms. It is fully demoable, and it is what FM-22 exists for.

Both modes converge on `PendingConfirmation` (Figure 4.3), so everything downstream is shared.
Build that convergence first and attach direct settlement to it afterwards.

**Order.**

1. The donation state machine of Figure 4.3, complete, with a test per transition.
2. Recorded settlement: donor enters the reference, record moves to `PendingConfirmation`.
3. Confirmation by the organization, with the four effects of invariant I-3 in one transaction.
4. Receipt generation and the donor notification.
5. The follow-up job: reminders through the configured window, then `Unconfirmed` (FR-223).
   Dispute and administrator resolution.
6. Goods pledging, with `quantity_received` entered by the organization (invariant I-9).
7. Donor record: money, goods and time in one chronological list, which is what the abstract
   `DonationRecord` of Chapter 4 §4.3 exists to make possible.
8. Volunteering: opportunity, application, acceptance, per-session hour logs, return for
   correction, confirmation, certificate with serial number and verification code.
9. Direct settlement in the provider's test mode, behind the same state. Verify the callback
   signature, match an open transaction, rely on the unique constraint (invariant I-10).
10. Donation circles, only if the phase is on time.

**Exit criteria.**

- UC-12 runs end to end on staging: a donor donates under recorded settlement and the
  organization confirms it.
- UC-04 and UC-05 run end to end for goods.
- UC-07 runs end to end: hours logged, returned once, amended, confirmed, certificate issued,
  verification code checked by an anonymous visitor.
- A replayed payment callback changes nothing. Test it.
- A pending donation past its window becomes `Unconfirmed` without manual action.
- Progress figures move only on confirmation (invariant I-2). Test it.

---

### P6: Testing (3 to 12 May)

**Goal.** Evidence, not confidence.

- Unit tests on every service holding a rule. Target the state machines first.
- Integration tests for each of UC-01 to UC-12, named by use case.
- Security tests, one per control in Chapter 4 Table 4.3: broken access control, injection,
  authentication failure, callback integrity, document disclosure, donor anonymity, rate limits.
- Workflow tests across the four state charts, asserting that no illegal transition is accepted.
- Performance check on the discovery feed and the confirmation queue with the seed scaled up.
- Reconciliation of the four derived columns against a full recomputation (invariant I-11).

**Exit criteria.** Every Essential requirement has at least one test naming its FR id.
Produce the coverage report and the requirement-to-test matrix: the testing chapter is written
from these.

---

### P7: Pilot and acceptance (10 to 17 May)

Selected organizations, donors and volunteers in Hawassa, including the two organizations
already interviewed. Rehearse a restore from backup on staging before the pilot, as Chapter 4
Table 4.5 requires.

Record every piece of feedback with the FR it touches. Fix only what blocks use; log the rest
as future work for the recommendations chapter.

---

### P8: Final fixes and documentation (13 to 21 May)

Fixes from the pilot. Update Chapters 1 to 4 wherever the implementation diverged, and say so
plainly rather than quietly editing the specification to match the code. Write the testing and
results chapters from the P6 artefacts. Submit on 21 May.

---

## 6. Descope order

If time runs short, cut in this order. Do not cut anything below the line.

1. FM-09 Donation Circles (FR-095 to FR-103): nine requirements, all Desirable.
2. Every remaining Desirable requirement, 49 in total, module by module.
3. Direct settlement (test mode only in any case). Recorded settlement carries the demonstration.
4. Push notifications; in-app and electronic mail remain.
5. Recurring donations (FR, Desirable, and constraint C-12 makes them provider-dependent anyway).

**Never cut:** the verification gate, confirmation, receipts, the donor record, volunteer
certificates, the audit log, or the bilingual interface. Those are the system's argument for
existing.

---

## 7. Team allocation

Six developers, three pairs. Pairs own a vertical slice: API, screens and tests together.
Splitting by layer produces two people blocked on each other.

|        | P1 to P2              | P3                                        | P4           | P5                  |
| ------ | --------------------- | ----------------------------------------- | ------------ | ------------------- |
| Pair A | Schema and migrations | FM-02, FM-20 verification and admin panel | FM-04, FM-05 | FM-22, FM-07, FM-10 |
| Pair B | Auth spine and guards | FM-03, FM-06                              | FM-16, FM-17 | FM-08, FM-11        |
| Pair C | Seed, CI, deployment  | FM-15, FM-19, FM-18                       | FM-21        | FM-12, FM-13, FM-14 |

P1 and P2 are not parallel work. The whole team reviews the schema, and the guards are written
once by one pair while the others build the seed, the CI pipeline and the deployment.

---

## 8. Risk register

| Risk                                            | Likelihood | Effect                                   | Response                                                                  |
| ----------------------------------------------- | ---------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| Live payment keys unobtainable                  | High       | Direct settlement never leaves test mode | Recorded settlement first, and it is sufficient for the demonstration     |
| Shared hosting behaves differently from local   | High       | Days lost near the deadline              | Deploy in P0 week two, not in May                                         |
| Schema churn after P1                           | Medium     | Rework across many modules               | Team review before merging; migrations from the first commit              |
| P5 overloaded with nine modules                 | High       | Slip into the testing window             | Descope list above; FM-09 goes first                                      |
| Amharic search weaker than expected (C-08)      | Medium     | Discovery feels poor                     | Prefix and trigram matching; state the limitation in the documentation    |
| Partner organizations unavailable for the pilot | Medium     | No acceptance evidence                   | Confirm dates with Rehoboth and Netsanet in P3, not in May                |
| Document upload storage on shared hosting       | Medium     | Disclosure or quota failure              | Outside the document root, mediated retrieval, size limits, checked in P0 |

---

## 9. Definition of done

**Per pull request.**

- Implements a stated FR range from one module, and says which.
- Tests named with the FR ids, passing in CI.
- Ownership guard applied where the endpoint acts on an object.
- Validated DTO, no unknown properties accepted.
- Audit log row written where Chapter 4 requires one.
- Migration included and reversible, if the schema changed.
- Screenshots for any interface change.
- Both languages present for any new user-facing string.

**Per phase.**

- Every Essential requirement in the phase is implemented and tested.
- The phase exit criteria pass on the deployed staging host, not only locally.
- The requirement-to-test matrix is updated.
- Anything deferred is written down with its FR id, not left in someone's memory.

---

## Appendix A: module to phase

| Module                                             | Requirements     | Phase                         |
| -------------------------------------------------- | ---------------- | ----------------------------- |
| FM-01 Account Registration and Authentication      | FR-001 to FR-013 | P2                            |
| FM-02 Organization Registration and Verification   | FR-014 to FR-029 | P3                            |
| FM-03 Organization Profile and Branch Sub-accounts | FR-030 to FR-036 | P3                            |
| FM-04 Discovery and Search                         | FR-037 to FR-043 | P4                            |
| FM-05 Following and Personalised Discovery         | FR-044 to FR-055 | P4                            |
| FM-06 Needs Management                             | FR-056 to FR-065 | P3                            |
| FM-07 Monetary Donation                            | FR-066 to FR-084 | P5                            |
| FM-08 Goods Pledging                               | FR-085 to FR-094 | P5                            |
| FM-09 Donation Circles                             | FR-095 to FR-103 | P5, cut first                 |
| FM-10 Confirmation, Acknowledgement and Receipts   | FR-104 to FR-112 | P5                            |
| FM-11 Donation History and Records Wallet          | FR-113 to FR-124 | P5                            |
| FM-12 Volunteer Opportunity Management             | FR-125 to FR-129 | P5                            |
| FM-13 Volunteer Application and Participation      | FR-130 to FR-140 | P5                            |
| FM-14 Digital Volunteer Certificate                | FR-141 to FR-146 | P5                            |
| FM-15 Impact Reporting                             | FR-147 to FR-154 | P3                            |
| FM-16 Community Feed                               | FR-155 to FR-160 | P4                            |
| FM-17 Sharing and Amplification                    | FR-161 to FR-174 | P4                            |
| FM-18 Notifications and Alerts                     | FR-175 to FR-187 | P3 in-app and mail, P5 push   |
| FM-19 Reporting, Complaints and Moderation         | FR-188 to FR-195 | P3                            |
| FM-20 Administration and Platform Governance       | FR-196 to FR-203 | P3                            |
| FM-21 Language, Calendar and Accessibility         | FR-204 to FR-213 | P2 locale, P4 the rest        |
| FM-22 Settlement Modes and Confirmation Follow-up  | FR-214 to FR-223 | P3 configuration, P5 the rest |

## Appendix B: constraints to keep in view

From Chapter 3. Each one closes off an approach a developer might otherwise take.

|      |                                                                          |
| ---- | ------------------------------------------------------------------------ |
| C-01 | No open banking interfaces                                               |
| C-02 | The platform holds no funds                                              |
| C-03 | Regulatory framework for charitable organizations                        |
| C-04 | Dependence on a licensed payment service provider                        |
| C-05 | Shared hosting                                                           |
| C-06 | Android only in the first release                                        |
| C-07 | Manual verification of documents                                         |
| C-08 | Limitations of full text search in Amharic                               |
| C-09 | Bandwidth and device capability                                          |
| C-10 | Settlement to a third party depends on the provider and the organization |
| C-11 | Event registration and private messaging are out of scope                |
| C-12 | Recurring mandates depend on the provider                                |
| C-13 | A share card can be fabricated                                           |
| C-14 | Academic schedule and team                                               |
