# Revised Chapter 3: alignment plan

This plan reconciles the codebase with `Charity_Connect_Chapter_3_Revised.docx`, which is now the
source of truth. It supersedes the requirement numbering and module list in
`docs/IMPLEMENTATION_PLAN.md` wherever the two disagree (the plan's own rule: the specification
wins). The phase schedule (P0–P8) in the implementation plan still holds; only the module and FR
content below is re-derived from the revised chapter. Context for the divergence is in
`docs/adr/0006-revised-chapter-3-numbering-and-structure.md`.

The revised chapter has **21 modules and 197 functional requirements** (FR-001 to FR-197), where
the earlier plan had 22 modules and 223 requirements.

## 1. Module → folder → requirement map

| Revised module                                          | FR range | Codebase folder(s)                   | Status                          |
| ------------------------------------------------------- | -------- | ------------------------------------ | ------------------------------- |
| FM-01 Account Registration and Authentication           | 001–009  | `auth`                               | Built (⚠ credential divergence) |
| FM-02 Organization Registration and Verification        | 010–025  | `organizations`                      | Built                           |
| FM-03 Organization Profile, Branches **and Settlement** | 026–033  | `organization-profile`, `settlement` | Built (two folders)             |
| FM-04 Discovery and Search                              | 034–040  | `discovery`                          | Built; FR-040 feed pending      |
| FM-05 Following and Personalised Discovery              | 041–045  | `following`                          | **In progress**                 |
| FM-06 Needs Publication                                 | 046–056  | `needs`                              | Built                           |
| FM-07 Campaign Management and Monitoring                | 057–064  | — (none)                             | **Missing — new module**        |
| FM-08 Monetary Donation                                 | 065–082  | `monetary-donations`                 | Skeleton (P5)                   |
| FM-09 Goods Pledging                                    | 083–091  | `goods-pledges`                      | Skeleton (P5)                   |
| FM-10 Donations Received in Person                      | 092–099  | — (none)                             | **Missing — new module**        |
| FM-11 Donation Circles                                  | 100–106  | `donation-circles`                   | Skeleton (P5, Desirable)        |
| FM-12 Confirmation, Acknowledgement and Receipts        | 107–120  | `confirmation`                       | Skeleton (P5)                   |
| FM-13 Donation History and Records                      | 121–127  | `donation-records`                   | Skeleton (P5)                   |
| FM-14 Volunteer Opportunity Management                  | 128–132  | `volunteer-opportunities`            | Skeleton (P5)                   |
| FM-15 Volunteer Application and Participation           | 133–145  | `volunteer-participation`            | Skeleton (P5)                   |
| FM-16 Digital Volunteer Certificate                     | 146–150  | `certificates`                       | Skeleton (P5)                   |
| FM-17 Impact Reporting **and Community Feed**           | 151–160  | `impact-reporting`, `community-feed` | Impact built; feed skeleton     |
| FM-18 Sharing and Amplification                         | 161–172  | `sharing`                            | Skeleton                        |
| FM-19 Notifications and Alerts                          | 173–180  | `notifications`                      | Built (P3)                      |
| FM-20 Reporting, Complaints and Moderation              | 181–187  | `moderation`                         | Built (P3)                      |
| FM-21 Administration and Platform Governance            | 188–197  | `governance`                         | Built (P3)                      |
| Interface, language and accessibility (§3.7, NFR)       | —        | `locale`                             | Built                           |

## 2. Divergences to raise with the advisor (not resolved unilaterally)

1. **Credential model (FM-01).** The revised FR-002 to FR-005 open an account with an **electronic
   mail address and a pass phrase**, verified by a single-use **email link**; a telephone number is
   contact information, not a credential. The built `auth` module uses telephone + one-time code
   (old Chapter 3). This is a behavioural change, not a renaming. Deferred to a dedicated FM-01
   rework branch; flagged, not silently reconciled.
2. **FM-07 Campaign Management and Monitoring (FR-057–064).** New module, no schema, no folder.
   Largely a read/aggregation view for an organization (open needs with progress, donations
   awaiting confirmation, hours to record, verification expiry). To be scoped in P5.
3. **FM-10 Donations Received in Person (FR-092–099).** New module, no schema, no folder. Lets a
   verified organization record off-platform money/goods/hours against its own needs, labelled as
   organization-recorded. Needs a donation `source`/`recordedByOrg` distinction. To be scoped in P5.
4. **Folder merges.** Revised FM-03 folds settlement into organization profile; revised FM-17 folds
   the community feed into impact reporting. The existing split folders are kept (re-foldering
   mid-project is pure risk); each folder cites the revised module it serves. A documentation-time
   concern.
5. **No standalone language module.** Revised Chapter 3 has no FM for language/calendar/
   accessibility; those are §3.7 interface requirements. The `locale` folder stays and serves them.
6. **Donor-authored posts (FM-17, FR-154–155).** The `posts` table binds every post to an
   organization and has no donor author column, so a registered donor cannot yet publish or amend
   a community post. The community-feed read (FR-156) is built; donor authorship awaits a
   `posts.author_user_id` (nullable, mutually exclusive with `organization_id`) addition.
7. **Sharing subjects and share counts (FM-18, FR-161–163, FR-172).** `ShareSubjectType` enumerates
   only POST, DONATION, CERTIFICATE and CIRCLE, but FR-161/162 also share a **published need**, an
   **organization profile** and a **volunteer opportunity**; and FR-172 wants a per-need **share
   count** and count of donations arising from a shared link, for which there is no column. An
   impact report (a POST) and a certificate, circle and donation can be shared within the current
   schema; need/organization/opportunity sharing and the share tallies await an enum extension and
   counters. FM-18 also needs an image generator (an SVG template avoids native dependencies) and
   a read-only public preview page (a third client). Scoped but not built blind.

## 3. Current phase: P4 donor side, to the revised chapter

Scope: FM-04 (finish FR-040), FM-05 (FR-041–045), FM-17 feed half (FR-154–156, 159), FM-18
(FR-161–172), and the §3.7 interface requirements already seated in `locale`. Build order:

### 3.1 FM-05 Following (FR-041–043 Essential; FR-044–045 Desirable) — in progress

- A registered donor follows an **organization** (FR-041) or a **cause category** (FR-042),
  reads each list, and **ceases to follow** at any time (FR-043).
- No alert level and no following of other donors in the revised chapter; the schema retains the
  capacity but the API does not expose it (ADR 0006).
- Files: `following/dto/*` (done), `following.repository.ts`, `following.service.ts`,
  `following.controller.ts`, `following.module.ts` (export the service for the feed), e2e tests.
- Desirable, only if on time: dismiss a suggestion (FR-044) and switch off personalised ordering
  (FR-045) — both need a small `dismissed_suggestions` / profile flag; deferred by default.

### 3.2 FM-04 personalised feed (FR-040) — next

- `GET /discovery/feed` for a **registered donor**: new needs, new volunteer opportunities and new
  impact reports drawn from the organizations and causes the donor follows.
- Served from the discovery surface; reads followed subject ids through `FollowingService` so
  neither module reaches into the other's table. Opportunities join when the volunteer read is
  available; needs + posts first, the gap recorded in the method.

### 3.3 FM-17 community-feed half (FR-154–156, FR-159 Desirable) — after the feed

- A registered donor publishes a post of text and optional image (FR-154), amends or deletes their
  own (FR-155); the feed is ordered by recency and filterable to followed subjects (FR-156).
  Reactions and comments (FR-159) are Desirable. Impact-report half (FR-151–153, 157–158) is built.

### 3.4 FM-18 Sharing and Amplification (FR-161–170 Essential; FR-171–172 Desirable)

- Stable links (FR-162), server-generated share image stating verification date, progress and a
  reference code (FR-163), hand-off to the device share sheet (FR-164), share recorded only when
  the device reports it (FR-165), deep-link resolution (FR-166), and a read-only public preview
  page that offers no action and reflects the object's current state (FR-167–169). Refuse/withdraw
  for an unverified or suspended organization (FR-170). The preview page is a third client.

### 3.5 Interface requirements (§3.7) in `locale`

- Amharic default, no hard-coded user-facing strings, Ethiopian calendar, text scaling, no meaning
  by colour alone. Verified against each new screen.

## 4. Mobile (Expo) donor screens for P4

The mobile app currently has only the auth screens (`register`, `verify-code`, `sign-in`,
`profile`, `index`). P4 adds, reusing `src/api/client.ts`, `src/auth/session.tsx` and
`src/ui/components.tsx`:

- Discovery home (verified orgs + open needs, showing verification-expiry date, FR-034/038/039).
- Search and filters (FR-035/036/037).
- Organization profile screen (FR-038).
- Follow / unfollow controls and a "following" list (FR-041–043).
- Personalised feed tab for a signed-in donor (FR-040).
- Community feed with donor posting (FR-154–156).
- Share action wired to the device share sheet (FR-164).
  Every screen resolves its strings through the resource layer in am-ET and en.

## 5. Verification

- API: `npm --prefix apps/api run test:e2e` — each new e2e test names its revised FR id
  (`it('FR-041: follows an organization and lists it', ...)`). `npm --prefix apps/api run typecheck`
  and `lint` are enforced by the pre-commit hook.
- Build the requirement-to-test matrix from the revised numbering before submission (P6).
- Mobile: run under Expo against the local API and confirm each donor flow renders in Amharic.
- Exit criteria unchanged from the implementation plan P4 section, read against the revised FRs.
